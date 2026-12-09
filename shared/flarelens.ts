// Shared GLSL: the lens kit, on top of FLARE (flare.js).
// It adds light kinds, aperture shapes, dispersion, coating, spikes and screen ghosts.
// flare.js and its toys stay as they are. Paste FLARE first, then FLARE_LENS.
// It declares no uniforms. It compiles in raw WebGL2 and in a three.js ShaderMaterial.
//
// One call, for any light:
//   vec3 add = flLens(uv, src, asp, col, size, vec3(veil, streak, ghost), shape, optics, spike);
//   c = flScreen(c, add * gain * cover);
// shape  = vec4(kind, width, angle, cyan)
//   kind   0 point, 1 disc, 2 strip
//   width  the disc radius or the strip half-length, in frame heights
//   angle  the strip's angle, in radians
//   cyan   0 to 1: the streak turns anamorphic blue
// optics = vec4(blades, dispersion, coat, star)
//   blades 0 round; 3 to 12 shapes each ghost like the aperture, and sets the spikes
//   dispersion 0 to 1: red and blue ghosts part along their line
//   coat   -1 uncoated (warm, hazy) to 1 coated (tinted ghosts, clean veil)
//   star   0 off, or 4, 6, 8 spikes from a cross-screen filter; it wins over the blades
// A pair or a flashing pair is two calls: the host places two lights.
//
// Screen ghosts need no light position. Paste FLARE_PSEUDO, then:
//   c += flcPseudo(uBright, uv, spread, dispersion) * gain;
// uBright is a bright-pass or bloom texture.
//
// Plan: docs/plans/shared-shaders.md. Card: fxlab/ Flare, the Lens call.

/** Spike lobes round a light for a blade count: an odd count doubles. */
export function lensSpikeCount(blades: number): number {
  const n = Math.round(blades);
  return n < 3 ? 0 : n % 2 === 0 ? n : n * 2;
}

/** The cross-screen filter's lobes for its pick: Off, 4, 6 or 8 points. */
export function lensStarCount(pick: number): number {
  return [0, 4, 6, 8][Math.max(0, Math.min(3, Math.round(pick)))];
}

/** The two lamps of a pair, as flare colours: Fog horn's port red and starboard green. */
export const LENS_PAIR: readonly [readonly number[], readonly number[]] = [[1.0, 0.12, 0.08], [0.1, 1.0, 0.45]];

export const FLARE_LENS = /* glsl */`
// The nearest point of a strip to the offset d: the strip has half-length h at angle a.
vec2 flcNear(vec2 d, float h, float a) {
  vec2 u = vec2(cos(a), sin(a));
  return d - u * clamp(dot(d, u), -h, h);
}
// The light's own body, in HDR: a hard-limbed disc, or a thin tube.
float flcBody(vec2 d, int kind, float wid, float ang) {
  if (kind == 1) return smoothstep(wid, wid * 0.7, length(d));
  if (kind == 2) return smoothstep(0.006, 0.002, length(flcNear(d, wid, ang)));
  return 0.0;
}
// Spike lobes for a blade count: even counts keep it, odd counts double it.
float flcSpikeCount(float blades) {
  return blades < 2.5 ? 0.0 : mod(floor(blades + 0.5), 2.0) < 0.5 ? floor(blades + 0.5) : 2.0 * floor(blades + 0.5);
}
// Diffraction spikes: m lobes round the light, thin and long.
float flcSpikes(vec2 d, float m, float rot, float len) {
  if (m < 1.0) return 0.0;
  float r = length(d);
  float lobe = pow(abs(cos(0.5 * m * (atan(d.y, d.x) - rot))), 48.0);
  return lobe * exp(-r / len) * 0.02 / (r + 0.02);
}
// One ghost shaped like the aperture: n blades, or round when n is under 3.
// A polygon ghost is a soft disc with a brighter rim, as a real ghost has.
float flcGhost(vec2 uv, vec2 at, float asp, float r, float n) {
  vec2 p = (uv - at) * vec2(asp, 1.0) / r;
  float q = length(p);
  if (n < 2.5) return exp(-q * q);
  float s = 6.2831853 / n;
  float a = mod(atan(p.y, p.x), s) - 0.5 * s;
  float k = q * cos(a) / cos(0.5 * s);
  return smoothstep(1.15, 0.8, k) * (0.45 + 0.55 * smoothstep(0.55, 1.0, k));
}
// The four ghosts on the line through the frame centre, as colour weights.
// disp parts red and blue along the line. coat tints each ghost, or warms them when below 0.
vec3 flcGhosts(vec2 uv, vec2 src, float asp, float size, float n, float disp, float coat) {
  vec2 toC = vec2(0.5) - src;
  vec3 g = vec3(0.0);
  float tintK = max(coat, 0.0), warmK = max(-coat, 0.0);
  float gain = 1.0 - 0.35 * tintK + 0.4 * warmK;
  for (int i = 0; i < 4; i++) {
    float f = i == 0 ? 0.7 : i == 1 ? 1.4 : i == 2 ? 2.2 : -0.45;
    float r = (i == 0 ? 0.05 : i == 1 ? 0.09 : i == 2 ? 0.15 : 0.03) * size;
    float w = i == 0 ? 0.9 : i == 1 ? 0.6 : i == 2 ? 0.4 : 0.5;
    vec3 tint = i == 0 ? vec3(1.0, 0.45, 0.9) : i == 1 ? vec3(0.4, 0.9, 1.0) : i == 2 ? vec3(1.0, 0.75, 0.35) : vec3(0.7, 0.5, 1.0);
    vec3 c = vec3(
      flcGhost(uv, src + toC * f * (1.0 - 0.06 * disp), asp, r, n),
      flcGhost(uv, src + toC * f, asp, r, n),
      flcGhost(uv, src + toC * f * (1.0 + 0.06 * disp), asp, r, n));
    g += w * c * mix(vec3(1.0), tint, tintK) * mix(vec3(1.0), FL_ORANGE, warmK * 0.5);
  }
  return g * gain;
}
// The lens flare for one light. k holds the veil, streak and ghost gains.
vec3 flLens(vec2 uv, vec2 src, float asp, vec3 col, float size, vec3 k, vec4 shape, vec4 optics, float spike) {
  int kind = int(shape.x + 0.5);
  vec2 d = flOffset(uv, src, asp, 1.0);
  vec2 n = kind == 2 ? flcNear(d, shape.y, shape.z) : d;
  float coat = optics.z;
  float veilK = 1.0 - 0.45 * max(coat, 0.0) + 0.5 * max(-coat, 0.0);
  vec3 add = col * flVeil(n / size, FL_VEIL) * k.x * veilK;
  add += col * flcBody(d, kind, shape.y, shape.z) * 6.0;
  vec3 cool = mix(mix(col, FL_COOL, 0.25), col * vec3(0.3, 0.75, 1.0), shape.w);
  add += cool * flStreak(n / size, vec3(0.9, 0.3, 0.07), vec3(34.0, 9.0, 2.6), 1.4) * k.y;
  add += mix(col, col * FL_ORANGE, 0.4) * flcGhosts(uv, src, asp, size, optics.x, optics.y, coat) * 0.12 * k.z;
  float m = optics.w > 0.5 ? optics.w : flcSpikeCount(optics.x);
  add += mix(col, FL_COOL, 0.25) * flcSpikes(n, m, kind == 2 ? shape.z : 0.0, 0.5 * size) * spike;
  return add;
}
`;

export const FLARE_PSEUDO = /* glsl */`
// Screen-space ghosts: the bright texture, flipped across the centre, five times.
// spread sets the gap; disp splits red and blue along the line.
vec3 flcPseudo(sampler2D t, vec2 uv, float spread, float disp) {
  vec2 gv = (vec2(0.5) - uv) * spread;
  vec2 ch = normalize(gv + vec2(1e-5)) * disp * 0.01;
  vec3 s = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    vec2 o = fract(uv + gv * float(i + 1));
    float w = pow(max(1.0 - length(vec2(0.5) - o) / 0.7071068, 0.0), 8.0);
    s += vec3(texture(t, o + ch).r, texture(t, o).g, texture(t, o - ch).b) * w;
  }
  return s * 0.06;
}
`;
