// Ant farm shaders. Three programs: the scene, the sprites, the final pass.
// World units: the slab is 320 x 200, y points down. uView maps world to pixels: px = xy + world * z.
import { OUTPUT } from '../shared/output.js';

const HEAD = `#version 300 es
precision highp float;
`;
const WORLD = `
const float W = 320.0, H = 200.0, SURF = 34.0, GATE = 150.0;
float hash12(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 hash22(vec2 p) { vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), f.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), f.x), f.y);
}
// Worley: x is the nearest distance, y the second, z the cell's hash.
vec3 worley(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float d1 = 9.0, d2 = 9.0, id = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y), o = hash22(i + g);
    float d = length(g + o - f);
    if (d < d1) { d2 = d1; d1 = d; id = hash12(i + g + 17.0); } else if (d < d2) d2 = d;
  }
  return vec3(d1, d2, id);
}
// The sand line; farm.js surfY gives the same.
float surfY(float x, float mound) {
  float dx = (x - GATE) / 30.0, dg = (x - GATE) / 6.0;
  float m = mound * exp(-dx * dx) * (1.0 - 0.55 * exp(-dg * dg));
  return SURF + 1.1 * sin(x * 0.071) + 0.7 * sin(x * 0.193 + 1.3) - m;
}
// Light at a depth: the lamp above, dimmer down in the sand.
uniform vec3 uSun, uSky;
vec3 lightAt(vec2 w) {
  float d = max(0.0, w.y - SURF);
  float pool = 0.82 + 0.18 * exp(-pow((w.x - 160.0) / 150.0, 2.0));
  return uSun * (0.5 + 0.5 * exp(-d / 75.0)) * pool + uSky;
}
`;

/* ---------- the scene: room, frame, sand, tunnels, chambers ---------- */
export const SCENE_FS = `${HEAD}
uniform sampler2D uGrid;
uniform vec2 uRes;
uniform vec3 uView;
uniform float uT, uMound, uNight;
uniform vec4 uCh[12];
uniform vec4 uChK[12];
uniform int uNch;
uniform vec4 uBeat[6];
out vec4 o;
${WORLD}
float sdBox(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
float rawOpen(vec2 w) { return texture(uGrid, w / vec2(W, H)).r; }
// The tunnel edge: the grid with a little noise, so walls crumble.
float openAt(vec2 w) {
  float g = rawOpen(w);
  return smoothstep(0.40, 0.60, g + (vnoise(w * 0.9) - 0.5) * 0.32 + (vnoise(w * 3.1) - 0.5) * 0.1);
}

vec3 sandBase(vec2 w) {
  float strata = vnoise(vec2(w.x * 0.013, w.y * 0.085)) + 0.55 * vnoise(vec2(w.x * 0.035, w.y * 0.23));
  vec3 s = mix(vec3(0.44, 0.27, 0.11), vec3(0.60, 0.40, 0.19), smoothstep(0.35, 1.15, strata));
  s = mix(s, vec3(0.36, 0.21, 0.085), smoothstep(1.0, 1.45, strata) * 0.7);
  // Grains: a round grain in each small cell, lit from the top left.
  vec2 gp = w * 2.4, gi = floor(gp), gf = fract(gp);
  float h = hash12(gi);
  vec2 gc = hash22(gi + 3.1) * 0.5 + 0.25;
  float r = length(gf - gc), grain = 1.0 - smoothstep(0.22, 0.5, r);
  float lit = clamp(0.5 + (gc.y - gf.y) * 1.4 + (gc.x - gf.x) * 0.5, 0.0, 1.0);
  s *= 0.8 + 0.32 * h * grain + 0.16 * (lit - 0.5) * grain;
  if (h > 0.975) s = mix(s, vec3(0.05, 0.035, 0.03), grain * 0.85);
  else if (h < 0.02) s = mix(s, vec3(0.9, 0.84, 0.72), grain * 0.7);
  else if (h > 0.955) s = mix(s, vec3(0.55, 0.16, 0.06), grain * 0.5);
  return s;
}

// The room round the farm: a dark wall, a desk under it, the lamp's pool.
vec3 room(vec2 w, vec2 c) {
  float desk = H + 9.0;
  float lamp = exp(-pow((w.x - 160.0) / 260.0, 2.0) - pow((w.y + 60.0) / 260.0, 2.0));
  vec3 col = vec3(0.012, 0.010, 0.009) + uSun * 0.05 * lamp;
  if (w.y > desk) {
    float k = (w.y - desk);
    col = vec3(0.05, 0.03, 0.018) * (0.6 + 0.4 * exp(-k / 30.0)) * (0.3 + 1.2 * lamp) * (uSun.r * 0.8 + 0.2);
    col *= 0.85 + 0.15 * vnoise(vec2(w.x * 0.04, w.y * 0.8));
    // The frame's foot shades the desk.
    float sh = sdBox(vec2(w.x - c.x, (w.y - desk) * 3.0), vec2(c.x + 6.0, 6.0));
    col *= 0.35 + 0.65 * smoothstep(0.0, 26.0, sh);
    col += vec3(0.03, 0.02, 0.012) * exp(-k * 0.6) * (uSun.r + 0.1);
  } else {
    float sh = sdBox(w - c - vec2(4.0, 7.0), c + 7.0);
    col *= 0.25 + 0.75 * smoothstep(0.0, 22.0, sh);
  }
  return col;
}

// The frame: walnut, rounded, lit from above.
vec3 wood(vec2 w, vec2 c, float dOut) {
  vec2 p = w - c;
  bool side = abs(p.x) - c.x > abs(p.y) - c.y;
  vec2 gq = side ? vec2(w.y, w.x) : w;
  float grain = vnoise(vec2(gq.x * 0.03, gq.y * 1.6 + vnoise(gq * 0.05) * 4.0));
  vec3 col = mix(vec3(0.11, 0.045, 0.018), vec3(0.21, 0.09, 0.035), grain);
  col *= 0.85 + 0.3 * vnoise(vec2(gq.x * 0.2, gq.y * 5.0));
  // A rounded bar: the height profile across it gives the normal.
  float t = clamp(-dOut / 8.0, 0.0, 1.0);
  float e = 0.01;
  vec2 g = normalize(vec2(sdBox(p + vec2(e, 0), c + 7.0) - sdBox(p - vec2(e, 0), c + 7.0), sdBox(p + vec2(0, e), c + 7.0) - sdBox(p - vec2(0, e), c + 7.0)) + 1e-5);
  float slope = cos(t * 3.14159) * 1.4;
  vec3 n = normalize(vec3(g * slope, 1.0));
  vec3 L = normalize(vec3(-0.15, -0.75, 0.65));
  float dif = max(dot(n, L), 0.0);
  float spec = pow(max(dot(reflect(-L, n), vec3(0, 0, 1)), 0.0), 24.0);
  return col * (uSun * (0.25 + 0.95 * dif) + uSky * 2.0) + uSun * spec * 0.08;
}

vec3 fungus(vec2 w, float top, vec4 K, float wk) {
  vec3 cell = worley(w * 0.8 + vec2(0.0, uT * 0.002));
  float walls = smoothstep(0.02, 0.32, cell.y - cell.x);
  vec3 col = mix(vec3(0.16, 0.155, 0.13), vec3(0.58, 0.56, 0.49), walls);
  col *= 0.85 + 0.25 * cell.z;
  // Fine white threads on the cells.
  col += vec3(0.15) * step(0.93, hash12(floor(w * 3.0))) * walls;
  // Fresh leaf on top in green; older leaf deeper turns orange-brown.
  float depth = w.y - top;
  float fresh = smoothstep(4.0, 0.5, depth) * step(0.72 - 0.4 * K.z, cell.z) * (1.0 - walls * 0.4);
  col = mix(col, vec3(0.08, 0.26, 0.03) * (0.8 + 0.5 * cell.z), fresh * (0.3 + 0.7 * K.z));
  float old = smoothstep(5.0, 12.0, depth) * step(0.86, cell.z);
  col = mix(col, vec3(0.32, 0.15, 0.05), old * 0.7);
  // Shade: the top catches light, the deep mass goes dark.
  col *= 1.0 - 0.45 * smoothstep(0.0, 14.0, depth);
  col *= 0.75 + 0.35 * smoothstep(1.6, 0.0, depth);
  return col;
}
vec3 heap(vec2 w, float top, int kind) {
  vec3 cell = worley(w * (kind == 1 ? 0.75 : 1.1));
  float edge = smoothstep(0.02, 0.18, cell.y - cell.x);
  vec3 col;
  if (kind == 1) col = mix(vec3(0.05, 0.16, 0.02), vec3(0.20, 0.42, 0.06), cell.z) * (0.45 + 0.55 * edge);
  else col = mix(vec3(0.07, 0.05, 0.035), vec3(0.22, 0.17, 0.12), cell.z) * (0.5 + 0.5 * edge) + vec3(0.18) * step(0.96, hash12(floor(w * 2.5)));
  col *= 1.0 - 0.4 * smoothstep(0.0, 10.0, w.y - top);
  return col;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 w = (px - uView.xy) / uView.z;
  float pxu = 1.0 / uView.z;
  vec2 c = vec2(W, H) * 0.5;
  float dIn = sdBox(w - c, c);
  float dOut = sdBox(w - c, c + 7.0) - 0.0;
  vec3 col;
  vec3 emit = vec3(0.0);
  if (dOut > 0.0) col = room(w, c);
  else if (dIn > 0.0) {
    col = wood(w, c, dOut);
    // A dark groove where the glass sits.
    col *= 0.35 + 0.65 * smoothstep(0.0, 1.2, dIn);
  } else {
    vec3 L = lightAt(w);
    float ys = surfY(w.x, uMound);
    float op = openAt(w);
    float air = smoothstep(-pxu, pxu, ys - w.y);
    // The arena above the sand: the back glass and dim room light.
    vec3 back = mix(vec3(0.06, 0.05, 0.045), vec3(0.02, 0.018, 0.016), smoothstep(0.0, SURF, w.y)) * (uSun * 0.9 + uSky * 4.0);
    // Sand: the spoil mound is paler and coarse.
    vec3 s = sandBase(w);
    float ys0 = surfY(w.x, 0.0);
    float spoil = smoothstep(ys0 + 0.5, ys0 - 0.5, w.y) * step(0.01, uMound);
    vec3 pel = sandBase(w * 0.55 + 11.0) * vec3(1.12, 1.08, 1.0);
    s = mix(s, pel, spoil);
    float fresh = texture(uGrid, w / vec2(W, H)).g;
    s = mix(s, s * vec3(0.66, 0.6, 0.56), fresh * 0.8);
    // Tunnel walls: floors catch light, ceilings sit in shade.
    float above = openAt(w + vec2(0.0, -1.7)), below = openAt(w + vec2(0.0, 1.7));
    float ao = 0.25 * (openAt(w + vec2(2.6, 2.6)) + openAt(w + vec2(-2.6, 2.6)) + openAt(w + vec2(2.6, -2.6)) + openAt(w + vec2(-2.6, -2.6)));
    s *= 1.0 + 0.45 * above * (1.0 - op) - 0.35 * below * (1.0 - op) - 0.25 * ao;
    // The top of the sand catches the lamp.
    s *= 1.0 + 0.5 * smoothstep(1.2, 0.0, w.y - ys);
    vec3 sand = s * L;
    // The tunnel: the gap shows deeper sand behind, in shade.
    vec3 gap = sandBase(w * 0.5 + 37.0) * 0.2;
    float ceil = 1.0 - openAt(w + vec2(0.0, -2.4));
    float flo = 1.0 - openAt(w + vec2(0.0, 2.2));
    gap *= 1.0 - 0.6 * ceil;
    gap += sandBase(w) * 0.1 * flo;
    vec3 tun = gap * L;
    // Chambers fill their floors: fungus, leaf heaps, waste.
    for (int i = 0; i < 12; i++) {
      if (i >= uNch) break;
      vec4 C = uCh[i], K = uChK[i];
      vec2 q = (w - C.xy) / C.zw;
      if (dot(q, q) > 1.9) continue;
      int kind = int(K.x + 0.5);
      float u = clamp(q.x, -1.0, 1.0);
      if (kind == 2) {
        float topq = 1.0 - 2.0 * K.y + 0.16 * (vnoise(vec2(w.x * 0.28, 3.0)) - 0.5) + 0.12 * sin(w.x * 0.55) * 0.5 + 0.35 * u * u;
        float top = C.y + C.w * topq;
        float m = smoothstep(-pxu, pxu, w.y - top);
        vec3 f = fungus(w, top, K, 1.0);
        tun = mix(tun, f * L * 1.15, m * op);
        // At night the garden glows: brightest at its top.
        float gl = m * op * (0.55 + 0.45 * smoothstep(8.0, 0.0, w.y - top)) * (0.75 + 0.25 * sin(uT * 0.7 + w.x * 0.1));
        emit += vec3(0.30, 0.62, 0.38) * gl * (0.04 + 0.9 * uNight) * 0.5;
        // A soft halo above the mass.
        emit += vec3(0.25, 0.55, 0.32) * op * (1.0 - m) * exp(-max(0.0, top - w.y) / 4.0) * uNight * 0.2;
      } else if (kind == 1 || kind == 5) {
        float hgt = (kind == 1 ? 1.75 : 1.55) * K.y * pow(max(0.0, 1.0 - u * u), 0.7);
        float top = C.y + C.w * (1.0 - hgt) + 0.6 * (vnoise(vec2(w.x * 0.6, 1.0)) - 0.5);
        float m = smoothstep(-pxu, pxu, w.y - top) * step(0.02, K.y);
        tun = mix(tun, heap(w, top, kind) * L * 1.2, m * op);
      } else {
        // Nursery, queen and nook: a thin fungus bed on the floor.
        float top = C.y + C.w * (0.72 + 0.06 * vnoise(vec2(w.x * 0.4, 2.0))) * (kind == 6 ? 1.2 : 1.0);
        float m = smoothstep(-pxu, pxu, w.y - top);
        tun = mix(tun, fungus(w, top, vec4(0.0), 0.0) * L * 0.9, m * op);
        emit += vec3(0.30, 0.62, 0.38) * m * op * uNight * 0.12;
      }
      // A called chamber: a warm light round its wall.
      float rim = smoothstep(0.55, 1.0, length(q)) * smoothstep(1.35, 1.0, length(q));
      emit += vec3(1.0, 0.55, 0.18) * K.w * (rim * 0.35 + 0.05) * op * (0.85 + 0.15 * sin(uT * 4.0));
    }
    col = mix(mix(sand, tun, op), back, air);
    // Milestone beats: a ring of light runs out through the sand.
    for (int i = 0; i < 6; i++) {
      vec4 b = uBeat[i];
      if (b.w <= 0.0) continue;
      float d = length(w - b.xy), a = b.z;
      float ring = exp(-pow(d - a * 30.0, 2.0) / 14.0) * exp(-a * 1.3);
      float core = exp(-d * d / 160.0) * exp(-a * 0.9);
      emit += vec3(1.0, 0.82, 0.5) * b.w * (ring * 0.35 + core * 0.9) * mix(0.7, 1.0, op);
    }
  }
  o = vec4(col + emit, 1.0);
}`;

/* ---------- sprites: ants, the queen, brood, leaves ---------- */
// Per instance: a = x, y, angle, size. b = kind, phase, carry, seed. c = extra, alpha, glow, tint.
export const SPRITE_VS = `${HEAD}
layout(location = 0) in vec4 aA;
layout(location = 1) in vec4 aB;
layout(location = 2) in vec4 aC;
uniform vec2 uRes;
uniform vec3 uView;
out vec2 vL;
out vec4 vB;
out vec4 vC;
out float vPx;
out vec3 vLight;
${WORLD}
const vec2 Q[4] = vec2[](vec2(-1, -1), vec2(1, -1), vec2(-1, 1), vec2(1, 1));
void main() {
  vec2 q = Q[gl_VertexID];
  int kind = int(aB.x + 0.5);
  vec2 ext = kind == 2 ? vec2(4.6, 3.2) : kind == 1 ? vec2(3.6, 3.6) : kind == 5 ? vec2(3.2, 1.6) : vec2(1.6);
  vec2 f = vec2(cos(aA.z), sin(aA.z)), up = vec2(f.y, -f.x);
  // Ants keep their legs to the floor.
  if ((kind == 1 || kind == 2) && f.x < -0.05) up = -up;
  vec2 L = q * ext;
  if (kind == 1) L.y += 1.4;
  vec2 wp = aA.xy + (f * L.x + up * L.y) * aA.w;
  vL = L;
  vB = aB; vC = aC;
  vPx = 1.0 / (uView.z * aA.w);
  vLight = lightAt(aA.xy);
  vec2 px = uView.xy + wp * uView.z;
  gl_Position = vec4(px.x / uRes.x * 2.0 - 1.0, 1.0 - px.y / uRes.y * 2.0, 0.0, 1.0);
}`;

export const SPRITE_FS = `${HEAD}
in vec2 vL;
in vec4 vB;
in vec4 vC;
in float vPx;
in vec3 vLight;
uniform float uT, uNight;
out vec4 o;
float h11(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float sdSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
float sdEll(vec2 p, vec2 c, vec2 r) { vec2 d = (p - c) / r; return (length(d) - 1.0) * min(r.x, r.y); }
// Coverage of a shape with distance d; px is one pixel in local units.
float cov(float d, float px) { return clamp(0.5 - d / px, 0.0, 1.0); }
// A thin line keeps half a pixel of width and fades instead.
float lineCov(float d, float th, float px) { float w = max(th, px * 0.5); return clamp((w - d) / px + 0.5, 0.0, 1.0) * min(1.0, th / (px * 0.5)); }

vec4 acc;
void lay(vec3 c, float a) { acc.rgb = mix(acc.rgb, c, a); acc.a = max(acc.a, a); }
// A round part, shaded as a ball lit from above and in front.
vec3 ball(vec2 p, vec2 c, vec2 r, vec3 base, float gloss) {
  vec2 d = (p - c) / r;
  float z = sqrt(max(0.0, 1.0 - dot(d, d)));
  vec3 n = normalize(vec3(d.x * 0.8, d.y, z + 0.1));
  vec3 Ld = normalize(vec3(-0.2, 0.8, 0.6));
  float dif = max(dot(n, Ld), 0.0);
  float sp = pow(max(dot(reflect(-Ld, n), vec3(0, 0, 1)), 0.0), 18.0);
  return base * (0.3 + 0.9 * dif) + vec3(1.0, 0.9, 0.8) * sp * gloss;
}

// A leafcutter seen from the side, facing +x, legs down. s: the body's size class.
void ant(vec2 p, float phase, float size, float seed, float work, bool queen) {
  float px = vPx;
  vec3 base = size < 0.85 ? vec3(0.36, 0.13, 0.045) : size > 1.2 ? vec3(0.22, 0.055, 0.018) : vec3(0.29, 0.085, 0.028);
  base *= 0.9 + 0.2 * seed;
  float headK = clamp(0.8 + (size - 1.0) * 0.9, 0.75, 1.45);
  // Legs: three pairs. Far legs draw first and darker.
  for (int side = 0; side < 2; side++) {
    float sd = float(side);
    vec3 lc = base * (side == 0 ? 0.45 : 0.9);
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      vec2 hip = vec2(0.42 - fi * 0.22, 0.32);
      float ph = phase + fi * 2.094 + sd * 3.1416;
      float swing = queen ? 0.0 : sin(ph) * 0.42;
      float lift = queen ? 0.0 : max(0.0, cos(ph)) * 0.22;
      vec2 foot = vec2(hip.x + (fi - 1.0) * 0.75 + swing + (side == 0 ? 0.12 : 0.0), -0.62 + lift);
      if (queen) foot.x = hip.x + (fi - 1.0) * 1.1;
      vec2 knee = mix(hip, foot, 0.45) + vec2((fi - 1.0) * 0.18, 0.42);
      float d = min(sdSeg(p, hip, knee) - 0.02, sdSeg(p, knee, foot));
      lay(lc, lineCov(d, 0.075, px));
    }
  }
  // Gaster, petiole, thorax, head.
  vec2 gc = queen ? vec2(-1.9, 0.55) : vec2(-1.05, 0.42);
  vec2 gr = queen ? vec2(1.55, 0.95) : vec2(0.72, 0.52);
  lay(ball(p, gc, gr, base * 0.95, 0.6), cov(sdEll(p, gc, gr), px));
  lay(ball(p, vec2(-0.28, 0.38), vec2(0.2, 0.17), base, 0.2), cov(sdEll(p, vec2(-0.28, 0.38), vec2(0.2, 0.17)), px));
  vec2 tc = vec2(0.18, 0.46);
  lay(ball(p, tc, vec2(0.48, 0.26), base * 1.05, 0.3), cov(sdEll(p, tc, vec2(0.48, 0.26)), px));
  // Spines on the thorax: the leafcutter's mark.
  float sp = min(sdSeg(p, vec2(0.0, 0.62), vec2(-0.12, 0.88)), sdSeg(p, vec2(0.34, 0.64), vec2(0.3, 0.9)));
  lay(base * 0.8, lineCov(sp, 0.05, px));
  vec2 hc = vec2(0.92 + (headK - 1.0) * 0.3, 0.42 + work * 0.08);
  vec2 hr = vec2(0.42, 0.37) * headK;
  lay(ball(p, hc, hr, base * 1.08, 0.35), cov(sdEll(p, hc, hr), px));
  // Mandibles, and two elbowed antennae that feel ahead.
  float md = sdSeg(p, hc + vec2(hr.x * 0.8, -hr.y * 0.4), hc + vec2(hr.x * 1.25, -hr.y * 0.55 + work * 0.08));
  lay(base * 0.6, lineCov(md, 0.07, px));
  for (int k = 0; k < 2; k++) {
    float fk = float(k);
    float wig = queen ? 0.0 : sin(uT * 7.0 + seed * 20.0 + fk * 2.0) * 0.12;
    vec2 a0 = hc + vec2(0.15, hr.y * 0.6), a1 = a0 + vec2(0.1 + fk * 0.12, 0.65 * headK), a2 = a1 + vec2(0.55 + wig, -0.35 + wig);
    lay(base * (0.55 + fk * 0.35), lineCov(min(sdSeg(p, a0, a1), sdSeg(p, a1, a2)), 0.045, px));
  }
}

// A leaf piece held up like a sail: a jagged half disc.
void piece(vec2 p, vec2 c, float r, float tilt, float seed) {
  float cs = cos(tilt), sn = sin(tilt);
  vec2 q = mat2(cs, sn, -sn, cs) * (p - c);
  float a = atan(q.y, q.x);
  float jag = 1.0 + 0.12 * sin(a * 5.0 + seed * 30.0) + 0.06 * sin(a * 11.0 + seed * 9.0);
  float d = max(length(q) - r * jag, -q.y - r * 0.15);
  vec3 g = mix(vec3(0.07, 0.25, 0.025), vec3(0.18, 0.40, 0.04), seed);
  // Light through the leaf from above.
  g *= 0.85 + 0.35 * smoothstep(-r * 0.2, r, q.y);
  float vein = lineCov(abs(q.x + q.y * 0.15), 0.04, vPx);
  g = mix(g, g * 1.6 + 0.03, vein * 0.6);
  lay(g, cov(d, vPx));
  lay(g * 0.5, cov(abs(d + 0.06) - 0.03, vPx) * 0.6);
}

void main() {
  int kind = int(vB.x + 0.5);
  vec2 p = vL;
  acc = vec4(0.0);
  float seed = vB.w;
  vec3 glow = vec3(0.0);
  if (kind == 1 || kind == 2) {
    bool queen = kind == 2;
    int carry = int(vB.z + 0.5);
    float size = vC.w;
    ant(p, vB.y, size, seed, vC.x, queen);
    vec2 m = vec2(1.55, 0.3);
    if (carry == 1) {
      // The piece rides high above the head on a short stalk.
      lay(vec3(0.05, 0.12, 0.02), lineCov(sdSeg(p, m, vec2(1.2, 1.4)), 0.06, vPx));
      piece(p, vec2(0.9, 1.75), 1.35, -0.25 + 0.08 * sin(vB.y * 0.5), seed);
    }
    else if (carry == 2) lay(ball(p, m + vec2(0.2, 0.1), vec2(0.45), vec3(0.62, 0.62, 0.54), 0.3), cov(sdEll(p, m + vec2(0.2, 0.1), vec2(0.45)), vPx));
    else if (carry == 3) lay(ball(p, m + vec2(0.2, 0.1), vec2(0.38, 0.27), vec3(0.85, 0.82, 0.70), 0.8), cov(sdEll(p, m + vec2(0.2, 0.1), vec2(0.38, 0.27)), vPx));
    else if (carry == 4) lay(ball(p, m + vec2(0.2, 0.15), vec2(0.5, 0.42), vec3(0.16, 0.12, 0.09), 0.1), cov(sdEll(p, m + vec2(0.2, 0.15), vec2(0.5, 0.42)) + 0.05 * sin(atan(p.y - m.y, p.x - m.x) * 7.0), vPx));
    else if (carry == 5) lay(ball(p, m + vec2(0.2, 0.1), vec2(0.46, 0.4), vec3(0.55, 0.37, 0.17), 0.05), cov(sdEll(p, m + vec2(0.2, 0.1), vec2(0.46, 0.4)), vPx));
    else if (carry == 6) lay(ball(p, m + vec2(0.25, 0.2), vec2(0.55, 0.36), vec3(0.78, 0.72, 0.58), 0.5), cov(sdEll(p, m + vec2(0.25, 0.2), vec2(0.55, 0.36)), vPx));
  } else if (kind == 3) {
    // A larva: a fat curled grub with fine segments.
    float r = length(p), a = atan(p.y, p.x);
    float th = 0.42 * (0.7 + 0.3 * smoothstep(-2.5, 1.0, a));
    float d = abs(r - 0.62) - th;
    d = max(d, -(a + 2.6 + seed));
    vec3 c = vec3(0.80, 0.74, 0.60) * (0.75 + 0.35 * smoothstep(-th, th, 0.62 - r));
    c *= 0.9 + 0.1 * sin(a * 9.0);
    lay(c, cov(d, vPx));
    lay(vec3(0.5, 0.3, 0.15), cov(length(p - vec2(0.6, 0.15) * mat2(cos(-0.3), sin(-0.3), -sin(-0.3), cos(-0.3))) - 0.17, vPx));
  } else if (kind == 4) {
    lay(ball(p, vec2(0.0), vec2(0.42, 0.29), vec3(0.88, 0.85, 0.74), 0.9), cov(sdEll(p, vec2(0.0), vec2(0.42, 0.29)), vPx));
  } else if (kind == 5) {
    // A whole leaf: a lens with a midrib. extra squashes it as it tumbles; cut eats it from the tip.
    float sq = max(0.15, vC.x);
    vec2 q = vec2(p.x, p.y / sq);
    float half = 0.95 * (1.0 - pow(q.x / 2.9, 2.0));
    float d = abs(q.y) - half;
    d = max(d, abs(q.x) - 2.9);
    float bite = vC.z;
    float eat = 2.9 - bite * 5.8 + 0.35 * sin(q.y * 9.0 + seed * 20.0);
    d = max(d, q.x - eat);
    vec3 g = mix(vec3(0.06, 0.22, 0.02), vec3(0.24, 0.42, 0.05), seed) * (0.8 + 0.35 * sq);
    float rib = lineCov(abs(q.y), 0.05, vPx);
    float veins = lineCov(abs(fract((q.x - abs(q.y) * 0.9) * 1.3) - 0.5) / 1.3, 0.03, vPx) * step(0.08, abs(q.y));
    g = mix(g, g * 1.5 + 0.02, max(rib, veins * 0.5));
    lay(g, cov(d * sq, vPx));
    lay(g * 0.6, lineCov(sdSeg(p, vec2(-3.2, 0.0), vec2(-2.7, 0.0)), 0.08, vPx));
  } else if (kind == 6) {
    piece(p, vec2(0.0, -0.3), 1.0, seed * 6.0, seed);
  } else if (kind == 7) {
    lay(ball(p, vec2(0.0), vec2(0.5), vec3(0.62, 0.62, 0.54), 0.3), cov(sdEll(p, vec2(0.0), vec2(0.5)), vPx));
  } else if (kind == 8) {
    // A marked tunnel: a warm dot of light that waits for the diggers.
    float d = length(p);
    glow = vec3(1.0, 0.62, 0.25) * (exp(-d * d * 3.0) * 0.9) * (0.75 + 0.25 * sin(uT * 3.0 + seed * 12.0));
  }
  vec3 col = acc.rgb * vLight * 1.25;
  float a = acc.a * vC.y;
  o = vec4(col * a + glow * vC.y, a);
}`;

/* ---------- final: bloom, the glass, the film curve ---------- */
export const FINAL_FS = `${HEAD}
uniform sampler2D uHdr, uBloom;
uniform vec2 uRes;
uniform vec3 uView;
uniform float uBloomK, uExpo, uFrame, uLamp;
out vec4 o;
${OUTPUT}
const float W = 320.0, H = 200.0;
float hash12(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 c = texture(uHdr, uv).rgb + texture(uBloom, uv).rgb * uBloomK;
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 w = (px - uView.xy) / uView.z;
  if (w.x > 0.0 && w.x < W && w.y > 0.0 && w.y < H) {
    // The glass: a soft diagonal sheen, the lamp's glint, a little dust.
    float d = (w.x + w.y * 0.55) / W;
    float sheen = exp(-pow((d - 0.32) / 0.05, 2.0)) * 0.6 + exp(-pow((d - 0.40) / 0.015, 2.0)) * 0.5;
    float glint = exp(-pow((w.x - 160.0) / 70.0, 2.0) - pow((w.y - 6.0) / 5.0, 2.0));
    float dust = step(0.9985, hash12(floor(w * 1.7))) * 0.6;
    c += vec3(0.9, 0.88, 0.82) * (sheen * 0.022 + glint * 0.05 + dust * 0.02) * uLamp;
    // The glass edge catches light inside the frame.
    float e = min(min(w.x, W - w.x), min(w.y, H - w.y));
    c += vec3(0.9, 0.8, 0.65) * exp(-e * 1.6) * 0.05 * uLamp * (w.y < 3.0 ? 2.0 : 1.0);
  }
  vec2 v = uv - 0.5;
  c *= 1.0 - 0.32 * dot(v, v) * 2.0;
  vec3 g = ouFilm(c, uExpo, gl_FragCoord.xy + uFrame * 13.0);
  g += (hash12(gl_FragCoord.xy + uFrame * 7.1) - 0.5) * 0.018;
  o = vec4(g, 1.0);
}`;
