// Rose window shaders: raw WebGL2, GLSL ES 3.00. The passes that every room shares.
// Metres; y is up. The window wall's inner face is z = 0; the room is z > 0.
// The camera holds still in each view: the room marches once per view and size into a G-buffer.
// A room gives its GLSL in parts; rooms/cathedral.js shows each one:
//   scene    WC, ZG, W2, WA, SNAP, mapRoom(), map(), glassEdge()
//            MIRRORS, MX, mirrorAt(), fold(): mirrors on the planes x = +-MX
//   glass    a main() that bakes the window: colour, and the frame's cover in alpha
//   surface  surface(p, n, t, alb)
//   gi       giAlbedo(p, n)
//   look     FRAME, fillAt(), polish(), scatter(), beyond()
//   air      airAt(), AIR0, AIR
//   lamp     lampSelf(p, t), and wick: wickAt(s, j) for a room with flames
// It also gives lamps, glow (their light), tap (a finger's reach) and words (their action).

import { OUTPUT } from '../shared/output.js';
export const HEAD = `#version 300 es
precision highp float;
precision highp sampler3D;
`;

const HASH = /* glsl */`
float hash1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 hash2(vec2 p) { float a = hash1(p); return vec2(a, hash1(p + a * 17.0)); }
`;

const CAMERA = /* glsl */`
uniform vec3 uCam, uR, uU, uF;
uniform vec2 uTan;
vec3 rayDir(vec2 uv) { vec2 s = (uv * 2.0 - 1.0) * uTan; return normalize(uF + s.x * uR + s.y * uU); }
`;

// The sun through the glass, at one point. Shared by the shade, haze and mote passes.
// The light map holds the glass colour times the reveal clip, and the depth to the first stone.
const SUNLIGHT = /* glsl */`
uniform sampler2D uLight;
uniform vec3 uSun;
uniform float uTexel;
// lam: metres from the glass along the ray. Returns the colour that reaches p.
// foot: a wider blur, for light that a wide ray gathers.
vec3 sunWide(vec3 p, float bias, float foot, out float lam) {
  lam = (ZG - p.z) / min(uSun.z, -1e-3);
  vec3 q = p + uSun * lam;
  vec2 uv = (q.xy - WC.xy) / (2.0 * W2) + 0.5;
  if (uSun.z > -0.02 || lam < 0.0 || uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec3(0.0);
  // The sun's disc and the glass's waves blur the patch by distance.
  float lod = log2(max((lam * 0.0065 + 0.012 + foot) / uTexel, 1.0));
  vec3 c = textureLod(uLight, uv, lod).rgb;
  float dep = textureLod(uLight, uv, 0.0).a;
  return c * smoothstep(-bias, 0.0, dep - lam);
}
vec3 sunAt(vec3 p, float bias, out float lam) { return sunWide(p, bias, 0.0, lam); }
`;

export function shadersFor(room) {
const SCENE = room.scene;

/* ---------- glass: baked once ---------- */
// rgb: linear transmission. a: the frame's cover.
const GLASS_FS = `${HEAD}
in vec2 vUv;
out vec4 o;
${HASH}
${room.glass}`;

/* ---------- the G-buffer: the room, once per size ---------- */
const GBUF_FS = `${HEAD}
in vec2 vUv;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
uniform int uZero;
uniform sampler3D uNoise;
${SCENE}
${HASH}
${CAMERA}
vec3 normalAt(vec3 p) {
  const vec2 k = vec2(1.0, -1.0);
  const float e = 0.0015;
  return normalize(k.xyy * map(p + k.xyy * e) + k.yyx * map(p + k.yyx * e) + k.yxy * map(p + k.yxy * e) + k.xxx * map(p + k.xxx * e));
}
// The lamps stay out: their bounds would darken a box on the wall.
float occlusion(vec3 p, vec3 n) {
  float o = 0.0, w = 1.0;
  for (int i = 1; i <= 5; i++) {
    float h = ${room.shadow} * float(i * i);
    o += w * clamp(h - mapRoom(p + n * h), 0.0, h) / h;
    w *= 0.62;
  }
  return clamp(1.0 - o * 0.5, 0.0, 1.0);
}
float nz(vec3 p) { return texture(uNoise, p).r; }
${room.surface}
void main() {
  vec3 rd = rayDir(vUv);
  float t = 0.05, dim = 1.0;
  vec3 eye = uCam;
  for (int m = 0; m <= MIRRORS + uZero; m++) {
    for (int i = 0; i < 180 + uZero; i++) {
      float d = map(eye + rd * t);
      if (d < 0.0003 * t + 0.0004) break;
      t += d * 0.8;
      if (t > 90.0) break;
    }
    if (m == MIRRORS || !mirrorAt(eye + rd * t)) break;
    // The ray goes on from the eye's image, so t stays the full path.
    float w = sign(rd.x) * MX;
    t = (w - eye.x) / rd.x + 0.01;
    eye.x = 2.0 * w - eye.x;
    rd.x = -rd.x;
    dim *= 0.82;
  }
  vec3 p = eye + rd * t;
  vec3 n = normalAt(p);
  // The glass: snap to its exact plane, so no march bands show.
  float tg = (ZG - eye.z) / rd.z;
  vec3 pg = eye + rd * tg;
  if (p.z < ZG + SNAP && glassEdge(pg.xy) < 0.0) {
    t = tg;
    p = pg;
    o0 = vec4(0.0, 0.0, 1.0, t);
    o1 = vec4((p.xy - WC.xy) / (2.0 * W2) + 0.5, 0.0, -1.0);
    return;
  }
  float ao = occlusion(p, n);
  vec3 alb;
  surface(p, n, t, alb);
  o0 = vec4(n, t);
  o1 = vec4(alb * dim, ao);
}`;

/* ---------- the light map: glass x clip, and the depth to the first surface ---------- */
// By moonlight the panes keep their light and lose most of their hue.
const PALER = `
uniform float uPale;
vec3 paler(vec3 c) { return mix(c, vec3(dot(c, vec3(0.3, 0.45, 0.25))), uPale); }
`;
const LIGHT_FS = `${HEAD}
in vec2 vUv;
out vec4 o;
uniform int uZero;
uniform sampler2D uGlass;
uniform vec3 uSun;
${PALER}
${SCENE}
void main() {
  vec2 q = WC.xy + (vUv * 2.0 - 1.0) * W2;
  vec3 s = uSun;
  if (glassEdge(q) > 0.01 || s.z > -0.02) { o = vec4(0.0); return; }
  vec4 g = texture(uGlass, vUv);
  // The outer reveal: 45 cm of wall past the glass cuts a slanted sun.
  vec2 off = s.xy / -s.z;
  float clear = 1.0 - smoothstep(-0.03, 0.05, glassEdge(q + off * 0.45));
  // Tracery 25 cm deep throws a wider shadow when the sun slants.
  vec2 du = off * 0.12 / (2.0 * W2);
  clear *= 1.0 - max(texture(uGlass, vUv + du).a, texture(uGlass, vUv - du).a);
  vec3 d = -s;
  vec3 p0 = vec3(q, ZG + 0.01);
  float t = 0.02;
  for (int i = 0; i < 140 + uZero; i++) {
    float dd = map(p0 + d * t);
    if (dd < 0.003) break;
    t += dd * 0.8;
    if (t > 110.0) break;
  }
  o = vec4(paler(g.rgb) * clear, t);
}`;

/* ---------- bounced light: the room for shared/probegi.ts ---------- */
const GI_SCENE = `${SCENE}
float giMap(vec3 p) { return mapRoom(p); }
${room.gi}`;
const WINDOW = /* glsl */`
// The window as a wide soft lamp.
vec3 windowAt(vec3 p, vec3 n) {
  vec3 wv = vec3(WC.xy, ZG) - p;
  float wd = length(wv);
  return uWin * WA / (wd * wd + WA) * max(dot(n, wv / wd), 0.0) * max(-wv.z / wd, 0.0);
}
`;
const GI_LIGHT = `
${SCENE}
uniform vec3 uSunC, uWin;
${SUNLIGHT}
${WINDOW}
vec3 giLight(vec3 p, vec3 n, float foot) {
  float lam;
  return sunWide(p + n * 0.05, 0.2, foot, lam) * uSunC * max(dot(n, uSun), 0.0) + windowAt(p, n);
}
`;
// The bounced light on the view, at half size. a: the depth, for the join at the edges.
const bounceFS = gi => `${HEAD}
in vec2 vUv;
out vec4 o;
uniform sampler2D uG0, uG1;
${SCENE}
${CAMERA}
${gi}
void main() {
  vec4 g0 = texture(uG0, vUv);
  bool glass = texture(uG1, vUv).a < -0.5;
  vec3 p = uCam + rayDir(vUv) * g0.a;
  fold(p);
  o = vec4(glass ? vec3(0.0) : giAt(p, g0.xyz), g0.a);
}`;

/* ---------- candle light: one sconce into one channel ---------- */
// The eye and the sconces hold still, so each sconce's light and shadow bakes once.
// The shade pass then only scales the channels.
const CANDLE_FS = `${HEAD}
in vec2 vUv;
out vec4 o;
uniform int uZero;
uniform sampler2D uG0, uG1;
uniform vec3 uFlameP;
${SCENE}
${CAMERA}
${room.lamp}
void main() {
  vec4 g0 = texture(uG0, vUv);
  o = vec4(0.0);
  if (texture(uG1, vUv).a < -0.5) return;
  vec3 p = uCam + rayDir(vUv) * g0.a, n = g0.xyz;
  fold(p);
  vec3 v = uFlameP - p;
  float d = length(v);
  vec3 l = v / d;
  if (d < 0.7 && texture(uG1, vUv).r > 0.3) {
    float self = lampSelf(p, g0.a);
    if (self >= 0.0) { o = vec4(self); return; }
  }
  // Past 24 m a candle adds nothing that shows, so it costs no march.
  float e = max(dot(n, l), 0.0) / (d * d + 0.06) * smoothstep(24.0, 15.0, d);
  if (e < 2e-4) return;
  // Three flames make a soft edge that widens with the distance from the blocker.
  // The sconces cast no shadow here: their own iron would hide the flames.
  float sh = 1.0, t = 0.04;
  vec3 q = p + n * 0.02;
  for (int i = 0; i < 48 + uZero; i++) {
    if (t > d - 0.1) break;
    float h = mapRoom(q + l * t);
    sh = min(sh, h * d / (0.16 * t));
    if (sh < 0.01) break;
    t += clamp(h, 0.03, 4.0);
  }
  o = vec4(e * smoothstep(0.0, 1.0, sh));
}`;

/* ---------- haze: shafts in the dust, half size ---------- */
const HAZE_FS = `${HEAD}
in vec2 vUv;
out vec4 o;
uniform int uZero, uSteps;
uniform sampler2D uG0;
uniform sampler3D uNoise;
uniform vec3 uSunC, uWin, uAmb, uDrift;
uniform float uDens;
uniform vec4 uStir;
uniform int uLamps;
uniform vec4 uLamp[12];     // a burning sconce: its flames, and its glow
uniform vec3 uFlame;
${SCENE}
${CAMERA}
${SUNLIGHT}
float hg(float c, float g) { float k = 1.0 + g * g - 2.0 * g * c; return (1.0 - g * g) / (12.566 * k * sqrt(k)); }
${room.air}
void main() {
  vec3 rd = rayDir(vUv);
  float tEnd = min(texelFetch(uG0, ivec2(gl_FragCoord.xy) * 2, 0).a, 60.0);
  float dt = tEnd / float(uSteps);
  // Interleaved gradient noise hides the steps.
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec3 sun = vec3(0.0), win = vec3(0.0);
  float amb = 0.0, lam;
  // A tap kicks up a puff of dust round its ray, swirling, then settling.
  float env = uStir.w / 0.5 * exp(1.0 - uStir.w / 0.5) * step(0.0, uStir.w);
  for (int i = 0; i < 64 + uZero; i++) {
    if (i >= uSteps) break;
    vec3 p = uCam + rd * ((float(i) + j) * dt);
    vec3 v = p - uCam;
    fold(p);
    float al = dot(v, uStir.xyz);
    float r2 = dot(v, v) - al * al;
    float puff = env * exp(-r2 / (0.5 + 0.012 * al * al));
    vec3 sw = cross(uStir.xyz, v) * puff * 0.08;
    // Dust: two drifting octaves.
    float n = texture(uNoise, (p + sw) * 0.055 + uDrift).r * 0.65 + texture(uNoise, (p + sw * 2.0) * 0.16 - uDrift * 1.7).r * 0.35;
    float dens = uDens * (0.3 + 1.4 * n * n) * airAt(p) * (1.0 + 2.2 * puff * n);
    sun += sunAt(p, 0.08, lam) * dens;
    vec3 wv = vec3(WC.xy, ZG) - p;
    float w2 = dot(wv, wv);
    win += dens * WA / (w2 + WA) * max(-wv.z, 0.0) * inversesqrt(w2) * hg(dot(normalize(-wv), -rd), 0.35);
    amb += dens;
  }
  vec3 c = (sun * uSunC * hg(dot(uSun, rd), 0.55) + win * uWin + amb * uAmb * 0.08) * dt;
  // Each burning sconce lights the air round it: the exact sum along the ray.
  for (int i = 0; i < 12 + uZero; i++) {
    if (i >= uLamps) break;
    vec3 v = uLamp[i].xyz - uCam;
    float b = dot(v, rd), h = sqrt(max(dot(v, v) - b * b, 0.02));
    c += uFlame * uLamp[i].w * uDens * 0.05 * (atan((tEnd - b) / h) + atan(b / h)) / h;
  }
  o = vec4(c, 1.0);
}`;

/* ---------- shade: light the G-buffer each frame ---------- */
const SHADE_FS = `${HEAD}
in vec2 vUv;
out vec4 o;
uniform sampler2D uG0, uG1, uGlass, uHaze;
uniform sampler3D uNoise;
uniform vec3 uSunC, uSky, uAmb, uWin;
uniform vec4 uInner;       // the glass's own light, and its reach from the heart
uniform vec2 uHazeTexel;
uniform sampler2D uBounce;
uniform sampler2D uCandA, uCandB, uCandC;
uniform vec4 uGlow[3];     // a glow for each sconce
uniform vec4 uLamp[12];    // the lit lamps: place, glow
uniform vec3 uFlame;
uniform int uLamps;
${SCENE}
${CAMERA}
${SUNLIGHT}
${WINDOW}
${PALER}
// The half-size bounce joins at the stone's own edges: four samples, by depth and normal.
vec3 bounceAt(vec3 n, float t) {
  vec2 size = vec2(textureSize(uBounce, 0)), q = vUv * size - 0.5, i = floor(q), f = q - i;
  vec4 s = vec4(0.0);
  for (int k = 0; k < 4; k++) {
    vec2 c = vec2(k & 1, k >> 1), uv = (i + c + 0.5) / size;
    vec4 b = texture(uBounce, uv);
    vec2 w = mix(1.0 - f, f, c);
    float near = exp(-abs(b.a - t) * 40.0 / t) * pow(max(dot(n, texture(uG0, uv).xyz), 0.0), 8.0);
    s += vec4(b.rgb, 1.0) * (w.x * w.y * near + 1e-5);
  }
  return s.rgb / s.a;
}
${room.look}
// The sky and the sun behind one point of the glass.
vec3 backlight(vec2 xy, vec3 rd, vec3 glass) {
  vec2 off = uSun.xy / max(-uSun.z, 0.05);
  float lit = (1.0 - smoothstep(-0.05, 0.12, glassEdge(xy + off * 0.45))) * step(uSun.z, -0.02);
  // Old glass scatters: panes glow most when the eye looks toward the sun.
  float lobe = exp((dot(rd, uSun) - 1.0) * 5.0);
  vec3 own = uInner.rgb * (1.0 - smoothstep(uInner.a - 0.9, uInner.a, length(xy - WC.xy)));
  return beyond(xy, rd, glass) + own + uSunC * lit * scatter(glass) * (0.1 * max(-uSun.z, 0.0) + 0.45 * lobe);
}
void main() {
  vec4 g0 = texture(uG0, vUv), g1 = texture(uG1, vUv);
  vec3 rd = rayDir(vUv);
  float t = g0.a;
  vec3 p = uCam + rd * t, n = g0.xyz, col;
  // From here on, a mirrored point stands in the room itself.
  rd.x *= fold(p);
  float lam;
  if (g1.a < -0.5) {
    vec4 g = texture(uGlass, g1.xy);
    vec3 back = backlight(p.xy, rd, g.rgb);
    // Seeds and streaks of blown glass.
    float sd = texture(uNoise, vec3(g1.xy * vec2(9.0, 30.0), 0.37)).r;
    vec3 c = paler(g.rgb) * back * mix(1.0, 0.78 + 0.44 * sd, scatter(g.rgb));
    // The frame: lit by the room and the panes round it.
    vec3 halo = paler(textureLod(uGlass, g1.xy, 4.5).rgb) * back;
    vec3 st = FRAME * (uAmb * 1.5 + halo * 0.55);
    col = mix(c, st, g.a);
  } else {
    vec3 alb = g1.rgb;
    float ao = g1.a;
    vec3 sun = sunAt(p + n * 0.03, 0.12 + t * 0.004, lam) * uSunC * max(dot(n, uSun), 0.0);
    // Fill: cool, from above.
    vec3 fill = uAmb * ao * (0.55 + 0.45 * n.y) * fillAt(p);
    vec3 win = windowAt(p, n) * mix(0.35, 1.0, ao);
    vec3 bounce = bounceAt(n, t) * ao;
    vec3 candle = vec3(0.0);
    if (uLamps > 0) {
      float e = dot(texture(uCandA, vUv), uGlow[0]) + dot(texture(uCandB, vUv), uGlow[1]) + dot(texture(uCandC, vUv), uGlow[2]);
      candle = uFlame * e * mix(0.55, 1.0, ao);
    }
    col = alb * (sun + fill + win + bounce + candle);
    // Polished tops and floors show a sheen of the window.
    vec4 pol = polish(p, n, ao);
    if (pol.x > 0.0) {
      vec3 r = reflect(rd, normalize(n + vec3(texture(uNoise, p * 0.31).r - 0.5, 0.0, texture(uNoise, p.zyx * 0.31 + 0.5).r - 0.5) * pol.z));
      float rl = (ZG - p.z) / min(r.z, -1e-3);
      vec2 rq = p.xy + r.xy * rl;
      float via = 1.0;
      if (MIRRORS > 0) {
        // The sheen can take the way over one mirror.
        float w = sign(r.x) * MX, tw = (w - p.x) / r.x;
        if (tw < rl && mirrorAt(p + r * tw)) { rq.x = 2.0 * w - rq.x; via = 0.82; }
      }
      vec2 ruv = (rq - WC.xy) / (2.0 * W2) + 0.5;
      float inWin = step(glassEdge(rq), 0.0) * step(r.z, -0.01);
      float fr = pol.w + 0.5 * pow(1.0 - max(dot(-rd, n), 0.0), 5.0);
      vec4 rg = textureLod(uGlass, ruv, pol.y);
      col += paler(rg.rgb) * backlight(rq, r, rg.rgb / max(1.0 - rg.a, 0.1)) * inWin * fr * pol.x * via * (pol.w > 0.1 ? alb * 1.8 : vec3(1.0));
      if (pol.w > 0.1 && uLamps > 0) {
        // Brushed metal scatters less, and shows each lit lamp as a soft streak.
        vec3 s = vec3(0.0);
        for (int i = 0; i < uLamps; i++) {
          vec3 d = normalize(uLamp[i].xyz - p);
          float c = dot(r, d) - 1.0;
          s += uLamp[i].w * (4.5 * exp(c * 420.0) + 0.14 * exp(c * 10.0));
        }
        col += alb * (s * pol.w * 1.8 - 0.75 * candle / uFlame) * uFlame;
      }
    }
  }
  // Air: a little veil with distance, then the shafts.
  vec2 h = uHazeTexel;
  vec3 hz = (texture(uHaze, vUv).rgb * 2.0 + texture(uHaze, vUv + h).rgb + texture(uHaze, vUv - h).rgb
    + texture(uHaze, vUv + vec2(h.x, -h.y)).rgb + texture(uHaze, vUv + vec2(-h.x, h.y)).rgb) / 6.0;
  col = col * exp(-0.004 * t) + hz;
  o = vec4(col, t);
}`;

/* ---------- motes: dust that glints only in a shaft ---------- */
const MOTE_VS = `${HEAD}
uniform float uTime, uPx, uDpr;
uniform vec4 uStir;       // xyz: the tap's ray; w: its age in seconds
uniform vec3 uSunC;
uniform sampler3D uNoise;
${SCENE}
${CAMERA}
${SUNLIGHT}
${room.air}
out vec3 vC;
out float vD;
float h1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float hg(float c, float g) { float k = 1.0 + g * g - 2.0 * g * c; return (1.0 - g * g) / (12.566 * k * sqrt(k)); }
void main() {
  float id = float(gl_VertexID);
  vec4 h = vec4(h1(id + 0.1), h1(id + 7.3), h1(id + 13.7), h1(id + 21.1));
  // Dust fills the air in front of the window; it wraps round the box.
  float w = 0.6 + h.w;
  vec3 p = h.yzx * AIR + AIR0;
  p += vec3(sin(uTime * 0.11 * w + h.z * 40.0), sin(uTime * 0.07 * w + h.y * 30.0), sin(uTime * 0.09 * w + h.w * 50.0)) * (0.25 + 0.35 * h.w);
  // A slow rise where the sun warms the air.
  p.y = AIR0.y + mod(p.y - AIR0.y + uTime * 0.02 * (0.3 + h.w), AIR.y);
  // A tap swirls the dust round its ray, then lets it settle.
  float env = uStir.w / 0.45 * exp(1.0 - uStir.w / 0.45) * step(0.0, uStir.w);
  vec3 v = p - uCam, ax = uStir.xyz;
  float al = dot(v, ax);
  vec3 pr = v - ax * al;
  float r2 = dot(pr, pr);
  float k = env * exp(-r2 / (0.6 + 0.02 * al * al));
  float an = 2.6 * k;
  pr = pr * cos(an) + cross(ax, pr) * sin(an);
  p = uCam + ax * al + pr * (1.0 + 0.4 * k);
  float lam;
  vec3 lit = sunAt(p, 0.1, lam);
  float d = length(p - uCam);
  // Each flake turns: a glint when its face meets the sun.
  float tw = pow(0.5 + 0.5 * sin(uTime * (0.8 + 2.4 * h.y) + h.w * 60.0), 8.0);
  vec3 c = lit * uSunC * hg(dot(uSun, normalize(p - uCam)), 0.6) * (0.35 + 4.0 * tw);
  float sz = clamp(0.03 * uPx / d, 1.0, 3.0) * uDpr;
  c *= 0.22 * uDpr * uDpr / max(sz * sz, 1.0) * (1.0 + 1.5 * k);
  vC = c;
  vD = d;
  vec3 cv = vec3(dot(p - uCam, uR), dot(p - uCam, uU), dot(p - uCam, uF));
  bool off = cv.z < 0.3 || dot(c, c) < 1e-9;
  gl_Position = off ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(cv.x / (cv.z * uTan.x), cv.y / (cv.z * uTan.y), 0.0, 1.0);
  gl_PointSize = off ? 0.0 : sz;
}`;
const MOTE_FS = `${HEAD}
in vec3 vC;
in float vD;
out vec4 o;
uniform sampler2D uG0;
void main() {
  if (texelFetch(uG0, ivec2(gl_FragCoord.xy), 0).a < vD) discard;
  float r = length(gl_PointCoord - 0.5) * 2.0;
  o = vec4(vC * smoothstep(1.0, 0.25, r), 1.0);
}`;

/* ---------- flames: a small upright card on each wick ---------- */
const FLAME_VS = `${HEAD}
uniform vec4 uLevel[3], uGlow[3];
uniform float uTime, uPx, uDpr, uSway;
${SCENE}
${CAMERA}
${room.wick ?? 'vec3 wickAt(int s, float j) { return vec3(0.0); }'}
out vec2 vQ;
out float vD, vK, vBend;
void main() {
  int c = gl_VertexID / 6, v = gl_VertexID % 6, s = c / 3;
  float j = float(c % 3) - 1.0;
  // The three candles catch one after the other.
  float k = smoothstep(0.0, 1.0, clamp(uLevel[s / 4][s % 4] * 1.5 - 0.25 * (j + 1.0), 0.0, 1.0));
  vec2 q = vec2(v == 1 || v == 2 || v == 4 ? 1.0 : -1.0, v == 2 || v == 4 || v == 5 ? 1.0 : 0.0);
  vec3 foot = wickAt(s, j);
  float ph = float(c) * 1.7;
  float tall = 0.1 * k * (1.0 + uSway * 0.14 * sin(uTime * 6.1 + ph * 2.3));
  vBend = uSway * (0.35 * sin(uTime * 2.3 + ph) + 0.2 * sin(uTime * 7.9 + ph * 3.1));
  float d = length(foot - uCam);
  // A far flame keeps a pixel of width and gives up brightness.
  float wide = 0.026, least = 1.1 * uDpr * d / uPx, fat = max(1.0, least / wide);
  vec3 p = foot + uR * q.x * wide * fat + vec3(0.0, q.y * tall * max(1.0, fat * 0.6), 0.0);
  vec3 cv = vec3(dot(p - uCam, uR), dot(p - uCam, uU), dot(p - uCam, uF));
  vQ = q;
  vD = d;
  vK = k * uGlow[s / 4][s % 4] / max(uLevel[s / 4][s % 4], 1e-3) / fat;
  bool off = k <= 0.0 || cv.z < 0.3;
  gl_Position = off ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(cv.x / (cv.z * uTan.x), cv.y / (cv.z * uTan.y), 0.0, 1.0);
}`;
const FLAME_FS = `${HEAD}
in vec2 vQ;
in float vD, vK, vBend;
out vec4 o;
uniform sampler2D uG0;
void main() {
  if (texelFetch(uG0, ivec2(gl_FragCoord.xy), 0).a < vD - 0.06) discard;
  float y = vQ.y;
  // A teardrop: full near the foot, drawn to a point.
  float w = 1.75 * sqrt(y + 0.02) * pow(max(1.0 - y, 0.0), 0.8);
  float r = abs(vQ.x - vBend * y * y) / max(w, 0.02);
  float body = smoothstep(1.0, 0.45, r), core = smoothstep(0.75, 0.1, r) * smoothstep(1.0, 0.5, y);
  vec3 c = vec3(3.6, 1.15, 0.16) * body + vec3(7.0, 4.4, 1.7) * core;
  // The foot burns thin and blue.
  c = mix(vec3(0.12, 0.2, 0.7) * body, c, smoothstep(0.0, 0.22, y));
  o = vec4(c * vK, 0.0);
}`;

/* ---------- grade ---------- */
const FINAL_FS = `${HEAD}
in vec2 vUv;
out vec4 o;
uniform sampler2D uHdr, uBloom;
uniform float uBloomK, uExpo, uAsp, uFrame;
${HASH}
${OUTPUT}
void main() {
  vec3 c = texture(uHdr, vUv).rgb + texture(uBloom, vUv).rgb * uBloomK;
  vec2 q = vUv - 0.5;
  q.x *= uAsp;
  c *= uExpo * (1.0 - 0.32 * dot(q, q));
  c = pow(ouAces(c), vec3(1.0 / 2.2));
  // Fine grain, and a dither against bands in the dark stone.
  c += (hash1(gl_FragCoord.xy + uFrame * 17.0) - 0.5) * 0.016;
  o = vec4(c, 1.0);
}`;

return { GLASS_FS, GBUF_FS, LIGHT_FS, GI_SCENE, GI_LIGHT, bounceFS, CANDLE_FS, HAZE_FS, SHADE_FS, MOTE_VS, MOTE_FS, FLAME_VS, FLAME_FS, FINAL_FS };
}
