// Pollen film on WebGL2: yellow dust that floats on water and that the flow carries. The maths is pollen-tsl.ts's.
// Paste POLLEN in a fragment shader. It declares its uniforms: uPlA and uPlB.
// The host owns the water, the flow, the light and a field of three numbers for each place.
// The field holds how far the film moved, in x and y, and how much thicker it is. Rest is 0.
//
//   const u = pollenUniforms(values);                      // the keys of POLLEN_FX, as two vec4
//   vec3 was = texture(field, plFrom(uv, flow, size, dt)).xyz;   // the pass that moves the field
//   next = plCarry(was, flow, gather, torn, dt);           // gather: the flow's divergence, torn: splashes, 1/s
//   vec2 f = plFilm(at, field, px);                        // the view: x the cover, y the speck's own light
//   water = mix(water, plColor(f.y) * light, f.x);
// size is the field's full size, flow its speed, both in units of the scene.
import { POLLEN_COLOURS as C, POLLEN_FX } from './pollen-fx.js';
import type { PollenValues } from './pollen-fx.js';

const v3 = (c: readonly number[]) => `vec3(${c.join(', ')})`;

/** The knobs as the shader takes them. */
export function pollenUniforms(values: Partial<PollenValues> = {}) {
  const v = { ...POLLEN_FX.defaults, ...values };
  return { uPlA: [v.cover, v.patch, v.grain, v.opacity], uPlB: [v.carry, v.heal, 0, 0] } as const;
}

export const POLLEN = /* glsl */`
uniform vec4 uPlA; // cover, patch, grain, opacity
uniform vec4 uPlB; // carry, heal
float plHash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float plNoise(vec2 p) {
  vec2 i = floor(p), t = fract(p), k = t * t * (3.0 - 2.0 * t);
  return mix(mix(plHash(i), plHash(i + vec2(1.0, 0.0)), k.x), mix(plHash(i + vec2(0.0, 1.0)), plHash(i + vec2(1.0)), k.x), k.y);
}
// The place in the field that the film here came from.
vec2 plFrom(vec2 uv, vec2 flow, vec2 size, float dt) { return uv - flow * uPlB.x * dt / size; }
// One step of the field at a place.
vec3 plCarry(vec3 was, vec2 flow, float gather, float torn, float dt) {
  float thick = (1.0 + was.z) * exp(clamp(-gather * uPlB.x, -4.0, 4.0) * dt - torn * dt) - 1.0;
  return vec3(clamp(was.xy + flow * uPlB.x * dt, -1.0, 1.0), clamp(thick, -1.0, 1.2)) * exp(-uPlB.y * dt);
}
// Round specks, one to a cell; more cells hold one where the film is thick. x is the speck, y its tone.
vec2 plSpecks(vec2 p, float thick) {
  vec2 i = floor(p), o = fract(p) - 0.5 - (vec2(plHash(i + 3.1), plHash(i + 7.7)) - 0.5) * 0.45;
  float r = 0.28 + 0.2 * plHash(i + 11.3);
  return vec2((1.0 - smoothstep(r * 0.65, r, length(o))) * step(plHash(i), thick * 1.05 - 0.02), plHash(i + 19.9));
}
// The film at a place: x is its cover, y the speck's own light. px is the size of a pixel.
vec2 plFilm(vec2 at, vec3 field, float px) {
  vec2 x = at - field.xy, p = x / uPlA.y + 31.7;
  // Slow swirls draw the dust into threads.
  p += (vec2(plNoise(p * 0.8 + 4.1), plNoise(p * 0.8 + 17.3)) - 0.5) * 1.9;
  p += (vec2(plNoise(p * 1.9 + 8.6), plNoise(p * 1.9 + 23.9)) - 0.5) * 0.8;
  float n = plNoise(p) * 0.42 + plNoise(p * 2.3 + 9.2) * 0.16 + (1.0 - abs(plNoise(p * vec2(1.3, 3.1) + 2.7) * 2.0 - 1.0)) * 0.42, lo = 1.0 - uPlA.x;
  float thick = clamp(smoothstep(lo - 0.12, lo + 0.62, n) * (1.0 + field.z), 0.0, 1.0) * smoothstep(0.0, 0.08, uPlA.x);
  // Specks smaller than a pixel blend to their mean.
  // The two layers lie at an angle, so their cells draw no grid.
  vec2 a = plSpecks(mat2(0.878, 0.479, -0.479, 0.878) * x / uPlA.z, thick), b = plSpecks(mat2(0.362, 0.932, -0.932, 0.362) * x / (uPlA.z * 0.62) + 57.3, thick), s = a.x > b.x ? a : b;
  float veil = thick * 0.3, bare = smoothstep(0.35, 0.9, px / uPlA.z);
  return vec2(mix(max(s.x * (0.6 + 0.4 * s.y), veil), thick * 0.62, bare) * uPlA.w, mix(0.5, s.y, s.x * (1.0 - bare)));
}
vec3 plColor(float speck) { return mix(${v3(C.dark)}, ${v3(C.light)}, smoothstep(0.15, 0.75, speck)); }
`;
