// S 4417 b, pass 1: the map. Bands, the great storm and its wake, seen from above.
// One 1024 x 1024 RGBA16F target over the square the eye can see.
// R: height from -0.13 to 1.52. G: hue. B: saturation. A: storm activity.
import { COMMON, JETS, SHUT } from './world.js';

// Star Chart's polar bake, with a repeating radial axis for inflow.
export const MAP_START = 2600;
const CIRCLE = (2 * Math.PI).toFixed(10);
export const FUNNEL_FS = /* glsl */`#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 vUv;
out vec4 o;
uniform sampler3D uVol;
uniform float uZ;
vec4 billows(vec3 p) {
  vec4 a = textureLod(uVol, p, 0.0);
  vec4 b = textureLod(uVol, p.yzx * 2.0 + 0.31, 0.0);
  vec4 c = textureLod(uVol, p.zxy * 4.0 + 0.57, 0.0);
  return 0.55 * a + 0.30 * b + 0.15 * c;
}
void main() {
  // Integer turns keep both seams continuous, even through the warp.
  vec3 p = vec3(vUv, uZ - 0.5);
  // One warp spans the full circumference. Each arm draws different folds.
  vec4 drift = billows(vec3(p.x + p.y, p.y, 0.31*p.z + 0.17));
  vec4 roll = billows(p * vec3(3.0, 4.0, 0.48) + (drift.agb-0.5)*0.84);
  p += (roll.aga - 0.5) * vec3(0.073, 0.031, 0.22);
  // One turn counters the log spiral without flattening the cells into ribs.
  vec3 cell = vec3(vUv.x + vUv.y, vUv.y, p.z);
  cell += (roll.gba - 0.45) * vec3(0.016, 0.019, 0.08);
  vec4 tuft = billows(cell * vec3(13.0, 5.0, 0.89) + 0.63*drift.gab);
  vec4 ice = billows(cell * vec3(23.0, 9.0, 1.6) + 0.37*tuft.abr);
  float phase = ${CIRCLE} * (3.0 * p.x + 0.09 * p.z);
  float arm = sin(phase + 2.8 * (roll.a - 0.5) + 0.6 * sin(${CIRCLE} * p.x));
  float ribs = sin(phase * 3.0 + 5.0 * roll.g + 1.8 * tuft.a);
  float bank = 0.48 + 0.29 * arm + 0.065 * ribs + 1.06 * (roll.a - 0.5) + 0.34*(drift.b-0.45);
  // Keep the cloud banks, lobes, fine cells and ribbons separate.
  o = vec4(bank, tuft.b, ice.g, 0.5 + 1.6 * (tuft.a - 0.5));
}`;

export const FUNNEL = /* glsl */`
uniform sampler3D uFunnel;
// A parcel follows a spiral as its log radius falls.
// The outer clouds take longer to cross the same radius ratio.
vec4 inflow(vec2 e, float r, float time, float turn, float height) {
  float lr = log(max(r, 0.012));
  float a = atan(e.y, e.x + 1e-7) - turn - 2.35 * lr + time * 0.00105;
  float travel = lr + 1.65 * r + time * 0.00076;
  return textureLod(uFunnel, vec3(a / ${CIRCLE}, travel / 3.5, height), 0.0);
}
`;

export const MAP_FS = /* glsl */`#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 vUv;
out vec4 o;
uniform float uT;
// 1: no white ovals.
uniform float uPlain;
${SHUT}
uniform sampler3D uVol;
${COMMON}
${JETS}
${FUNNEL}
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
  float shear = fbm(q*vec2(0.00043,0.00086));
  float zw = q.y + 370.0*w.x + 138.0*fil + 690.0*shear;
  float belt = clamp(jetBelt(zw) + 0.34*fil2 - 0.45*shear, 0.0, 1.0);
  float top = mix(0.62, 0.28, belt) + 0.2 * fil + 0.08 * fil2;
  // Belts take jade or teal by turns; filaments shift the hue along them.
  float kind = jetKind(zw);
  // A slow drift of hue across the disc, so no two regions match.
  float drift = 0.22 * fbm(q * 0.00035 + 4.0);
  float hue = mix(0.06 + drift, mix(0.36, 0.7, kind) + drift, belt) + 0.16 * fil + 0.07 * fil2;
  float sat = clamp(mix(0.5, 0.95, belt) * (0.75 + 0.35 * fil), 0.0, 1.0);
  // White ovals drift along the folds of the belt edge.
  vec2 seed = h22(vec2(floor(q.x/1300.0),1.7));
  vec2 oc = vec2(mod(q.x,1300.0)-650.0-340.0*seed.x, zw+1650.0+245.0*seed.y);
  float oval = 1.0 - smoothstep(0.3,1.0,length(oc / (vec2(150.0,98.0)+seed*vec2(73.0,42.0))));
  // Close up, the folds tear the ovals into hard scraps.
  oval *= 1.0 - uPlain;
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
  float time = uT - ${MAP_START.toFixed(1)};
  float drift = time * 0.00065;
  vec2 p = turn(e, drift);
  vec4 swell = textureLod(uVol, vec3(p * 0.86, 0.31), 0.0);
  vec4 curl = textureLod(uVol, vec3(p * 3.8, 0.63+swell.b), 0.0);
  vec4 fray = textureLod(uVol, vec3(p * 13.7, 0.54+curl.b), 0.0);
  vec2 warp = (swell.ag - 0.5) * 0.128 + (curl.ag - 0.5) * 0.041 + (fray.ba - 0.5) * 0.023;
  p += warp * smoothstep(0.04, 0.42, length(p));
  float r = length(p);
  p = eddy(p, vec2(-0.38, 0.32), 0.115, -2.8);
  p = eddy(p, vec2(0.45, 0.14), 0.09, 3.1);
  p = eddy(p, vec2(0.08, 0.65), 0.15, -2.5);
  p = eddy(p, vec2(-0.27, -0.16), 0.065, 2.4);
  // The winding banks descend into a narrow, closed throat.
  vec4 cloud = inflow(p, length(p), time, drift, 0.5);
  float arm = cloud.r;
  float folds = cloud.a - 0.5 + 1.25 * (cloud.g - 0.45);
  float crest = smoothstep(0.23, 0.89, arm + 0.48 * folds);
  // A shut eye fills with the same banks.
  float re = r / eyeOpen();
  float rise = smoothstep(0.024, 0.25, re + 0.034 * (arm - 0.5));
  // The crest follows the opening. The outer arms stay in the same winds.
  float rim = r - 0.14 * max(0.0, eyeOpen() - 1.0) * (1.0 - uArchive);
  float wall = rise * (1.0 - smoothstep(0.22, 0.52, rim));
  // The crests reach into the belts. Gaps admit the jets.
  cover = 1.0 - smoothstep(0.37, 1.30, r / stormLeft() - 0.23 * (arm - 0.5) - 0.07 * folds);
  cover *= smoothstep(0.0, 0.4, stormLeft());
  float height = mix(-0.13, 0.30 + 0.57 * arm + 0.46 * folds, rise);
  height += wall * (0.38 + 0.41 * crest);
  // Carry teal ribbons down the spiral and violet filaments outward.
  float tint = smoothstep(0.045, 0.72, re + 0.34 * (arm - 0.5) + 0.12 * folds);
  float hue = mix(0.95, 0.60, tint);
  float ice = clamp(0.70 * crest + 0.12 * wall, 0.0, 1.0) * (0.27 + 0.73 * rise);
  float radius = length(e);
  float lip = eyeLip(radius, eyeOpen());
  if (lip > 0.0) {
    // Stretch the fine folds along the inflow, not across it.
    vec2 wind = turn(e + 0.27*warp, time * 0.00105 - 2.72 * log(radius + 0.047));
    wind = eddy(wind, vec2(-0.32, 0.23), 0.085, 2.6);
    wind = eddy(wind, vec2(0.47, -0.16), 0.12, -2.1);
    float shear = fbm(wind * 5.5 + 2.7);
    wind = turn(wind, 0.48 * shear + 0.06 * folds);
    float thread = fbm(13.0 * wind + 0.73 * shear);
    float fibre = fbm(41.0 * wind + 0.52 * thread);
    float a = atan(wind.y, wind.x + 1e-7);
    float sweep = sin(2.0*a + 0.94*sin(a+0.8) + 0.55*shear);
    float ridge = 0.49 + 0.26*sweep + 0.60*thread + 0.43*fibre + 0.24*folds;
    // High ice reaches inward ahead of the lower violet lanes.
    float level = radius / eyeOpen() + 0.053*(ridge-0.5) + 0.017*shear;
    float bank = smoothstep(0.079, 0.161, level);
    float white = smoothstep(0.25, 0.94, ridge);
    height = mix(height, mix(-0.13, 0.37 + 0.96*ridge, bank), lip);
    hue = mix(hue, mix(1.12, 0.68, smoothstep(0.12, 0.26, level)), lip);
    ice = mix(ice, bank * (0.10 + 0.90*white), lip);
  }
  return vec4(clamp(height, -0.13, 1.52), mix(hue, 0.04, ice * ice),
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
  // Bend the jets along the spiral before they join its arms.
  float gone = 1.0 - stormLeft();
  float bend = (1.0 - gone) * (1.0 - smoothstep(0.3, 2.05, length(e)));
  vec2 jetPos = turn(e, bend * bend * 1.85);
  jetPos.y *= 1.0 - 0.38 * (1.0 - gone) * exp(-0.72 * dot(e, e));
  xz = ST_C + ST_AX * jetPos;
  // Follow the globe's curvature away from the eye.
  vec3 normal = vec3(xz.x, sqrt(R*R-dot(xz,xz)), xz.y)/R;
  xz.y = mix(xz.y, southKm(asin(dot(normal, AXIS))), max(gone, smoothstep(1.3,3.0,length(e))));
  // Long waves pull the jets off latitude. Wind the shear down at the eye.
  vec4 wave = textureLod(uVol,vec3(xz/vec2(8700.0,5100.0),0.35+dot(xz,vec2(0.00006,-0.00011))),0.0);
  xz.y += 1320.0*(wave.a-0.5)*max(gone, smoothstep(0.95,2.9,length(e)));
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
