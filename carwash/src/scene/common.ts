// Load order: glass/shader runs first.
import '../glass/shader.ts';
import { FLASHGUARD } from '../../../shared/flashguard.js';
import { PRECIP } from '../../../shared/precip.js';
import { SKY } from '../../../shared/sky.js';
import { CONSTS, NOISE, GLASS_GL, PLACE_GL } from '../place.ts';

// The uniforms, the ray helpers, the tunnel lights.
export const COMMON = `#version 300 es
precision highp float;
out vec4 outC;
${FLASHGUARD}
uniform vec2 uRes;
uniform float uTime, uS, uF, uHZ, uAsp, uPix, uRun, uLevel, uAirN;
// The car's own motion: pitch in radians, heave in metres.
uniform vec2 uBob;
// The camera: the eye in the car's frame, and its turn.
uniform vec3 uEye;
uniform mat3 uRot;
// The establishing shot: 1 shows the place from outside, through its own camera.
uniform float uShot, uShotF;
uniform vec3 uShotP;
uniform mat3 uShotR;
// Top brush: axis u and y, the spin angle, on.
uniform vec4 uTop;
// Wrap brushes: tunnel x of the left and right brush, the spin, on.
uniform vec4 uWrap;
// Mitters: the curtain's u, the strips' drift, on, the swing speed.
uniform vec4 uMit;
// Blower: nozzle u and y, on, the air.
uniform vec4 uBlow;
// Spray in the air near the glass: falling, rinse jets, wax mist, blown up.
uniform vec4 uSpray;
// Each station runs only while a car is near: soak, foam, rinse, wax; then spot.
uniform vec4 uOn;
uniform float uOnSpot;
uniform vec3 uPaint;
uniform float uGloss;
uniform vec3 uArchC[9];
// Spray in the air round each arch; it glows in the lamp light.
uniform float uArchM[9];
uniform vec3 uZone[5];
uniform vec3 uDye[3], uCloth[3];
uniform vec3 uSod;
// Outside lights: the sodium lamp, the canopy bulbs, the door's spill, the booth bulb.
uniform vec4 uOut;
// The pylon: red neon, blue neon, the failing letter, the bulbs. Then the bulbs' chase.
uniform vec4 uNeon;
uniform float uChase;
// The sky by the hour: its colours, the sun, the stars, the daylight.
uniform vec3 uZen, uMid, uBand, uAnti, uSunD;
uniform float uStars, uDay;
// Heat lightning: brightness, then its bearing.
uniform vec2 uFlash;
// Moths: two per arch lamp, then bugs at the sodium lamp and the canopy bulbs.
uniform vec3 uMoth[25];
// Strange: the world past the exit (snow, day, hill lights, the entrance); a figure; an extra arch.
uniform vec4 uWorld, uFig;
uniform float uExtra;
// The headlights' level.
uniform float uHead;
// Signals: the entry light, the exit light (0 red, 1 green).
uniform vec2 uSig;
// Painted words and the neon tubes, in one atlas.
uniform sampler2D tSign;
// The pass before: colour and distance of the world's deeper part.
uniform highp sampler2D tSeg;
vec4 segIn() { return texelFetch(tSeg, ivec2(gl_FragCoord.xy), 0); }
${CONSTS}
${NOISE}
${PRECIP}
${GLASS_GL}
${SKY}
${PLACE_GL}
vec2 atlasUV(vec4 r, vec2 p) { return (r.xy + clamp(vec2(p.x, 1.0 - p.y), 0.0, 1.0) * r.zw) / ATLAS; }
vec4 atlas(vec4 r, vec2 p) { return texture(tSign, atlasUV(r, p)); }
// A painted station word: twelve cells, two across.
float signAt(int cell, vec2 p) { return atlas(vec4(float(cell - (cell / 2) * 2) * 512.0, float(cell / 2) * 128.0, 512.0, 128.0), p).r; }
// A ray and a box: near and far t, and the near face's normal.
vec2 boxT(vec3 P, vec3 D, vec3 lo, vec3 hi, out vec3 n) {
  vec3 iv = 1.0 / (D + vec3(1e-7));
  vec3 a = (lo - P) * iv, b = (hi - P) * iv, tn = min(a, b), tf = max(a, b);
  float t0 = max(max(tn.x, tn.y), tn.z), t1 = min(min(tf.x, tf.y), tf.z);
  n = t0 == tn.x ? vec3(-sign(D.x), 0.0, 0.0) : t0 == tn.y ? vec3(0.0, -sign(D.y), 0.0) : vec3(0.0, 0.0, -sign(D.z));
  return vec2(t0, t1);
}
// A ray and an upright pipe at c (x, z) of radius r: the near t, or 1e9.
float pipeT(vec3 P, vec3 D, vec2 c, float r) {
  vec2 o = P.xz - c, d = D.xz;
  float a = dot(d, d), b = dot(o, d), h = b * b - a * (dot(o, o) - r * r);
  return h < 0.0 || a < 1e-9 ? 1e9 : (-b - sqrt(h)) / a;
}
// Light from a point source on a surface at P with normal n.
vec3 pointL(vec3 P, vec3 n, vec3 at, vec3 c) {
  vec3 v = at - P;
  float d2 = dot(v, v);
  return c * max(dot(n, v), 0.0) * inversesqrt(d2 + 1e-6) / (d2 + 0.05);
}
// A bright lamp seen along a ray: a hot core and a soft halo.
vec3 glint(vec3 P, vec3 D, vec3 at, vec3 col) {
  vec3 v = at - P;
  float tl = dot(v, D);
  if (tl <= 0.0) return vec3(0.0);
  float r = length(v - D * tl) / tl;
  return col * (exp(-r * r / 2e-5) + exp(-r * 40.0) * 0.03);
}
float sdBox(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }

// The mitter felt.
const vec3 MITT_FELT = vec3(0.09, 0.1, 0.13);
// The car's top, as height under the eye at u metres ahead.
float carTop(float u) {
  if (u > BN) return -9.0;
  if (u > CU) return G0.y - 0.02 - BK * (u - CU);
  if (u > HU) return G0.y + (CU - u) * GR.y / GR.z;
  return 0.19;
}

// The fill light along the tunnel, from bounce off the walls.
vec3 zoneCol(float a) {
  vec3 c = uZone[0];
  c = mix(c, uZone[1], smoothstep(1.9, 3.2, a));
  c = mix(c, uZone[2], smoothstep(6.6, 8.2, a));
  c = mix(c, uZone[0], smoothstep(10.9, 11.9, a));
  c = mix(c, uZone[3], smoothstep(13.2, 14.0, a));
  c = mix(c, uZone[4], smoothstep(15.9, 16.8, a));
  return c;
}
// The car's low beams: two wide cones ahead of the nose, cut off just under the horizon.
vec3 headL(vec3 P, vec3 n) {
  if (uHead <= 0.0) return vec3(0.0);
  vec3 c = vec3(0.0);
  for (int i = 0; i < 2; i++) {
    vec3 v = P - vec3(i == 0 ? -0.62 : 0.62, 0.72, uS + BN - 0.15);
    float d2 = dot(v, v);
    vec3 l = v * inversesqrt(d2 + 1e-6);
    if (l.z <= 0.05) continue;
    float side = exp(-pow(l.x / l.z / 0.6, 2.0));
    float top = smoothstep(0.03, -0.04, l.y / l.z);
    c += HEADC * side * top * max(dot(n, -l), 0.0) * 40.0 / (d2 + 1.0);
  }
  return c * uHead;
}
// Light falling on a tunnel point W (x across, y up, z along) with normal n.
// The walls bounce a dim fill; each arch's lamp lights a pool round itself.
vec3 lightAt(vec3 W, vec3 n) {
  vec3 L = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    vec2 sp = vec2(i < 2 ? -HW + 0.03 : HW - 0.03, (i & 1) == 0 ? 0.55 : 2.35);
    vec2 v = sp - W.xy;
    float d2 = dot(v, v);
    L += (0.15 + 0.85 * max(dot(n.xy, v) * inversesqrt(d2 + 1e-4), 0.0)) * 0.012 / (0.3 + d2);
  }
  L *= zoneCol(W.z);
  for (int k = 0; k < 9; k++) {
    float da = W.z - AK[k];
    vec3 v = vec3(-W.x * 0.35, 2.95 - W.y, -da);
    float d2 = dot(v, v);
    vec3 ac = uArchC[k];
    // The floods are paler than the lamps, so paint and cloth still read.
    vec3 flood = mix(vec3(max(ac.r, max(ac.g, ac.b))) * vec3(0.95, 0.95, 1.0), ac, 0.6);
    L += flood * (0.2 + 0.8 * max(dot(n, v) * inversesqrt(d2 + 1e-4), 0.0)) * 0.3 / (0.25 + d2 + 0.6 * d2 * d2);
  }
  // Out past either door, the night and the car's lamps take over.
  float out_ = min(smoothstep(TL - 1.0, TL + 3.0, W.z) + smoothstep(0.5, -3.0, W.z), 1.0);
  // Strange: the extra arch's dim red bulb.
  if (uExtra > 0.0) { vec3 v = vec3(-1.45, 1.72, 14.83) - W; float d2 = dot(v, v); L += vec3(0.5, 0.035, 0.015) * uExtra * (0.2 + 0.8 * max(dot(n, v) * inversesqrt(d2 + 1e-4), 0.0)) * 0.12 / (0.3 + d2); }
  return L * (1.0 - out_ * 0.9) + headL(W, n) + uZen * 0.3 * out_;
}

`;
