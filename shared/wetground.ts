// Wet ground: rain darkens a surface, smooths it, fills its low spots and stretches the lights that it mirrors.
// GLSL for WebGL2, and no renderer. The WebGPU half does not exist yet.
// The host lights the surface and gives the mirror picture. Transit hub is the reference.
//
//   import { WATER } from '../shared/water.js';
//   // Paste WATER, then WET_GROUND, in the fragment shader.
//   float pool = wdPool(p.xz, wet, puddles);                    // p in metres; wet runs 0 to 1
//   wdSoak(colour, rough, wet, pool, 0.55, 0.3);                // how much darker, and how smooth the film is
//   vec2 slope = wdRipple(p.xz, time, foot, rain, pool, sig2);  // rings where the rain meets a puddle
//   vec3 light = wdMirror(tex, uv, slope, rough, 0.3);          // tex: the scene from under the ground, with mips
import type { FxSpec } from './fx-spec.js';

const D = { puddles: 0.5, dark: 0.5, film: 0.3, rings: 1, streak: 0.3, mirror: 1 };
export const WETGROUND_FX = {
  id: 'wetground', group: 'Wet ground', defaults: D,
  role: 'effect',
  neutral: { puddles: 0, dark: 0, film: 1, mirror: 0 },
  rows: [
    ['puddles', 'Puddles', 0, 1, 0.01, D.puddles, 'How much of the ground lies under water in heavy rain.'],
    ['dark', 'Darkening', 0, 1, 0.01, D.dark, 'How much darker a wet surface is.'],
    ['film', 'Film roughness', 0.05, 1, 0.01, D.film, 'Low is a smooth film that mirrors clearly.'],
    ['rings', 'Rain rings', 0, 1, 0.01, D.rings, 'The rings that drops make in the puddles.'],
    ['streak', 'Light streaks', 0, 1, 0.01, D.streak, 'How far a light stretches towards the viewer.'],
    ['mirror', 'Mirror', 0, 2, 0.01, D.mirror, 'How strongly the ground mirrors the scene.'],
  ],
  units: { puddles: [100, ' %', 0], dark: [100, ' %', 0] },
  sections: [['Water', ['puddles', 'rings']], ['Surface', ['dark', 'film']], ['Mirror', ['mirror', 'streak']]],
} as const satisfies FxSpec;

export const WET_GROUND = /* glsl */`
// How deep a puddle is here, 0 to 1. share is the part of the ground that heavy rain covers.
float wdPool(vec2 p, float wet, float share) {
  if (wet <= 0.0 || share <= 0.0) return 0.0;
  float n = 0.58 * wtNoised(p * 0.17).x + 0.3 * wtNoised(p * 0.61 + 7.3).x + 0.12 * wtNoised(p * 2.3 + 3.1).x;
  float edge = mix(0.82, 0.36, share * wet);
  return smoothstep(edge, edge + 0.07, n);
}
// Darkens the colour and smooths the surface. dark is the loss, and film the roughness of a thin film.
void wdSoak(inout vec3 colour, inout float rough, float wet, float pool, float dark, float film) {
  colour *= 1.0 - dark * wet * mix(1.0, 1.15, pool);
  rough = mix(mix(rough, min(rough, film), smoothstep(0.1, 0.8, wet)), 0.03, pool);
}
// The slope of the rings in a puddle. foot is a pixel's size in metres. sig2 takes the rings that a pixel cannot show.
vec2 wdRipple(vec2 p, float time, float foot, float rain, float pool, inout float sig2) {
  return pool <= 0.0 ? vec2(0.0) : pool * wtRings(p, time, foot, rain, 0.45, sig2);
}
// The scene in the wet ground. uv is the point's place in the mirror picture, whose mips give the blur.
// A rough surface stretches a light up and down, never sideways.
vec3 wdMirror(sampler2D tex, vec2 uv, vec2 slope, float rough, float streak) {
  vec2 at = uv + slope * 0.05;
  float r = clamp(rough, 0.0, 1.0), tall = float(textureSize(tex, 0).y);
  // The blur closes the gaps between the reads, and no more: a wide one would spread a light sideways.
  float lod = log2(max(1.0, streak * r * tall / 6.5));
  // Still water shows a lamp as a clean spot: a little blur and a cap take the hard steps off its edge.
  if (r < 0.06) return min(textureLod(tex, at, 0.7).rgb, vec3(6.0));
  vec3 sum = vec3(0.0);
  float all = 0.0;
  for (int i = -6; i <= 6; i++) {
    float k = float(i) / 6.0, w = exp(-2.5 * k * k);
    sum += w * textureLod(tex, clamp(at + vec2(0.0, k * streak * r), 0.002, 0.998), lod).rgb;
    all += w;
  }
  return sum / all;
}
`;
