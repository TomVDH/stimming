/* ---------- end burst lights ---------- */

/* ---------- K2: noise ---------- */
// Lifted from Night viaduct, Port.
import { SKY } from '../../../shared/sky.js';
import { type Vec } from '../types.ts';
import { camera, U } from '../main.ts';
export const K2_NOISE = /* glsl */`
float k2hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float k2noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(k2hash(i), k2hash(i + vec2(1, 0)), u.x), mix(k2hash(i + vec2(0, 1)), k2hash(i + vec2(1, 1)), u.x), u.y);
}
float k2fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { s += a * k2noise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; }
  return s;
}`;
/* ---------- end K2 ---------- */

/* ---------- K2: sky ---------- */
// Clear night sky: dark zenith, a cool low band, few faint stars.
// Port's cloud ceiling and amber dome are cut here.
export const K2_SKY = /* glsl */`
uniform vec3 uCool;
uniform vec3 uDome;
uniform vec3 uDomeC;
uniform vec4 uMoon;
// The city's light dome: a low, wide band along the horizon.
vec3 domeAt(vec3 dir) {
  float up = max(dir.y, 0.0), da = (atan(dir.x, -dir.z) - uDome.x) / uDome.y;
  return uDomeC * uDome.z * exp(-up * 14.0 - da * da);
}
// The moon: a lit disc with dark seas, a tight halo and a wide one.
vec3 moonSky(vec3 dir) {
  if (uMoon.w <= 0.0) return vec3(0.0);
  float cd = dot(dir, uMoon.xyz);
  if (cd < 0.9) return vec3(0.0);
  float ang = acos(min(cd, 1.0));
  vec3 t1 = normalize(cross(uMoon.xyz, vec3(0.0, 1.0, 0.0))), t2 = cross(t1, uMoon.xyz);
  vec2 m = vec2(dot(dir, t1), dot(dir, t2)) / 0.0105;
  float r = length(m);
  float seas = 1.0 - 0.28 * smoothstep(0.55, 0.15, length(m - vec2(-0.25, 0.2))) - 0.2 * smoothstep(0.4, 0.1, length(m - vec2(0.3, -0.25))) - 0.12 * k2noise(m * 3.0 + 7.0);
  float disc = smoothstep(1.0, 0.94, r) * (0.75 + 0.25 * sqrt(max(1.0 - r * r, 0.0))) * seas;
  vec3 c = vec3(0.98, 0.97, 1.0) * 1.05 * disc + vec3(0.55, 0.62, 0.8) * (0.025 * exp(-ang / 0.025) + 0.01 * exp(-ang / 0.22));
  return c * uMoon.w;
}
// Stars on the sky grid; q is azimuth and height.
float k2starsQ(vec2 q) {
  q *= 260.0;
  vec2 i = floor(q), f = fract(q) - 0.5;
  float h = k2hash(i);
  // About one cell in two hundred holds a star.
  float on = step(0.995, h);
  vec2 o = vec2(k2hash(i + 7.1), k2hash(i + 3.3)) - 0.5;
  return on * exp(-dot(f - o * 0.6, f - o * 0.6) * 60.0) * (0.02 + 0.05 * k2hash(i + 1.7));
}
vec3 k2sky(vec3 dir) {
  float up = max(dir.y, 0.0);
  vec3 col = vec3(0.0016, 0.0021, 0.0045) + uCool * 0.016 * exp(-up * 9.0);
  vec2 q = vec2(atan(dir.x, -dir.z), dir.y);
  col += domeAt(dir);
  float sk = smoothstep(0.03, 0.25, dir.y);
  col += vec3(0.85, 0.9, 1.0) * k2starsQ(q) * sk;
  return col + moonSky(dir) + burstGlow(dir);
}`;
/* ---------- end K2 ---------- */

/* ---------- K2: haze ---------- */
// Height haze along the view ray; burst light lifts its colour.
// Port's fog bank round the port is cut here.
export const K2_HAZE = /* glsl */`
uniform float uHaze;
uniform float uHazeH;
uniform vec2 uMist;
${SKY}
// The haze comes from shared/sky.js; the city adds a ground mist.
float k2hazeAmount(vec3 P) {
  return skHazeMist(cameraPosition, P, uHaze, uHazeH, uMist.x, uMist.y);
}
vec3 k2hazeColor(vec3 dir) { return uCool * 0.01 + burstGlow(dir) * 0.8 + domeAt(vec3(dir.x, 0.0, dir.z)) * 0.8; }
vec3 k2haze(vec3 c, vec3 P) {
  return mix(c, k2hazeColor(normalize(P - cameraPosition)), k2hazeAmount(P));
}`;
/* ---------- end K2 ---------- */

/* ---------- cloud deck ---------- */
// A broken deck of low cloud; bursts inside it light it from within.
export const CLOUD_SIGMA = 0.024;
// Coverage noise scale across and along the bay.
export const CLOUD_F = [0.0017, 0.0029];
// The same density on the CPU, in float32 steps, for lights and orbs.
export const f32 = Math.fround, fr = (x: number) => x - Math.floor(x);
export function chash(x: number, y: number) {
  x = fr(f32(x * 123.34)); y = fr(f32(y * 456.21));
  const d = f32(x * (x + 45.32) + y * (y + 45.32));
  return fr(f32((x + d) * (y + d)));
}
export function cnoise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = chash(ix, iy), b = chash(ix + 1, iy), c = chash(ix, iy + 1), d = chash(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a + (a - b + d - c) * ux) * uy;
}
export const SHEETS = [500, 420, 345, 275];

export function cloudD(x: number, z: number) {
  const C = U.uCloud.value, O = U.uCloudO.value;
  let px = (x + O.x) * CLOUD_F[0] + 3.7, py = (z + O.y) * CLOUD_F[1] + 1.9, s = 0, a = 0.5;
  for (let i = 0; i < 5; i++) { s += a * cnoise(px, py); px = px * 2.03 + 17.1; py = py * 2.03 + 9.2; a *= 0.5; }
  const t = Math.min(1, Math.max(0, (s - (1 - C.z)) / 0.16));
  return t * t * (3 - 2 * t);
}
// Light through the deck: to the ground (from above) or to the eye.
export function cloudT(P: Vec, eye: boolean) {
  const C = U.uCloud.value;
  if (C.w < 0.001 || P.y <= C.x) return 1;
  const depth = (D: number) => Math.max(Math.min(P.y, C.x + C.y * D) - (C.x + 110 * (1 - D)), 0);
  // The fade blends the veil in, as the shader does.
  const veil = (T: number) => 1 - C.w * (1 - T);
  if (!eye) { const D = cloudD(P.x, P.z); return veil(0.3 + 0.7 * Math.exp(-D * depth(D) * CLOUD_SIGMA)); }
  const o = camera.position, vy = P.y - o.y, t = (0.5 * (C.x + Math.min(P.y, C.x + C.y)) - o.y) / vy;
  const D = cloudD(o.x + (P.x - o.x) * t, o.z + (P.z - o.z) * t);
  return veil(Math.exp(-D * depth(D) * P.distanceTo(o) / vy * CLOUD_SIGMA));
}
