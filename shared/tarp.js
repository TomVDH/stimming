// @ts-check
// Shared GLSL: a site tarp on a scaffold.
// White poly sheet: lamp light through it, tube shadows, grime and seams,
// and the storm wind that fills each bay.
// Paste TARP_WIND into a vertex or a fragment shader.
// Paste TARP into a fragment shader. Neither declares uniforms.
// Both compile in raw WebGL2 and in a three.js ShaderMaterial.
//
// Frame: x along the face, y up, z out of the face; the tube plane is z = 0.
// Lengths are metres. cell is vec2(bay width, lift height). r is the tube radius.
//
// Shape, with no cloth sim:
//   float w = tpWind(p, t, t, seed) * wind;          // push above zero, suction below
//   float h = tpBelly(fract(p / cell), 0.75) * clamp(w * 1.5, -0.42, 1.0) * 0.42;
// Look:
//   float grime = tpGrime(uv);
//   float thick = tpThick(uv, grime, seams, threads);
//   through += tpLamp(P, N, lampP, lampC, cell, halfW, r);   // once for each lamp
//   through *= thick * TP_TINT;
//   vec3 c = through + tpOutside(P, Nf, cam, streetP, streetC, sky, keyD, keyC, grime);
// Tarp wrap is the reference: its hero sheet, its neighbour and its huge facade.

/** The wind and a bay's belly. Safe in a vertex shader. */
export const TARP_WIND = /* glsl */`
// The wind at the wall, at strength 1: a slow swell, and long waves that run downwind.
// t times the swell; tw times the waves. A big, far sheet takes a scaled p and a slow tw.
float tpWind(vec2 p, float t, float tw, float seed) {
  float swell = 0.72 + 0.28 * sin(t * 0.41 + 0.6 + seed) * sin(t * 0.17 + 2.1) + 0.12 * sin(t * 0.9 + p.x * 0.05);
  float a = sin(p.x * 0.42 - tw * 2.3 + p.y * 0.11 + seed);
  float b = sin(p.x * 0.95 - tw * 4.6 - p.y * 0.37 + 1.7);
  float c = sin(p.x * 0.21 - tw * 1.05 + p.y * 0.6 + 4.0 + seed * 2.0);
  return swell * (0.16 + 0.3 * c + 0.22 * a + 0.1 * b);
}
// Ties hold the sheet at the tubes; it bellies between them.
// q: the place in the bay, 0 to 1. ex: 0.75 for a site tarp; less is fuller.
float tpBelly(vec2 q, float ex) { return pow(max(sin(q.x * 3.14159) * sin(q.y * 3.14159), 0.0), ex); }`;

/** The sheet's look. Fragment shaders only: it uses fwidth. */
export const TARP = /* glsl */`
// Light through white poly is a little warm.
const vec3 TP_TINT = vec3(1.0, 0.97, 0.9);
float tpHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float tpNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(tpHash(i), tpHash(i + vec2(1.0, 0.0)), f.x), mix(tpHash(i + vec2(0.0, 1.0)), tpHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
// A tube between the lamp and the sheet casts a soft bar.
// halfW: half the sheet's width, so the bars stand on the standards.
float tpTubes(vec3 P, vec3 L, vec2 cell, float halfW, float r) {
  float t = clamp(-L.z / max(P.z - L.z, 0.05), 0.0, 1.3);
  vec2 q = L.xy + (P.xy - L.xy) * t;
  // The bar blurs and fades as the sheet lifts off the tube.
  float w = 0.012 + abs(P.z) * 0.5;
  float deep = r * 2.0 / (r * 2.0 + w);
  float dx = abs(mod(q.x + halfW + cell.x * 0.5, cell.x) - cell.x * 0.5);
  float dy = abs(mod(q.y + cell.y * 0.5, cell.y) - cell.y * 0.5);
  return mix(1.0, smoothstep(r, r + w, dx) * smoothstep(r, r + w, dy), deep);
}
// The decks keep each lamp's light inside its own lift.
float tpLift(vec3 P, vec3 L, float lift) {
  float lo = floor(L.y / lift) * lift, hi = lo + lift;
  float k = smoothstep(lo - 0.3, lo - 0.03, P.y) * (1.0 - smoothstep(hi + 0.03, hi + 0.35, P.y));
  return 0.035 + 0.965 * k;
}
// Grime runs down the sheet. uv: 0 to 1 over the whole sheet.
float tpGrime(vec2 uv) { return tpNoise(vec2(uv.x * 46.0, uv.y * 5.0)) * 0.6 + tpNoise(uv * vec2(9.0, 7.0)) * 0.4; }
// How much light the sheet lets through: lapped seams, grime and the scrim cut it.
// seams: lapped seams across the sheet. threads: scrim threads across and down.
float tpThick(vec2 uv, float grime, float seams, vec2 threads) {
  float seam = smoothstep(0.012, 0.0, abs(fract(uv.x * seams + 0.25) - 0.5) - 0.006);
  vec2 g = uv * threads, fw = fwidth(g);
  // The scrim fades before its threads are thinner than a pixel.
  float scrim = max(smoothstep(0.42, 0.5, abs(fract(g.x) - 0.5)), smoothstep(0.42, 0.5, abs(fract(g.y) - 0.5))) * clamp(1.0 - max(fw.x, fw.y) * 2.2, 0.0, 1.0);
  return 1.0 - 0.3 * seam - 0.22 * grime - 0.12 * scrim;
}
// One work lamp behind the sheet. L: its place; C: its colour times its power.
vec3 tpLamp(vec3 P, vec3 N, vec3 L, vec3 C, vec2 cell, float halfW, float r) {
  vec3 d = L - P;
  float d2 = dot(d, d);
  float nl = abs(dot(N, d * inversesqrt(d2)));
  float e = (1.0 / (d2 + 0.16)) * mix(0.3, 1.0, pow(nl, 0.7));
  // A weak glow fills the lift; the hot core shows the tube bars.
  return C * (e * tpTubes(P, L, cell, halfW, r) + 0.0035 / (1.0 + d2 * 0.08)) * tpLift(P, L, cell.y);
}
// The outside of the sheet. Nf: the normal, turned to the street.
// A street lamp rakes it, so every fold reads; the sky and the key light fill it.
vec3 tpOutside(vec3 P, vec3 Nf, vec3 cam, vec3 streetP, vec3 streetC, vec3 sky, vec3 keyD, vec3 keyC, float grime) {
  vec3 sd = normalize(streetP - P);
  float rake = max(dot(Nf, sd), 0.0);
  float spec = pow(max(dot(Nf, normalize(sd + normalize(cam - P))), 0.0), 48.0);
  // A low sun or moon shows each fold.
  vec3 key = keyC * max(dot(Nf, keyD), 0.0);
  return (streetC * (rake * rake * 1.5 + spec * 0.9) + sky * (0.55 + 0.45 * Nf.y) + key) * (0.78 - 0.2 * grime);
}`;
