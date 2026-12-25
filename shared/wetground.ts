// Wet ground: rain darkens a surface, smooths it, fills its low spots and stretches the lights that it mirrors.
// GLSL for WebGL2, and no renderer. The WebGPU half does not exist yet.
// The host lights the surface and gives the mirror picture. Transit hub is the reference.
//
//   import { WATER } from '../shared/water.js';
//   // Paste WATER, then WET_GROUND, in the fragment shader.
//   float pool = wdPool(p.xz, wet, puddles);                    // p in metres; wet runs 0 to 1
//   wdSoak(colour, rough, wet, pool, 0.55, 0.3);                // how much darker, and how smooth the film is
//   vec2 slope = wdRipple(p.xz, time, foot, rain, pool, sig2);  // rings where the rain meets a puddle
//   vec3 light = wdMirror(tex, uv, slope, rough, 0.3, focal);   // tex: the scene from under the ground, with mips.
//   // Its alpha is how far the thing in the mirror stands from the water, as a share of the whole way to the eye.
//   // focal is the mirror picture's height in pixels over twice the tangent of half the lens.
import type { FxSpec } from './fx-spec.js';

const D = { puddles: 0.5, dark: 0.5, film: 0.3, still: 0.16, rings: 1, streak: 0.3, mirror: 1 };
export const WETGROUND_FX = {
  id: 'wetground', group: 'Wet ground', defaults: D,
  role: 'effect',
  neutral: { puddles: 0, dark: 0, film: 1, mirror: 0 },
  rows: [
    ['puddles', 'Puddles', 0, 1, 0.01, D.puddles, 'How much of the ground lies under water in heavy rain.'],
    ['dark', 'Darkening', 0, 1, 0.01, D.dark, 'How much darker a wet surface is.'],
    ['film', 'Film roughness', 0.05, 1, 0.01, D.film, 'Low is a smooth film that mirrors clearly.'],
    ['still', 'Puddle roughness', 0, 0.6, 0.01, D.still, 'Low is still, clean water. High blurs what the puddle mirrors.'],
    ['rings', 'Rain rings', 0, 1, 0.01, D.rings, 'The rings that drops make in the puddles.'],
    ['streak', 'Light streaks', 0, 1, 0.01, D.streak, 'How far a light stretches towards the viewer.'],
    ['mirror', 'Mirror', 0, 2, 0.01, D.mirror, 'How strongly the ground mirrors the scene.'],
  ],
  units: { puddles: [100, ' %', 0], dark: [100, ' %', 0] },
  sections: [['Water', ['puddles', 'still', 'rings']], ['Surface', ['dark', 'film']], ['Mirror', ['mirror', 'streak']]],
} as const satisfies FxSpec;

export const WET_GROUND = /* glsl */`
// How deep a puddle is here, 0 to 1. share is the part of the ground that heavy rain covers.
float wdPool(vec2 p, float wet, float share) {
  if (wet <= 0.0 || share <= 0.0) return 0.0;
  float n = 0.58 * wtNoised(p * 0.17).x + 0.3 * wtNoised(p * 0.61 + 7.3).x + 0.12 * wtNoised(p * 2.3 + 3.1).x;
  float edge = mix(0.82, 0.36, share * wet);
  return smoothstep(edge, edge + 0.07, n);
}
// Darkens the colour and smooths the surface. dark is the loss, film the roughness of a thin film, and still that of a puddle.
void wdSoak(inout vec3 colour, inout float rough, float wet, float pool, float dark, float film, float still) {
  colour *= 1.0 - dark * wet * mix(1.0, 1.15, pool);
  rough = mix(mix(rough, min(rough, film), smoothstep(0.1, 0.8, wet)), still, pool);
}
// The slope of the rings in a puddle. foot is a pixel's size in metres. sig2 takes the rings that a pixel cannot show.
vec2 wdRipple(vec2 p, float time, float foot, float rain, float pool, inout float sig2) {
  return pool <= 0.0 ? vec2(0.0) : pool * wtRings(p, time, foot, rain, 0.45, sig2);
}
// The scene in the wet ground. uv is the point's place in the mirror picture.
// The blur is that of a rough surface: a thing that touches the water stays sharp, and a far one spreads.
// A flat view stretches a light towards the viewer, so it spreads more up and down than sideways.
vec3 wdMirror(sampler2D tex, vec2 uv, vec2 slope, float rough, float streak, float focal) {
  vec2 at = uv + slope * 0.05, px = 1.0 / vec2(textureSize(tex, 0));
  float cone = rough * rough * focal;
  // A small mip gives the mean distance, so the size of the blur has no steps.
  float wide = max(cone * textureLod(tex, at, 4.0).a, 0.7), tall = wide * (1.0 + 7.0 * streak);
  float lod = log2(max(max(0.7 * wide, tall / 5.0), 1.0));
  vec3 sum = vec3(0.0);
  float all = 0.0;
  for (int i = -5; i <= 5; i++) {
    float k = float(i) / 5.0, side = (i & 1) == 0 ? 0.35 : -0.35;
    vec4 c = textureLod(tex, clamp(at + vec2(side * wide, k * tall) * px, 0.002, 0.998), lod);
    // Each thing spreads by its own distance, so a foot at the water stays sharp.
    float own = clamp(cone * c.a / wide, 0.15, 1.5), w = exp(-2.2 * k * k / (own * own)) / own;
    // A cap keeps one lamp from a hard white spot.
    sum += w * min(c.rgb, vec3(12.0));
    all += w;
  }
  return sum / all;
}
`;
