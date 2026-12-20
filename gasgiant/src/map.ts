// Gas giant dive, pass 1: the map. Bands, the great storm and its wake, seen from above.
// One 1024 x 1024 RGBA16F target over the square the eye can see.
// R: height to 1.52. G: hue. B: saturation. A: storm activity.
import { COMMON } from './world.js';

export const MAP_FS = /* glsl */`#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 vUv;
out vec4 o;
uniform float uT;
uniform sampler3D uVol;
${COMMON}
vec2 h22(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453) * 2.0 - 1.0;
}
// Gradient noise, -1 to 1.
float gn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(dot(h22(i), f), dot(h22(i + vec2(1, 0)), f - vec2(1, 0)), u.x),
             mix(dot(h22(i + vec2(0, 1)), f - vec2(0, 1)), dot(h22(i + vec2(1, 1)), f - vec2(1, 1)), u.x), u.y) * 1.4;
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  mat2 m = mat2(0.8, -0.6, 0.6, 0.8) * 2.03;
  for (int i = 0; i < 5; i++) { s += a * gn(p); p = m * p; a *= 0.5; }
  return s;
}
// The east wind by latitude, km per map second: jets that change sign.
float jet(float z) { return 0.9 * sin(z / 900.0 + 0.6) + 0.5 * sin(z / 410.0 + 2.1); }
// The bands at a point that the flow has moved: zones white and high, belts brown and low.
// Filaments run east and west, five to one, and fold where a warp bends them.
vec4 bands(vec2 q) {
  vec2 w = vec2(fbm(q * vec2(0.0012, 0.005)), fbm(q * vec2(0.0012, 0.005) + 7.3));
  vec2 s = q * vec2(0.0032, 0.016) + w * vec2(1.6, 0.9);
  float fil = fbm(s);
  float fil2 = fbm(s * 2.7 + 3.1);
  float zw = q.y + 160.0 * w.x + 60.0 * fil;
  float belt = smoothstep(-0.25, 0.45, sin(zw / 260.0 + 1.0) + 0.45 * sin(zw / 97.0));
  float top = mix(0.62, 0.28, belt) + 0.2 * fil + 0.08 * fil2;
  // Belts take jade or teal by turns; filaments shift the hue along them.
  float kind = smoothstep(-0.3, 0.3, sin(zw / 520.0 + 0.3));
  // A slow drift of hue across the disc, so no two regions match.
  float drift = 0.22 * fbm(q * 0.00035 + 4.0);
  float hue = mix(0.06 + drift, mix(0.36, 0.7, kind) + drift, belt) + 0.16 * fil + 0.07 * fil2;
  float sat = clamp(mix(0.5, 0.95, belt) * (0.75 + 0.35 * fil), 0.0, 1.0);
  // White ovals ride one latitude of the belt edge.
  vec2 oc = vec2(mod(q.x, 1300.0) - 650.0, q.y + 1650.0 + 120.0 * gn(vec2(floor(q.x / 1300.0), 1.7)));
  float oval = 1.0 - smoothstep(0.55, 1.0, length(oc / vec2(160.0, 100.0)));
  top = mix(top, 0.8, oval);
  sat *= 1.0 - 0.85 * oval;
  return vec4(clamp(top, 0.0, 1.0), hue, sat, 0.08 * smoothstep(0.3, 0.8, fil2));
}
vec2 turn(vec2 v, float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, s, -s, c) * v;
}
// Small vortices roll up the edges of the feeder bands.
vec2 eddy(vec2 p, vec2 centre, float radius, float spin) {
  vec2 d = p - centre;
  return centre + turn(d, spin * exp(-dot(d, d) / (radius * radius)));
}
vec4 cyclone(vec2 e, out float cover) {
  // Limit differential rotation so the arms never wind tight.
  float time = uT - 2600.0;
  vec2 p = turn(e, time * 0.00028);
  vec4 swell = textureLod(uVol, vec3(p * 0.86, 0.31), 0.0);
  vec4 curl = textureLod(uVol, vec3(p * 3.8, 0.63), 0.0);
  vec2 warp = (swell.ag - 0.5) * 0.128 + (curl.ag - 0.5) * 0.041;
  p += warp * smoothstep(0.04, 0.42, length(p));
  float r = length(p);
  cover = 1.0 - smoothstep(0.9, 1.28, r);
  p = eddy(p, vec2(-0.38, 0.32), 0.115, -2.8);
  p = eddy(p, vec2(0.45, 0.14), 0.09, 3.1);
  p = eddy(p, vec2(0.08, 0.65), 0.15, -2.5);
  p = eddy(p, vec2(-0.27, -0.16), 0.065, 2.4);
  // Shear the same cloud field into long, torn streamers.
  float lr = log(max(length(p), 0.08));
  float twist = -3.7 * lr + 0.22 * sin(time * 0.00065 + lr * 3.0);
  vec2 flow = turn(p, twist);
  vec4 roll = textureLod(uVol, vec3(flow * 1.6, 0.21), 0.0);
  vec4 lace = textureLod(uVol, vec3(flow * 4.3 + warp, 0.77), 0.0);
  vec4 tuft = textureLod(uVol, vec3(p * 13.0, 0.33), 0.0);
  float folds = (roll.a - 0.5) + 0.48 * (lace.a - 0.5) + 0.22 * (tuft.r - 0.65);
  float phase = atan(flow.y, flow.x) * 3.0 + 1.6 * folds;
  float arm = smoothstep(-0.65, 1.12, sin(phase) + 1.4 * folds);
  float thread = 1.0 - abs(2.0 * lace.a - 1.0);
  float crest = smoothstep(0.22, 0.82, 0.55 * arm + folds + 0.26 * thread);
  // The wall towers over a closed floor of dark cloud.
  float edge = r + 0.027 * folds + 0.015 * (tuft.g - 0.5);
  float eye = 1.0 - smoothstep(0.115, 0.157, edge);
  float wall = smoothstep(0.115, 0.17, edge) * (1.0 - smoothstep(0.18, 0.29, edge));
  float collar = smoothstep(0.68, 0.96, r) * (1.0 - smoothstep(0.96, 1.24, r));
  float height = 0.34 + 0.24 * crest + 0.19 * arm + 0.38 * folds;
  height += wall * (0.68 + 0.62 * (tuft.a - 0.5));
  height = mix(height, 0.055 + 0.12 * folds, eye);
  float hue = mix(1.04, 0.61, smoothstep(0.24, 0.94, r) + 0.18 * folds);
  hue = mix(hue, 1.18, eye);
  float ice = clamp(0.64 * crest + 0.68 * wall + 0.42 * collar, 0.0, 1.0) * (1.0 - eye);
  return vec4(clamp(height, 0.0, 1.52), mix(hue, 0.04, ice * ice),
              1.0 - 0.77 * ice, 0.05 + 0.1 * (1.0 - arm) * (1.0 - smoothstep(0.5, 0.9, r)));
}
void main() {
  vec2 xz = mapPoint(vUv);
  vec2 e = (xz - ST_C) / ST_AX;
  float inS = 0.0;
  vec4 sm = vec4(0.0);
  if (dot(e, e) < 2.25) {
    sm = cyclone(e, inS);
    if (inS >= 1.0) { o = sm; return; }
  }
  // The jets split around the collar and meet in the wake.
  xz.y -= 300.0 * e.y * exp(-0.72 * dot(e, e));
  // Bands by flow map: two phases, cross-faded, so the shear never winds up.
  const float PH = 900.0;
  float jit = 0.25 * gn(xz * 0.0003);
  float f1 = fract(uT / PH + jit), f2 = fract(uT / PH + jit + 0.5);
  float u = jet(xz.y);
  vec4 b1 = bands(xz - vec2(u * f1 * PH, 0.0));
  vec4 b2 = bands(xz - vec2(u * f2 * PH, 0.0) + vec2(5100.0, 0.0));
  vec4 m = mix(b1, b2, abs(2.0 * f1 - 1.0));
  m = mix(m, sm, inS);
  // The wake: a turbulent band west of the storm, full of towers and lightning.
  vec2 wk = (xz - ST_C - vec2(-2300.0, 350.0)) / vec2(1700.0, 600.0);
  float wake = (1.0 - smoothstep(0.6, 1.1, length(wk))) * (1.0 - inS);
  float tb = fbm(xz * 0.006 + vec2(uT * 0.0009, 0.0));
  m.r = mix(m.r, clamp(0.55 + 0.45 * tb, 0.0, 1.0), wake * 0.8);
  m.a = max(m.a, wake * smoothstep(-0.1, 0.5, tb));
  o = m;
}`;
