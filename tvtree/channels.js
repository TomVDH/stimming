// TV tree channels: the shader library, the big pictures and every programme.
// The tree and the contact sheet both draw from this file.

// Noise, hue and distance helpers shared by every shader.
export const LIB = `
#define PI 3.14159265
float h21(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
vec3 hue(float h) { return clamp(abs(fract(h + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }
float sdSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
float sdBox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float fill(float d, float w) { return 1.0 - smoothstep(-w, w, d); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }`;

// The big pictures span the whole tree when the sets agree.
export const BIG = `
// Seven bars, a reversed strip, then steps of grey.
vec3 bar(float i) {
  if (i < 0.5) return vec3(0.8);
  if (i < 1.5) return vec3(0.8, 0.8, 0.05);
  if (i < 2.5) return vec3(0.05, 0.8, 0.8);
  if (i < 3.5) return vec3(0.05, 0.8, 0.05);
  if (i < 4.5) return vec3(0.8, 0.05, 0.8);
  if (i < 5.5) return vec3(0.8, 0.05, 0.05);
  return vec3(0.05, 0.05, 0.8);
}
// An eye blinks its lids.
// It watches the look point.
vec3 eyeArt(vec2 p, vec2 look, float t, float s) {
  vec3 skin = mix(vec3(0.98, 0.7, 0.62), vec3(0.93, 0.5, 0.62), p.y * 0.6 + 0.5);
  float bt = mod(t + s * 3.7, 4.1);
  float open = clamp(abs(bt - 0.1) / 0.1, 0.0, 1.0);
  float xx = p.x / 0.56, env = max(1.0 - xx * xx, 0.0);
  float up = 0.3 * env * mix(0.02, 1.0, open) - 0.02 * (1.0 - open), lo = -0.23 * env;
  float inEye = fill(p.y - up, 0.008) * fill(lo - p.y, 0.008) * step(abs(xx), 1.0);
  vec3 col = vec3(0.97, 0.95, 0.94) - 0.3 * pow(abs(xx), 3.0) * vec3(0.1, 0.45, 0.4);
  vec2 ic = clamp(look, -1.0, 1.0) * vec2(0.22, 0.07);
  float ir = length(p - ic), a = atan(p.y - ic.y, p.x - ic.x);
  vec3 iris = mix(vec3(0.05, 0.38, 0.42), vec3(0.32, 0.82, 0.58), smoothstep(0.06, 0.16, ir));
  iris *= 0.75 + 0.25 * sin(a * 23.0 + vn(vec2(a * 3.0, s * 9.0)) * 4.0);
  col = mix(col, iris, fill(ir - 0.17, 0.006));
  col = mix(col, vec3(0.02, 0.1, 0.12), fill(abs(ir - 0.168) - 0.012, 0.006));
  col = mix(col, vec3(0.02), fill(ir - 0.075 - 0.01 * sin(t * 0.7), 0.006));
  col = mix(col, vec3(1.0), fill(length(p - ic - vec2(-0.05, 0.055)) - 0.026, 0.006));
  col *= 1.0 - 0.35 * smoothstep(0.1, 0.0, up - p.y);
  col = mix(skin, col, inEye);
  col = mix(col, vec3(0.16, 0.05, 0.1), fill(abs(p.y - up) - 0.012, 0.006) * step(abs(xx), 1.02));
  return col;
}
// The big pictures span the whole tree when the sets agree.
// In tree units, the sets span about two units each way.
vec3 bigImage(vec2 P, float t, vec2 look, float kind) {
  float r = length(P), a = atan(P.y, P.x);
  if (kind > 5.5) {
    // Dark across the whole tree; one line wavers, then lies flat.
    float y = mod(t, 6.0) < 3.0 ? 0.25 * exp(-pow((fract(P.x * 0.35 + t * 0.5) - 0.5) * 30.0, 2.0)) : 0.0;
    return vec3(0.02) + vec3(0.8, 0.85, 0.8) * smoothstep(0.03, 0.0, abs(P.y - y));
  }
  if (kind > 4.5) {
    // A giant heart beats across the whole tree.
    vec2 q = P / (1.35 * (1.0 + 0.08 * exp(-fract(t * 1.1) * 8.0))) - vec2(0.0, 0.1);
    float v = dot(q, q) - 1.0, h = v * v * v - q.x * q.x * q.y * q.y * q.y;
    vec3 bg = mix(vec3(0.3, 0.02, 0.15), vec3(0.6, 0.05, 0.3), P.y * 0.2 + 0.5) + vec3(1.0, 0.6, 0.8) * step(0.985, h21(floor(P * 30.0) + floor(t * 3.0))) * 0.6;
    return mix(bg, mix(vec3(1.0, 0.2, 0.45), vec3(1.0, 0.55, 0.7), smoothstep(-0.8, 1.2, q.y + q.x * 0.3)), step(h, 0.0));
  }
  if (kind > 3.5) {
    // Night vision: flak blooms and tracer streams climb across the tree.
    vec3 col = mix(vec3(0.02, 0.06, 0.03), vec3(0.05, 0.15, 0.06), P.y * 0.25 + 0.5);
    for (int i = 0; i < 8; i++) {
      float fi = float(i), T = t * 0.9 + fi * 0.125, k = floor(T), f = fract(T);
      vec2 c = vec2(-1.8 + 3.6 * h21(vec2(k, fi)), -0.4 + 1.6 * h21(vec2(k, fi + 5.0)));
      col += vec3(0.7, 1.0, 0.6) * smoothstep(0.4 * f + 0.05, 0.0, length(P - c)) * (1.0 - f) * 1.3;
    }
    for (int i = 0; i < 5; i++) {
      float fi = float(i);
      vec2 d = normalize(vec2(sin(fi * 2.3) * 0.5, 1.0)), q = P - vec2(-1.6 + fi * 0.8, -1.5);
      float along = dot(q, d), across = abs(q.x * d.y - q.y * d.x);
      col += vec3(0.6, 1.0, 0.5) * smoothstep(0.03, 0.0, across) * step(0.5, fract(along * 6.0 - t * 8.0)) * step(0.0, along) * step(along, fract(t * 0.7 + fi * 0.31) * 3.0);
    }
    return col;
  }
  if (kind < 0.5) return eyeArt(P * vec2(0.34, 0.4), look, t + 2.2, 0.37);
  if (kind < 1.5) {
    vec3 sky = mix(vec3(0.3, 0.75, 1.0), vec3(0.12, 0.3, 0.85), P.y * 0.3 + 0.5);
    sky = mix(sky, vec3(1.0, 0.92, 0.5), step(0.5, fract(a / (2.0 * PI) * 10.0 + t * 0.06)) * 0.6);
    vec3 col = mix(sky, mix(vec3(1.0, 0.93, 0.32), vec3(1.0, 0.58, 0.14), smoothstep(0.8, -0.9, P.y)), fill(r - 1.05, 0.02));
    float bt = mod(t, 3.1), open = clamp(abs(bt - 0.14) / 0.14, 0.0, 1.0);
    vec2 e = vec2(abs(P.x) - 0.42, P.y - 0.32);
    col = mix(col, vec3(0.22, 0.08, 0.05), fill(length(e / vec2(1.0, max(open, 0.08))) - 0.17, 0.02));
    col = mix(col, vec3(1.0, 0.45, 0.48), fill(length(vec2(abs(P.x) - 0.74, P.y + 0.12)) - 0.2, 0.05) * 0.7);
    col = mix(col, vec3(0.22, 0.08, 0.05), fill(abs(length(P - vec2(0.0, 0.12)) - 0.58) - 0.07, 0.02) * step(P.y, -0.06));
    return col;
  }
  if (kind < 2.5) {
    vec3 col = hue(fract(r * 0.55 + a / (2.0 * PI) - t * 0.22));
    return mix(col * 0.92, vec3(1.0), smoothstep(0.1, 0.0, abs(fract(r * 1.6 - t * 0.5) - 0.5) - 0.4) * 0.5);
  }
  // Colour bars span the tree, and a strip ticks along below.
  float i = floor(clamp((P.x + 1.75) / 3.5, 0.0, 0.999) * 7.0);
  if (P.y > -0.5) return bar(i);
  if (P.y > -0.68) return mod(i, 2.0) < 0.5 ? bar(6.0 - i) : vec3(0.06);
  return vec3(floor(clamp((P.x + 1.75) / 3.5, 0.0, 0.999) * 6.0) / 5.0 * 0.85 + 0.04) + vec3(0.9, 0.3, 0.5) * step(abs(fract(t * 0.25) * 3.5 - 1.75 - P.x), 0.15);
}
`;

// Programmes sit in groups of 25, one shader per group.
// Small shaders compile fast and in parallel; a tile draws with its group.
export const GROUP = 25;
export const GROUPS = [
`const vec2 ASP = vec2(4.0 / 3.0, 1.0);
const float PX = 1.0 / 120.0;
// Static: grain at tile pixels, a rolling bright band, a tearing sync line.
vec3 chSnow(vec2 uv, float t) {
  float f = mod(floor(t * 30.0), 97.0);
  // The sync tears: one line band slips sideways for a moment.
  float tear = step(0.92, h21(vec2(floor(t * 2.0), 5.0))) * smoothstep(0.06, 0.0, abs(uv.y - h21(vec2(floor(t * 2.0), 6.0))));
  vec2 px = floor((uv + vec2(tear * 0.08, 0.0)) * vec2(160.0, 120.0));
  float n = h21(px + f * vec2(17.0, 23.0));
  float l = h21(vec2(px.y, f));
  n = mix(n, l, 0.22);
  // A soft bright band rolls up the screen.
  float roll = 0.8 + 0.2 * sin((uv.y + t * 0.4) * 6.283) + 0.15 * smoothstep(0.1, 0.0, abs(fract(uv.y - t * 0.15) - 0.5));
  // A faint colour fringe, as on an old set.
  float c = h21(px + f * vec2(29.0, 7.0));
  vec3 col = vec3(n) + (vec3(c, 0.5, 1.0 - c) - 0.5) * 0.08;
  // The tube is darker at its edges.
  vec2 e = uv - 0.5;
  return col * roll * (1.0 - 0.6 * dot(e, e));
}
float sdHeart(vec2 p) {
  p.x = abs(p.x);
  if (p.y + p.x > 1.0) return sqrt(dot(p - vec2(0.25, 0.75), p - vec2(0.25, 0.75))) - sqrt(2.0) / 4.0;
  vec2 a = p - vec2(0.0, 1.0), b = p - 0.5 * max(p.x + p.y, 0.0);
  return sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y);
}
// A seven-segment digit in a box one wide and two tall.
float seg7(vec2 p, int d) {
  int m = d == 0 ? 63 : d == 1 ? 6 : d == 2 ? 91 : d == 3 ? 79 : d == 4 ? 102 : d == 5 ? 109 : d == 6 ? 125 : d == 7 ? 7 : d == 8 ? 127 : 111;
  float c = 0.0;
  if ((m & 1) != 0) c = max(c, fill(sdBox(p - vec2(0.5, 1.9), vec2(0.36, 0.08), 0.04), 0.03));
  if ((m & 2) != 0) c = max(c, fill(sdBox(p - vec2(0.9, 1.45), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 4) != 0) c = max(c, fill(sdBox(p - vec2(0.9, 0.55), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 8) != 0) c = max(c, fill(sdBox(p - vec2(0.5, 0.1), vec2(0.36, 0.08), 0.04), 0.03));
  if ((m & 16) != 0) c = max(c, fill(sdBox(p - vec2(0.1, 0.55), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 32) != 0) c = max(c, fill(sdBox(p - vec2(0.1, 1.45), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 64) != 0) c = max(c, fill(sdBox(p - vec2(0.5, 1.0), vec2(0.36, 0.08), 0.04), 0.03));
  return c;
}
float stars2(vec2 uv, float k) { return step(k, h21(floor(uv * vec2(160.0, 120.0)))); }
// Film grain for the old-footage channels.
float grain(vec2 uv, float t, float k) { return 1.0 - k + 2.0 * k * h21(floor(uv * vec2(160.0, 120.0)) + floor(t * 20.0)); }
// SMPTE bars, as a station sends them at closedown.
// The foot holds -I, white, +Q, black and three PLUGE steps.
vec3 smpte(vec2 uv) {
  float x = clamp(uv.x, 0.0, 0.999) * 7.0, i = floor(x);
  if (uv.y > 0.33) return bar(i);
  if (uv.y > 0.25) return mod(i, 2.0) < 0.5 ? bar(6.0 - i) : vec3(0.03);
  if (x < 1.25) return vec3(0.0, 0.12, 0.28);
  if (x < 2.5) return vec3(0.9);
  if (x < 3.75) return vec3(0.18, 0.0, 0.4);
  if (x < 5.0 || x >= 6.0) return vec3(0.03);
  return vec3(floor((x - 5.0) * 3.0) * 0.03);
}
// The chroma bleeds, a hum bar rolls up and the station clock runs.
vec3 chBars(vec2 uv, float t) {
  vec2 u = uv + vec2(sin(uv.y * 30.0 + t * 3.0) * 0.002, 0.0), d = vec2(0.006, 0.0);
  // The colour lags the brightness by a pixel either way.
  vec3 col = vec3(smpte(u - d).r, smpte(u).g, smpte(u + d).b);
  col = mix(col, (smpte(u - d * 0.5) + smpte(u + d * 0.5)) * 0.5, 0.35);
  col *= 0.93 + 0.07 * sin((uv.y - t * 0.13) * 6.283);
  // A tape dropout flicks across one line now and then.
  float k = floor(t * 7.0), ln = floor(h21(vec2(k, 3.1)) * 120.0);
  float drop = step(0.9, h21(vec2(k, 8.3))) * step(abs(floor(uv.y * 120.0) - ln), 0.5);
  col = mix(col, vec3(0.95), drop * smoothstep(0.12, 0.0, abs(uv.x - h21(vec2(k, 5.7)))));
  // The clock box: a 24-hour clock from 23:45; the colon blinks each second.
  vec2 bp = (uv - vec2(0.5, 0.64)) * vec2(160.0, 120.0);
  float bd = sdBox(bp, vec2(34.0, 12.0), 3.0);
  col = mix(col, vec3(0.015, 0.015, 0.03), fill(bd, 0.7) * 0.85);
  col = mix(col, vec3(0.62), fill(abs(bd) - 0.5, 0.6) * 0.6);
  float s = floor(t / 60.0) + 1425.0, mm = mod(floor(s / 60.0), 24.0), ss = mod(s, 60.0);
  vec2 q = bp / 8.0;
  float dg = max(max(seg7(q - vec2(-3.6, -1.0), int(floor(mm / 10.0))), seg7(q - vec2(-2.2, -1.0), int(mod(mm, 10.0)))),
                 max(seg7(q - vec2(1.2, -1.0), int(floor(ss / 10.0))), seg7(q - vec2(2.6, -1.0), int(mod(ss, 10.0)))));
  float cl = step(fract(t), 0.5) * max(fill(length(q - vec2(0.0, 0.45)) - 0.14, 0.05), fill(length(q + vec2(0.0, 0.45)) - 0.14, 0.05));
  col = mix(col, vec3(0.95, 0.92, 0.8), max(dg, cl));
  vec2 c = uv - 0.5;
  return col * (1.0 - 0.35 * dot(c, c));
}
// A lit glossy sphere: lamp, highlight and a violet rim from the room.
vec3 bounceBall(vec2 d, vec3 bc, vec3 L) {
  vec3 n = vec3(d, sqrt(max(1.0 - dot(d, d), 0.0)));
  float dif = max(dot(n, L), 0.0);
  float spe = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 28.0);
  return bc * (0.22 + 0.85 * dif) + vec3(1.0, 0.95, 0.9) * spe * 0.9 + vec3(0.55, 0.35, 0.95) * pow(1.0 - n.z, 3.0) * 0.45;
}
// A glossy ball bounces across a lit studio and squashes as it lands.
// Each landing blushes it a new colour; it whoops at the top of each hop.
vec3 chBounce(vec2 uv, float t, float s) {
  vec2 p = uv * ASP;
  const float FY = 0.3, FL = 0.13, R = 0.13, H = 0.5;
  float ph = t / 1.2 + s * 5.0, f = fract(ph), n = floor(ph);
  // A parabola per hop: squash at the floor, stretch in flight.
  float k = exp(-min(f, 1.0 - f) * 28.0), v = abs(1.0 - 2.0 * f);
  vec2 sq = vec2(1.0 + 0.28 * k - 0.06 * v * (1.0 - k), 1.0 - 0.3 * k + 0.1 * v * (1.0 - k));
  float hx = t * 0.16 + s * 3.1, dir = fract(hx) < 0.5 ? 1.0 : -1.0;
  vec2 c = vec2(R + 0.05 + abs(fract(hx) * 2.0 - 1.0) * (ASP.x - 2.0 * R - 0.1), FL + R * sq.y + H * 4.0 * f * (1.0 - f));
  vec3 bc = mix(hue(fract(n * 0.137 + s)), vec3(1.0), 0.12), L = normalize(vec3(-0.55, 0.6, 0.6));
  vec3 col;
  if (uv.y > FY) {
    // The back wall: tiles under a lamp up left.
    vec2 q = abs(fract(vec2(p.x, p.y - FY) * 7.0) - 0.5);
    col = mix(vec3(0.08, 0.05, 0.22), vec3(0.36, 0.18, 0.56), exp(-length((p - vec2(0.4, 1.05)) * vec2(0.9, 1.3)) * 1.8));
    col *= 1.0 - 0.3 * smoothstep(0.42, 0.47, max(q.x, q.y));
    col += bc * 0.12 * exp(-length(p - c) * 5.0);
    col = mix(col, vec3(0.04, 0.02, 0.1), smoothstep(FY + 0.035, FY + 0.03, uv.y));
  } else {
    // The floor: boards in perspective, running to the wall.
    float z = (0.62 - FY) * 2.6 / (0.62 - uv.y), X = (p.x - ASP.x * 0.5) * z;
    vec2 b = vec2(X * 2.6, z * 1.3 + floor(X * 2.6) * 0.37), q = abs(fract(b) - 0.5);
    float seam = max(smoothstep(0.44, 0.49, q.x), smoothstep(0.46, 0.495, q.y));
    col = mix(vec3(0.2, 0.1, 0.28), vec3(0.34, 0.18, 0.4), h21(floor(b)) * 0.5 + 0.25) * (1.0 - 0.35 * seam);
    col *= 0.85 + 0.25 * smoothstep(FY, 0.0, uv.y);
    // The glossy floor mirrors the ball.
    vec2 dm = (vec2(p.x, 2.0 * FL - p.y) - c) / (R * sq);
    col = mix(col, bounceBall(dm, bc, L) * 0.6, fill(length(dm) - 1.0, 0.02) * 0.3 * clamp(1.0 - (FL - p.y) * 7.0, 0.0, 1.0));
    // The shadow tightens and darkens as the ball comes down.
    float hgt = c.y - FL - R * sq.y, sw = R * (1.15 + hgt * 1.2);
    col *= 1.0 - 0.55 * fill(length((p - vec2(c.x, FL)) / vec2(sw, sw * 0.22)) - 1.0, 0.4) * (1.0 - smoothstep(0.0, 0.6, hgt));
    // Dust puffs out either side on landing.
    float pf = clamp(1.0 - f / 0.3, 0.0, 1.0);
    for (int i = 0; i < 2; i++) {
      vec2 pc = vec2(c.x + (float(i) * 2.0 - 1.0) * (R * 0.9 + f * 0.5), FL + 0.02 + f * 0.06);
      col = mix(col, vec3(0.75, 0.6, 0.85), fill(length(p - pc) - 0.035 * pf, 0.008) * 0.6 * pf);
    }
  }
  vec2 d = (p - c) / (R * sq);
  float ball = fill(length(d) - 1.0, 1.0 / (R * 120.0));
  vec3 bcol = bounceBall(d, bc, L);
  // The face turns the way it travels; it blinks and squints on landing.
  vec2 e = d - vec2(dir * 0.16, 0.04);
  float bt = mod(t + s * 7.0, 3.3), open = clamp(abs(bt - 0.1) / 0.1, 0.0, 1.0) * (1.0 - 0.85 * k);
  vec2 ee = vec2(abs(e.x) - 0.3, e.y - 0.22);
  float eyes = fill(length(ee / vec2(1.0, max(open, 0.12))) - 0.11, 0.05);
  float smile = fill(abs(length(e - vec2(0.0, 0.14)) - 0.42) - 0.06, 0.04) * step(e.y, -0.1);
  float whoop = fill(length((e - vec2(0.0, -0.2)) / vec2(1.0, 1.3)) - 0.13, 0.04);
  float mouth = mix(smile, whoop, smoothstep(0.25, 0.05, abs(f - 0.5)));
  bcol = mix(bcol, vec3(1.0, 0.5, 0.6), fill(length(vec2(abs(e.x) - 0.5, e.y + 0.05)) - 0.12, 0.08) * 0.3);
  bcol = mix(bcol, vec3(0.08, 0.03, 0.1), max(eyes, mouth));
  bcol = mix(bcol, vec3(1.0), fill(length(ee - vec2(-0.03, 0.05)) - 0.035, 0.03) * step(0.5, open));
  return mix(col, bcol, ball);
}
// A striped sun sets behind thin cloud over a layered sea.
// One wave curls, breaks and leaves lace on the water.
vec3 chOcean(vec2 uv, float t) {
  vec2 sp = (uv - vec2(0.5, 0.55)) * ASP;
  float sr = length(sp);
  vec3 col = mix(vec3(1.0, 0.66, 0.4), vec3(0.96, 0.4, 0.44), smoothstep(0.42, 0.66, uv.y));
  col = mix(col, vec3(0.3, 0.16, 0.48), smoothstep(0.62, 1.0, uv.y));
  col += vec3(1.0, 0.55, 0.3) * exp(-sr * 4.5) * 0.4;
  // Warm bands cut the sun's lower half, as on the old poster sun.
  float cut = step(fract(uv.y * 24.0 + t * 0.4), smoothstep(0.64, 0.46, uv.y) * 0.65);
  col = mix(col, mix(vec3(1.0, 0.92, 0.5), vec3(1.0, 0.4, 0.42), smoothstep(0.76, 0.44, uv.y)), fill(sr - 0.2, PX) * (1.0 - cut));
  // Long clouds drift past, lit from below near the sun.
  float cloud = smoothstep(0.5, 0.72, fbm(vec2(uv.x * 2.6 - t * 0.015, uv.y * 13.0))) * smoothstep(0.52, 0.62, uv.y) * smoothstep(0.96, 0.74, uv.y);
  col = mix(col, mix(vec3(0.62, 0.3, 0.5), vec3(1.0, 0.72, 0.55), clamp(exp(-sr * 2.5) + 0.3 * smoothstep(0.6, 0.5, uv.y), 0.0, 1.0)), cloud * 0.85);
  // Two gulls flap past, high up.
  for (int i = 0; i < 2; i++) {
    float fi = float(i), fl = sin(t * 7.0 + fi * 2.0) * 0.012;
    vec2 g = (uv - vec2(fract(t * 0.025 + fi * 0.45) * 1.6 - 0.3, 0.8 + 0.05 * fi + 0.01 * sin(t * 0.7 + fi))) * ASP;
    float w = min(sdSeg(g, vec2(-0.03, 0.006 + fl), vec2(0.0)), sdSeg(g, vec2(0.0), vec2(0.03, 0.006 + fl)));
    col = mix(col, vec3(0.22, 0.08, 0.2), fill(w - 0.004, PX * 0.8));
  }
  float x = uv.x * 1.333, hz = 0.42 + 0.004 * sin(x * 11.0 - t * 1.3);
  if (uv.y < hz) {
    // Depth packs the swells toward the horizon.
    float d = (hz - uv.y) / hz, z = 0.12 / (d + 0.03);
    vec3 sea = mix(vec3(0.62, 0.32, 0.46), vec3(0.08, 0.2, 0.42), smoothstep(0.0, 0.35, d));
    sea = mix(sea, vec3(0.03, 0.1, 0.28), smoothstep(0.4, 1.0, d));
    sea *= 0.9 + 0.12 * sin(z * 9.0 - t * 1.4 + sin(uv.x * 7.0 + z * 0.8) * 1.2);
    // The sun's path glitters, wider near the viewer.
    float gl = step(0.7, vn(vec2(uv.x * 55.0, z * 14.0 - t * 2.2))) * exp(-pow((uv.x - 0.5) / (0.03 + d * 0.22), 2.0));
    sea += vec3(1.0, 0.75, 0.5) * gl * (1.0 - d * 0.5);
    // A wave rolls in from the left, curls and breaks.
    float wx = mix(-0.4, 1.4, fract(t * 0.1)), bump = exp(-pow((uv.x - wx) * 4.0, 2.0));
    float w = 0.2 + 0.016 * sin(x * 13.0 + t * 2.1) + 0.01 * sin(x * 27.0 - t * 3.3) + 0.16 * bump;
    if (uv.y < w) {
      // Low sun shines through the thin crest like green glass.
      float th = smoothstep(w - 0.14, w - 0.01, uv.y);
      sea = mix(vec3(0.05, 0.22, 0.45), vec3(0.18, 0.7, 0.68), th * (0.5 + 0.5 * bump));
      sea += vec3(1.0, 0.7, 0.45) * th * th * 0.18;
      // The curling lip shades the tube beneath it.
      sea *= 1.0 - 0.5 * exp(-pow((uv.x - wx - 0.05) * 9.0, 2.0)) * smoothstep(w - 0.13, w - 0.05, uv.y) * smoothstep(w - 0.01, w - 0.04, uv.y) * bump;
      // Foam rides the crest; lace trails behind the break.
      float foam = smoothstep(0.03 + 0.02 * vn(vec2(uv.x * 40.0 - t * 2.0, uv.y * 60.0)), 0.0, w - uv.y) * (0.5 + 0.5 * bump);
      float lace = smoothstep(0.55, 0.68, fbm(vec2(x * 12.0 + t * 0.2, uv.y * 22.0))) * smoothstep(wx - 0.6, wx - 0.05, uv.x) * step(uv.x, wx) * smoothstep(w - 0.16, w - 0.03, uv.y);
      sea = mix(sea, vec3(0.96, 0.95, 0.98), clamp(foam + lace * 0.7, 0.0, 1.0));
    }
    // Spray flies off ahead of the curl.
    sea += 0.6 * step(0.82, h21(floor(uv * vec2(160.0, 120.0)) + floor(t * 12.0))) * bump * smoothstep(0.05, 0.0, abs(uv.y - w - 0.015)) * step(w, uv.y);
    // The shore wash laps at the foot of the screen.
    float w2 = 0.09 + 0.012 * sin(x * 9.0 - t * 1.6);
    if (uv.y < w2) sea = mix(vec3(0.06, 0.24, 0.46), vec3(0.88, 0.95, 1.0), max(smoothstep(0.02, 0.0, w2 - uv.y), 0.35 * smoothstep(0.68, 0.76, vn(vec2(uv.x * 30.0 + t * 0.5, uv.y * 50.0)))));
    col = sea;
  }
  return col;
}
// Ordered dither for the pixel-art channels.
float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
// Three tones, picked by a level; the dither shows only near each step.
vec3 tone3(float l, float th, vec3 a, vec3 b, vec3 c) { float q = floor(clamp(l, 0.0, 1.0) * 2.0 + 0.5 + (th - 0.5) * 0.4); return q < 0.5 ? a : (q < 1.5 ? b : c); }
// A pixel heart beats lub-dub and sheds heart-shaped ripples.
// Little hearts float up past it and the stars twinkle.
vec3 chHeart(vec2 uv, float t) {
  vec2 G = vec2(80.0, 60.0), cell = floor(uv * G), g = (cell + 0.5) / G;
  float th = bayer4(cell), b = mod(t * 1.1, 1.0);
  float beat = 1.0 + 0.15 * exp(-b * 11.0) + 0.1 * exp(-max(b - 0.2, 0.0) * 12.0) * step(0.2, b);
  vec2 hp = (g - vec2(0.5, 0.47)) * ASP;
  // The backdrop warms behind the heart on each beat.
  float glow = exp(-length(hp) * 2.6) * (0.55 + 0.45 * exp(-b * 5.0));
  vec3 col = tone3(g.y * 0.35 + glow * 0.9, th, vec3(0.09, 0.02, 0.13), vec3(0.2, 0.04, 0.22), vec3(0.36, 0.07, 0.3));
  col = mix(col, vec3(1.0, 0.75, 0.9), step(0.988, h21(cell)) * step(0.5, sin(t * 2.5 + h21(cell + 7.0) * 6.283)));
  // Small hearts drift up and fade out by dither.
  for (int i = 0; i < 5; i++) {
    float fi = float(i), T = t * 0.13 + fi * 0.2, f = fract(T);
    vec2 pc = vec2(0.1 + 0.8 * h21(vec2(fi, floor(T))) + 0.03 * sin(t * 1.5 + fi * 2.0), -0.08 + f * 1.16);
    col = mix(col, vec3(1.0, 0.45, 0.65), step(sdHeart((g - pc) * ASP / 0.055 + vec2(0.0, 0.58)), 0.0) * step(th, 1.0 - f));
  }
  // A ripple leaves the heart on each lub.
  float rs = 0.36 * (1.0 + b * 1.6);
  col = mix(col, vec3(1.0, 0.4, 0.6), step(abs(sdHeart(hp / rs + vec2(0.0, 0.58))) * rs, 0.016) * step(th, (1.0 - b) * 0.9));
  // The heart: four dithered tones lit from the upper left, then an ink line.
  vec2 p = hp / (0.36 * beat) + vec2(0.0, 0.58);
  float d = sdHeart(p);
  if (d < 0.0) {
    float lit = clamp(0.25 + 0.45 * sqrt(clamp(-d * 2.2, 0.0, 1.0)) + 0.45 * dot(p - vec2(0.0, 0.5), vec2(-0.6, 0.8)), 0.0, 1.0);
    float q = floor(lit * 3.0 + 0.5 + (th - 0.5) * 0.6);
    col = q < 0.5 ? vec3(0.42, 0.02, 0.14) : (q < 1.5 ? vec3(0.82, 0.07, 0.24) : (q < 2.5 ? vec3(1.0, 0.32, 0.45) : vec3(1.0, 0.72, 0.8)));
    col = mix(col, vec3(1.0), step(length((p - vec2(-0.36, 0.84)) * vec2(1.0, 1.3)), 0.11));
  }
  return mix(col, vec3(0.13, 0.0, 0.08), step(0.0, d) * step(d, 0.05));
}
// A cube corner seen from four units back.
vec2 cubeP(vec3 v) { return v.xy * 0.62 / (4.0 - v.z); }
// A neon wire cube turns over a synth grid, below wire mountains.
// Near edges burn bright, far edges dim; the cube lights the floor.
vec3 chCube(vec2 uv, float t) {
  const float HZ = 0.34;
  vec3 col = mix(vec3(0.02, 0.01, 0.08), vec3(0.3, 0.05, 0.34), smoothstep(0.3, 1.0, uv.y));
  vec2 sc = floor(uv * vec2(160.0, 120.0));
  col += vec3(0.8, 0.85, 1.0) * step(0.993, h21(sc)) * (0.5 + 0.5 * sin(t * 3.0 + h21(sc + 3.0) * 6.283)) * smoothstep(0.5, 0.9, uv.y);
  // Wire mountains stand low in the middle, higher at the sides.
  float ridge = HZ + (0.09 * pow(vn(vec2(uv.x * 5.0 + 3.0, 0.5)), 1.5) + 0.025 * vn(vec2(uv.x * 17.0, 2.5))) * (0.35 + 1.3 * abs(uv.x - 0.5));
  if (uv.y < ridge && uv.y > HZ) {
    col = mix(vec3(0.05, 0.01, 0.12), vec3(0.13, 0.02, 0.2), (uv.y - HZ) / 0.12);
    col += vec3(0.9, 0.2, 0.8) * 0.3 * smoothstep(0.12, 0.0, abs(fract(uv.y * 55.0) - 0.5) - 0.3);
  }
  col += vec3(1.0, 0.3, 0.85) * exp(-abs(uv.y - ridge) * 260.0) * step(HZ, uv.y);
  col += vec3(1.0, 0.35, 0.55) * exp(-abs(uv.y - HZ) * 28.0) * 0.5;
  // The floor grid scrolls toward the viewer and fades into haze.
  if (uv.y < HZ) {
    float z = 0.12 / (HZ + 0.005 - uv.y), x = (uv.x - 0.5) * z * 2.4;
    float gz = abs(fract(z - t * 0.9) - 0.5), gx = abs(fract(x) - 0.5);
    float line = max(smoothstep(0.08 * z, 0.0, 0.5 - gz), smoothstep(0.06 * z, 0.0, 0.5 - gx));
    float near = smoothstep(0.0, 0.25, HZ - uv.y);
    col = mix(vec3(0.4, 0.1, 0.38), vec3(0.04, 0.0, 0.09), near);
    col += mix(vec3(1.0, 0.45, 0.6), vec3(1.0, 0.2, 0.85), near) * line * (0.35 + 0.65 * near);
    col += vec3(0.3, 0.9, 1.0) * 0.3 * exp(-length((uv - vec2(0.5, 0.2)) * vec2(1.5, 4.0)) * 2.5);
  }
  vec2 p = (uv - vec2(0.5, 0.62 + 0.025 * sin(t * 1.1))) * ASP;
  float a = t * 0.9, b = t * 0.53;
  mat3 R = mat3(cos(a), 0.0, -sin(a), 0.0, 1.0, 0.0, sin(a), 0.0, cos(a)) * mat3(1.0, 0.0, 0.0, 0.0, cos(b), sin(b), 0.0, -sin(b), cos(b));
  vec3 glow = vec3(0.0);
  for (int k = 0; k < 8; k++) {
    vec3 v1 = R * (vec3(float(k & 1), float((k >> 1) & 1), float((k >> 2) & 1)) * 2.0 - 1.0);
    // Each corner glints, brighter when near.
    glow += vec3(1.0) * fill(length(p - cubeP(v1)) - 0.008, PX) * (0.4 + 0.3 * v1.z);
    for (int ax = 0; ax < 3; ax++) {
      if (((k >> ax) & 1) == 1) continue;
      int k2 = k | (1 << ax);
      vec3 v2 = R * (vec3(float(k2 & 1), float((k2 >> 1) & 1), float((k2 >> 2) & 1)) * 2.0 - 1.0);
      float d = sdSeg(p, cubeP(v1), cubeP(v2)), zf = clamp((v1.z + v2.z) * 0.25 + 0.5, 0.0, 1.0);
      vec3 ec = mix(vec3(0.25, 0.95, 1.0), vec3(1.0, 0.35, 0.95), 0.5 + 0.5 * sin(t * 0.8 + (v1.y + v2.y) * 0.8));
      glow += ec * mix(0.3, 1.0, zf) * (fill(d - 0.003 - 0.003 * zf, PX) * 1.2 + 0.45 * exp(-d * 40.0));
    }
  }
  return col + glow;
}
// The test card's mascot: a small TV with a face.
vec3 cardTV(vec2 p, vec3 col, float t) {
  vec2 c = p - vec2(0.0, -0.137);
  col = mix(col, vec3(0.9, 0.85, 0.7), fill(min(sdSeg(c, vec2(0.0, 0.04), vec2(-0.04, 0.072)), sdSeg(c, vec2(0.0, 0.04), vec2(0.045, 0.07))) - 0.003, 0.003));
  col = mix(col, vec3(0.86, 0.5, 0.22), fill(sdBox(c, vec2(0.075, 0.046), 0.012), 0.003));
  col = mix(col, vec3(0.55, 0.28, 0.1), fill(abs(sdBox(c, vec2(0.075, 0.046), 0.012)) - 0.003, 0.003));
  vec2 sc = c - vec2(-0.014, 0.0);
  float scr = fill(sdBox(sc, vec2(0.048, 0.032), 0.008), 0.003);
  vec3 face = mix(vec3(0.2, 0.7, 0.75), vec3(0.35, 0.85, 0.6), sc.y * 8.0 + 0.5);
  float bl = step(0.12, mod(t, 3.7));
  float ink = max(fill(length((sc - vec2(-0.016, 0.008) * vec2(1.0, 1.0)) * vec2(1.0, 1.0 / max(bl, 0.2))) - 0.006, 0.003), fill(length((sc - vec2(0.016, 0.008)) * vec2(1.0, 1.0 / max(bl, 0.2))) - 0.006, 0.003));
  ink = max(ink, fill(abs(length(sc - vec2(0.0, 0.004)) - 0.018) - 0.003, 0.003) * step(sc.y, -0.004));
  col = mix(col, mix(face, vec3(0.04, 0.1, 0.12), ink), scr);
  col = mix(col, vec3(0.3, 0.14, 0.05), fill(length(c - vec2(0.057, 0.014)) - 0.007, 0.003));
  return mix(col, vec3(0.3, 0.14, 0.05), fill(length(c - vec2(0.057, -0.014)) - 0.007, 0.003));
}
// An original test card: castellations, wedges, bars, steps, multiburst and a zone plate.
// A small TV mascot smiles in the lower band; the on-air dot breathes.
vec3 chCard(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  vec3 col = mix(vec3(0.36, 0.38, 0.46), vec3(0.44, 0.46, 0.54), uv.y);
  vec2 g = abs(fract(p * 9.0 + 0.5) - 0.5);
  col = mix(col, vec3(0.9), smoothstep(0.06, 0.02, min(g.x, g.y)));
  // Resolution wedges fan out left and right of the ring.
  vec2 w = vec2(abs(p.x) - 0.41, p.y);
  if (w.x > 0.0 && w.x < 0.17 && abs(w.y) < 0.004 + 0.1 * w.x / 0.17) col = vec3(0.06 + 0.88 * step(0.0, sin(atan(w.y, w.x + 0.015) * 70.0)));
  // Corner squares, each split on its diagonal.
  vec2 q = abs(p) - vec2(0.56, 0.4);
  if (q.x > -0.06 && q.y > -0.06) col = hue(step(0.0, p.x) * 0.5 + step(0.0, p.y) * 0.25) * (q.x > q.y ? 0.95 : 0.7);
  float r = length(p);
  if (r < 0.4) {
    if (p.y > 0.2) col = hue(floor((p.x + 0.4) * 7.5) / 7.0 + 0.02) * 0.9;
    else if (p.y > 0.08) col = vec3(floor((p.x + 0.4) / 0.8 * 7.0) / 6.0);
    else if (p.y > -0.06) {
      // Multiburst: five boxes, each a finer grating than the last.
      float bx = clamp(floor((p.x + 0.4) / 0.8 * 5.0), 0.0, 4.0);
      col = vec3(0.5 + 0.42 * sin(p.x * 6.283 * 9.0 * pow(1.55, bx)));
    } else if (p.y > -0.21) col = cardTV(p, mix(vec3(0.05, 0.07, 0.2), vec3(0.1, 0.12, 0.3), (p.y + 0.21) / 0.15), t);
    // A zone plate: rings tighten outward and drift.
    else col = mix(vec3(0.15, 0.22, 0.65), vec3(0.98, 0.8, 0.25), 0.5 + 0.5 * sin(r * r * 520.0 - t * 2.0));
    col = mix(col, vec3(0.05), smoothstep(0.006, 0.0, min(abs(p.x), abs(p.y))) * step(-0.06, p.y));
  }
  col = mix(col, vec3(1.0), smoothstep(0.012, 0.0, abs(r - 0.4)));
  // Castellations ring the edge in black and white blocks.
  vec2 e = min(uv, 1.0 - uv);
  if (min(e.x, e.y) < 0.035) col = vec3(mod(e.x < e.y ? floor(uv.y * 12.0) : floor(uv.x * 16.0), 2.0) < 0.5 ? 0.92 : 0.04);
  col = mix(col, vec3(1.0, 0.25, 0.25), fill(length(p - vec2(0.0, 0.43)) - 0.026, 0.004) * (0.45 + 0.55 * (0.5 + 0.5 * sin(t * 3.0))));
  vec2 c = uv - 0.5;
  return col * (1.0 - 0.25 * dot(c, c));
}
// A pixel clownfish patrols a lit aquarium and turns off-screen.
// Weed sways, rays drift, a school passes and a chest burps a bubble.
vec3 chFish(vec2 uv, float t, float s) {
  vec2 G = vec2(80.0, 60.0), cell = floor(uv * G), q = (cell + 0.5) / G;
  float th = bayer4(cell);
  vec3 col = tone3(q.y * 0.9 + 0.05, 0.5 + (th - 0.5) * 0.5, vec3(0.03, 0.13, 0.32), vec3(0.05, 0.3, 0.52), vec3(0.12, 0.5, 0.7));
  // Light rays slant down from the surface and drift.
  float ray = smoothstep(0.6, 1.0, 0.5 + 0.5 * sin((q.x + q.y * 0.35) * 14.0 + t * 0.3) + 0.25 * sin(q.x * 7.0 - t * 0.2));
  col = mix(col, vec3(0.3, 0.7, 0.85), step(0.5 + (th - 0.5) * 0.3, ray * q.y * 1.1));
  float surf = 0.93 + 0.012 * sin(q.x * 20.0 + t * 2.0);
  if (q.y > surf) col = mix(vec3(0.4, 0.75, 0.9), vec3(0.85, 0.97, 1.0), step(q.y, surf + 0.02));
  // A school of small dark fish crosses far back.
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    vec2 d = (q - vec2(fract(-t * 0.045 + fi * 0.06 + floor(fi / 2.0) * 0.03) * 1.5 - 0.25, 0.74 + 0.05 * fi - 0.09 * floor(fi / 2.0))) * ASP;
    float f = max(step(length(d / vec2(0.028, 0.013)), 1.0), step(abs(d.y), (d.x - 0.02) * 0.8) * step(d.x, 0.045) * step(0.02, d.x));
    col = mix(col, vec3(0.03, 0.15, 0.3), f);
  }
  // Weed sways from the sand in two greens.
  for (int i = 0; i < 4; i++) {
    float fi = float(i), x0 = fi < 1.5 ? 0.08 + 0.1 * fi : 0.54 + 0.1 * fi;
    float sw = 0.035 * sin(t * 1.3 + fi * 2.0 + q.y * 7.0) * q.y;
    if (abs(q.x - x0 - sw) < 0.016 && q.y < 0.4 + 0.14 * mod(fi, 2.0)) col = mix(vec3(0.1, 0.45, 0.25), vec3(0.25, 0.7, 0.35), step(0.5, fract(q.y * 10.0 + fi * 0.3)));
  }
  // Sand: three tones, with drifting caustics and a few pebbles.
  float sand = 0.13 + 0.03 * sin(q.x * 9.0 + 1.0) + 0.01 * sin(q.x * 23.0);
  if (q.y < sand) {
    float cs = abs(sin(q.x * 31.0 + sin(q.y * 40.0 + t) * 1.5 + t * 0.7) * sin(q.x * 19.0 - t * 0.5 + q.y * 30.0));
    col = tone3(0.25 + 0.5 * q.y / sand + 0.35 * cs, th, vec3(0.55, 0.4, 0.25), vec3(0.84, 0.66, 0.4), vec3(0.98, 0.88, 0.6));
    col = mix(col, vec3(0.45, 0.42, 0.5), step(0.94, h21(cell)));
  }
  // A chest lifts its lid every seven seconds and lets out a bubble.
  float cp = fract(t / 7.0 + s), lid = 0.035 * smoothstep(0.0, 0.06, cp) * smoothstep(0.4, 0.3, cp);
  vec2 ch = q - vec2(0.82, 0.13);
  if (abs(ch.x) < 0.065 && ch.y > 0.0 && ch.y < 0.07) col = mix(vec3(0.45, 0.24, 0.1), vec3(0.6, 0.36, 0.15), step(0.035, ch.y)) * (abs(ch.x) > 0.055 || abs(ch.y - 0.035) < 0.006 ? 0.6 : 1.0);
  if (lid > 0.002 && abs(ch.x) < 0.06 && ch.y >= 0.07 && ch.y < 0.07 + lid) col = vec3(1.0, 0.82, 0.3);
  if (abs(ch.x) < 0.07 && ch.y >= 0.07 + lid && ch.y < 0.1 + lid) col = vec3(0.55, 0.3, 0.12) * (abs(ch.x) > 0.06 ? 0.6 : 1.0);
  if (abs(ch.x) < 0.012 && abs(ch.y - 0.055) < 0.013) col = vec3(1.0, 0.85, 0.35);
  float bb = cp - 0.06;
  if (bb > 0.0 && bb < 0.55) col = mix(col, vec3(0.85, 0.97, 1.0), step(abs(length((q - vec2(0.82 + 0.02 * sin(bb * 20.0), 0.22 + bb * 1.4)) * ASP) - 0.03), 0.01));
  // The clownfish: shaded orange, white bands with ink edges, an eye.
  float T = t * 0.16 + s, ph = fract(T), dir = mod(floor(T), 2.0) < 0.5 ? 1.0 : -1.0;
  float fx = mix(-0.25, 1.25, dir > 0.0 ? ph : 1.0 - ph), fy = 0.52 + 0.1 * sin(t * 0.9 + s * 5.0);
  vec2 d = (q - vec2(fx, fy)) * ASP;
  d.x *= dir;
  float e = length(d / vec2(0.13, 0.075));
  vec2 td = d - vec2(-0.13, sin(t * 9.0) * 0.012);
  float tail = step(abs(td.y), (0.065 + td.x) * 0.9) * step(td.x, 0.0) * step(-0.065, td.x);
  float fin = step(length((d - vec2(-0.015, 0.068)) / vec2(0.05, 0.028)), 1.0) * step(0.05, d.y);
  float pec = step(length((d - vec2(0.02, -0.035)) / vec2(0.03, 0.014 + 0.01 * sin(t * 8.0))), 1.0);
  vec3 fc = d.y > 0.03 ? vec3(1.0, 0.68, 0.28) : (d.y < -0.04 ? vec3(0.86, 0.32, 0.05) : vec3(1.0, 0.5, 0.12));
  float band = max(step(abs(d.x - 0.04), 0.018), step(abs(d.x + 0.07), 0.015));
  float bandInk = max(step(abs(abs(d.x - 0.04) - 0.022), 0.007), step(abs(abs(d.x + 0.07) - 0.019), 0.007));
  fc = mix(fc, vec3(1.0, 0.97, 0.94), band);
  fc = mix(fc, vec3(0.08, 0.03, 0.03), bandInk);
  col = mix(col, vec3(0.08, 0.03, 0.03), max(step(e, 1.16), max(tail, fin)));
  col = mix(col, vec3(1.0, 0.5, 0.12), max(tail * step(-0.055, td.x) * step(abs(td.y), (0.05 + td.x) * 0.8), fin * step(length((d - vec2(-0.015, 0.068)) / vec2(0.04, 0.02)), 1.0)));
  col = mix(col, fc, step(e, 1.0));
  col = mix(col, vec3(1.0, 0.6, 0.2), pec * step(e, 1.0));
  col = mix(col, vec3(0.05), step(length(d - vec2(0.078, 0.018)), 0.02));
  col = mix(col, vec3(1.0), step(length(d - vec2(0.084, 0.026)), 0.008));
  // Bubbles rise from the mouth, wobble and pop at the surface.
  for (int i = 0; i < 4; i++) {
    float fi = float(i), bt = fract(t * 0.5 + fi * 0.25);
    vec2 bp = vec2(fx + dir * 0.12 / 1.333 + 0.02 * sin(bt * 12.0 + fi), fy + bt * 0.45);
    if (bp.y < surf) col = mix(col, vec3(0.8, 0.95, 1.0), step(abs(length((q - bp) * ASP) - 0.014 - 0.006 * fi), 0.008) * step(th, 1.0 - bt * 0.8));
  }
  return col;
}
// An eye in close-up: wet, lashed, with a fibred iris.
// It follows the look point, darts by itself, blinks and now and then widens.
vec3 chEye(vec2 uv, float t, vec2 look, float s) {
  vec2 p = (uv - vec2(0.5, 0.47)) * ASP / 0.85;
  // The gaze darts to a new point, then holds.
  float k = floor(t / 1.4 + s * 3.0), f = fract(t / 1.4 + s * 3.0);
  vec2 s0 = vec2(h21(vec2(k - 1.0, s)), h21(vec2(k - 1.0, s + 2.0))) * 2.0 - 1.0;
  vec2 s1 = vec2(h21(vec2(k, s)), h21(vec2(k, s + 2.0))) * 2.0 - 1.0;
  vec2 gz = clamp(look * 0.85 + mix(s0, s1, smoothstep(0.0, 0.08, f)) * 0.3, -1.0, 1.0);
  // The lid falls fast and lifts slower.
  float bt = mod(t + s * 3.7, 4.6), open = bt < 0.08 ? 1.0 - bt / 0.08 : smoothstep(0.08, 0.3, bt);
  float wide = smoothstep(0.0, 0.25, sin(t * 0.37 + s * 5.0) - 0.75);
  float xx = p.x / 0.56, env = max(1.0 - xx * xx, 0.0);
  float lidH = 0.3 + 0.05 * wide;
  float up = lidH * env * mix(0.02, 1.0, open) - 0.02 * (1.0 - open), lo = -0.22 * env * (1.0 - 0.1 * (1.0 - open));
  float inEye = fill(p.y - up, 0.008) * fill(lo - p.y, 0.008) * step(abs(xx), 1.0);
  // Skin: warm, deeper in the socket, a crease above the lid, then the brow.
  vec3 skin = mix(vec3(0.96, 0.68, 0.6), vec3(0.9, 0.5, 0.58), p.y * 0.6 + 0.5);
  skin *= 1.0 - 0.2 * exp(-pow(length(p * vec2(0.9, 1.6)) / 0.55, 2.0));
  skin += vec3(0.07, 0.05, 0.04) * smoothstep(0.22, 0.42, p.y) * smoothstep(0.7, 0.45, p.y);
  skin = mix(skin, skin * 0.75, fill(abs(p.y - (lidH + 0.09) * env - 0.015) - 0.01, 0.01) * step(abs(xx), 0.95));
  // The brow arches past the middle: a soft head, a thin tail.
  float browY = 0.5 + 0.06 * wide - 0.35 * (p.x - 0.12) * (p.x - 0.12);
  float browW = mix(0.05, 0.008, smoothstep(-0.5, 0.62, p.x));
  float brow = fill(abs(p.y - browY) - browW, 0.012) * smoothstep(-0.62, -0.46, p.x) * step(p.x, 0.62);
  skin = mix(skin, vec3(0.3, 0.16, 0.12) * (0.7 + 0.3 * sin(p.x * 160.0 + p.y * 260.0)), brow * 0.92);
  // The white: rounded by shade, pink at the corners.
  vec3 col = vec3(0.97, 0.95, 0.93) * (1.0 - 0.28 * pow(abs(xx), 3.0));
  col = mix(col, vec3(0.95, 0.6, 0.6), smoothstep(0.75, 1.0, -xx) * 0.6);
  col = mix(col, vec3(0.93, 0.7, 0.7), smoothstep(0.8, 1.0, xx) * 0.35);
  // The iris: fibres, gold flecks at the pupil, a dark rim.
  vec2 ic = gz * vec2(0.22, 0.07);
  float ir = length(p - ic), a = atan(p.y - ic.y, p.x - ic.x);
  float pr = 0.06 + 0.02 * (0.5 + 0.5 * sin(t * 0.5 + s * 9.0)) + 0.012 * (1.0 - open);
  vec3 iris = mix(vec3(0.04, 0.3, 0.36), vec3(0.3, 0.78, 0.56), smoothstep(pr, 0.17, ir));
  iris = mix(iris, vec3(0.75, 0.55, 0.2), smoothstep(pr + 0.045, pr + 0.01, ir) * 0.55);
  iris *= 0.7 + 0.45 * (0.55 + 0.45 * sin(a * 31.0 + 4.0 * vn(vec2(a * 4.0, ir * 12.0 + s * 9.0))));
  iris *= 1.0 - 0.5 * smoothstep(0.135, 0.17, ir);
  col = mix(col, iris, fill(ir - 0.17, 0.006));
  col = mix(col, vec3(0.015, 0.02, 0.03), fill(ir - pr, 0.005));
  col *= 1.0 - 0.4 * smoothstep(0.12, 0.0, up - p.y);
  // Wet highlights: a window up left, a glint low right.
  col = mix(col, vec3(1.0), fill(sdBox(p - ic - vec2(-0.055, 0.055), vec2(0.022, 0.018), 0.006), 0.004) * 0.95);
  col = mix(col, vec3(1.0), fill(length(p - ic - vec2(0.06, -0.06)) - 0.01, 0.004) * 0.7);
  col = mix(skin, col, inEye);
  col = mix(col, vec3(0.16, 0.05, 0.1), fill(abs(p.y - up) - 0.013, 0.006) * step(abs(xx), 1.02));
  col = mix(col, vec3(1.0, 0.85, 0.85), fill(abs(p.y - lo + 0.008) - 0.005, 0.005) * step(abs(xx), 0.9) * 0.6);
  // Lashes taper and curl; the outer ones are longer and sweep out.
  // Shut, they point down.
  float lash = 1e9;
  for (int i = 0; i < 15; i++) {
    float u = float(i) / 14.0 * 1.8 - 0.9, sw = smoothstep(-0.6, 0.9, u);
    vec2 base = vec2(u * 0.56, lidH * max(1.0 - u * u, 0.0) * mix(0.02, 1.0, open) - 0.02 * (1.0 - open));
    vec2 d1 = normalize(mix(vec2(u * 0.3, -0.9), vec2(u * 0.5 + sw * 0.5, 1.0), open));
    vec2 d2 = normalize(mix(vec2(u * 0.3, -0.9), vec2(u * 0.9 + sw * 0.9, 0.7), open));
    float L = 0.045 + 0.045 * sw * (1.0 - 0.3 * abs(u));
    vec2 m = base + d1 * L * 0.55;
    lash = min(lash, min(sdSeg(p, base, m) - 0.006, sdSeg(p, m, m + d2 * L * 0.5) - 0.0035));
  }
  return mix(col, vec3(0.08, 0.03, 0.06), fill(lash, 0.005));
}
// A weather radar: the sweep lights rain cells and the phosphor lets them fade.
// A plane crosses with old echoes; land lies faint under it all.
vec3 chRadar(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  float r = length(p), a = atan(p.y, p.x);
  const float R = 0.44, SW = 1.4;
  // The bezel: dark metal lit from above.
  vec3 col = mix(vec3(0.003, 0.004, 0.004), vec3(0.014, 0.016, 0.015), smoothstep(-0.5, 0.5, p.y)) * (1.0 - 0.3 * smoothstep(0.5, 0.7, r));
  col += vec3(0.06, 0.07, 0.065) * smoothstep(0.012, 0.0, abs(r - R - 0.045)) * (0.5 + 0.5 * p.y / max(r, 0.01));
  if (r < R) {
    float da = mod(t * SW - a, 6.2832), glow = exp(-da * 0.9);
    vec3 scr = vec3(0.01, 0.05, 0.025);
    float land = fbm(p * 2.2 + 11.0);
    scr += vec3(0.02, 0.06, 0.03) * smoothstep(0.48, 0.52, land);
    // Rain: green, then yellow and red cores; bright when swept, then fading.
    float w = fbm(p * 3.5 + vec2(t * 0.06, t * 0.02));
    vec3 rc = mix(vec3(0.1, 0.85, 0.25), vec3(1.0, 0.9, 0.1), smoothstep(0.6, 0.7, w));
    rc = mix(rc, vec3(1.0, 0.25, 0.15), smoothstep(0.7, 0.78, w));
    scr += rc * smoothstep(0.52, 0.56, w) * (0.08 + 0.92 * glow);
    scr += vec3(0.1, 0.5, 0.2) * 0.4 * (smoothstep(0.012, 0.004, abs(fract(r / R * 2.0 + 0.5) - 0.5) * R / 2.0) + smoothstep(0.01, 0.003, min(abs(p.x), abs(p.y))));
    // The plane: one echo per sweep, the older ones dimmer.
    for (int i = 0; i < 3; i++) {
      float fi = float(i), u = fract((t - fi * 6.2832 / SW) * 0.012 + 0.3);
      vec2 bp = vec2(-0.4 + 0.8 * u, 0.22 - 0.3 * u);
      float lit = i == 0 ? 0.25 + 0.75 * exp(-mod(t * SW - atan(bp.y, bp.x), 6.2832) * 0.9) : 0.5 - fi * 0.15;
      scr += vec3(0.5, 1.0, 0.6) * fill(length(p - bp) - (i == 0 ? 0.022 : 0.016), PX) * lit;
    }
    // The sweep: a bright edge, a soft wake.
    scr += vec3(0.25, 1.0, 0.45) * (exp(-da * 40.0) * 0.7 + exp(-da * 2.5) * 0.15);
    // The glass darkens at its rim and catches the room up left.
    scr *= 1.0 - 0.45 * smoothstep(R * 0.7, R, r);
    scr += vec3(0.6, 0.8, 0.7) * 0.06 * smoothstep(0.22, 0.0, length(p - vec2(-0.15, 0.2)));
    col = scr;
  }
  return mix(col, vec3(0.02), smoothstep(0.005, 0.0, abs(r - R)));
}
// A lava lamp from inside the glass: lit wax rises, stretches, merges and sinks.
// The bulb glows below the pool; the glass curves dark at its sides.
vec3 chLava(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP, gr = vec2(0.0);
  float f = 0.0;
  for (int i = 0; i < 7; i++) {
    float fi = float(i), sp = t * 0.11 * (0.7 + fi * 0.13) + fi * 2.3;
    vec2 c = vec2(0.36 * sin(fi * 1.7 + t * 0.05 * (1.0 + fi * 0.2)), 0.42 * sin(sp));
    float r = 0.095 + 0.035 * sin(fi * 3.1);
    // A fast blob stretches along its path.
    vec2 q = (p - c) / vec2(1.0, 1.0 + 0.3 * abs(cos(sp)));
    float d2 = dot(q, q) + 0.0006;
    f += r * r / d2;
    gr -= 2.0 * r * r * q / (d2 * d2);
  }
  float pool = smoothstep(-0.36, -0.5, p.y) * (0.9 + 0.2 * sin(p.x * 9.0 + t * 0.4));
  f += pool * 1.4;
  gr.y -= pool * 8.0;
  vec3 bg = mix(vec3(0.5, 0.06, 0.3), vec3(0.2, 0.02, 0.2), uv.y);
  bg += vec3(0.9, 0.25, 0.05) * exp(-uv.y * 5.0) * 0.35 + vec3(0.35, 0.07, 0.0) * smoothstep(0.35, 0.95, f);
  // The wax domes: its slope sets the normal; the bulb lights it from below.
  vec3 n = normalize(vec3(-gr / (f * f) * 0.05, 1.0));
  float dif = max(dot(n, normalize(vec3(0.0, -0.7, 0.7))), 0.0);
  float spe = pow(max(dot(reflect(-normalize(vec3(-0.4, 0.6, 0.7)), n), vec3(0.0, 0.0, 1.0)), 0.0), 20.0);
  vec3 wax = mix(vec3(0.85, 0.18, 0.04), vec3(1.0, 0.75, 0.2), smoothstep(1.0, 3.5, f)) * (0.55 + 0.6 * dif) + vec3(1.0, 0.95, 0.85) * spe * 0.5;
  vec3 col = mix(bg, wax, smoothstep(0.92, 1.08, f));
  col *= 1.0 - 0.3 * smoothstep(1.3, 1.0, f) * smoothstep(0.92, 1.0, f);
  col *= 1.0 - 0.55 * pow(abs(uv.x - 0.5) * 2.0, 2.5);
  return col + vec3(1.0, 0.8, 0.9) * 0.12 * exp(-pow((uv.x - 0.22) * 30.0, 2.0));
}
// Where the mini tree's sets hang, before the wind moves them.
const vec2 MT_A[6] = vec2[6](vec2(-0.136, 0.344), vec2(-0.29, 0.416), vec2(0.162, 0.412), vec2(0.32, 0.483), vec2(-0.152, 0.724), vec2(0.162, 0.735));
// A branch-tip curl: an arc from one angle to another.
float mtCurl(vec2 p, vec2 c, float r, float a0, float span) {
  vec2 q = p - c;
  if (mod(atan(q.y, q.x) - a0, 6.2832) < span) return abs(length(q) - r);
  return min(length(q - r * vec2(cos(a0), sin(a0))), length(q - r * vec2(cos(a0 + span), sin(a0 + span))));
}
// A mini set: its hook, its centre and its swing.
vec4 mtSet(int i, float t, float sw, float gust, out float ang) {
  float fi = float(i);
  ang = (0.15 + 0.2 * gust) * sin(t * 2.1 + fi * 1.3);
  vec2 a = MT_A[i] + vec2(sw * MT_A[i].y / 0.42, 0.0), dir = vec2(sin(ang), -cos(ang));
  return vec4(a, a + dir * (0.09 + 0.015 * mod(fi, 3.0)));
}
// The tree on the tree: the toy in small, on a night hill.
// Its sets swing in gusts, glow on the bark and change channel.
vec3 chTree(vec2 uv, float t, float s) {
  vec2 p = (uv - vec2(0.5, 0.1)) * ASP;
  vec3 sky = mix(vec3(0.04, 0.03, 0.12), vec3(0.18, 0.08, 0.3), uv.y), col = sky;
  vec2 mp = (uv - vec2(0.84, 0.8)) * ASP;
  col += vec3(0.6, 0.55, 0.7) * 0.15 * exp(-length(mp) * 8.0);
  col = mix(col, vec3(1.0, 0.95, 0.8), fill(length(mp) - 0.06, PX) * (1.0 - fill(length(mp - vec2(0.026, 0.014)) - 0.054, PX)));
  float gust = 0.5 + 0.5 * sin(t * 0.35 + s * 4.0), sw = (0.015 + 0.02 * gust) * sin(t * 1.3);
  // The sets light the air and the bark around them.
  vec3 glow = vec3(0.0);
  float ang;
  for (int i = 0; i < 6; i++) {
    vec4 h = mtSet(i, t, sw, gust, ang);
    float k = t * 0.4 + float(i) * 0.37;
    glow += mix(hue(h21(vec2(float(i), floor(k)))), vec3(1.0), 0.25) * exp(-length(p - h.zw) * 14.0);
  }
  col += glow * 0.22;
  // The hill, its grass edge lit by the sets.
  float hill = 0.03 * cos(p.x * 3.0) - 0.02;
  if (p.y < hill) col = mix(vec3(0.05, 0.08, 0.06), vec3(0.1, 0.16, 0.1), smoothstep(-0.12, hill, p.y)) + glow * 0.35;
  // Trunk and branches; the branch tips curl as on the real tree.
  vec2 top = vec2(sw * 0.5, 0.42);
  float d = sdSeg(p, vec2(0.0, -0.05), top) - 0.036 * (1.1 - p.y);
  d = min(d, sdSeg(p, vec2(sw * 0.4, 0.28), vec2(-0.34 + sw, 0.44)) - 0.013);
  d = min(d, sdSeg(p, vec2(sw * 0.4, 0.34), vec2(0.36 + sw, 0.5)) - 0.013);
  d = min(d, sdSeg(p, top, vec2(-0.16 + sw * 1.5, 0.74)) - 0.011);
  d = min(d, sdSeg(p, top, vec2(0.18 + sw * 1.5, 0.77)) - 0.011);
  d = min(d, mtCurl(p, vec2(-0.34 + sw, 0.475), 0.035, -1.57, 4.4) - 0.009);
  d = min(d, mtCurl(p, vec2(0.36 + sw, 0.535), 0.035, -1.57, -4.4 + 6.2832) - 0.009);
  d = min(d, mtCurl(p, vec2(-0.185 + sw * 1.5, 0.76), 0.028, -0.6, 4.0) - 0.008);
  d = min(d, mtCurl(p, vec2(0.205 + sw * 1.5, 0.79), 0.028, -2.5, -4.0 + 6.2832) - 0.008);
  col = mix(col, vec3(0.34, 0.19, 0.15) * (0.8 + 0.4 * smoothstep(-0.02, 0.02, p.x + sw)) + glow * 0.9, fill(d, PX));
  // The sets: a cord, a cabinet, a screen; a change shows static first.
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    vec4 h = mtSet(i, t, sw, gust, ang);
    col = mix(col, vec3(0.03), fill(sdSeg(p, h.xy, h.zw) - 0.004, PX));
    vec2 b = rot(ang) * (p - h.zw) - vec2(0.0, -0.04);
    vec3 cab = i % 4 == 0 ? vec3(0.55, 0.32, 0.2) : (i % 4 == 1 ? vec3(0.85, 0.8, 0.7) : (i % 4 == 2 ? vec3(0.2, 0.5, 0.55) : vec3(0.7, 0.22, 0.2)));
    col = mix(col, cab * (0.75 + 0.35 * smoothstep(-0.04, 0.04, b.y)), fill(sdBox(b, vec2(0.056, 0.043), 0.013), PX));
    float k = t * 0.4 + fi * 0.37;
    vec3 sc2 = fract(k) < 0.06 ? vec3(0.35 + 0.5 * h21(floor(p * 60.0) + floor(t * 20.0))) : mix(hue(h21(vec2(fi, floor(k)))), vec3(1.0), 0.25);
    vec2 sp = b - vec2(-0.008, 0.0);
    col = mix(col, sc2, fill(sdBox(sp, vec2(0.036, 0.027), 0.008), PX));
  }
  // The lantern at the foot.
  vec2 lp = p - vec2(0.13, 0.0);
  col += vec3(1.0, 0.6, 0.2) * 0.35 * exp(-length(lp) * 10.0);
  col = mix(col, vec3(0.15, 0.1, 0.08), fill(sdBox(lp, vec2(0.022, 0.032), 0.005), PX));
  col = mix(col, vec3(1.0, 0.8, 0.4), fill(sdBox(lp, vec2(0.014, 0.022), 0.004), PX) * (0.85 + 0.15 * sin(t * 9.0)));
  return col;
}
// A map letter in strokes, one unit tall: H or L.
float wxLetter(vec2 q, bool isH) {
  float d = sdSeg(q, vec2(-0.3, -0.5), vec2(-0.3, 0.5));
  if (isH) return min(min(d, sdSeg(q, vec2(0.3, -0.5), vec2(0.3, 0.5))), sdSeg(q, vec2(-0.3, 0.0), vec2(0.3, 0.0)));
  return min(d, sdSeg(q, vec2(-0.3, -0.5), vec2(0.35, -0.5)));
}
// A TV weather map: shaded hills, snow peaks, a coast and isobars.
// Fronts sweep east, clouds and rain drift over; a sun and a rain cloud mark the day.
vec3 chWeather(vec2 uv, float t) {
  vec2 p = uv * ASP * 2.0 + vec2(t * 0.03, 0.0);
  float h = fbm(p * 1.2);
  float hx = fbm(p * 1.2 + vec2(0.03, 0.0)) - h, hy = fbm(p * 1.2 + vec2(0.0, 0.03)) - h;
  vec3 land = mix(vec3(0.2, 0.5, 0.26), vec3(0.72, 0.66, 0.4), smoothstep(0.5, 0.68, h));
  land = mix(land, vec3(0.95), smoothstep(0.7, 0.74, h)) * (0.75 + 0.5 * clamp(0.5 + (hy - hx) * 18.0, 0.0, 1.0));
  vec3 col = h > 0.47 ? land : mix(vec3(0.06, 0.18, 0.42), vec3(0.14, 0.34, 0.62), smoothstep(0.3, 0.47, h));
  col = mix(col, vec3(0.95), smoothstep(0.006, 0.0, abs(h - 0.47)) * 0.8);
  // Cloud drifts over; rain falls from the thick parts.
  float cl = fbm(p * 0.9 + vec2(t * 0.08, t * 0.02) + 5.0);
  col = mix(col, mix(vec3(0.2, 0.8, 0.3), vec3(1.0, 0.85, 0.2), smoothstep(0.7, 0.76, cl)), smoothstep(0.62, 0.7, cl) * 0.55);
  col = mix(col, vec3(0.97), smoothstep(0.5, 0.65, cl) * 0.4);
  col = mix(col, vec3(1.0), smoothstep(0.06, 0.02, abs(fract(fbm(p * 0.6 + 3.0) * 8.0 - t * 0.05) - 0.5)) * 0.5);
  // A cold front with teeth, and a warm front with bumps ahead of it.
  float fx = fract(t * 0.04) * 1.6 - 0.3, fl = uv.x - fx - 0.08 * sin(uv.y * 6.0);
  float tooth = step(fl * 28.0, 1.0 - abs(fract(uv.y * 9.0) - 0.5) * 2.0) * step(0.0, fl);
  col = mix(col, vec3(0.15, 0.35, 1.0), max(smoothstep(0.012, 0.0, abs(fl)), tooth));
  float fw = uv.x - fx - 0.3 - 0.06 * sin(uv.y * 5.0 + 1.0);
  float bump = step(length(vec2(fw * 1.333, (fract(uv.y * 8.0) - 0.5) / 8.0)), 0.035) * step(0.0, fw);
  col = mix(col, vec3(1.0, 0.25, 0.2), max(smoothstep(0.012, 0.0, abs(fw)), bump));
  // H and L, each with a dark edge.
  vec2 hq = (uv - vec2(0.3 + 0.03 * sin(t * 0.2), 0.7)) * ASP / 0.12, lq = (uv - vec2(0.74, 0.3 + 0.03 * cos(t * 0.17))) * ASP / 0.12;
  float dh = wxLetter(hq, true) * 0.12, dl = wxLetter(lq, false) * 0.12;
  col = mix(col, vec3(0.05, 0.05, 0.12), fill(min(dh, dl) - 0.026, PX));
  col = mix(col, vec3(0.3, 0.55, 1.0), fill(dh - 0.014, PX));
  col = mix(col, vec3(1.0, 0.3, 0.25), fill(dl - 0.014, PX));
  // A turning sun and a rain cloud, each with a dark edge.
  vec2 sp = (uv - vec2(0.16, 0.24)) * ASP, cp = (uv - vec2(0.6, 0.76)) * ASP;
  float sa = atan(sp.y, sp.x) + t * 0.4, sr = length(sp);
  float sun = min(sr - 0.05, max(abs(sr - 0.075) - 0.013, (abs(fract(sa / 6.2832 * 8.0) - 0.5) - 0.16) * sr * 6.2832 / 8.0));
  col = mix(col, vec3(0.05, 0.05, 0.12), fill(sun - 0.01, PX) * 0.8);
  col = mix(col, vec3(1.0, 0.8, 0.15), fill(sun, PX));
  float cloud = min(min(length(cp - vec2(-0.032, 0.0)) - 0.04, length(cp - vec2(0.02, 0.02)) - 0.048), sdBox(cp - vec2(0.0, -0.016), vec2(0.065, 0.022), 0.02));
  for (int i = 0; i < 3; i++) {
    float fi = float(i), y = -0.05 - fract(t * 1.2 + fi * 0.33) * 0.04;
    col = mix(col, vec3(0.3, 0.6, 1.0), fill(sdSeg(cp, vec2(-0.034 + fi * 0.034, y), vec2(-0.04 + fi * 0.034, y - 0.018)) - 0.006, PX));
  }
  col = mix(col, vec3(0.05, 0.05, 0.12), fill(cloud - 0.01, PX) * 0.8);
  return mix(col, vec3(0.92, 0.94, 0.98), fill(cloud, PX));
}
// The clock's hour and minute hands, as one distance.
float clHands(vec2 p, float ha, float ma) {
  vec2 dh = vec2(sin(ha), cos(ha)), dm = vec2(sin(ma), cos(ma));
  return min(sdSeg(p, -0.05 * dh, 0.2 * dh) - 0.024, sdSeg(p, -0.06 * dm, 0.31 * dm) - 0.016);
}
// The second hand, its tail weight and the centre cap.
float clSecond(vec2 p, float sa) {
  vec2 ds = vec2(sin(sa), cos(sa));
  return min(min(sdSeg(p, -0.08 * ds, 0.34 * ds) - 0.007, length(p + 0.08 * ds) - 0.024), length(p) - 0.03);
}
// A wall clock in a lamp's light; the hands run fast.
// The second hand ticks with a small spring; the glass catches the lamp.
vec3 chClock(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  float r = length(p), a = atan(p.x, p.y);
  const float RF = 0.39, RB = 0.46;
  // The wall: lit from up left, with the clock's soft shadow.
  vec3 col = mix(vec3(0.05, 0.06, 0.1), vec3(0.2, 0.23, 0.34), smoothstep(1.1, 0.0, length(p - vec2(-0.55, 0.5))));
  col *= 1.0 - 0.6 * smoothstep(0.1, -0.03, length(p - vec2(0.035, -0.05)) - RB);
  // The bezel: a dark round rim; its slope takes the lamp.
  vec3 L = normalize(vec3(-0.5, 0.6, 0.65));
  float u = clamp((r - (RF + RB) * 0.5) / ((RB - RF) * 0.5), -1.0, 1.0);
  vec3 n = normalize(vec3(p / max(r, 0.001) * u, sqrt(1.0 - u * u) + 0.05));
  float dif = max(dot(n, L), 0.0), spe = pow(max(reflect(-L, n).z, 0.0), 14.0);
  col = mix(col, vec3(0.05, 0.05, 0.06) * (0.4 + 1.3 * dif) + vec3(0.75, 0.78, 0.85) * spe * 0.6, fill(r - RB, PX));
  // The face: cream, lit from up left, darker at its edge.
  vec3 face = vec3(0.95, 0.93, 0.86) * (1.0 - 0.28 * smoothstep(0.18, RF, r)) * (0.93 + 0.12 * (0.8 * p.y - 0.6 * p.x) / RF);
  // Twelve bold marks; the quarters are longer.
  float k = floor(a / (PI / 6.0) + 0.5), big = step(mod(k, 3.0), 0.5);
  vec2 m = rot(k * PI / 6.0) * p;
  face = mix(face, vec3(0.1, 0.1, 0.12), fill(sdBox(m - vec2(0.0, 0.315 - 0.02 * big), vec2(0.011 + 0.008 * big, 0.033 + 0.02 * big), 0.004), PX));
  // The hands; the second hand ticks and springs back a little.
  float f = fract(t), ma = t * 0.1, ha = ma / 12.0;
  float sa = (floor(t) + 1.0 - exp(-f * 18.0) * cos(f * 30.0)) * PI / 30.0;
  vec2 so = p - vec2(0.012, -0.018);
  face *= 1.0 - 0.3 * fill(min(clHands(so, ha, ma), clSecond(so, sa)) - 0.006, 0.014);
  face = mix(face, vec3(0.08, 0.08, 0.1), fill(clHands(p, ha, ma), PX));
  face = mix(face, vec3(0.85, 0.14, 0.12), fill(clSecond(p, sa), PX));
  // The glass: a broad sheen and the lamp's glint.
  face += vec3(1.0) * (0.07 * smoothstep(0.1, 0.0, abs(p.x + p.y - 0.2)) + 0.2 * exp(-length((p - vec2(-0.17, 0.21)) * vec2(1.0, 1.8)) * 14.0));
  return mix(col, face, fill(r - RF, PX));
}
// A film leader counts down from nine on a flickering projector.
// The frame weaves and the grain crawls; the wedge sweeps from twelve each second.
vec3 chCount(vec2 uv, float t) {
  float fr = floor(t * 24.0);
  vec2 p = (uv - 0.5) * ASP + vec2(0.003, 0.006) * (vec2(h21(vec2(fr, 3.0)), h21(vec2(fr, 4.0))) - 0.5);
  float a = fract(atan(p.x, p.y) / (2.0 * PI) + 1.0), r = length(p);
  // The wedge: the swept part is darker.
  vec3 col = mix(vec3(0.64, 0.58, 0.48), vec3(0.34, 0.3, 0.25), smoothstep(-PX, PX, (fract(t) - a) * r * 6.2832));
  // The crosshair and two rings.
  col = mix(col, vec3(0.07), fill(min(abs(p.x), abs(p.y)) - 0.006, PX));
  col = mix(col, vec3(0.92, 0.9, 0.84), fill(min(abs(r - 0.34), abs(r - 0.41)) - 0.01, PX));
  // The number, with a soft shadow.
  int nd = 9 - int(mod(floor(t), 10.0));
  vec2 dq = (p - vec2(-0.1, -0.2)) / 0.2;
  col *= 1.0 - 0.3 * seg7(dq - vec2(0.07, -0.07), nd);
  col = mix(col, vec3(0.05), seg7(dq, nd));
  // A speck of dust on some frames.
  vec2 dp = vec2(h21(vec2(fr, 5.0)), h21(vec2(fr, 6.0))) * vec2(1.2, 0.9) - vec2(0.6, 0.45);
  col = mix(col, vec3(0.08, 0.07, 0.06), fill(length(p - dp) - 0.016 - 0.01 * vn(p * 40.0), PX) * step(0.9, h21(vec2(fr, 7.0))));
  // Grain, flicker, the lamp's hot spot and a dark edge.
  col *= 0.94 + 0.12 * h21(floor(uv * vec2(80.0, 60.0)) + fr * 1.37);
  return col * (0.95 + 0.06 * h21(vec2(fr, 1.0))) * (1.0 + 0.18 * exp(-r * r * 8.0)) * (1.0 - 0.55 * smoothstep(0.3, 0.85, length(p * vec2(0.85, 1.1))));
}
// The view down a warp tunnel: stars stretch into streaks and race past.
// The drive surges and eases; a blue glow lies ahead.
vec3 chStars(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  float r = length(p), a = atan(p.y, p.x);
  vec3 col = vec3(0.005, 0.004, 0.02) + vec3(0.15, 0.25, 0.7) * 0.25 * exp(-r * 5.0) + vec3(0.8, 0.9, 1.0) * 0.3 * exp(-r * 22.0);
  // T is the distance flown; its rate is the speed.
  float T = 0.5 * t - 0.8 * cos(t * 0.3), spd = 0.5 + 0.24 * sin(t * 0.3);
  // Three layers of wedges; each wedge holds one streak.
  for (int i = 0; i < 3; i++) {
    float fi = float(i), sl = floor(a * 28.0 / PI + fi * 0.37), h = h21(vec2(sl, fi));
    float ang = (sl - fi * 0.37 + 0.3 + 0.4 * h) * PI / 28.0;
    // z runs from far (0) to near (1); near streaks run fast, long and wide.
    float z = fract(h * 7.3 + T * (0.5 + 0.5 * h) + fi * 0.33), head = 0.04 + z * z * 0.85;
    float ds = length(vec2(r - clamp(r, head * (0.92 - 0.25 * spd), head), abs(a - ang) * r)), w = 0.003 + 0.01 * z;
    vec3 c = mix(vec3(0.55, 0.7, 1.0), vec3(1.0, 0.92, 0.85), step(0.8, h21(vec2(sl, fi + 5.0))));
    // Some wedges stay empty.
    col += c * (fill(ds - w, PX) * 0.8 + 0.12 * exp(-ds * 100.0)) * smoothstep(0.0, 0.3, z) * step(0.4, h21(vec2(sl, fi + 2.0)));
  }
  return col * (1.0 - 0.4 * smoothstep(0.45, 0.85, r));
}
// The ball's place on the court at time t.
vec2 pdBall(float t) {
  vec2 tri = abs(fract(vec2(t * 0.45, t * 0.61)) * 2.0 - 1.0);
  return vec2(0.1 + tri.x * (ASP.x - 0.2), 0.08 + tri.y * 0.84);
}
// A digit in blocks, three wide and five tall.
float pix35(vec2 q, int d) {
  if (q.x < 0.0 || q.y < 0.0 || q.x >= 3.0 || q.y >= 5.0) return 0.0;
  int m = d == 0 ? 31599 : d == 1 ? 11415 : d == 2 ? 29671 : d == 3 ? 29647 : d == 4 ? 23497 : d == 5 ? 31183 : d == 6 ? 31215 : d == 7 ? 29257 : d == 8 ? 31727 : 31695;
  return float((m >> (int(q.y) * 3 + 2 - int(q.x))) & 1);
}
// The bat-and-ball game on a curved green tube.
// The ball leaves an afterglow; a bat flares when it returns the ball.
vec3 chPaddle(vec2 uv, float t) {
  // The tube bulges: the picture bends toward its corners.
  vec2 c = uv - 0.5;
  c *= 1.0 + 0.12 * dot(c, c);
  vec2 q = c + 0.5, p = q * ASP;
  vec3 g = vec3(0.45, 1.0, 0.55);
  float ly = clamp(pdBall(t - 0.06).y + 0.04 * sin(t * 1.7), 0.12, 0.88), ry = clamp(pdBall(t - 0.06).y - 0.04 * sin(t * 1.3), 0.12, 0.88);
  float dl = sdBox(p - vec2(0.07, ly), vec2(0.014, 0.085), 0.004), dr = sdBox(p - vec2(ASP.x - 0.07, ry), vec2(0.014, 0.085), 0.004);
  float db = sdBox(p - pdBall(t), vec2(0.018), 0.003);
  float dn = sdBox(vec2(p.x - ASP.x * 0.5, (fract(q.y * 10.0) - 0.5) * 0.1), vec2(0.008, 0.024), 0.0);
  float fx = abs(fract(t * 0.45) * 2.0 - 1.0);
  vec3 col = vec3(0.015, 0.04, 0.025) + vec3(0.02, 0.05, 0.03) * (1.0 - length(c));
  col += g * 0.4 * fill(dn, PX);
  // The afterglow: where the ball was, fading.
  for (int i = 1; i <= 6; i++) col += g * (0.3 - float(i) * 0.045) * fill(sdBox(p - pdBall(t - float(i) * 0.02), vec2(0.018), 0.003), PX);
  col += g * fill(min(min(dl, dr), db), PX);
  col += g * 0.75 * (pix35((p - vec2(0.38, 0.75)) / 0.03, int(mod(floor(t * 0.45 + 0.5), 10.0))) + pix35((p - vec2(0.86, 0.75)) / 0.03, int(mod(floor(t * 0.45), 10.0))));
  // Phosphor bloom, and a flare on the bat that returns the ball.
  col += g * (0.25 * exp(-max(db, 0.0) * 30.0) + 0.15 * exp(-max(min(dl, dr), 0.0) * 40.0));
  col += g * 0.5 * (exp(-max(dl, 0.0) * 20.0) * exp(-fx * 25.0) + exp(-max(dr, 0.0) * 20.0) * exp(-(1.0 - fx) * 25.0));
  // The glass: a room reflection up left, dark toward the edge.
  col += vec3(0.07, 0.09, 0.09) * smoothstep(0.25, 0.0, length(c - vec2(-0.22, 0.25)));
  col *= 1.0 - 0.6 * smoothstep(0.3, 0.75, length(c));
  vec3 bez = vec3(0.035, 0.035, 0.04) * (1.0 + 0.6 * uv.y);
  return mix(bez, col, fill(sdBox(c, vec2(0.488), 0.06), PX));
}
// One band's level: a kick drives the bass, a hat ticks the treble.
float eqLevel(float i, float t) {
  float b = i / 11.0, kick = exp(-fract(t * 2.0) * 6.0), hat = exp(-fract(t * 4.0 + 0.5) * 9.0);
  return clamp(0.12 + 0.5 * vn(vec2(i * 1.7, t * 3.0)) * (1.0 - 0.4 * b) + 0.4 * kick * (1.0 - b) * (1.0 - b) + 0.25 * hat * b, 0.0, 1.0);
}
// A hi-fi equaliser: twelve LED columns jump to the beat; peak caps fall back.
// The columns glow and mirror in the gloss below.
vec3 chEq(vec2 uv, float t) {
  bool rf = uv.y < 0.2;
  vec2 q = vec2(uv.x, rf ? 0.4 - uv.y : uv.y);
  vec3 col = mix(vec3(0.02, 0.02, 0.04), vec3(0.07, 0.05, 0.11), uv.y);
  float x = (q.x - 0.07) / 0.86 * 12.0, i = floor(x), fx = fract(x), yb = (q.y - 0.2) / 0.72;
  if (i >= 0.0 && i < 12.0 && yb < 1.0) {
    // The cap falls from the highest recent level.
    float h = eqLevel(i, t), pk = h;
    for (int k = 1; k < 6; k++) {
      float tk = float(k) * 0.1;
      pk = max(pk, eqLevel(i, t - tk) - 1.8 * tk * tk);
    }
    float row = floor(yb * 14.0), fy = fract(yb * 14.0), lv = (row + 0.5) / 14.0;
    float cell = smoothstep(0.1, 0.17, fx) * smoothstep(0.9, 0.83, fx) * smoothstep(0.12, 0.22, fy) * smoothstep(0.88, 0.78, fy);
    vec3 c = mix(vec3(0.15, 1.0, 0.35), vec3(1.0, 0.8, 0.1), smoothstep(0.5, 0.65, lv));
    c = mix(c, vec3(1.0, 0.2, 0.15), smoothstep(0.78, 0.86, lv));
    col += c * 0.14 * smoothstep(h + 0.08, h - 0.04, yb) * (1.0 - abs(fx - 0.5) * 1.5);
    col = mix(col, c * 0.1, cell);
    col = mix(col, c, cell * step(lv, h));
    col = mix(col, vec3(1.0, 0.95, 0.9), cell * step(abs(row - floor(pk * 14.0)), 0.5) * step(h, lv));
  }
  // The gloss: the columns mirror below the line, fading away.
  if (rf) col = mix(vec3(0.015, 0.015, 0.03), col * 0.45, uv.y / 0.2);
  return col + vec3(0.25, 0.2, 0.35) * 0.15 * smoothstep(0.015, 0.0, abs(uv.y - 0.2));
}
// A scope traces a slowly turning figure; the beam's dot leads a fading trail.
// A green graticule lies under the glass in a dark bezel.
vec3 chScope(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  float scr = sdBox(p, vec2(0.58, 0.43), 0.07);
  vec3 col = vec3(0.07, 0.075, 0.08) * (0.7 + 0.5 * uv.y) * (1.0 - 0.5 * smoothstep(0.04, 0.0, scr));
  vec2 g = abs(fract(p / 0.2 + 0.5) - 0.5) * 0.2;
  vec3 s = vec3(0.01, 0.045, 0.03) + vec3(0.0, 0.1, 0.06) * fill(min(g.x, g.y) - 0.004, PX) + vec3(0.0, 0.06, 0.04) * fill(min(abs(p.x), abs(p.y)) - 0.006, PX);
  // The trace is brightest just behind the beam.
  float ub = fract(t * 0.6) * 6.2832, acc = 0.0;
  vec2 prev = vec2(0.42 * sin(t * 0.7), 0.0);
  for (int k = 1; k <= 48; k++) {
    float u = float(k) / 48.0 * 6.2832;
    vec2 q = vec2(0.42 * sin(3.0 * u + t * 0.7), 0.34 * sin(2.0 * u));
    float d = sdSeg(p, prev, q);
    acc = max(acc, (fill(d - 0.007, PX) + 0.35 * exp(-d * 45.0)) * (0.3 + 0.7 * exp(-mod(ub - u, 6.2832) * 0.5)));
    prev = q;
  }
  float bd = length(p - vec2(0.42 * sin(3.0 * ub + t * 0.7), 0.34 * sin(2.0 * ub)));
  s += vec3(0.3, 1.0, 0.5) * acc + vec3(0.8, 1.0, 0.85) * (fill(bd - 0.014, PX) + 0.5 * exp(-bd * 25.0));
  // The glass: a soft sheen up left, dark toward its corners.
  s += vec3(0.08, 0.1, 0.1) * smoothstep(0.3, 0.0, length(p - vec2(-0.3, 0.25)));
  s *= 1.0 - 0.4 * smoothstep(0.3, 0.75, length(p));
  return mix(col, s, fill(scr, PX));
}
// A kaleidoscope seen through its eyepiece: six mirrors fold tumbling glass.
// Light comes through from behind; the view turns slowly.
vec3 chKaleido(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  float r = length(p), k = PI / 6.0;
  float a = abs(mod(atan(p.y, p.x) + t * 0.15, 2.0 * k) - k);
  vec2 f = r * vec2(cos(a), sin(a));
  vec3 col = mix(vec3(0.35, 0.18, 0.4), vec3(0.08, 0.05, 0.15), smoothstep(0.0, 0.45, r));
  // The glass: beads and shards, lit from behind, that tint what they cover.
  for (int i = 0; i < 10; i++) {
    float fi = float(i), h = h21(vec2(fi, 4.0)), sz = 0.05 + 0.06 * h21(vec2(fi, 6.0));
    float rr = 0.04 + 0.42 * (0.5 + 0.5 * sin(t * 0.13 + h * 6.28 + fi)), th = 0.26 * (0.5 + 0.5 * sin(t * 0.4 + fi * 1.9));
    vec2 c = rr * vec2(cos(th), sin(th));
    float d = (i % 3 == 0) ? sdBox(rot(t * 0.5 + fi) * (f - c), vec2(sz, sz * 0.45), 0.006) : length(f - c) - sz;
    vec3 gc = hue(fract(h * 1.7 + 0.05 * fi)) * (1.1 - 0.5 * smoothstep(0.1, 0.45, r));
    col = mix(col, mix(gc, col + gc * 0.6, 0.35), fill(d, PX) * 0.9);
    col = mix(col, vec3(0.06, 0.03, 0.08), fill(abs(d) - 0.006, 0.006) * 0.4);
  }
  // The eyepiece: a soft dark ring and the tube beyond it.
  col *= smoothstep(0.47, 0.43, r) * (1.0 - 0.3 * smoothstep(0.2, 0.44, r));
  return col + vec3(0.02, 0.015, 0.03);
}
// The plasma's height at a point.
float plV(vec2 p, float t) {
  return sin(p.x + t) + sin(p.y * 1.3 - t * 0.7) + sin((p.x + p.y) * 0.7 + t * 0.5) + sin(length(p - vec2(2.6 + sin(t * 0.3) * 2.0, 2.0)) * 1.5);
}
// Old demo plasma, now a glossy rippled surface lit from up left.
// Its colours cycle slowly through the palette.
vec3 chPlasma(vec2 uv, float t) {
  vec2 p = uv * ASP * 4.0;
  float v = plV(p, t), e = 0.06;
  vec2 gr = vec2(plV(p + vec2(e, 0.0), t) - v, plV(p + vec2(0.0, e), t) - v) / e;
  vec3 n = normalize(vec3(-gr * 0.35, 1.0)), L = normalize(vec3(-0.5, 0.6, 0.7));
  vec3 base = 0.5 + 0.5 * cos(v * 1.4 + vec3(0.0, 2.1, 4.2) + t * 0.2);
  float dif = max(dot(n, L), 0.0), spe = pow(max(reflect(-L, n).z, 0.0), 24.0);
  return base * (0.45 + 0.7 * dif) + vec3(1.0, 0.97, 0.9) * spe * 0.5;
}
// Blurred city lights behind the glass; one is a traffic light.
vec3 rnCity(vec2 q, float t) {
  vec3 col = mix(vec3(0.04, 0.06, 0.13), vec3(0.13, 0.15, 0.25), q.y);
  for (int i = 0; i < 11; i++) {
    float fi = float(i);
    vec2 c = vec2((fi + h21(vec2(fi, 1.0))) / 11.0 * 1.33, 0.08 + 0.55 * h21(vec2(fi, 2.0)));
    float rad = 0.06 + 0.05 * h21(vec2(fi, 5.0)), on = 0.75 + 0.25 * sin(t * (0.5 + fi * 0.3) + fi);
    vec3 lc = i % 3 == 1 ? vec3(0.5, 0.7, 1.0) : hue(h21(vec2(fi, 3.0)) * 0.16 + 0.02) * vec3(1.0, 0.85, 0.7);
    if (i == 3) lc = mix(vec3(1.0, 0.15, 0.1), vec3(0.2, 1.0, 0.45), step(0.5, fract(t * 0.1)));
    float d = length(q * ASP - c);
    col += lc * 0.6 * on * smoothstep(rad, rad - 0.015, d) * (0.75 + 0.25 * smoothstep(rad * 0.5, rad, d));
  }
  return col;
}
// Rain on a window over blurred city lights.
// Beads cling and show the city upside down; runs slip down and clear a track.
vec3 chRain(vec2 uv, float t) {
  vec3 col = rnCity(uv, t);
  // Runs: drops slip down in jerks; each starts again in a new place.
  float track = 0.0, drop = 1e9;
  vec2 dq = vec2(0.0);
  for (int i = 0; i < 5; i++) {
    float fi = float(i), h = h21(vec2(fi, 11.0)), s = t * (0.5 + 0.5 * h) + h * 9.0;
    float cy = (floor(s) + smoothstep(0.2, 0.6, fract(s))) * 0.09 + h;
    vec2 dp = (uv - vec2(0.08 + 0.84 * h21(vec2(fi, floor(cy))), 1.15 - fract(cy) * 1.35)) * ASP;
    float dd = length(dp * vec2(1.0, 0.85)) - 0.032;
    if (dd < drop) { drop = dd; dq = dp; }
    track = max(track, fill(abs(dp.x) - 0.014, PX) * step(0.0, dp.y) * smoothstep(0.45, 0.0, dp.y));
  }
  // Beads on a loose grid; a run's track has none.
  vec2 g = uv * vec2(6.0, 4.5), id = floor(g), f = (fract(g) - 0.5) * 0.2222;
  vec2 bc = (vec2(h21(id), h21(id + 7.0)) - 0.5) * 0.08;
  float hb = h21(id + 3.1), bd = length(f - bc) - (0.03 + 0.025 * hb), on = step(0.4, hb) * (1.0 - track);
  col = mix(col, rnCity(uv - (f - bc) * 2.5 / ASP, t) * 1.4 + 0.03, fill(bd, PX) * on);
  col *= 1.0 - 0.25 * smoothstep(-0.02, 0.0, bd) * fill(bd, PX) * on;
  col *= 1.0 + 0.12 * track;
  col = mix(col, rnCity(uv - dq * 2.0 / ASP, t) * 1.25, fill(drop, PX));
  return col * (1.0 - 0.25 * smoothstep(-0.02, 0.0, drop) * fill(drop, PX));
}
// A fire in a brick hearth: flames lick up from two crossed logs.
// Embers glow under them, sparks rise, and the fire lights the bricks.
vec3 chFire(vec2 uv, float t) {
  vec2 p = (uv - vec2(0.5, 0.0)) * ASP;
  float fl = 0.85 + 0.15 * vn(vec2(t * 6.0, 1.0));
  // The back wall: sooty bricks, lit by the fire.
  float row = floor(p.y / 0.075);
  vec2 bq = vec2(fract(p.x / 0.17 + 0.5 * mod(row, 2.0)) - 0.5, fract(p.y / 0.075) - 0.5) * vec2(0.17, 0.075);
  float bh = h21(vec2(floor(p.x / 0.17 + 0.5 * mod(row, 2.0)), row));
  vec3 brick = mix(vec3(0.03, 0.02, 0.02), vec3(0.3, 0.1, 0.06) * (0.7 + 0.5 * bh), fill(sdBox(bq, vec2(0.075, 0.03), 0.008), PX));
  vec3 col = brick * (0.15 + 2.2 * fl * exp(-length((p - vec2(0.0, 0.3)) * vec2(1.0, 1.3)) * 2.6)) * smoothstep(1.0, 0.55, uv.y);
  if (p.y < 0.16) col = vec3(0.1, 0.07, 0.06) * (0.25 + 1.6 * fl * exp(-length((p - vec2(0.0, 0.12)) * vec2(1.0, 2.0)) * 4.0));
  // The ember bed.
  vec3 emb = mix(vec3(0.45, 0.04, 0.0), vec3(1.0, 0.55, 0.1), smoothstep(0.4, 0.7, fbm(p * 14.0 + vec2(0.0, t * 0.5)))) * fl;
  col = mix(col, emb, fill(sdBox(p - vec2(0.0, 0.13), vec2(0.3, 0.025), 0.025), PX));
  // Two logs, charred, lit on top and cracked with fire.
  for (int i = 0; i < 2; i++) {
    float sg = i == 0 ? 1.0 : -1.0;
    vec2 a = vec2(-0.4 * sg, 0.09), b = vec2(0.38 * sg, 0.25), ab = normalize(b - a);
    float d = sdSeg(p, a, b) - 0.055, perp = dot(p - a, vec2(-ab.y, ab.x)) * sg / 0.055;
    float lit = (0.25 + 0.75 * smoothstep(-0.6, 1.0, perp)) * exp(-length(p - vec2(0.0, 0.16)) * 2.0);
    vec3 lg = vec3(0.2, 0.11, 0.06) * (0.3 + 1.8 * lit * fl);
    lg += vec3(1.0, 0.35, 0.05) * smoothstep(0.62, 0.72, fbm(p * 18.0 + float(i) * 3.0)) * exp(-length(p - vec2(0.0, 0.15)) * 3.0) * fl;
    col = mix(col, lg, fill(d, PX));
  }
  // The flames: two noise layers rising, hottest at the base.
  vec2 fp = p - vec2(0.0, 0.12);
  float n1 = fbm(vec2(fp.x * 4.0, fp.y * 3.0 - t * 2.2)), n2 = fbm(vec2(fp.x * 7.0 + 3.0, fp.y * 5.0 - t * 3.1));
  float h = (1.0 - fp.y * 1.2 - abs(fp.x) * (2.4 + fp.y * 2.5) + (n1 - 0.5) * 0.9 + (n2 - 0.5) * 0.35) * smoothstep(-0.05, 0.03, fp.y);
  vec3 fc = mix(vec3(0.75, 0.1, 0.02), vec3(1.0, 0.5, 0.05), smoothstep(0.1, 0.35, h));
  fc = mix(fc, vec3(1.0, 0.85, 0.3), smoothstep(0.35, 0.6, h));
  fc = mix(fc, vec3(1.0, 0.97, 0.8), smoothstep(0.7, 0.9, h));
  float al = smoothstep(0.0, 0.12, h);
  col = mix(col, fc, al) + fc * 0.25 * smoothstep(-0.25, 0.05, h) * (1.0 - al);
  // Sparks rise and wink out.
  for (int i = 0; i < 6; i++) {
    float fi = float(i), hs = h21(vec2(fi, 2.0)), life = fract(t * 0.45 + hs);
    vec2 sp = vec2(0.2 * (hs - 0.5) + 0.08 * sin(t * 2.0 + fi) * life, 0.25 + life * 0.65);
    float ds = length(p - sp);
    col += vec3(1.0, 0.6, 0.2) * (fill(ds - 0.009, PX) + 0.3 * exp(-ds * 60.0)) * (1.0 - life);
  }
  return col;
}
// One jellyfish: its bell, rim glow, arms and tentacles; rgb and cover.
vec4 jfBody(vec2 p, vec2 c, float t, float sc) {
  vec2 q = (p - c) / sc;
  float px = PX / sc, pulse = 0.5 + 0.5 * sin(t * 2.0);
  float bw = 0.21 + 0.04 * pulse, bh = 0.17 - 0.03 * pulse, e = length(q / vec2(bw, bh));
  float bell = fill((e - 1.0) * bh, px) * smoothstep(-0.01, 0.01, q.y + 0.015 - 0.012 * sin(q.x * 40.0 + t));
  vec3 jc = mix(vec3(1.0, 0.45, 0.8), vec3(0.65, 0.5, 1.0), clamp(q.y * 4.0 + 0.5, 0.0, 1.0));
  // Tentacles and arms trail below, a wave running down them.
  float tn = 1e9, ar = 1e9;
  for (int i = 0; i < 6; i++) {
    float fi = float(i), x0 = (fi - 2.5) * 0.065 * bw / 0.23, len = 0.32 + 0.08 * sin(fi * 2.3);
    float dy = clamp(-q.y, 0.0, len), w = 0.035 * sin(dy * 14.0 - t * 3.0 + fi) * (dy / len + 0.2);
    tn = min(tn, abs(q.x - x0 - w) + 10.0 * (max(q.y, 0.0) + max(-len - q.y, 0.0)) - 0.007 * (1.0 - 0.5 * dy / len));
  }
  for (int i = 0; i < 2; i++) {
    float fi = float(i), dy = clamp(-q.y, 0.0, 0.2), w = 0.02 * sin(dy * 18.0 - t * 2.5 + fi * 2.0);
    ar = min(ar, abs(q.x - (fi - 0.5) * 0.05 - w) + 10.0 * (max(q.y, 0.0) + max(-0.2 - q.y, 0.0)) - 0.016 - 0.006 * sin(dy * 40.0));
  }
  vec3 col = jc * 0.8;
  float a = fill(tn, px) * 0.65;
  col = mix(col, jc * 1.1, fill(ar, px));
  a = max(a, fill(ar, px) * 0.8);
  // The bell is clear in the middle and glows at its rim.
  float rim = smoothstep(0.55, 1.0, e);
  col = mix(col, jc * (0.6 + 0.6 * rim) + vec3(1.0, 0.8, 0.95) * 0.3 * exp(-length(q - vec2(0.0, bh * 0.4)) * 12.0), bell);
  return vec4(col, max(a, bell * (0.45 + 0.5 * rim)));
}
// A jellyfish pulses in dark water under shafts of light.
// A second one drifts far behind, dim and blue.
vec3 chJelly(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  vec3 col = mix(vec3(0.0, 0.03, 0.1), vec3(0.03, 0.16, 0.3), uv.y);
  col += vec3(0.1, 0.25, 0.35) * 0.12 * smoothstep(0.2, 1.0, uv.y) * (0.5 + 0.5 * sin(p.x * 7.0 + p.y * 2.5 + t * 0.15));
  vec4 b = jfBody(p, vec2(0.4 * sin(t * 0.05 + 1.0), 0.14 + 0.03 * sin(t * 1.6)), t * 0.8 + 2.0, 0.4);
  col = mix(col, b.rgb * vec3(0.3, 0.45, 0.75), b.a * 0.6);
  vec2 c = vec2(0.1 * sin(t * 0.3), 0.1 + 0.05 * sin(t * 2.0 - 1.0));
  col += vec3(1.0, 0.45, 0.85) * 0.12 * exp(-length(p - c) * 5.0);
  vec4 j = jfBody(p, c, t, 1.0);
  return mix(col, j.rgb, j.a);
}
// The moon runs through its phases among a few soft stars.
// Seas darken its face, earthshine lights its dark side, and cloud drifts by.
vec3 chMoon(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  vec3 col = mix(vec3(0.01, 0.01, 0.04), vec3(0.04, 0.05, 0.12), uv.y);
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    vec2 sp = vec2(h21(vec2(fi, 1.0)) * 1.3 - 0.65, h21(vec2(fi, 2.0)) * 0.9 - 0.45);
    col += vec3(0.8, 0.85, 1.0) * 0.5 * exp(-length(p - sp) * 90.0) * (0.7 + 0.3 * sin(t * 1.5 + fi * 2.0));
  }
  const float R = 0.3;
  float r = length(p), ph = fract(t * 0.08) * 2.0 * PI, full = 0.5 - 0.5 * cos(ph);
  col += vec3(0.5, 0.55, 0.7) * 0.2 * full * exp(-max(r - R, 0.0) * 8.0);
  if (r < R + 0.01) {
    vec3 n = vec3(p / R, sqrt(max(0.0, 1.0 - r * r / (R * R))));
    float lam = dot(n, vec3(sin(ph), 0.0, -cos(ph)));
    vec2 m = p / R;
    // The seas, and a few broad craters with darker floors.
    vec3 alb = vec3(0.92, 0.9, 0.84) * (1.0 - 0.35 * smoothstep(0.45, 0.6, fbm(m * 2.2 + 4.0)));
    for (int i = 0; i < 5; i++) {
      float fi = float(i);
      vec2 cc = vec2(h21(vec2(fi, 8.0)), h21(vec2(fi, 9.0))) * 1.2 - 0.6;
      alb *= 1.0 - 0.15 * smoothstep(1.0, 0.6, length(m - cc) / (0.08 + 0.08 * h21(vec2(fi, 10.0))));
    }
    vec3 moon = mix(alb * vec3(0.06, 0.07, 0.1), alb * (0.75 + 0.25 * n.z) * (0.2 + clamp(lam * 1.5, 0.0, 1.0)), smoothstep(-0.04, 0.08, lam));
    col = mix(col, moon, fill(r - R, PX));
  }
  // A thin cloud band drifts across, lit by the moon.
  float cl = smoothstep(0.55, 0.75, fbm(vec2(p.x * 2.5 - t * 0.05, p.y * 6.0) + 2.0)) * smoothstep(0.3, 0.0, abs(p.y + 0.05 - 0.12 * sin(t * 0.03)));
  return mix(col, vec3(0.22, 0.24, 0.32) * (0.4 + 1.2 * full * exp(-r * 3.0)), cl * 0.7);
}
// A gas giant in its tilted ring, lit from up left.
// Bands stream, a storm drifts, and ring and planet shade each other.
vec3 chPlanet(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP, rq = rot(-0.35) * p;
  vec3 col = vec3(0.01, 0.0, 0.05);
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    vec2 sp = vec2(h21(vec2(fi, 3.0)) * 1.3 - 0.65, h21(vec2(fi, 4.0)) * 0.9 - 0.45);
    col += vec3(0.8, 0.85, 1.0) * 0.45 * exp(-length(p - sp) * 90.0);
  }
  const float R = 0.21;
  float r = length(p), ring = length(rq / vec2(1.0, 0.28));
  // The ring: broad bands and one dark gap; the planet's shadow falls on it.
  float inR = smoothstep(0.3, 0.315, ring) * smoothstep(0.5, 0.485, ring) * smoothstep(0.006, 0.014, abs(ring - 0.41));
  vec2 anti = normalize(vec2(0.7, -0.6));
  float shR = smoothstep(R, R - 0.015, abs(p.x * anti.y - p.y * anti.x)) * step(0.0, dot(p, anti));
  vec3 rc = mix(vec3(0.6, 0.48, 0.34), vec3(0.9, 0.78, 0.56), 0.5 + 0.5 * sin(ring * 45.0)) * (1.0 - 0.85 * shR);
  if (rq.y > 0.0) col = mix(col, rc, inR * 0.9);
  if (r < R + 0.01) {
    vec3 n = vec3(p / R, sqrt(max(0.0, 1.0 - r * r / (R * R))));
    float lat = rq.y / R;
    float w = lat * 4.0 + 0.6 * (fbm(vec2(rq.x / R * 2.0 + t * 0.06 * (1.0 + sin(lat * 6.0)), lat * 5.0)) - 0.5);
    vec3 pc = mix(vec3(0.93, 0.76, 0.5), vec3(0.66, 0.38, 0.22), smoothstep(-0.4, 0.4, sin(w * PI)));
    // The storm drifts across the disc with the spin.
    vec2 sq = (rq - vec2(fract(t * 0.025) * 0.7 - 0.35, -0.08)) / vec2(0.06, 0.035);
    pc = mix(pc, vec3(0.85, 0.38, 0.25), smoothstep(1.0, 0.6, length(sq)));
    // The ring's shadow lies across the disc.
    float rs = length((rq + vec2(0.0, 0.05)) / vec2(1.0, 0.28));
    pc *= 1.0 - 0.55 * smoothstep(0.3, 0.32, rs) * smoothstep(0.5, 0.48, rs);
    float dif = max(dot(n, normalize(vec3(-0.6, 0.55, 0.6))), 0.0);
    col = mix(col, pc * (0.05 + 1.05 * dif) * (0.65 + 0.35 * n.z), fill(r - R, PX));
  }
  if (rq.y <= 0.0) col = mix(col, rc, inR);
  return col;
}
vec3 channel(int ch, vec2 uv, float t, float s, vec2 look) {
  if (ch == 0) return chBars(uv, t);
  if (ch == 1) return chBounce(uv, t, s);
  if (ch == 2) return chOcean(uv, t);
  if (ch == 3) return chHeart(uv, t);
  if (ch == 4) return chCube(uv, t);
  if (ch == 5) return chCard(uv, t);
  if (ch == 6) return chFish(uv, t, s);
  if (ch == 7) return chEye(uv, t, look, s);
  if (ch == 8) return chRadar(uv, t);
  if (ch == 9) return chLava(uv, t);
  if (ch == 10) return chTree(uv, t, s);
  if (ch == 11) return chWeather(uv, t);
  if (ch == 12) return chClock(uv, t);
  if (ch == 13) return chCount(uv, t);
  if (ch == 14) return chStars(uv, t);
  if (ch == 15) return chPaddle(uv, t);
  if (ch == 16) return chEq(uv, t);
  if (ch == 17) return chScope(uv, t);
  if (ch == 18) return chKaleido(uv, t);
  if (ch == 19) return chPlasma(uv, t);
  if (ch == 20) return chRain(uv, t);
  if (ch == 21) return chFire(uv, t);
  if (ch == 22) return chJelly(uv, t);
  if (ch == 23) return chMoon(uv, t);
  if (ch == 24) return chPlanet(uv, t);
  return chSnow(uv, t);
}
`,
`const vec2 ASP = vec2(4.0 / 3.0, 1.0);
const float PX = 1.0 / 120.0;
// Static: grain at tile pixels, a rolling bright band, a tearing sync line.
vec3 chSnow(vec2 uv, float t) {
  float f = mod(floor(t * 30.0), 97.0);
  // The sync tears: one line band slips sideways for a moment.
  float tear = step(0.92, h21(vec2(floor(t * 2.0), 5.0))) * smoothstep(0.06, 0.0, abs(uv.y - h21(vec2(floor(t * 2.0), 6.0))));
  vec2 px = floor((uv + vec2(tear * 0.08, 0.0)) * vec2(160.0, 120.0));
  float n = h21(px + f * vec2(17.0, 23.0));
  float l = h21(vec2(px.y, f));
  n = mix(n, l, 0.22);
  // A soft bright band rolls up the screen.
  float roll = 0.8 + 0.2 * sin((uv.y + t * 0.4) * 6.283) + 0.15 * smoothstep(0.1, 0.0, abs(fract(uv.y - t * 0.15) - 0.5));
  // A faint colour fringe, as on an old set.
  float c = h21(px + f * vec2(29.0, 7.0));
  vec3 col = vec3(n) + (vec3(c, 0.5, 1.0 - c) - 0.5) * 0.08;
  // The tube is darker at its edges.
  vec2 e = uv - 0.5;
  return col * roll * (1.0 - 0.6 * dot(e, e));
}
float sdHeart(vec2 p) {
  p.x = abs(p.x);
  if (p.y + p.x > 1.0) return sqrt(dot(p - vec2(0.25, 0.75), p - vec2(0.25, 0.75))) - sqrt(2.0) / 4.0;
  vec2 a = p - vec2(0.0, 1.0), b = p - 0.5 * max(p.x + p.y, 0.0);
  return sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y);
}
// A seven-segment digit in a box one wide and two tall.
float seg7(vec2 p, int d) {
  int m = d == 0 ? 63 : d == 1 ? 6 : d == 2 ? 91 : d == 3 ? 79 : d == 4 ? 102 : d == 5 ? 109 : d == 6 ? 125 : d == 7 ? 7 : d == 8 ? 127 : 111;
  float c = 0.0;
  if ((m & 1) != 0) c = max(c, fill(sdBox(p - vec2(0.5, 1.9), vec2(0.36, 0.08), 0.04), 0.03));
  if ((m & 2) != 0) c = max(c, fill(sdBox(p - vec2(0.9, 1.45), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 4) != 0) c = max(c, fill(sdBox(p - vec2(0.9, 0.55), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 8) != 0) c = max(c, fill(sdBox(p - vec2(0.5, 0.1), vec2(0.36, 0.08), 0.04), 0.03));
  if ((m & 16) != 0) c = max(c, fill(sdBox(p - vec2(0.1, 0.55), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 32) != 0) c = max(c, fill(sdBox(p - vec2(0.1, 1.45), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 64) != 0) c = max(c, fill(sdBox(p - vec2(0.5, 1.0), vec2(0.36, 0.08), 0.04), 0.03));
  return c;
}
float stars2(vec2 uv, float k) { return step(k, h21(floor(uv * vec2(160.0, 120.0)))); }
// Film grain for the old-footage channels.
float grain(vec2 uv, float t, float k) { return 1.0 - k + 2.0 * k * h21(floor(uv * vec2(160.0, 120.0)) + floor(t * 20.0)); }
// A neon tunnel rushes toward you: lit ribs pass, panels line the walls.
// It bends and rolls a little; a light waits at the end.
vec3 chTunnel(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  p -= vec2(0.1 * sin(t * 0.5), 0.07 * sin(t * 0.37)) * exp(-length(p) * 4.0);
  p = rot(0.15 * sin(t * 0.3)) * p;
  float r = length(p) + 1e-3, a = atan(p.y, p.x) / PI, z = 0.6 / r + t * 2.0;
  // Panels: eight around and one per step, lit by the nearest rib.
  vec2 pq = vec2(fract(a * 4.0), fract(z));
  float seam = smoothstep(0.0, 0.07, min(min(pq.x, 1.0 - pq.x), min(pq.y, 1.0 - pq.y)));
  float dz = min(pq.y, 1.0 - pq.y), chk = mod(floor(a * 4.0) + floor(z), 2.0);
  vec3 col = mix(vec3(0.16, 0.03, 0.32), vec3(0.3, 0.07, 0.5), chk) * (0.35 + 0.65 * seam) * (0.5 + 0.9 * exp(-dz * 4.0));
  col += vec3(0.0, 0.85, 1.0) * exp(-dz * 22.0) * 0.9;
  // Far off is dark, but for the light at the end.
  return col * smoothstep(0.03, 0.3, r) + vec3(0.7, 0.95, 1.0) * 0.8 * exp(-r * 14.0);
}
// The snake's head at time s, on a slow loop across the lawn.
vec2 snP(float s) { return vec2(0.667 + 0.5 * sin(s * 0.55), 0.5 + 0.33 * sin(s * 0.8 + 1.0)); }
// The snake's body: distance to its edge, in x; band shade, in y.
vec2 snBody(vec2 p, float t) {
  float d = 1e9, band = 0.0;
  for (int k = 0; k < 12; k++) {
    float fk = float(k), rad = 0.045 - fk * 0.002;
    float dk = sdSeg(p, snP(t - fk * 0.12), snP(t - fk * 0.12 - 0.12)) - rad;
    if (dk < d) { d = dk; band = mod(fk, 2.0); }
  }
  return vec2(d, band);
}
// A snake slithers across a chequered lawn toward a shiny apple.
// Its body is round and banded and casts a shadow on the grass.
vec3 chSnake(vec2 uv, float t) {
  vec2 p = uv * ASP, g = floor(uv * vec2(16.0, 12.0));
  vec3 col = mix(vec3(0.2, 0.42, 0.12), vec3(0.25, 0.5, 0.15), mod(g.x + g.y, 2.0)) * (1.0 - 0.3 * length(uv - 0.5));
  // The apple: a new place every few seconds.
  float ak = floor(t * 0.3);
  vec2 ap = vec2(0.15 + 1.03 * h21(vec2(ak, 1.0)), 0.15 + 0.7 * h21(vec2(ak, 2.0))), aq = p - ap;
  col *= 1.0 - 0.35 * fill(length(aq - vec2(0.012, -0.016)) - 0.047, 0.012);
  float ar = length(aq), az = sqrt(max(0.0, 1.0 - ar * ar / (0.047 * 0.047)));
  float adif = max(dot(normalize(vec3(aq / 0.047, az)), normalize(vec3(-0.5, 0.6, 0.6))), 0.0);
  col = mix(col, vec3(0.85, 0.1, 0.08) * (0.3 + 0.9 * adif) + vec3(1.0) * 0.5 * exp(-length(aq - vec2(-0.016, 0.018)) * 90.0), fill(ar - 0.047, PX));
  col = mix(col, vec3(0.3, 0.6, 0.15), fill(sdBox(rot(0.6) * (aq - vec2(0.02, 0.055)), vec2(0.022, 0.009), 0.008), PX));
  // The body's shadow, then the body: round, lit from up left.
  col *= 1.0 - 0.35 * fill(snBody(p - vec2(0.014, -0.02), t).x, 0.012);
  vec2 b = snBody(p, t);
  float sh = clamp(-b.x / 0.04, 0.0, 1.0);
  vec3 sc = mix(vec3(0.55, 0.85, 0.2), vec3(0.95, 0.75, 0.15), b.y) * (0.45 + 0.75 * sqrt(sh));
  col = mix(col, sc, fill(b.x, PX));
  // The head, with two dark eyes facing its way.
  vec2 hp = snP(t), hd = normalize(hp - snP(t - 0.05)), hq = p - hp;
  col = mix(col, vec3(0.5, 0.82, 0.2) * (0.6 + 0.6 * clamp(dot(normalize(hq + 1e-4), vec2(-0.6, 0.8)), 0.0, 1.0)), fill(length(hq) - 0.055, PX));
  vec2 side = vec2(-hd.y, hd.x) * 0.026 + hd * 0.02;
  return mix(col, vec3(0.05), fill(min(length(hq - side), length(hq + side - hd * 0.04)) - 0.013, PX));
}
// Coloured blocks fall into a stone well and stack up.
// Every twelve seconds the full well flashes and clears.
vec3 chBlocks(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  float cyc = floor(t / 12.0), tt = mod(t, 12.0);
  // The well: ten columns between two stone walls.
  vec2 w = vec2(p.x / 0.0833 + 5.0, uv.y * 12.0), g = floor(w), f = fract(w);
  float wall = smoothstep(0.42, 0.44, abs(p.x)) * smoothstep(0.56, 0.54, abs(p.x));
  vec3 col = vec3(0.03, 0.03, 0.08) + vec3(0.02, 0.02, 0.05) * mod(g.x + g.y, 2.0);
  col = mix(col, vec3(0.01), smoothstep(0.54, 0.56, abs(p.x)));
  col = mix(col, vec3(0.3, 0.3, 0.34) * (0.6 + 0.5 * vn(vec2(p.x * 30.0, uv.y * 12.0))) * (0.6 + 0.4 * uv.y), wall);
  if (g.x < 0.0 || g.x > 9.0) return col;
  // The stack grows; the falling piece lands on it.
  float hgt = floor(h21(vec2(g.x, cyc)) * 3.0 + tt * 0.45 * h21(vec2(g.x, cyc + 0.5)));
  float pk = floor(tt * 0.8), px = floor(h21(vec2(pk, cyc)) * 8.0);
  float py = max(11.0 - floor(fract(tt * 0.8) * 12.0), floor(h21(vec2(px, cyc)) * 3.0 + tt * 0.45 * h21(vec2(px, cyc + 0.5))));
  vec2 c = g - vec2(px, py);
  float piece = step(abs(c.y), 0.5) * step(-0.5, c.x) * step(c.x, 2.5) + step(abs(c.x - 1.0), 0.5) * step(abs(c.y - 1.0), 0.5);
  float on = max(step(g.y, hgt - 1.0), min(piece, 1.0));
  // Each block is bevelled, lit from up left, with a soft gloss.
  vec3 bc = mix(hue(h21(vec2(piece > 0.5 ? pk : g.x, piece > 0.5 ? cyc + 9.0 : floor(g.y / 2.0) + cyc))), vec3(1.0), 0.1);
  float tl = smoothstep(0.2, 0.0, min(f.x, 1.0 - f.y)), br = smoothstep(0.2, 0.0, min(1.0 - f.x, f.y));
  vec3 blk = bc * (0.75 + 0.5 * tl - 0.45 * br) + vec3(1.0) * 0.18 * exp(-length(f - vec2(0.3, 0.7)) * 6.0);
  float flash = smoothstep(11.3, 11.6, tt) * (1.0 - smoothstep(11.8, 12.0, tt));
  return mix(col, mix(blk, vec3(1.0), flash * 0.7), on);
}
// A snowy fir: three tiers with snow on their tops, and a trunk.
float fiTree(vec2 q, float s, out float snow) {
  float d = sdBox(q - vec2(0.0, 0.02 * s), vec2(0.012, 0.03) * s, 0.0);
  snow = 0.0;
  for (int k = 0; k < 3; k++) {
    float fk = float(k), b = (0.05 + fk * 0.075) * s, w = (0.11 - fk * 0.025) * s, hgt = 0.12 * s;
    float y = q.y - b, tri = max(abs(q.x) * hgt / w + y - hgt, -y);
    d = min(d, tri * 0.7);
    snow = max(snow, fill(tri * 0.7, PX) * smoothstep(0.55, 0.65, y / hgt + 0.05 * sin(q.x * 90.0)));
  }
  return d;
}
// Snow falls on hills at the blue hour; two firs stand on the near slope.
// The far hills fade into the haze; near flakes are big and fast.
vec3 chHills(vec2 uv, float t) {
  vec3 col = mix(vec3(0.85, 0.55, 0.55), vec3(0.2, 0.25, 0.5), smoothstep(0.35, 0.95, uv.y));
  col = mix(col, vec3(0.1, 0.13, 0.32), smoothstep(0.7, 1.0, uv.y));
  // Three hills, far to near; each is lit from the left.
  for (int k = 0; k < 3; k++) {
    float fk = float(k), x = uv.x * (3.0 + fk * 2.0) + fk * 1.7;
    float h = 0.55 - fk * 0.12 + 0.07 * sin(x) + 0.03 * sin(x * 2.3 + 1.0), sl = 0.07 * cos(x) + 0.069 * cos(x * 2.3 + 1.0);
    vec3 hc = mix(vec3(0.55, 0.6, 0.8), vec3(0.93, 0.95, 1.0), fk / 2.0) * (0.85 - 0.6 * sl);
    col = mix(col, mix(hc, col, 0.45 - fk * 0.22), fill((uv.y - h) * 0.9, PX));
  }
  // Two firs on the near slope, and their shadows.
  vec2 q = (uv - vec2(0.72, 0.33)) * ASP;
  float sn1, sn2, f1 = fiTree(q, 1.0, sn1), f2 = fiTree(q - vec2(-0.16, 0.02), 0.65, sn2);
  col *= 1.0 - 0.25 * fill(length((q - vec2(0.06, 0.0)) * vec2(1.0, 4.0)) - 0.09, 0.03);
  vec3 fc = vec3(0.08, 0.22, 0.17) * (0.8 + 0.4 * smoothstep(0.02, -0.04, q.x));
  col = mix(col, fc, fill(min(f1, f2), PX));
  col = mix(col, vec3(0.92, 0.94, 1.0), max(sn1, sn2));
  // Snow in three layers; the near flakes are big, soft and quick.
  for (int i = 0; i < 3; i++) {
    float fi = float(i), sc = 32.0 - fi * 10.0;
    vec2 fq = uv * vec2(sc * 1.33, sc) + vec2(sin(t * 0.7 + fi) * 0.6, t * (1.2 + fi * 0.9));
    vec2 id = floor(fq), f = fract(fq) - 0.5 - (vec2(h21(id + fi), h21(id + 3.0)) - 0.5) * 0.5;
    col = mix(col, vec3(1.0), step(0.8, h21(id + fi * 7.0)) * smoothstep(0.22 + fi * 0.04, 0.1, length(f)) * (0.7 + 0.15 * fi));
  }
  return col;
}
// A night skyline in three layers under a big moon.
// Windows switch on and off; a mast blinks red.
vec3 chCity(vec2 uv, float t) {
  vec3 col = mix(vec3(0.4, 0.14, 0.35), vec3(0.04, 0.03, 0.14), smoothstep(0.15, 0.85, uv.y));
  vec2 mp = (uv - vec2(0.78, 0.78)) * ASP;
  col += vec3(0.6, 0.55, 0.5) * 0.25 * exp(-length(mp) * 6.0);
  col = mix(col, vec3(1.0, 0.93, 0.78) * (1.0 - 0.12 * smoothstep(0.5, 0.65, fbm(mp * 20.0))), fill(length(mp) - 0.075, PX));
  for (int L = 0; L < 3; L++) {
    float fl = float(L), w = 0.08 + 0.035 * fl, bx = floor(uv.x / w + fl * 3.3), fx = fract(uv.x / w + fl * 3.3);
    float hb = 0.62 - 0.17 * fl + (0.2 - 0.04 * fl) * (h21(vec2(bx, fl)) - 0.5);
    // A gap between towers lets the layer behind show.
    float wide = step(0.06, fx) * step(fx, 0.94 - 0.2 * step(0.6, h21(vec2(bx, fl + 9.0))));
    if (uv.y < hb && wide > 0.5) {
      float haze = 0.55 - fl * 0.27;
      col = mix(vec3(0.05 + 0.02 * fl, 0.04, 0.1) * (0.8 + 0.4 * smoothstep(0.3, 0.0, fx)), vec3(0.3, 0.15, 0.35), haze);
      // Windows: three across, big enough to read.
      vec2 wn = vec2(fx * 3.0, uv.y / 0.045), wc = floor(wn);
      float lit = step(0.5, h21(wc + bx * 13.0 + fl + floor(t * 0.15 + h21(wc + bx) * 5.0)));
      float win = fill(sdBox(fract(wn) - 0.5, vec2(0.25, 0.22), 0.05), 0.08) * step(uv.y, hb - 0.03) * step(0.06, uv.y);
      vec3 wcol = mix(vec3(1.0, 0.78, 0.4), vec3(0.55, 0.75, 1.0), step(0.85, h21(wc + bx * 3.0)));
      col = mix(col, mix(wcol, vec3(0.3, 0.15, 0.35), haze), win * lit);
    }
    // The mast on the near tallest tower blinks.
    if (L == 1) {
      float b0 = floor(0.5 / w + fl * 3.3), h0 = 0.62 - 0.17 * fl + (0.2 - 0.04 * fl) * (h21(vec2(b0, fl)) - 0.5);
      vec2 bq = (uv - vec2((b0 + 0.45 - fl * 3.3) * w, h0)) * ASP;
      col = mix(col, vec3(0.1, 0.07, 0.14), fill(sdSeg(bq, vec2(0.0), vec2(0.0, 0.1)) - 0.008, PX));
      float bl = step(0.5, fract(t * 0.7));
      col += vec3(1.0, 0.15, 0.1) * bl * (fill(length(bq - vec2(0.0, 0.105)) - 0.013, PX) + 0.4 * exp(-length(bq - vec2(0.0, 0.105)) * 30.0));
    }
  }
  return col;
}
// A night highway runs to the horizon behind a car.
// Street lamps pass, a car comes the other way, and the brake lights flare.
vec3 chRoad(vec2 uv, float t) {
  const float hz = 0.55;
  vec3 col = mix(vec3(0.55, 0.22, 0.4), vec3(0.06, 0.04, 0.18), smoothstep(hz, 1.0, uv.y));
  col = mix(col, vec3(0.08, 0.05, 0.14), fill((uv.y - hz - 0.03 - 0.02 * sin(uv.x * 9.0) - 0.015 * sin(uv.x * 23.0)) * 0.8, PX));
  float run = t * 1.6;
  if (uv.y < hz) {
    float z = 0.2 / (hz - uv.y + 0.001), x = (uv.x - 0.5) * z, road = fill(abs(x) - 0.6, 0.004 * z);
    // Lamps light pools on the road as they pass.
    float pool = 0.5 + 0.5 * cos(6.2832 * (z / 1.5 + run / 1.5));
    vec3 grd = mix(vec3(0.04, 0.035, 0.05), vec3(0.13, 0.12, 0.15) + vec3(0.25, 0.14, 0.05) * pool * exp(-z * 0.25), road);
    grd = mix(grd, vec3(1.0, 0.85, 0.3), road * fill(abs(x) - 0.025, 0.004 * z) * step(0.5, fract(z * 0.8 + run * 0.8)));
    grd = mix(grd, vec3(0.85), fill(abs(abs(x) - 0.56) - 0.022, 0.004 * z));
    col = mix(grd, vec3(0.25, 0.12, 0.25), smoothstep(4.0, 14.0, z));
  }
  // The lamps: heads up on the right, nearer ones bigger.
  for (int k = 0; k < 6; k++) {
    float zl = 1.5 * (float(k) + 1.0 - fract(run / 1.5));
    vec2 lq = (uv - vec2(0.5 + 0.85 / zl, hz + 0.3 / zl)) * ASP;
    col += vec3(1.0, 0.65, 0.3) * (fill(length(lq) - 0.012 / zl, PX) + 0.25 * exp(-length(lq) * zl * 25.0));
  }
  // A car on the far lane comes toward us, its headlights growing.
  float zc = 9.0 - fract(t * 0.12) * 8.7;
  for (int s = 0; s < 2; s++) {
    vec2 hq = (uv - vec2(0.5 + (-0.35 + (float(s) - 0.5) * 0.12) / zc, hz - 0.05 / zc)) * ASP;
    col += vec3(1.0, 0.97, 0.85) * (fill(length(hq) - 0.008 / zc, PX) + 0.4 * exp(-length(hq) * zc * 18.0));
  }
  // The car ahead: a dark shape with tail lights; it brakes now and then.
  vec2 cq = (uv - vec2(0.5 + 0.05 * sin(t * 0.5), 0.36)) * ASP;
  float body = min(sdBox(cq, vec2(0.11, 0.035), 0.015), sdBox(cq - vec2(0.0, 0.045), vec2(0.07, 0.025), 0.015));
  col = mix(col, vec3(0.05, 0.05, 0.07) + vec3(0.12, 0.1, 0.12) * smoothstep(0.0, -0.04, cq.y), fill(body, PX));
  float brk = 0.5 + 0.5 * step(0.8, fract(t * 0.15));
  for (int s = 0; s < 2; s++) {
    vec2 tq = cq - vec2((float(s) - 0.5) * 0.15, 0.005);
    float dt = sdBox(tq, vec2(0.024, 0.009), 0.004);
    col = mix(col, vec3(1.0, 0.12, 0.08) * (0.5 + 0.6 * brk), fill(dt, PX));
    col += vec3(1.0, 0.1, 0.05) * 0.4 * brk * exp(-max(dt, 0.0) * 35.0);
  }
  return col;
}
// A lighthouse on its rock sweeps a beam through the sea haze.
// Waves break white at its foot; the lamp flares as it faces you.
vec3 chLight(vec2 uv, float t) {
  vec3 col = mix(vec3(0.05, 0.06, 0.15), vec3(0.12, 0.13, 0.27), uv.y);
  col += vec3(0.2, 0.22, 0.3) * 0.3 * smoothstep(0.55, 0.75, fbm(vec2(uv.x * 3.0 + t * 0.02, uv.y * 6.0)));
  vec2 top = vec2(0.3, 0.64), d = (uv - top) * ASP;
  float th = t * 1.2, face = pow(max(sin(th), 0.0), 8.0);
  // The beam: a cone in the haze, short when it turns toward you.
  vec2 bd = normalize(vec2(cos(th), 0.06));
  float c = dot(normalize(d + 1e-4), bd), bl = length(d);
  col += vec3(1.0, 0.95, 0.75) * smoothstep(0.95, 0.997, c) * 0.55 * (0.25 + 0.75 * abs(cos(th))) * exp(-bl * (1.0 + 2.0 * (1.0 - abs(cos(th)))));
  // The sea, with glints under the beam.
  if (uv.y < 0.3) {
    col = mix(vec3(0.02, 0.04, 0.1), vec3(0.06, 0.12, 0.24), uv.y / 0.3);
    float gl = step(0.72, vn(vec2(uv.x * 14.0, uv.y * 45.0 - t * 1.5)));
    col += vec3(0.5, 0.55, 0.6) * gl * (0.12 + 0.5 * exp(-abs(uv.x - top.x - cos(th) * 0.5) * 4.0) * abs(cos(th)));
  }
  // The rock, and the foam that breaks on it.
  float rock = 0.3 + 0.04 * sin(uv.x * 20.0) + 0.03 * fbm(vec2(uv.x * 10.0, 0.0)) - 1.2 * max(abs(uv.x - 0.3) - 0.14, 0.0);
  col = mix(col, vec3(0.06, 0.055, 0.07) * (0.7 + 0.6 * smoothstep(0.2, 0.32, uv.y)), fill((uv.y - rock) * 0.9, PX));
  float fo = smoothstep(0.55, 0.7, fbm(vec2(uv.x * 14.0, uv.y * 30.0 - t * 1.2))) * smoothstep(0.035, 0.0, abs(uv.y - rock + 0.005)) * (0.6 + 0.4 * sin(t * 1.3 + uv.x * 6.0));
  col = mix(col, vec3(0.85, 0.9, 0.95), fo * step(abs(uv.x - 0.3), 0.35));
  // The tower: red and white bands, a gallery and a glowing lamp room.
  vec2 q = uv - vec2(0.3, 0.31);
  float tw = sdBox(vec2(q.x * ASP.x, q.y - 0.14), vec2(0.045 - (q.y - 0.14) * 0.06, 0.14), 0.0);
  vec3 tc = mix(vec3(0.92, 0.9, 0.86), vec3(0.8, 0.15, 0.14), step(0.5, fract(q.y * 6.5))) * (0.55 + 0.6 * smoothstep(0.03, -0.03, q.x * ASP.x));
  col = mix(col, tc, fill(tw, PX));
  col = mix(col, vec3(0.1, 0.1, 0.12), fill(sdBox(d - vec2(0.0, -0.045), vec2(0.06, 0.01), 0.0), PX));
  col = mix(col, vec3(1.0, 0.92, 0.6), fill(sdBox(d, vec2(0.035, 0.032), 0.004), PX));
  col = mix(col, vec3(0.12, 0.1, 0.12), fill(length(d - vec2(0.0, 0.035)) - 0.038, PX) * step(0.035, d.y));
  // The lamp flares as the beam faces you.
  return col + vec3(1.0, 0.95, 0.75) * (0.35 * exp(-bl * 18.0) + face * (0.9 * exp(-bl * 9.0) + 0.12));
}
// The sky's fireworks at a point: rockets rise, burst, droop and fade.
vec3 fwSky(vec2 p, float t) {
  vec3 col = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    float fi = float(i), T = t * 0.4 + fi * 0.33, k = floor(T), ph = fract(T);
    vec2 c = vec2(0.25 + 0.85 * h21(vec2(k, fi)), 0.6 + 0.25 * h21(vec2(k, fi + 5.0)));
    vec3 hc = mix(hue(h21(vec2(k, fi + 9.0))), vec3(1.0), 0.15);
    if (ph < 0.25) {
      // The rocket climbs on a short bright trail.
      float u = ph / 0.25;
      vec2 rp = vec2(c.x, mix(0.1, c.y, 1.0 - (1.0 - u) * (1.0 - u)));
      col += vec3(1.0, 0.8, 0.5) * (fill(sdSeg(p, rp, rp - vec2(0.0, 0.06)) - 0.005, PX) * 0.8 + 0.2 * exp(-length(p - rp) * 40.0));
      continue;
    }
    float f = (ph - 0.25) / 0.75, fade = (1.0 - f) * (1.0 - f);
    col += hc * 0.12 * exp(-length(p - c) * 4.0) * fade;
    // Sparks streak out, slow down and fall; late ones glitter.
    for (int j = 0; j < 16; j++) {
      float a = (float(j) + 0.3 * h21(vec2(k, float(j)))) / 16.0 * 6.2832;
      vec2 dir = vec2(cos(a), sin(a)) * (0.3 + 0.06 * h21(vec2(float(j), k + fi)));
      vec2 s1 = c + dir * (1.0 - exp(-f * 4.0)) - vec2(0.0, f * f * 0.15);
      vec2 s0 = c + dir * (1.0 - exp(-max(f - 0.08, 0.0) * 4.0)) - vec2(0.0, max(f - 0.08, 0.0) * max(f - 0.08, 0.0) * 0.15);
      float d = sdSeg(p, s0, s1), gl = f > 0.6 ? step(0.4, h21(vec2(float(j), floor(t * 15.0)))) : 1.0;
      col += mix(vec3(1.0), hc, smoothstep(0.0, 0.3, f)) * (fill(d - 0.006, PX) + 0.25 * exp(-d * 50.0)) * fade * 1.4 * gl;
    }
  }
  return col;
}
// Fireworks over a harbour: rockets rise, bursts bloom and droop.
// The bursts light the smoke and shine back from the water.
vec3 chWorks(vec2 uv, float t) {
  vec2 p = uv * ASP;
  vec3 col = mix(vec3(0.05, 0.03, 0.12), vec3(0.01, 0.01, 0.05), uv.y) + fwSky(p, t);
  // The far shore: a low dark skyline.
  float sk = 0.2 + 0.05 * step(0.5, h21(vec2(floor(uv.x * 14.0), 2.0))) + 0.03 * step(0.7, h21(vec2(floor(uv.x * 31.0), 4.0)));
  col = mix(col, vec3(0.02, 0.02, 0.05), step(uv.y, sk));
  // The water mirrors the sky, darker and rippled.
  if (uv.y < 0.18) {
    vec2 m = vec2(p.x + 0.012 * sin(p.y * 80.0 + t * 3.0), 0.36 - p.y);
    col = vec3(0.01, 0.015, 0.04) + fwSky(m, t) * 0.4 * (0.6 + 0.4 * sin(p.y * 120.0 + t * 2.0));
  }
  return col;
}
// One ring of petals: distance and the place along each petal.
vec2 mdPetal(vec2 p, float n, float spin, float r0, float r1, float w) {
  float a = mod(atan(p.y, p.x) + spin, 6.2832 / n) - 3.1416 / n, r = length(p);
  vec2 q = r * vec2(cos(a), sin(a)), hl = vec2((r1 - r0) * 0.5, w);
  float d = (length((q - vec2((r0 + r1) * 0.5, 0.0)) / hl) - 1.0) * min(hl.x, hl.y);
  return vec2(d, clamp((r - r0) / (r1 - r0), 0.0, 1.0));
}
// A flower mandala breathes and turns, its rings in opposite ways.
// Petals are shaded base to tip; a ring of dots and a jewel sit inside.
vec3 chMandala(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  p /= 1.0 + 0.04 * sin(t * 0.8);
  float r = length(p);
  vec3 col = mix(vec3(0.2, 0.05, 0.25), vec3(0.04, 0.01, 0.08), smoothstep(0.0, 0.6, r));
  vec2 o = mdPetal(p, 8.0, t * 0.15, 0.2, 0.46, 0.07);
  col = mix(col, mix(vec3(0.6, 0.12, 0.35), vec3(1.0, 0.55, 0.3), o.y) * (0.7 + 0.3 * smoothstep(0.0, -0.03, o.x)), fill(o.x, PX));
  vec2 m = mdPetal(p, 16.0, -t * 0.25, 0.14, 0.28, 0.025);
  col = mix(col, mix(vec3(0.95, 0.65, 0.15), vec3(1.0, 0.95, 0.6), m.y), fill(m.x, PX));
  // A ring of dots, then the inner petals and the jewel.
  float da = mod(atan(p.y, p.x) - t * 0.2, 6.2832 / 24.0) - 3.1416 / 24.0;
  col = mix(col, vec3(0.3, 0.75, 0.95), fill(length(r * vec2(cos(da), sin(da)) - vec2(0.12, 0.0)) - 0.014, PX));
  vec2 n = mdPetal(p, 6.0, t * 0.4, 0.02, 0.1, 0.035);
  col = mix(col, mix(vec3(0.2, 0.4, 0.9), vec3(0.6, 0.85, 1.0), n.y), fill(n.x, PX));
  col = mix(col, vec3(0.75, 0.15, 0.4) + vec3(1.0) * 0.5 * exp(-length(p - vec2(-0.01, 0.012)) * 120.0), fill(r - 0.035, PX));
  return col;
}
// A tabby cat watches the pointer and blinks.
// Its pupils widen in the dark corners; its ears twitch now and then.
vec3 chCat(vec2 uv, float t, vec2 look) {
  vec2 lk = clamp(look, -1.0, 1.0);
  vec2 p = rot(-0.06 * lk.x) * ((uv - vec2(0.5, 0.42)) * ASP);
  vec3 col = mix(vec3(0.95, 0.72, 0.42), vec3(0.85, 0.5, 0.35), uv.y) * (1.0 - 0.3 * length(uv - 0.5));
  vec3 fur = vec3(0.32, 0.28, 0.36);
  // Ears: one twitches; the inner ear is pink.
  float tw = step(0.9, fract(t * 0.23)) * 0.15 * sin(t * 40.0);
  float hd = length(p / vec2(1.0, 0.85)) - 0.32, ear = 1e9, inr = 1e9;
  for (int i = 0; i < 2; i++) {
    float sg = i == 0 ? -1.0 : 1.0;
    vec2 e = rot(sg * 0.15 + (i == 1 ? tw : 0.0)) * (p - vec2(sg * 0.2, 0.26));
    ear = min(ear, max(abs(e.x) * 1.5 + e.y * 0.8 - 0.11, -e.y - 0.06));
    inr = min(inr, max(abs(e.x) * 1.5 + e.y * 0.8 - 0.07, -e.y - 0.02));
  }
  float head = min(hd, ear);
  vec3 fc = fur * (0.7 + 0.5 * smoothstep(0.3, -0.2, p.y - p.x * 0.5));
  // Tabby stripes on the brow, a pale muzzle.
  fc = mix(fc, fur * 0.45, fill(min(abs(p.x), abs(abs(p.x) - 0.05)) - 0.013, PX) * step(0.13, p.y) * step(p.y, 0.26) * step(abs(p.x), 0.08));
  fc = mix(fc, vec3(0.78, 0.74, 0.78), fill(min(length(p - vec2(-0.05, -0.1)), length(p - vec2(0.05, -0.1))) - 0.065, PX));
  col = mix(col, fc, fill(head, PX));
  col = mix(col, vec3(0.9, 0.55, 0.6), fill(inr, PX));
  // Eyes: they blink; the slit widens toward the dark corners.
  float bt = mod(t, 3.7), lid = smoothstep(0.0, 0.08, abs(bt - 0.08));
  vec2 off = lk * vec2(0.025, 0.02);
  float wide = 0.3 + 0.35 * smoothstep(0.6, 1.4, length(lk));
  for (int i = 0; i < 2; i++) {
    vec2 ec = vec2(i == 0 ? -0.12 : 0.12, 0.05), eq = p - ec;
    float eye = length(eq / vec2(1.0, max(lid, 0.06))) - 0.068;
    vec3 ir = mix(vec3(0.95, 0.85, 0.2), vec3(0.45, 0.8, 0.2), smoothstep(-0.05, 0.05, eq.y));
    ir = mix(ir, vec3(0.03), fill(length((eq - off) / vec2(wide, 1.0)) - 0.05, PX));
    ir += vec3(1.0) * 0.8 * fill(length(eq - vec2(-0.022, 0.025)) - 0.014, PX);
    col = mix(col, vec3(0.08), fill(eye - 0.008, PX));
    col = mix(col, ir, fill(eye, PX));
  }
  // Nose and mouth.
  col = mix(col, vec3(0.92, 0.48, 0.55), fill(max(abs(p.x) * 1.6 + (p.y + 0.06) * 1.0 - 0.03, -(p.y + 0.06) - 0.02), PX));
  vec2 mq = vec2(abs(p.x) - 0.025, p.y + 0.12);
  return mix(col, vec3(0.15, 0.1, 0.15), fill(abs(length(mq) - 0.025) - 0.005, PX) * step(mq.y, 0.0));
}
// A record spins on a turntable; the arm rests in the groove.
// Light sheens across the tracks; the label turns with the disc.
vec3 chVinyl(vec2 uv, float t) {
  vec2 p = (uv - vec2(0.45, 0.5)) * ASP;
  // The plinth: warm wood with a soft grain.
  vec3 col = vec3(0.32, 0.18, 0.1) * (0.8 + 0.25 * fbm(vec2(uv.x * 2.0, uv.y * 18.0))) * (0.75 + 0.35 * uv.y);
  float r = length(p), a = atan(p.y, p.x), ar = a - t * 3.5;
  col *= 1.0 - 0.4 * fill(length(p - vec2(0.015, -0.02)) - 0.44, 0.03);
  col = mix(col, vec3(0.2, 0.2, 0.22), fill(r - 0.44, PX));
  if (r < 0.42) {
    // The disc: broad tracks with gaps; the sheen stays with the light.
    float trk = smoothstep(0.004, 0.0, abs(fract((r - 0.17) / 0.06) - 0.5) - 0.44) * step(0.17, r);
    col = vec3(0.035) + 0.02 * trk;
    col += vec3(0.25, 0.26, 0.3) * (pow(max(0.0, cos((a - 0.6) * 2.0)), 6.0) * 0.6 + 0.1) * smoothstep(0.16, 0.2, r) * (0.7 + 0.3 * sin(r * 30.0));
    // The label turns: two halves and a printed bar.
    if (r < 0.15) {
      col = mix(vec3(0.9, 0.3, 0.22), vec3(1.0, 0.82, 0.3), step(0.0, sin(ar)));
      vec2 lq = rot(ar) * p;
      col = mix(col, vec3(0.15, 0.08, 0.1), fill(sdBox(lq - vec2(0.0, 0.06), vec2(0.05, 0.012), 0.004), PX));
    }
    col = mix(col, vec3(0.75), fill(r - 0.012, PX));
  }
  // The arm: a pivot, a tube and a head on the groove; it casts a shadow.
  vec2 pv = vec2(0.52, 0.32), hd = vec2(0.2 + 0.015 * sin(t * 0.2), 0.08);
  col *= 1.0 - 0.35 * fill(sdSeg(p - vec2(0.015, -0.02), pv, hd) - 0.012, 0.02);
  col = mix(col, vec3(0.15, 0.15, 0.17), fill(length(p - pv) - 0.055, PX));
  col = mix(col, vec3(0.6, 0.6, 0.65), fill(length(p - pv) - 0.035, PX));
  vec2 an = normalize(hd - pv), nn = vec2(-an.y, an.x);
  float tube = sdSeg(p, pv, hd) - 0.011;
  col = mix(col, vec3(0.75, 0.76, 0.8) * (0.7 + 0.4 * smoothstep(-0.011, 0.011, dot(p - pv, nn))), fill(tube, PX));
  return mix(col, vec3(0.2, 0.2, 0.22), fill(sdBox(rot(-atan(an.y, an.x)) * (p - hd), vec2(0.035, 0.02), 0.005), PX));
}
// A wooden metronome on a piano lid ticks once a second.
// The brass weight swings; the panel glows softly on each tick.
vec3 chMetro(vec2 uv, float t) {
  vec2 p = (uv - vec2(0.5, 0.12)) * ASP;
  vec3 col = mix(vec3(0.55, 0.42, 0.32), vec3(0.3, 0.22, 0.2), uv.y) * (1.0 - 0.3 * length(uv - vec2(0.4, 0.6)));
  // The lid: dark gloss with the body's reflection.
  if (p.y < 0.0) col = vec3(0.04, 0.03, 0.03) + vec3(0.25, 0.14, 0.08) * 0.5 * fill(abs(p.x) - 0.25 - p.y * 0.25, 0.03) * smoothstep(-0.12, 0.0, p.y);
  float ang = 0.45 * sin(t * PI), tick = exp(-abs(cos(t * PI)) * 12.0);
  // The shadow on the wall, then the body: a lit side and a shaded side.
  float body = max(abs(p.x) - 0.25 + p.y * 0.25, max(-p.y, p.y - 0.72));
  col *= 1.0 - 0.4 * fill(max(abs(p.x - 0.05) - 0.27 + p.y * 0.25, max(-p.y, p.y - 0.75)), 0.05);
  vec3 wood = mix(vec3(0.5, 0.27, 0.13), vec3(0.6, 0.34, 0.17), 0.5 + 0.5 * sin(p.y * 40.0 + 3.0 * sin(p.x * 8.0)));
  wood *= p.x < 0.0 ? 1.1 : 0.75;
  col = mix(col, wood, fill(body, PX));
  // The front panel, lit warm on each tick.
  float pan = max(abs(p.x) - 0.12 + p.y * 0.12, max(0.08 - p.y, p.y - 0.62));
  col = mix(col, vec3(0.86, 0.8, 0.66) * (0.8 + 0.12 * tick) + vec3(0.25, 0.15, 0.03) * tick, fill(pan, PX));
  col = mix(col, vec3(0.35, 0.2, 0.1), fill(length(p - vec2(0.0, 0.05)) - 0.02, PX));
  // The rod and its brass weight.
  vec2 dir = vec2(sin(ang), cos(ang));
  col = mix(col, vec3(0.8, 0.8, 0.85), fill(sdSeg(p, vec2(0.0, 0.05), dir * 0.66) - 0.009, PX));
  vec2 wq = rot(ang) * (p - dir * 0.44);
  float wd = sdBox(wq, vec2(0.05, 0.032), 0.008);
  vec3 br = vec3(0.85, 0.65, 0.25) * (0.6 + 0.6 * smoothstep(0.03, -0.03, wq.x - wq.y * 0.3));
  return mix(col, br + vec3(1.0) * 0.4 * exp(-length(wq - vec2(-0.02, 0.012)) * 60.0), fill(wd, PX));
}
// Five ribbons of light weave and twist in rainbow colours.
// Each turns as it goes: wide when face on, thin on edge.
vec3 chWaves(vec2 uv, float t) {
  vec3 col = mix(vec3(0.02, 0.01, 0.08), vec3(0.06, 0.03, 0.14), 1.0 - abs(uv.y - 0.5) * 2.0);
  for (int i = 0; i < 5; i++) {
    float fi = float(i), ph = uv.x * (4.0 + fi * 2.0) + t * (1.0 + fi * 0.3) + fi;
    float y = 0.5 + 0.25 * sin(ph), tw = cos(ph * 0.5 + t * 0.7 + fi * 2.0);
    float w = 0.012 + 0.03 * abs(tw), d = abs(uv.y - y);
    vec3 hc = hue(fi / 5.0 + t * 0.05);
    float face = sqrt(max(0.0, 1.0 - (d / w) * (d / w)));
    col += hc * 0.18 * exp(-d * 30.0);
    col = mix(col, hc * (0.45 + 0.75 * face) * (0.7 + 0.3 * tw) + vec3(1.0) * 0.25 * face * face, fill(d - w, 0.006));
  }
  return col;
}
// A checker floor turns below a glowing horizon.
// The camera rises and dips; far tiles fade into the haze.
vec3 chRoto(vec2 uv, float t) {
  const float hz = 0.6;
  vec3 col = mix(vec3(0.95, 0.35, 0.55), vec3(0.08, 0.03, 0.25), smoothstep(hz, 1.0, uv.y));
  col += vec3(1.0, 0.7, 0.8) * 0.4 * exp(-abs(uv.y - hz) * 18.0);
  if (uv.y < hz) {
    float cam = 0.6 + 0.35 * sin(t * 0.5), z = cam / (hz - uv.y);
    vec2 w = rot(t * 0.4) * vec2((uv.x - 0.5) * ASP.x * z, z + t * 0.3) * 2.5;
    vec2 f = abs(fract(w) - 0.5);
    float chk = mod(floor(w.x) + floor(w.y), 2.0), edge = smoothstep(0.5, 0.46, max(f.x, f.y));
    vec3 tile = mix(vec3(0.95, 0.2, 0.5), vec3(0.1, 0.05, 0.3), chk) * (0.75 + 0.25 * edge);
    // A gloss: the bright horizon shines in the near tiles.
    tile += vec3(1.0, 0.75, 0.85) * 0.3 * exp(-abs(uv.x - 0.5) * 5.0) * (1.0 - chk * 0.6) * smoothstep(0.0, hz, uv.y);
    col = mix(tile, mix(vec3(0.55, 0.15, 0.45), col, 0.4), smoothstep(2.0, 9.0, z));
  }
  return col;
}
// A black and white spiral turns inward, down a deep well.
// The bands are ridged; the middle fades into a soft glow.
vec3 chHypno(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  float r = length(p) + 1e-3, v = fract(log(r) * 1.6 - atan(p.y, p.x) / (2.0 * PI) * 2.0 - t * 0.6);
  float band = smoothstep(0.46, 0.5, v) * smoothstep(1.0, 0.96, v) + smoothstep(0.04, 0.0, v);
  vec3 col = mix(vec3(0.04), vec3(0.95, 0.94, 0.92) * (0.8 + 0.25 * sin((v - 0.5) * 2.0 * PI * 1.0 + 1.6)), band);
  col *= 0.35 + 0.65 * smoothstep(0.0, 0.3, r);
  return mix(vec3(0.5), col, smoothstep(0.02, 0.09, r)) + vec3(0.9, 0.9, 1.0) * 0.25 * exp(-r * 18.0);
}
// The sun climbs over three mountain ranges, night to morning.
// The sky warms, mist lies in the valleys, and the ridges catch the light.
vec3 chSunrise(vec2 uv, float t) {
  float ph = fract(t * 0.04 + 0.48), sy = -0.1 + ph * 0.9, day = smoothstep(0.2, 0.8, sy);
  vec2 sp = (uv - vec2(0.5, sy)) * ASP;
  vec3 col = mix(mix(vec3(0.08, 0.06, 0.2), vec3(1.0, 0.5, 0.3), smoothstep(-0.1, 0.25, sy)), vec3(0.35, 0.6, 0.95), day);
  col = mix(col, mix(vec3(0.05, 0.05, 0.18), vec3(0.2, 0.4, 0.85), day), smoothstep(0.3, 1.0, uv.y));
  // The sun: deep orange low down, white when high; a wide glow.
  vec3 sc = mix(vec3(1.0, 0.45, 0.15), vec3(1.0, 0.97, 0.85), smoothstep(0.1, 0.5, sy));
  col += sc * 0.45 * exp(-length(sp) * 4.0) * (1.0 - 0.5 * day);
  col = mix(col, sc, fill(length(sp) - 0.09, PX));
  // Thin cloud, lit pink from below at dawn.
  float cl = smoothstep(0.6, 0.78, fbm(vec2(uv.x * 2.5 + t * 0.02, uv.y * 8.0)));
  col = mix(col, mix(vec3(1.0, 0.6, 0.6), vec3(1.0), day), cl * 0.45 * smoothstep(0.6, 0.8, uv.y));
  // Three ranges, far to near; the near ones are broader and darker.
  for (int k = 0; k < 3; k++) {
    float fk = float(k), x = uv.x * (2.2 - fk * 0.5) + fk * 2.1;
    float h = 0.36 - fk * 0.08 + (0.07 + 0.04 * fk) * (0.65 * (1.0 - abs(sin(x * 3.1416))) + 0.35 * vn(vec2(x * 3.0, fk)));
    vec3 mc = mix(vec3(0.42, 0.32, 0.55), vec3(0.12, 0.08, 0.2), fk / 2.0) * mix(0.6, 1.0, day);
    mc += sc * 0.18 * (1.0 - fk * 0.3) * smoothstep(h - 0.05, h, uv.y) * smoothstep(-0.05, 0.3, sy);
    // Mist fills the foot of each range.
    mc = mix(mc, mix(vec3(0.85, 0.65, 0.7), vec3(0.85, 0.9, 1.0), day), smoothstep(h - 0.06, h - 0.2, uv.y) * (0.55 - fk * 0.15));
    col = mix(col, mc, fill((uv.y - h) * 0.9, PX));
  }
  return col;
}
// Bubbles rise through sunlit water and wobble as they go.
// Their rims shine in film colours; far bubbles are small and soft.
vec3 chBubbles(vec2 uv, float t) {
  vec2 p = uv * ASP;
  vec3 col = mix(vec3(0.0, 0.12, 0.25), vec3(0.05, 0.4, 0.55), uv.y);
  col += vec3(0.3, 0.6, 0.6) * 0.12 * smoothstep(0.3, 1.0, uv.y) * (0.5 + 0.5 * sin(p.x * 9.0 - p.y * 3.0 + t * 0.3));
  for (int i = 0; i < 12; i++) {
    float fi = float(i), sz = h21(vec2(fi, 4.0)), sp = 0.06 + 0.12 * sz;
    float y = fract(h21(vec2(fi, 2.0)) + t * sp) * 1.3 - 0.15;
    vec2 c = vec2(h21(vec2(fi, 3.0)) * 1.33 + 0.03 * sin(t * 2.0 + fi), y);
    float r = 0.02 + 0.055 * sz, soft = 0.004 + 0.01 * (1.0 - sz);
    // A big bubble squashes as it wobbles.
    vec2 q = (p - c) / vec2(1.0 + 0.08 * sin(t * 6.0 + fi) * sz, 1.0 - 0.08 * sin(t * 6.0 + fi) * sz);
    float d = length(q), inb = 1.0 - smoothstep(r - soft, r + soft, d);
    vec3 film = hue(fract(atan(q.y, q.x) / 6.2832 + d * 8.0 + t * 0.1)) * 0.5 + 0.5;
    col = mix(col, col * 1.15 + film * 0.4 * smoothstep(r * 0.65, r, d), inb * (0.5 + 0.5 * sz));
    col += vec3(1.0) * 0.7 * fill(length(q - vec2(-0.38, 0.38) * r) - r * 0.22, soft) * (0.4 + 0.6 * sz);
  }
  return col;
}
// A hologram globe turns: land glows, the grid runs over it.
// A ring circles it with a satellite; the far side shows through faint.
vec3 chGlobe(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  vec3 col = vec3(0.01, 0.02, 0.06) + vec3(0.1, 0.4, 0.4) * 0.15 * exp(-length(p) * 3.0);
  const float R = 0.34;
  float r = length(p);
  if (r < R) {
    float z = sqrt(1.0 - r * r / (R * R));
    // Front and back faces: the back is faint and seen through.
    for (int s = 0; s < 2; s++) {
      vec3 n = vec3(p / R, s == 0 ? -z : z);
      float lon = atan(n.x, n.z) + t * 0.4, lat = asin(clamp(n.y, -1.0, 1.0));
      float land = smoothstep(0.5, 0.56, fbm(vec2(lon * 1.5, lat * 2.5) + 3.0));
      float gl = min(abs(fract(lon * 3.0 / PI + 0.5) - 0.5) * (PI / 3.0) * cos(lat), abs(fract(lat * 4.0 / PI + 0.5) - 0.5) * (PI / 4.0)) * R;
      float k = s == 0 ? 0.3 : 1.0;
      col += k * (vec3(0.1, 0.6, 0.5) * land * 0.6 + vec3(0.3, 1.0, 0.8) * fill(gl - 0.004, PX) * 0.7) * (0.4 + 0.6 * abs(n.z));
    }
    col += vec3(0.3, 1.0, 0.85) * 0.5 * pow(1.0 - z, 3.0);
  }
  col += vec3(0.3, 1.0, 0.8) * fill(abs(r - R) - 0.004, PX) * 0.6;
  // The ring: tilted, with a satellite riding it; its far half is hidden.
  vec2 rq = rot(0.3) * p;
  float ring = abs(length(rq / vec2(1.0, 0.25)) - 0.46) * 0.25, a = t * 0.6;
  float hide = step(rq.y, 0.0) + step(R, r);
  col += vec3(0.4, 0.8, 1.0) * fill(ring - 0.003, PX) * 0.7 * min(hide, 1.0);
  vec2 sat = rot(-0.3) * vec2(cos(a) * 0.46, sin(a) * 0.115);
  float sv = max(step(sin(a), 0.0), step(R, length(sat)));
  return col + vec3(1.0, 0.95, 0.7) * (fill(length(p - sat) - 0.014, PX) + 0.3 * exp(-length(p - sat) * 40.0)) * sv;
}
// A traffic light on a wet night street cycles through its colours.
// Each lamp fades up and down; its colour lights the hoods and the road.
vec3 chTraffic(vec2 uv, float t) {
  vec2 p = (uv - vec2(0.5, 0.55)) * ASP;
  float ph = mod(t, 8.0);
  vec3 on = vec3(smoothstep(4.5, 4.7, ph) * (1.0 - smoothstep(7.8, 8.0, ph)), smoothstep(3.5, 3.7, ph) * (1.0 - smoothstep(4.5, 4.7, ph)), smoothstep(0.0, 0.2, ph) * (1.0 - smoothstep(3.5, 3.7, ph)));
  vec3 lc[3] = vec3[3](vec3(1.0, 0.15, 0.1), vec3(1.0, 0.65, 0.1), vec3(0.2, 1.0, 0.45));
  vec3 glow = lc[0] * on.x + lc[1] * on.y + lc[2] * on.z;
  // The street: blurred lamps and a wet road that mirrors the light.
  vec3 col = mix(vec3(0.03, 0.03, 0.08), vec3(0.08, 0.07, 0.16), uv.y);
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    vec2 b = vec2(h21(vec2(fi, 1.0)) * 1.33, 0.25 + 0.4 * h21(vec2(fi, 2.0)));
    col += hue(0.08 + 0.1 * h21(vec2(fi, 3.0))) * 0.25 * smoothstep(0.07, 0.05, length(uv * ASP - b));
  }
  if (uv.y < 0.2) col = vec3(0.03, 0.03, 0.05) + glow * 0.35 * exp(-abs(uv.x - 0.5) * 9.0) * (0.6 + 0.4 * sin(uv.y * 90.0 + t * 2.0));
  col += glow * 0.12 * exp(-length(p) * 3.0);
  // The pole and the housing.
  col = mix(col, vec3(0.06), fill(abs(p.x) - 0.022, PX) * step(p.y, -0.3));
  col = mix(col, vec3(0.13, 0.14, 0.12) * (0.7 + 0.5 * smoothstep(0.1, -0.1, p.x)), fill(sdBox(p, vec2(0.11, 0.33), 0.04), PX));
  for (int i = 0; i < 3; i++) {
    vec2 q = p - vec2(0.0, 0.21 - float(i) * 0.21);
    float o = i == 0 ? on.x : i == 1 ? on.y : on.z;
    vec3 lamp = lc[i] * (0.12 + 0.95 * o) + vec3(1.0) * 0.35 * o * exp(-length(q - vec2(-0.02, 0.02)) * 30.0);
    col = mix(col, vec3(0.02), fill(length(q) - 0.078, PX));
    col = mix(col, lamp, fill(length(q) - 0.07, PX));
    // The hood: its underside takes the lamp's colour.
    float hood = max(abs(q.x) - 0.085, abs(q.y - 0.085) - 0.012);
    col = mix(col, vec3(0.1, 0.11, 0.1) + lc[i] * o * 0.35, fill(hood, PX));
    col += lc[i] * o * 0.35 * exp(-max(length(q) - 0.07, 0.0) * 25.0);
  }
  return col;
}
// The heart trace's height at a place along the beat.
float ecgY(float b) {
  return 0.35 * exp(-pow((b - 0.5) * 40.0, 2.0)) - 0.12 * exp(-pow((b - 0.53) * 40.0, 2.0)) + 0.05 * exp(-pow((b - 0.75) * 15.0, 2.0)) + 0.03 * exp(-pow((b - 0.3) * 20.0, 2.0));
}
// A bedside monitor: the heart trace sweeps, a pulse wave runs under it.
// The rate shows large; a heart beats with each spike.
vec3 chEcg(vec2 uv, float t) {
  vec2 p = uv * ASP;
  vec3 col = vec3(0.01, 0.03, 0.03);
  vec2 g = abs(fract(uv * vec2(12.0, 9.0)) - 0.5);
  col += vec3(0.0, 0.05, 0.04) * smoothstep(0.44, 0.5, max(g.x, g.y)) * step(uv.x, 0.74);
  // The sweep: fresh trace ahead of a gap, fading behind.
  float sw = fract(t * 0.35), x = uv.x / 0.74, age = fract(sw - x), on = step(x, 1.0) * smoothstep(0.0, 0.03, age);
  float fade = on * (1.0 - age * 0.85);
  float y1 = 0.62 + ecgY(fract(x * 1.5)) * 0.75, d1 = abs(uv.y - y1);
  col += vec3(0.3, 1.0, 0.5) * (fill(d1 - 0.007, 0.006) + 0.3 * exp(-d1 * 40.0)) * fade;
  float y2 = 0.3 + 0.07 * pow(0.5 + 0.5 * sin((x * 1.5 - 0.1) * 6.2832), 2.0), d2 = abs(uv.y - y2);
  col += vec3(0.3, 0.75, 1.0) * (fill(d2 - 0.006, 0.006) + 0.25 * exp(-d2 * 40.0)) * fade;
  // The pen: a bright dot at the head of each trace.
  for (int k = 0; k < 2; k++) {
    float py = k == 0 ? 0.62 + ecgY(fract(sw * 1.5)) * 0.75 : 0.3 + 0.07 * pow(0.5 + 0.5 * sin((sw * 1.5 - 0.1) * 6.2832), 2.0);
    vec2 dq = (uv - vec2(sw * 0.74, py)) * ASP;
    col += vec3(0.8, 1.0, 0.85) * (fill(length(dq) - 0.012, PX) + 0.4 * exp(-length(dq) * 30.0));
  }
  // The side panel: the rate and a beating heart.
  float beat = exp(-fract(sw * 1.5 - 0.5) * 8.0);
  col = mix(col, vec3(0.02, 0.05, 0.05), step(0.75, uv.x));
  int bpm = 70 + int(mod(floor(t * 0.3), 5.0));
  vec2 dq = (p - vec2(1.04, 0.5)) / 0.11;
  float dg = max(seg7(dq, bpm / 10), seg7(dq - vec2(1.3, 0.0), int(mod(float(bpm), 10.0))));
  col = mix(col, vec3(0.3, 1.0, 0.5), dg);
  vec2 hq = (p - vec2(1.15, 0.22)) / (0.08 * (1.0 + 0.2 * beat));
  col = mix(col, vec3(1.0, 0.25, 0.3) * (0.6 + 0.5 * beat), fill(sdHeart(hq), 0.04));
  return col + vec3(1.0, 0.25, 0.3) * 0.15 * beat * exp(-length(p - vec2(1.15, 0.27)) * 12.0);
}
// A newsreader talks at a glossy desk before a blue studio wall.
// A red bar and a ticker run along the foot; a live badge sits up left.
vec3 chNews(vec2 uv, float t) {
  vec2 p = uv * ASP;
  vec3 col = mix(vec3(0.12, 0.25, 0.6), vec3(0.04, 0.08, 0.28), uv.y);
  col += vec3(0.2, 0.4, 0.9) * 0.25 * smoothstep(0.03, 0.0, abs(length(p - vec2(0.3, 0.55)) - 0.32)) * step(0.25, uv.y);
  col += vec3(0.2, 0.4, 0.9) * 0.15 * smoothstep(0.03, 0.0, abs(length(p - vec2(0.3, 0.55)) - 0.2)) * step(0.25, uv.y);
  // The reader: suit, shirt and tie, then the head with hair.
  vec2 a = p - vec2(0.85, 0.0);
  float body = length((a - vec2(0.0, 0.2)) / vec2(1.0, 0.75)) - 0.26;
  col = mix(col, vec3(0.08, 0.08, 0.14) * (0.8 + 0.5 * smoothstep(0.1, -0.1, a.x)), fill(body, PX));
  col = mix(col, vec3(0.92), fill(max(abs(a.x) * 1.8 + (a.y - 0.42) * 1.0, -a.y + 0.2), PX) * step(a.y, 0.42));
  col = mix(col, vec3(0.75, 0.12, 0.15), fill(max(abs(a.x) * 3.5 + (a.y - 0.4) * 0.5, -a.y + 0.22), PX) * step(a.y, 0.4));
  vec2 hq = a - vec2(0.0, 0.56);
  col = mix(col, vec3(0.85, 0.62, 0.48) * (0.75 + 0.4 * smoothstep(0.06, -0.06, hq.x)), fill(length(hq / vec2(1.0, 1.15)) - 0.1, PX));
  col = mix(col, vec3(0.18, 0.1, 0.08), fill(max(length((hq - vec2(0.0, 0.03)) / vec2(1.0, 1.0)) - 0.11, -(hq.y - 0.04 + 0.03 * hq.x * hq.x * 50.0)), PX));
  float blink = step(0.06, mod(t, 4.1));
  col = mix(col, vec3(0.1), fill(length((vec2(abs(hq.x) - 0.04, hq.y - 0.01)) / vec2(1.0, max(blink, 0.15))) - 0.012, PX));
  float mouth = step(0.5, sin(t * 14.0)) * step(0.0, sin(t * 2.3));
  col = mix(col, vec3(0.55, 0.2, 0.2), fill(sdBox(hq - vec2(0.0, -0.05), vec2(0.025, 0.004 + 0.01 * mouth), 0.004), PX));
  // The desk, with a gloss along its top.
  if (uv.y < 0.25) col = mix(vec3(0.05, 0.06, 0.12), vec3(0.18, 0.2, 0.32), smoothstep(0.1, 0.25, uv.y)) + vec3(0.5, 0.6, 0.9) * 0.3 * smoothstep(0.02, 0.0, abs(uv.y - 0.235));
  // The red bar with headline blocks, and the ticker under it.
  if (uv.y < 0.2 && uv.y > 0.11) {
    col = mix(vec3(0.75, 0.08, 0.1), vec3(0.95, 0.15, 0.15), (uv.y - 0.11) / 0.09);
    col = mix(col, vec3(1.0), fill(sdBox(p - vec2(0.42, 0.155), vec2(0.3, 0.017), 0.004), PX));
  }
  if (uv.y < 0.11) {
    float x = uv.x + t * 0.12;
    col = vec3(0.95, 0.95, 0.97);
    col = mix(col, vec3(0.1, 0.12, 0.3), step(0.3, fract(x * 4.0)) * step(abs(uv.y - 0.055), 0.022) * step(0.25, h21(vec2(floor(x * 4.0), 2.0))));
  }
  // The live badge.
  col = mix(col, vec3(0.9, 0.1, 0.1), fill(sdBox(p - vec2(0.13, 0.9), vec2(0.08, 0.04), 0.01), PX));
  return mix(col, vec3(1.0), fill(sdBox(p - vec2(0.13, 0.9), vec2(0.05, 0.012), 0.004), PX) * (0.7 + 0.3 * step(0.5, fract(t))));
}
// Lottery balls tumble in a glass drum under studio lights.
// Now and then one drops out and rolls down the chute.
vec3 chLotto(vec2 uv, float t) {
  vec2 p = (uv - vec2(0.5, 0.56)) * ASP;
  vec3 col = mix(vec3(0.25, 0.04, 0.35), vec3(0.05, 0.02, 0.15), uv.y);
  col += vec3(0.6, 0.3, 0.9) * 0.18 * smoothstep(0.25, 0.0, abs(uv.x - 0.2 - 0.1 * (1.0 - uv.y))) * uv.y;
  col += vec3(0.3, 0.5, 1.0) * 0.18 * smoothstep(0.25, 0.0, abs(uv.x - 0.8 + 0.1 * (1.0 - uv.y))) * uv.y;
  const float R = 0.36;
  float r = length(p);
  col = mix(col, col * 0.7 + vec3(0.1, 0.1, 0.18), fill(r - R, PX));
  // The balls, each lit from up left.
  for (int i = 0; i < 9; i++) {
    float fi = float(i);
    vec2 c = vec2(sin(t * (2.0 + fi * 0.37) + fi * 2.1), cos(t * (1.7 + fi * 0.29) + fi)) * 0.25;
    vec2 q = (p - c) / 0.065;
    float d = length(q), z = sqrt(max(0.0, 1.0 - d * d));
    float dif = max(dot(vec3(q, z), normalize(vec3(-0.5, 0.6, 0.6))), 0.0);
    vec3 bc = hue(fi / 9.0) * (0.3 + 0.8 * dif) + vec3(1.0) * 0.5 * pow(dif, 12.0);
    bc = mix(bc, vec3(0.95) * (0.6 + 0.4 * dif), fill(length(q - vec2(0.15, 0.1)) - 0.4, 0.05));
    col = mix(col, bc, fill((d - 1.0) * 0.065, PX));
  }
  // The glass: a rim and two reflections.
  col += vec3(0.8, 0.85, 1.0) * (fill(abs(r - R) - 0.006, PX) * 0.6 + 0.25 * fill(length((p - vec2(-0.16, 0.18)) * vec2(1.0, 2.2)) - 0.08, 0.02));
  // The chute: a rail down to the right; a ball rolls along it.
  vec2 a0 = vec2(0.2, -0.33), a1 = vec2(0.6, -0.48);
  col = mix(col, vec3(0.55, 0.55, 0.62), fill(sdSeg(p, a0, a1) - 0.012, PX));
  float rl = fract(t * 0.2), u = smoothstep(0.0, 0.5, rl);
  vec2 bp = mix(a0, a1, u) + vec2(0.0, 0.07), bq = (p - bp) / 0.06;
  float bd = length(bq);
  vec3 rb = hue(fract(floor(t * 0.2) * 0.37)) * (0.35 + 0.8 * max(dot(vec3(bq, sqrt(max(0.0, 1.0 - bd * bd))), normalize(vec3(-0.5, 0.6, 0.6))), 0.0));
  return mix(col, rb, fill((bd - 1.0) * 0.06, PX) * step(0.05, rl) * step(rl, 0.7));
}
// A volcano erupts at night: a lava fountain, bombs and an ash cloud.
// Lava rivers run down its flanks; the fire lights the ash from below.
vec3 chVolcano(vec2 uv, float t) {
  vec3 col = mix(vec3(0.35, 0.08, 0.04), vec3(0.04, 0.02, 0.06), smoothstep(0.3, 1.0, uv.y));
  float px = uv.x - 0.5;
  // The ash cloud billows up, lit orange underneath.
  float ash = fbm(vec2(uv.x * 3.0 + sin(t * 0.1), uv.y * 2.5 - t * 0.25)) + (uv.y - 0.5) * 0.2 - abs(px) * (1.2 - uv.y);
  col = mix(col, mix(vec3(0.35, 0.12, 0.06), vec3(0.12, 0.1, 0.11), smoothstep(0.5, 0.9, uv.y)), smoothstep(0.35, 0.5, ash) * step(0.5, uv.y));
  // The cone: rock lit by its own lava.
  float cone = 0.55 - abs(px) * 1.1 + 0.02 * sin(uv.x * 25.0);
  if (uv.y < min(cone, 0.52)) {
    col = vec3(0.1, 0.07, 0.07) * (0.6 + 0.6 * smoothstep(0.3, -0.1, px)) + vec3(0.5, 0.12, 0.02) * 0.4 * exp(-length(vec2(px, uv.y - 0.5)) * 5.0);
    // Two lava rivers wind down; their crust breaks as it moves.
    for (int k = 0; k < 2; k++) {
      float sg = k == 0 ? -1.0 : 1.0, cx = sg * (0.52 - uv.y) * 0.5 + 0.03 * sin(uv.y * 18.0 + float(k) * 2.0);
      float w = 0.012 + (0.52 - uv.y) * 0.05, dl = abs(px - cx) - w;
      vec3 lv = mix(vec3(1.0, 0.75, 0.2), vec3(0.8, 0.15, 0.02), smoothstep(0.4, 0.7, fbm(vec2(px * 30.0, uv.y * 12.0 + t * 0.8))));
      col = mix(col, lv, fill(dl, PX * 1.5));
      col += vec3(1.0, 0.3, 0.05) * 0.25 * exp(-max(dl, 0.0) * 50.0);
    }
  }
  // The fountain at the crater.
  float fh = 0.08 + 0.04 * vn(vec2(t * 3.0, 0.0));
  col = mix(col, vec3(1.0, 0.8, 0.3), fill(max(abs(px) * 2.5 - (fh - (uv.y - 0.52)) * 0.4, -(uv.y - 0.5)) * 0.5, PX) * step(uv.y, 0.52 + fh));
  col += vec3(1.0, 0.45, 0.1) * 0.4 * exp(-length(vec2(px, uv.y - 0.54) * ASP) * 9.0);
  // Lava bombs arc out on glowing trails.
  for (int i = 0; i < 9; i++) {
    float fi = float(i), f = fract(t * 0.5 + fi / 9.0), k = floor(t * 0.5 + fi / 9.0);
    float vx = (h21(vec2(fi, k)) - 0.5) * 0.9;
    vec2 c = vec2(0.5 + vx * f, 0.53 + f * 0.75 - f * f * 0.85), c0 = vec2(0.5 + vx * max(f - 0.05, 0.0), 0.53 + max(f - 0.05, 0.0) * 0.75 - max(f - 0.05, 0.0) * max(f - 0.05, 0.0) * 0.85);
    float d = sdSeg(uv * ASP, c0 * ASP, c * ASP);
    col += vec3(1.0, 0.65 - f * 0.4, 0.15) * (fill(d - 0.012 * (1.0 - f * 0.5), PX) + 0.3 * exp(-d * 35.0)) * (1.0 - f * 0.6);
  }
  return col;
}
// A butterfly flies over a meadow; it flaps, then glides a moment.
// Its wings turn edge-on as they beat; bold spots edge them.
vec3 chFly(vec2 uv, float t) {
  vec3 col = mix(vec3(0.55, 0.8, 0.5), vec3(0.6, 0.85, 1.0), smoothstep(0.1, 0.7, uv.y));
  // Soft flowers out of focus in the grass below.
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    vec2 c = vec2((fi + h21(vec2(fi, 1.0))) / 8.0 * 1.33, 0.05 + 0.18 * h21(vec2(fi, 2.0)));
    col = mix(col, hue(0.9 + 0.25 * h21(vec2(fi, 3.0))) * 0.9 + 0.1, smoothstep(0.06, 0.035, length(uv * ASP - c)) * 0.7);
  }
  vec2 c = vec2(0.5 + 0.18 * sin(t * 0.5), 0.55 + 0.1 * sin(t * 1.0));
  vec2 p = rot(0.15 * sin(t * 0.5)) * ((uv - c) * ASP);
  // A beat, then a glide with the wings held open.
  float glide = smoothstep(0.6, 0.7, fract(t * 0.25)) * (1.0 - smoothstep(0.9, 1.0, fract(t * 0.25)));
  float flap = mix(0.2 + 0.8 * abs(sin(t * 7.0)), 0.95, glide);
  vec2 q = vec2(abs(p.x) / flap, p.y);
  float up = length((q - vec2(0.13, 0.07)) / vec2(1.0, 0.8)) - 0.12, lo = length((q - vec2(0.09, -0.07)) / vec2(1.0, 0.85)) - 0.08;
  float w = min(up, lo);
  vec3 wc = mix(vec3(1.0, 0.6, 0.1), vec3(0.95, 0.35, 0.05), smoothstep(0.0, 0.2, length(q))) * (0.7 + 0.3 * flap);
  wc = mix(wc, vec3(0.08, 0.05, 0.05), fill(abs(w + 0.012) - 0.014, PX * 0.8));
  wc = mix(wc, vec3(0.08, 0.05, 0.05), fill(sdSeg(q, vec2(0.02, 0.0), vec2(0.18, 0.12)) - 0.007, PX));
  for (int i = 0; i < 3; i++) wc = mix(wc, vec3(1.0), fill(length(q - vec2(0.17 + 0.04 * float(i), 0.15 - 0.05 * float(i))) - 0.013, PX));
  col *= 1.0 - 0.12 * fill(w - 0.02, 0.04);
  col = mix(col, wc, fill(w, PX));
  // The body and antennae.
  col = mix(col, vec3(0.12, 0.08, 0.06), fill(sdSeg(p, vec2(0.0, -0.11), vec2(0.0, 0.1)) - 0.014, PX));
  vec2 ap = vec2(abs(p.x), p.y);
  col = mix(col, vec3(0.12, 0.08, 0.06), fill(min(sdSeg(ap, vec2(0.005, 0.1), vec2(0.04, 0.17)) - 0.005, length(ap - vec2(0.04, 0.17)) - 0.012), PX));
  return col;
}
// A saucer hovers over a night farm and beams up a crate.
// Rim lights chase round it; the beam lights the field below.
vec3 chUfo(vec2 uv, float t) {
  vec3 col = mix(vec3(0.02, 0.04, 0.12), vec3(0.08, 0.05, 0.2), uv.y);
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    col += vec3(0.8, 0.85, 1.0) * 0.4 * exp(-length(uv * ASP - vec2(h21(vec2(fi, 4.0)) * 1.33, 0.5 + 0.5 * h21(vec2(fi, 5.0)))) * 90.0);
  }
  vec2 c = vec2(0.5 + 0.2 * sin(t * 0.4), 0.72 + 0.02 * sin(t * 2.0)), p = (uv - c) * ASP;
  // The hills, a barn with a lit window, and the beam's pool of light.
  float hill = 0.2 + 0.03 * sin(uv.x * 6.0) + 0.02 * sin(uv.x * 13.0 + 1.0);
  col = mix(col, vec3(0.05, 0.1, 0.06), fill((uv.y - hill) * 0.9, PX));
  vec2 bq = (uv - vec2(0.15, 0.24)) * ASP;
  col = mix(col, vec3(0.1, 0.04, 0.04), fill(max(sdBox(bq, vec2(0.08, 0.06), 0.0), bq.y * 0.9 + abs(bq.x) * 0.7 - 0.07), PX));
  col = mix(col, vec3(1.0, 0.8, 0.4), fill(sdBox(bq - vec2(0.0, 0.0), vec2(0.018, 0.018), 0.003), PX));
  col += vec3(0.5, 1.0, 0.6) * 0.35 * fill(length((uv - vec2(c.x, hill)) * ASP / vec2(1.0, 0.3)) - 0.12, 0.05);
  // The beam: a soft cone with rings rising through it.
  float cone = abs(p.x) - (0.05 - p.y * 0.2), inb = fill(cone, 0.02) * step(p.y, 0.0) * step(hill, uv.y);
  col += vec3(0.5, 1.0, 0.6) * inb * (0.18 + 0.12 * smoothstep(0.3, 0.7, sin(p.y * 25.0 + t * 4.0) * 0.5 + 0.5));
  // The crate rises, turning slowly.
  float lift = fract(t * 0.15);
  vec2 cq = rot(lift * 3.0) * ((uv - vec2(c.x, hill + 0.03 + lift * (c.y - hill - 0.08))) * ASP);
  col = mix(col, vec3(0.75, 0.55, 0.3) * (0.8 + 0.3 * smoothstep(0.03, -0.03, cq.x)), fill(sdBox(cq, vec2(0.032, 0.032), 0.004), PX) * step(lift, 0.92));
  col = mix(col, vec3(0.5, 0.35, 0.18), fill(min(abs(cq.x), abs(cq.y)) - 0.005, PX) * fill(sdBox(cq, vec2(0.032), 0.004), PX) * step(lift, 0.92));
  // The saucer: a lit dome on a metal disc.
  col = mix(col, vec3(0.55, 0.9, 1.0) * (0.6 + 0.6 * smoothstep(0.08, 0.0, length(p - vec2(-0.02, 0.07)))), fill(length(p - vec2(0.0, 0.035)) - 0.07, PX) * step(0.03, p.y));
  float disc = length(p / vec2(1.0, 0.28)) - 0.17;
  col = mix(col, mix(vec3(0.3, 0.3, 0.38), vec3(0.85, 0.85, 0.92), smoothstep(-0.03, 0.04, p.y)) + vec3(1.0) * 0.3 * exp(-abs(p.y - 0.012) * 80.0), fill(disc * 0.28, PX));
  for (int i = 0; i < 7; i++) {
    float a = (float(i) / 7.0 + t * 0.3) * 6.2832;
    vec2 lp = vec2(cos(a) * 0.15, -0.006 + sin(a) * 0.01);
    float lit = step(0.0, -sin(a)) * (0.5 + 0.5 * step(0.5, fract(t * 2.0 + float(i) * 0.5)));
    col = mix(col, hue(float(i) / 7.0), fill(length(p - lp) - 0.014, PX) * lit);
  }
  return col;
}
vec3 channel(int ch, vec2 uv, float t, float s, vec2 look) {
  if (ch == 25) return chTunnel(uv, t);
  if (ch == 26) return chSnake(uv, t);
  if (ch == 27) return chBlocks(uv, t);
  if (ch == 28) return chHills(uv, t);
  if (ch == 29) return chCity(uv, t);
  if (ch == 30) return chRoad(uv, t);
  if (ch == 31) return chLight(uv, t);
  if (ch == 32) return chWorks(uv, t);
  if (ch == 33) return chMandala(uv, t);
  if (ch == 34) return chCat(uv, t, look);
  if (ch == 35) return chVinyl(uv, t);
  if (ch == 36) return chMetro(uv, t);
  if (ch == 37) return chWaves(uv, t);
  if (ch == 38) return chRoto(uv, t);
  if (ch == 39) return chHypno(uv, t);
  if (ch == 40) return chSunrise(uv, t);
  if (ch == 41) return chBubbles(uv, t);
  if (ch == 42) return chGlobe(uv, t);
  if (ch == 43) return chTraffic(uv, t);
  if (ch == 44) return chEcg(uv, t);
  if (ch == 45) return chNews(uv, t);
  if (ch == 46) return chLotto(uv, t);
  if (ch == 47) return chVolcano(uv, t);
  if (ch == 48) return chFly(uv, t);
  if (ch == 49) return chUfo(uv, t);
  return chSnow(uv, t);
}
`,
`const vec2 ASP = vec2(4.0 / 3.0, 1.0);
const float PX = 1.0 / 120.0;
// Static: grain at tile pixels, a rolling bright band, a tearing sync line.
vec3 chSnow(vec2 uv, float t) {
  float f = mod(floor(t * 30.0), 97.0);
  // The sync tears: one line band slips sideways for a moment.
  float tear = step(0.92, h21(vec2(floor(t * 2.0), 5.0))) * smoothstep(0.06, 0.0, abs(uv.y - h21(vec2(floor(t * 2.0), 6.0))));
  vec2 px = floor((uv + vec2(tear * 0.08, 0.0)) * vec2(160.0, 120.0));
  float n = h21(px + f * vec2(17.0, 23.0));
  float l = h21(vec2(px.y, f));
  n = mix(n, l, 0.22);
  // A soft bright band rolls up the screen.
  float roll = 0.8 + 0.2 * sin((uv.y + t * 0.4) * 6.283) + 0.15 * smoothstep(0.1, 0.0, abs(fract(uv.y - t * 0.15) - 0.5));
  // A faint colour fringe, as on an old set.
  float c = h21(px + f * vec2(29.0, 7.0));
  vec3 col = vec3(n) + (vec3(c, 0.5, 1.0 - c) - 0.5) * 0.08;
  // The tube is darker at its edges.
  vec2 e = uv - 0.5;
  return col * roll * (1.0 - 0.6 * dot(e, e));
}
float sdHeart(vec2 p) {
  p.x = abs(p.x);
  if (p.y + p.x > 1.0) return sqrt(dot(p - vec2(0.25, 0.75), p - vec2(0.25, 0.75))) - sqrt(2.0) / 4.0;
  vec2 a = p - vec2(0.0, 1.0), b = p - 0.5 * max(p.x + p.y, 0.0);
  return sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y);
}
// A seven-segment digit in a box one wide and two tall.
float seg7(vec2 p, int d) {
  int m = d == 0 ? 63 : d == 1 ? 6 : d == 2 ? 91 : d == 3 ? 79 : d == 4 ? 102 : d == 5 ? 109 : d == 6 ? 125 : d == 7 ? 7 : d == 8 ? 127 : 111;
  float c = 0.0;
  if ((m & 1) != 0) c = max(c, fill(sdBox(p - vec2(0.5, 1.9), vec2(0.36, 0.08), 0.04), 0.03));
  if ((m & 2) != 0) c = max(c, fill(sdBox(p - vec2(0.9, 1.45), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 4) != 0) c = max(c, fill(sdBox(p - vec2(0.9, 0.55), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 8) != 0) c = max(c, fill(sdBox(p - vec2(0.5, 0.1), vec2(0.36, 0.08), 0.04), 0.03));
  if ((m & 16) != 0) c = max(c, fill(sdBox(p - vec2(0.1, 0.55), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 32) != 0) c = max(c, fill(sdBox(p - vec2(0.1, 1.45), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 64) != 0) c = max(c, fill(sdBox(p - vec2(0.5, 1.0), vec2(0.36, 0.08), 0.04), 0.03));
  return c;
}
float stars2(vec2 uv, float k) { return step(k, h21(floor(uv * vec2(160.0, 120.0)))); }
// Film grain for the old-footage channels.
float grain(vec2 uv, float t, float k) { return 1.0 - k + 2.0 * k * h21(floor(uv * vec2(160.0, 120.0)) + floor(t * 20.0)); }
// Night-vision footage through a scope: tracers climb, flak blooms.
// The city burns below; searchlights sweep; the picture is grainy.
vec3 chRaid(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  vec3 col = mix(vec3(0.03, 0.1, 0.04), vec3(0.06, 0.18, 0.07), uv.y);
  // Searchlights sweep up from the city.
  for (int i = 0; i < 2; i++) {
    float fi = float(i), a = 0.35 * sin(t * (0.3 + fi * 0.13) + fi * 2.0);
    vec2 o = vec2(-0.3 + fi * 0.55, -0.4), d = rot(a) * vec2(0.0, 1.0), q = p - o;
    float along = dot(q, d), across = abs(q.x * d.y - q.y * d.x);
    col += vec3(0.4, 0.9, 0.4) * 0.22 * smoothstep(0.02 + along * 0.08, 0.0, across) * step(0.0, along) * exp(-along * 1.2);
  }
  // Tracer streams: bold dashes climbing on arcs.
  for (int i = 0; i < 5; i++) {
    float fi = float(i), T = t * 0.5 + fi * 0.37, k = floor(T), f = fract(T);
    float x0 = 0.1 + 0.8 * h21(vec2(k, fi)), dir = (h21(vec2(k, fi + 3.0)) - 0.5) * 0.6;
    for (int j = 0; j < 5; j++) {
      float u = f - float(j) * 0.06;
      if (u < 0.0) continue;
      vec2 a = vec2(x0 + dir * u, 0.15 + u * 0.9 - u * u * 0.3), b = vec2(x0 + dir * (u + 0.025), 0.15 + (u + 0.025) * 0.9 - (u + 0.025) * (u + 0.025) * 0.3);
      float d = sdSeg(uv * ASP, a * ASP, b * ASP);
      col += vec3(0.7, 1.0, 0.6) * (fill(d - 0.006, PX) + 0.3 * exp(-d * 50.0)) * (1.0 - float(j) / 5.0);
    }
  }
  // Flak: a bright flash, then a spreading puff of smoke.
  for (int i = 0; i < 4; i++) {
    float fi = float(i), T = t * 0.6 + fi * 0.25, k = floor(T), f = fract(T);
    vec2 c = vec2(0.15 + 0.7 * h21(vec2(k, fi + 7.0)), 0.5 + 0.4 * h21(vec2(k, fi + 9.0)));
    float d = length((uv - c) * ASP);
    col += vec3(0.85, 1.0, 0.75) * smoothstep(0.03 + 0.02 * f, 0.0, d) * exp(-f * 6.0) * 1.5;
    col = mix(col, vec3(0.1, 0.22, 0.1), smoothstep(0.03 + 0.06 * f, 0.01 + 0.04 * f, d) * f * (1.0 - f) * 2.0);
  }
  // The city: rooftops with fires that flare.
  float roof = 0.12 + 0.12 * h21(vec2(floor(uv.x * 14.0), 3.0));
  col += vec3(0.5, 1.0, 0.4) * 0.35 * exp(-max(uv.y - roof, 0.0) * 12.0) * smoothstep(0.55, 0.75, vn(vec2(uv.x * 8.0, t * 0.8)));
  col = mix(col, vec3(0.01, 0.04, 0.02), step(uv.y, roof));
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    vec2 fp = vec2(0.15 + fi * 0.3 + 0.05 * h21(vec2(fi, 2.0)), 0.13);
    col += vec3(0.7, 1.0, 0.6) * (0.6 + 0.4 * vn(vec2(t * 5.0, fi))) * fill(length((uv - fp) * ASP / vec2(1.0, 1.6)) - 0.025, 0.012);
  }
  // Grain in two-pixel cells, then the scope's dark ring.
  col *= 0.85 + 0.3 * h21(floor(uv * vec2(80.0, 60.0)) + floor(t * 24.0));
  return col * smoothstep(0.66, 0.56, length(p)) + vec3(0.0, 0.02, 0.0);
}
// Bombers cross a sunset sky in formation; the horizon answers with fire.
// Bombs fall; fireballs rise into columns of smoke.
vec3 chBombers(vec2 uv, float t) {
  vec3 col = mix(vec3(0.85, 0.5, 0.3), vec3(0.25, 0.22, 0.32), smoothstep(0.15, 0.9, uv.y));
  col += vec3(1.0, 0.6, 0.3) * 0.3 * exp(-abs(uv.y - 0.2) * 8.0);
  float cl = fbm(vec2(uv.x * 2.5 - t * 0.04, uv.y * 5.0));
  col = mix(col, mix(vec3(0.55, 0.35, 0.35), vec3(0.3, 0.26, 0.32), uv.y), smoothstep(0.5, 0.72, cl) * 0.7 * smoothstep(0.3, 0.6, uv.y));
  const float gy = 0.18;
  // Fireballs on the horizon swell, then smoke climbs from them.
  for (int i = 0; i < 5; i++) {
    float fi = float(i), T = t * 0.5 + fi * 0.2, k = floor(T), f = fract(T);
    vec2 q = (uv - vec2(0.1 + 0.8 * h21(vec2(k, fi)), gy)) * ASP;
    float fb = length(q * vec2(1.0, 0.85)) - 0.08 * sqrt(f) - 0.01;
    col = mix(col, mix(vec3(1.0, 0.9, 0.5), vec3(0.9, 0.3, 0.05), f), fill(fb, 0.015) * step(0.0, q.y) * (1.0 - f));
    float sm = sdSeg(q, vec2(0.0, 0.03), vec2(0.04 * f, 0.06 + f * 0.32)) - 0.015 - 0.045 * f * clamp(q.y / 0.3, 0.3, 1.0);
    col = mix(col, vec3(0.15, 0.12, 0.13), fill(sm + 0.025 * (fbm(q * 12.0 + t) - 0.5), 0.02) * smoothstep(0.0, 0.3, f) * (1.0 - f * 0.5) * 0.8);
  }
  col = mix(col, vec3(0.12, 0.1, 0.1), fill((uv.y - gy - 0.01 * sin(uv.x * 30.0)) * 0.9, PX));
  // The formation: five bombers, each with four engines and a tail.
  for (int i = 0; i < 5; i++) {
    float fi = float(i) - 2.0;
    vec2 c = vec2(fract(t * 0.05 + 0.4) * 1.6 - 0.3 - abs(fi) * 0.06, 0.72 + fi * 0.045), q = (uv - c) * ASP;
    float plane = min(sdBox(q, vec2(0.06, 0.008), 0.007), sdBox(q - vec2(0.008, 0.0), vec2(0.012, 0.004), 0.002));
    plane = min(plane, sdBox(q - vec2(-0.054, 0.012), vec2(0.006, 0.016), 0.003));
    plane = min(plane, sdBox(q - vec2(0.005, -0.003), vec2(0.022, 0.005), 0.002));
    col = mix(col, vec3(0.08, 0.07, 0.08), fill(plane, PX * 0.7));
    // Bombs: dark drops that fall behind the plane.
    for (int j = 0; j < 2; j++) {
      float d = fract(t * 0.4 + fi * 0.3 + float(j) * 0.5);
      vec2 b = c + vec2(-d * 0.08, -d * 0.5);
      col = mix(col, vec3(0.08), fill(length((uv - b) * ASP * vec2(1.0, 0.55)) - 0.008, PX) * step(gy, b.y));
    }
  }
  return col;
}
// Old war footage: a barrage walks across mud and wire under a grey sky.
// Earth erupts in columns; the film flickers, weaves and grains.
vec3 chBarrage(vec2 uv, float t) {
  float fr = floor(t * 18.0);
  uv.y += 0.004 * (h21(vec2(fr, 1.0)) - 0.5);
  vec3 col = mix(vec3(0.5, 0.48, 0.42), vec3(0.66, 0.65, 0.6), uv.y);
  col = mix(col, vec3(0.56, 0.54, 0.5), smoothstep(0.5, 0.75, fbm(vec2(uv.x * 3.0 - t * 0.05, uv.y * 4.0))) * 0.5);
  // Broken trees on the skyline.
  for (int i = 0; i < 4; i++) {
    float fi = float(i), x = 0.12 + fi * 0.27 + 0.05 * h21(vec2(fi, 3.0)), hgt = 0.12 + 0.1 * h21(vec2(fi, 4.0));
    vec2 q = (uv - vec2(x, 0.42)) * ASP;
    float tr = min(sdSeg(q, vec2(0.0), vec2(0.02 * (h21(vec2(fi, 5.0)) - 0.5), hgt)) - 0.01, sdSeg(q, vec2(0.0, hgt * 0.6), vec2(0.05 * sign(h21(vec2(fi, 6.0)) - 0.5), hgt * 0.8)) - 0.006);
    col = mix(col, vec3(0.3, 0.28, 0.25), fill(tr, PX));
  }
  // The mud: shaded craters, a few holding sky-grey water.
  float gy = 0.42 + 0.03 * sin(uv.x * 7.0);
  float m = fbm(uv * vec2(8.0, 5.0));
  vec3 mud = mix(vec3(0.24, 0.2, 0.15), vec3(0.4, 0.34, 0.26), m) * (0.8 + 0.3 * smoothstep(0.3, 0.6, fbm(uv * vec2(8.0, 5.0) + vec2(0.05, 0.05))));
  mud = mix(mud, vec3(0.42, 0.42, 0.4), smoothstep(0.68, 0.71, fbm(uv * vec2(5.0, 9.0) + 3.0)) * step(uv.y, gy - 0.05) * 0.8);
  col = mix(col, mud, fill((uv.y - gy) * 0.9, PX));
  // Posts and a coil of wire along the near line.
  vec2 wq = vec2(fract(uv.x * 6.0) - 0.5, uv.y - 0.2);
  col = mix(col, vec3(0.15, 0.13, 0.1), fill(sdBox(wq * vec2(0.22, 1.0), vec2(0.006, 0.05), 0.0), PX));
  col = mix(col, vec3(0.18, 0.16, 0.12), fill(abs(uv.y - 0.23 - 0.02 * abs(sin(uv.x * 60.0))) - 0.005, PX) * 0.8);
  // Shells land: a flash at the foot, then a column of earth that falls.
  for (int i = 0; i < 5; i++) {
    float fi = float(i), T = t * 0.8 + fi * 0.2, k = floor(T), f = fract(T);
    vec2 q = (uv - vec2(fract(0.15 * k + h21(vec2(k, fi)) * 0.3 + fi * 0.2), gy - 0.05 * h21(vec2(k, fi + 2.0)))) * ASP;
    float h = 0.22 * sqrt(f) * (1.0 - 0.4 * f), plume = sdBox(q - vec2(0.0, h), vec2(0.04 + 0.07 * f, h), 0.045) + 0.03 * (fbm(q * 10.0 + fi) - 0.5);
    col = mix(col, vec3(0.2, 0.17, 0.13), fill(plume, 0.015) * (1.0 - f * 0.7));
    col += vec3(1.0, 0.8, 0.5) * exp(-length(q) * 18.0) * smoothstep(0.15, 0.0, f);
  }
  // Grain, flicker and a dark edge.
  col *= (0.9 + 0.15 * h21(floor(uv * vec2(80.0, 60.0)) + fr)) * (0.94 + 0.08 * h21(vec2(fr, 2.0)));
  return col * (1.0 - 0.45 * smoothstep(0.35, 0.8, length((uv - 0.5) * vec2(1.2, 1.0))));
}
// Searchlights sweep a cloudy night; flak blooms among the beams.
// A plane crosses; it shines white when a beam catches it.
vec3 chSearch(vec2 uv, float t) {
  vec2 p = uv * ASP;
  vec3 col = mix(vec3(0.02, 0.02, 0.06), vec3(0.07, 0.07, 0.14), uv.y);
  float cl = smoothstep(0.45, 0.75, fbm(vec2(uv.x * 3.0 - t * 0.03, uv.y * 5.0)));
  vec2 pl = vec2(fract(t * 0.06) * 1.7 - 0.2, 0.72 + 0.04 * sin(t * 0.3)) * ASP;
  float beams = 0.0, caught = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i), a = 1.57 + 0.6 * sin(t * (0.3 + fi * 0.13) + fi * 2.0);
    vec2 d = vec2(cos(a), sin(a)), o = vec2(0.2 + fi * 0.3, 0.08) * ASP, q = p - o;
    float along = dot(q, d), across = abs(q.x * d.y - q.y * d.x);
    beams += smoothstep(0.02 + along * 0.06, 0.0, across) * step(0.0, along) * exp(-along * 1.1);
    vec2 pq = pl - o;
    caught = max(caught, smoothstep(0.03 + dot(pq, d) * 0.06, 0.0, abs(pq.x * d.y - pq.y * d.x)));
    col += vec3(0.9, 0.9, 1.0) * 0.4 * exp(-length(q) * 20.0);
  }
  // The beams light the haze, and more where they meet cloud.
  col += vec3(0.75, 0.8, 0.9) * beams * (0.3 + 0.5 * cl);
  col = mix(col, vec3(0.12, 0.12, 0.18) + vec3(0.6, 0.62, 0.7) * beams * 0.5, cl * 0.5);
  // Flak: a flash, then a puff of grey smoke.
  for (int i = 0; i < 5; i++) {
    float fi = float(i), T = t * 0.6 + fi * 0.2, k = floor(T), f = fract(T);
    float r = length(p - vec2(0.1 + 0.8 * h21(vec2(k, fi)), 0.5 + 0.4 * h21(vec2(k, fi + 4.0))) * ASP);
    col += vec3(1.0, 0.85, 0.5) * smoothstep(0.03, 0.0, r) * smoothstep(0.15, 0.0, f) * 1.2;
    col = mix(col, vec3(0.28, 0.27, 0.3), fill(r - 0.01 - 0.04 * sqrt(f), 0.01) * step(0.1, f) * (1.0 - f) * 0.9);
  }
  // The plane, dark or caught in the light.
  vec2 q = p - pl;
  float plane = min(sdBox(q, vec2(0.05, 0.007), 0.005), min(sdBox(q - vec2(0.005, 0.0), vec2(0.012, 0.045), 0.004), sdBox(q - vec2(-0.045, 0.0), vec2(0.004, 0.015), 0.002)));
  col = mix(col, mix(vec3(0.05, 0.05, 0.07), vec3(1.0, 0.98, 0.9), caught), fill(plane, PX));
  col += vec3(1.0, 0.95, 0.85) * 0.4 * caught * exp(-length(q) * 15.0);
  return mix(col, vec3(0.01), step(uv.y, 0.06 + 0.07 * h21(vec2(floor(uv.x * 18.0), 1.0))));
}
// A battleship fires a broadside on a grey sea.
// Smoke rolls off the guns; spray columns rise far off and fall.
vec3 chFleet(vec2 uv, float t) {
  const float sea = 0.38;
  vec3 col = mix(vec3(0.62, 0.65, 0.68), vec3(0.38, 0.42, 0.5), uv.y);
  col = mix(col, vec3(0.5, 0.52, 0.56), smoothstep(0.5, 0.7, fbm(vec2(uv.x * 2.5 + t * 0.02, uv.y * 6.0))) * 0.6);
  if (uv.y < sea) {
    col = mix(vec3(0.1, 0.17, 0.24), vec3(0.3, 0.38, 0.45), pow(uv.y / sea, 2.0));
    col += vec3(0.25, 0.3, 0.35) * 0.4 * smoothstep(0.55, 0.8, vn(vec2(uv.x * 7.0 + t * 0.1, uv.y * 55.0 + t * 0.6)));
  }
  // The ship rocks a little on the swell.
  vec2 q = rot(0.02 * sin(t * 0.8)) * ((uv - vec2(0.35, sea)) * ASP);
  float hull = sdBox(q - vec2(0.0, 0.025), vec2(0.3 - max(0.0, -q.y) * 0.5, 0.032), 0.012);
  float sup = min(sdBox(q - vec2(-0.02, 0.08), vec2(0.08, 0.03), 0.006), sdBox(q - vec2(0.0, 0.13), vec2(0.03, 0.03), 0.004));
  sup = min(sup, sdBox(q - vec2(-0.07, 0.12), vec2(0.018, 0.03), 0.006));
  float tur = min(length((q - vec2(0.15, 0.065)) / vec2(1.4, 1.0)) - 0.025, length((q - vec2(-0.17, 0.065)) / vec2(1.4, 1.0)) - 0.025);
  float salvo = fract(t * 0.25), rec = 0.01 * exp(-salvo * 20.0);
  float guns = min(sdBox(rot(-0.2) * (q - vec2(0.2 - rec, 0.075)), vec2(0.06, 0.007), 0.003), sdBox(rot(-0.2) * (q - vec2(-0.1 - rec, 0.075)), vec2(0.06, 0.007), 0.003));
  col = mix(col, vec3(0.25, 0.27, 0.3) * (0.75 + 0.4 * smoothstep(-0.02, 0.1, q.y)), fill(min(min(hull, sup), min(tur, guns)), PX));
  col = mix(col, vec3(0.85, 0.9, 0.95), fill(length((q - vec2(0.3, 0.005)) / vec2(2.0, 1.0)) - 0.02, 0.01) * 0.8);
  // Funnel smoke trails back.
  float fs = length((q - vec2(-0.12 - (q.y - 0.17) * 0.6, 0.2)) / vec2(2.2, 1.0)) - 0.04 + 0.02 * (fbm(q * 10.0 - vec2(t, 0.0)) - 0.5);
  col = mix(col, vec3(0.3, 0.3, 0.32), fill(fs, 0.02) * step(0.15, q.y) * 0.7);
  // The broadside: muzzle flash, then a cloud of smoke rolling forward.
  col += vec3(1.0, 0.8, 0.4) * 1.2 * exp(-length(q - vec2(0.27, 0.1)) * 18.0) * smoothstep(0.08, 0.0, salvo);
  float sm = length(q - vec2(0.27 + salvo * 0.2, 0.1 + salvo * 0.06)) - 0.03 - salvo * 0.12 + 0.03 * (fbm(q * 8.0 + 2.0) - 0.5);
  col = mix(col, vec3(0.55, 0.55, 0.55), fill(sm, 0.02) * (1.0 - salvo) * 0.85);
  // Spray columns rise where the shells land, then fall back.
  for (int i = 0; i < 3; i++) {
    float fi = float(i), f = fract(t * 0.25 - 0.3 - fi * 0.04), h = 0.25 * sin(clamp(f * 2.0, 0.0, 1.0) * PI);
    vec2 s = (uv - vec2(0.82 + fi * 0.05, sea)) * ASP;
    float sp = sdBox(s - vec2(0.0, h * 0.5), vec2(0.016 + f * 0.03, h * 0.5), 0.012) + 0.008 * (vn(s * 60.0 + t) - 0.5);
    col = mix(col, vec3(0.92, 0.94, 0.96), fill(sp, 0.008) * step(f, 0.55) * (1.0 - smoothstep(0.35, 0.55, f) * 0.6));
  }
  return col;
}
// Late film in sepia: a steam train runs into a tunnel.
// The censor cuts to fireworks and a heart; a rating badge stays up.
vec3 chLate(vec2 uv, float t) {
  float ph = mod(t, 10.0), fr = floor(t * 18.0);
  vec2 p = uv * ASP + vec2(0.0, 0.004 * (h21(vec2(fr, 3.0)) - 0.5));
  uv = p / ASP;
  vec3 col;
  float hill = 0.25 + 0.32 * exp(-pow((uv.x - 0.8) * 3.0, 2.0));
  if (ph < 6.0) {
    col = mix(vec3(0.75, 0.65, 0.5), vec3(0.92, 0.85, 0.7), uv.y);
    col = mix(col, vec3(0.45, 0.38, 0.28) * (0.85 + 0.2 * fbm(uv * 8.0)), fill((uv.y - hill) * 0.9, PX));
    col = mix(col, vec3(0.3, 0.25, 0.2), fill(abs(uv.y - 0.19) - 0.008, PX));
    vec2 m = (uv - vec2(0.72, 0.2)) * ASP;
    col = mix(col, vec3(0.08, 0.06, 0.05), fill(max(length(m * vec2(1.0, 0.9)) - 0.1, -m.y - 0.02), PX));
    col = mix(col, vec3(0.35, 0.3, 0.24), fill(abs(length(m * vec2(1.0, 0.9)) - 0.115) - 0.015, PX) * step(-0.02, m.y));
    // The train: an engine with a stack, two coaches, turning wheels.
    float x = -0.35 + ph * 0.2;
    for (int i = 0; i < 3; i++) {
      float fi = float(i), cx = x - fi * 0.17;
      vec2 q = (uv - vec2(cx, 0.24)) * ASP;
      float car = sdBox(q, vec2(0.1, 0.045), 0.012);
      if (i == 0) car = min(min(car, sdBox(q - vec2(0.06, 0.07), vec2(0.016, 0.03), 0.004)), sdBox(q - vec2(-0.05, 0.06), vec2(0.04, 0.025), 0.006));
      vec2 w1 = q - vec2(-0.05, -0.05), w2 = q - vec2(0.05, -0.05);
      float wheels = min(length(w1), length(w2)) - 0.027;
      vec3 cc = vec3(0.2, 0.15, 0.12) * (0.8 + 0.4 * smoothstep(0.0, 0.04, q.y));
      if (i > 0) cc = mix(cc, vec3(0.6, 0.52, 0.4), fill(sdBox(vec2(fract(q.x * 10.0 + 0.5) - 0.5, q.y - 0.01), vec2(0.25, 0.018), 0.005), 0.02));
      float vis = step(uv.x, 0.64);
      col = mix(col, cc, fill(car, PX) * vis);
      col = mix(col, vec3(0.12, 0.1, 0.08), fill(wheels, PX) * vis);
      float rod = sdSeg(q, vec2(-0.05, -0.05) + 0.015 * vec2(cos(ph * 8.0), sin(ph * 8.0)), vec2(0.05, -0.05) + 0.015 * vec2(cos(ph * 8.0), sin(ph * 8.0))) - 0.005;
      col = mix(col, vec3(0.5, 0.45, 0.38), fill(rod, PX) * vis);
    }
    // Steam puffs from the stack, rising and swelling.
    for (int j = 0; j < 5; j++) {
      float f = fract(t * 0.8 + float(j) * 0.2);
      vec2 c = vec2(x + 0.05 - f * 0.25, 0.34 + f * 0.25);
      col = mix(col, vec3(0.94, 0.92, 0.87), fill(length((uv - c) * ASP) - 0.02 - 0.05 * f + 0.01 * (vn(uv * 40.0) - 0.5), 0.012) * (1.0 - f) * step(c.x, 0.7));
    }
  } else {
    col = vec3(0.05, 0.04, 0.08);
    col = mix(col, vec3(0.12, 0.09, 0.08), fill((uv.y - hill) * 0.9, PX));
    for (int i = 0; i < 2; i++) {
      float fi = float(i), f = fract((ph - 6.0) / 2.0 + fi * 0.5);
      vec2 c = vec2(0.35 + fi * 0.4, 0.68) * ASP;
      for (int j = 0; j < 14; j++) {
        float a = float(j) / 14.0 * 2.0 * PI;
        vec2 s1 = c + vec2(cos(a), sin(a)) * f * 0.3 - vec2(0.0, f * f * 0.08), s0 = c + vec2(cos(a), sin(a)) * max(f - 0.07, 0.0) * 0.3;
        float d = sdSeg(p, s0, s1);
        col += mix(vec3(1.0, 0.45, 0.6), vec3(1.0, 0.85, 0.45), fi) * (fill(d - 0.006, PX) + 0.25 * exp(-d * 50.0)) * (1.0 - f) * 1.3;
      }
    }
    float hb = step(8.0, ph) * (1.0 + 0.08 * sin(t * 8.0));
    col = mix(col, vec3(1.0, 0.3, 0.45), fill(sdHeart((p - vec2(0.67, 0.33)) / (0.12 * hb + 1e-3)), 0.04) * step(8.0, ph));
  }
  // The rating badge sits in the corner throughout.
  vec2 b = p - vec2(1.16, 0.86);
  col = mix(col, vec3(0.85, 0.1, 0.12), fill(length(b) - 0.1, PX));
  col = mix(col, vec3(1.0), max(seg7((b - vec2(-0.08, -0.06)) / 0.06, 1), seg7((b - vec2(0.005, -0.06)) / 0.06, 8)));
  col *= (0.92 + 0.12 * h21(floor(uv * vec2(80.0, 60.0)) + fr)) * (0.95 + 0.06 * h21(vec2(fr, 2.0)));
  return col * (1.0 - 0.4 * smoothstep(0.4, 0.85, length((uv - 0.5) * vec2(1.2, 1.0))));
}
// A steamed-up window: a finger traces a heart, and drips run from it.
// Two shadows lean together behind the blind; the fog creeps back.
vec3 chSteam(vec2 uv, float t) {
  vec2 p = uv * ASP;
  float cyc = fract(t / 12.0), trace = clamp(cyc * 3.0, 0.0, 1.0), refog = smoothstep(0.75, 1.0, cyc);
  // The room behind: a warm lamp, blind slats, two shadows.
  float lean = 0.03 * smoothstep(-0.3, 1.0, sin(t * 0.4));
  vec3 room = mix(vec3(0.4, 0.12, 0.1), vec3(1.0, 0.62, 0.32), smoothstep(0.8, 0.0, length((uv - vec2(0.55, 0.6)) * ASP)));
  room *= 1.0 - 0.3 * step(0.68, uv.y) * step(0.5, fract(uv.y * 16.0));
  float s1 = min(length((p - vec2(0.55 + lean, 0.6)) / vec2(1.0, 1.15)) - 0.08, sdBox(p - vec2(0.53 + lean * 0.5, 0.26), vec2(0.1, 0.22), 0.08));
  float s2 = min(length((p - vec2(0.79 - lean, 0.58)) / vec2(1.0, 1.15)) - 0.075, sdBox(p - vec2(0.81 - lean * 0.5, 0.24), vec2(0.1, 0.22), 0.08));
  vec3 shadow = vec3(0.16, 0.05, 0.06);
  vec3 sharp = mix(room, shadow, fill(min(s1, s2), 0.008));
  vec3 soft = mix(room, shadow, smoothstep(0.06, -0.06, min(s1, s2)) * 0.85);
  // The heart: a clear stroke traced round from the top dip.
  vec2 hq = (p - vec2(0.67, 0.5)) / 0.26 + vec2(0.0, 0.55);
  float u = fract(atan(-hq.x, hq.y - 0.55) / (2.0 * PI)), hd = abs(sdHeart(hq)) * 0.26;
  float clear = smoothstep(0.035, 0.02, hd) * step(u, trace);
  // Drips run down from the heart once it is drawn.
  for (int i = 0; i < 3; i++) {
    float fi = float(i), x0 = i == 0 ? 0.67 : i == 1 ? 0.5 : 0.84, y0 = i == 0 ? 0.37 : 0.47;
    float len = clamp((cyc - 0.36 - fi * 0.06) * 0.6, 0.0, 0.2);
    float trail = smoothstep(0.012, 0.007, abs(p.x - x0)) * step(p.y, y0) * step(y0 - len, p.y);
    clear = max(clear, max(trail, fill(length(p - vec2(x0, y0 - len)) - 0.016, PX) * step(0.001, len)));
  }
  // Old drips fall from the top of the glass.
  for (int i = 0; i < 4; i++) {
    float fi = float(i), x = 0.1 + fi * 0.33 + 0.05 * h21(vec2(fi, 2.0)), len = fract(t * 0.04 + fi * 0.37);
    clear = max(clear, smoothstep(0.011, 0.006, abs(p.x - x)) * step(1.0 - len, uv.y) * 0.85);
  }
  clear *= 1.0 - refog;
  // The fog scatters the room's light; the stroke edge holds a ridge of water.
  vec3 fogc = mix(soft * 0.85 + 0.12, vec3(0.86, 0.8, 0.78), 0.2 + 0.2 * fbm(uv * vec2(6.0, 5.0)));
  fogc += vec3(0.12) * smoothstep(0.05, 0.035, hd) * step(u, trace) * (1.0 - refog);
  vec3 col = mix(fogc, sharp, clear);
  // The sill at the foot of the window.
  col = mix(col, vec3(0.2, 0.1, 0.07) + vec3(0.3, 0.2, 0.15) * smoothstep(0.035, 0.05, uv.y), step(uv.y, 0.05));
  return col;
}
// Smooth jazz: a saxophone sways in a violet spotlight.
// Smoke drifts in the beam; notes float up from the bell.
vec3 chSax(vec2 uv, float t) {
  vec2 p = (uv - vec2(0.5, 0.42)) * ASP;
  vec3 col = mix(vec3(0.03, 0.01, 0.06), vec3(0.1, 0.03, 0.14), uv.y);
  float w = 0.1 + (0.62 - p.y) * 0.32, inc = smoothstep(0.05, -0.05, abs(p.x) - w);
  float smoke = fbm(vec2(p.x * 4.0 + sin(p.y * 3.0 + t * 0.2), p.y * 3.0 - t * 0.15));
  col += vec3(0.55, 0.25, 0.7) * inc * (0.18 + 0.3 * smoothstep(0.4, 0.8, smoke));
  col = mix(col, vec3(0.06, 0.02, 0.07) + vec3(0.6, 0.3, 0.7) * 0.5 * smoothstep(0.32, 0.0, length((p - vec2(0.0, -0.4)) / vec2(1.0, 0.3))), step(p.y, -0.32));
  // The sax sways about its foot.
  float sw = sin(t * 1.3);
  vec2 q = (rot(0.12 * sw) * (p - vec2(0.0, -0.25)) + vec2(0.0, -0.25)) / 1.15 + vec2(0.05, 0.03);
  float body = sdSeg(q, vec2(0.02, 0.36), vec2(0.04, -0.12)) - 0.025 - 0.02 * smoothstep(0.3, -0.1, q.y);
  body = min(body, length(q - vec2(0.1, -0.16)) - 0.075);
  body = min(body, sdSeg(q, vec2(0.04, -0.12), vec2(0.12, -0.2)) - 0.06);
  body = min(body, sdSeg(q, vec2(0.15, -0.16), vec2(0.16, -0.04)) - 0.05);
  body = min(body, length(q - vec2(0.16, -0.02)) - 0.07);
  body = min(body, sdSeg(q, vec2(0.02, 0.36), vec2(-0.08, 0.44)) - 0.012);
  // Brass: bright in the core of each tube, violet at the rim.
  float dep = clamp(-body / 0.03, 0.0, 1.0);
  vec3 brass = mix(vec3(0.5, 0.28, 0.05), vec3(1.0, 0.82, 0.4), 0.3 + 0.7 * sqrt(dep)) + vec3(0.5, 0.2, 0.6) * 0.4 * (1.0 - dep);
  brass += vec3(1.0, 0.95, 0.8) * 0.45 * smoothstep(0.8, 1.0, dep) * step(q.x, 0.08);
  col = mix(col, brass, fill(body, PX));
  col = mix(col, vec3(0.05, 0.03, 0.04), fill(sdSeg(q, vec2(-0.08, 0.44), vec2(-0.11, 0.46)) - 0.015, PX));
  // The bell's dark mouth and its lit rim.
  float mouth = length(q - vec2(0.165, 0.0)) - 0.05;
  col = mix(col, vec3(1.0, 0.9, 0.6), fill(abs(mouth - 0.008) - 0.006, PX) * 0.7);
  col = mix(col, vec3(0.1, 0.05, 0.03), fill(mouth, PX));
  // Pearl keys down the body.
  for (int i = 0; i < 5; i++) {
    vec2 k = q - vec2(0.0, 0.25 - float(i) * 0.075);
    col = mix(col, vec3(0.3, 0.2, 0.05), fill(length(k) - 0.022, PX));
    col = mix(col, vec3(0.95, 0.9, 0.85), fill(length(k) - 0.014, PX));
  }
  // A glint crosses the bell rim at the end of each sway.
  vec2 g = q - vec2(0.12, 0.03);
  float gl = smoothstep(0.6, 1.0, abs(sw)) * (smoothstep(0.012, 0.0, abs(g.y)) * smoothstep(0.07, 0.0, abs(g.x)) + smoothstep(0.012, 0.0, abs(g.x)) * smoothstep(0.07, 0.0, abs(g.y)));
  col += vec3(1.0, 0.95, 0.85) * gl;
  // Notes rise from the bell and fade.
  for (int i = 0; i < 4; i++) {
    float fi = float(i), f = fract(t * 0.25 + fi * 0.25);
    vec2 n = (uv - vec2(0.7 + 0.08 * sin(f * 6.0 + fi), 0.45 + f * 0.55)) * ASP;
    float note = min(length(n / vec2(1.3, 1.0)) - 0.024, sdBox(n - vec2(0.024, 0.05), vec2(0.006, 0.05), 0.0));
    note = min(note, sdSeg(n, vec2(0.024, 0.1), vec2(0.05, 0.07)) - 0.008);
    col += vec3(1.0, 0.6, 0.85) * 0.3 * exp(-max(note, 0.0) * 40.0) * (1.0 - f);
    col = mix(col, vec3(1.0, 0.85, 0.95), fill(note, PX) * (1.0 - f));
  }
  return col;
}
// Home shopping: a red stiletto turns on a lit pedestal.
// A price burst blinks, sparkles twinkle, and the ticker runs.
vec3 chHeels(vec2 uv, float t) {
  vec2 p = uv * ASP;
  vec3 col = mix(vec3(0.98, 0.82, 0.9), vec3(0.7, 0.55, 0.85), uv.y);
  col += vec3(1.0, 0.92, 0.96) * 0.12 * smoothstep(0.2, 0.8, sin(atan(p.y - 0.4, p.x - 0.55) * 8.0 + t * 0.3));
  // The pedestal: a drum with a lit top.
  vec2 d = p - vec2(0.55, 0.26);
  float drum = min(sdBox(d - vec2(0.0, -0.07), vec2(0.26, 0.07), 0.0), length((d - vec2(0.0, -0.14)) / vec2(1.0, 0.22)) - 0.26);
  col = mix(col, vec3(0.45, 0.3, 0.55) * (0.6 + 0.45 * cos(d.x / 0.26 * 1.3)), fill(drum * 0.3, PX));
  float top = length(d / vec2(1.0, 0.22)) - 0.26;
  col = mix(col, vec3(0.92, 0.85, 0.95), fill(top * 0.25, PX));
  col = mix(col, vec3(0.7, 0.6, 0.75), fill(length(d / vec2(1.0, 0.22)) - 0.15, 0.02) * 0.6);
  // The shoe turns: its outline squeezes as it shows its side.
  float sc = cos(t * 1.0);
  vec2 q = (p - vec2(0.55, 0.3)) / 1.25;
  q = vec2(q.x / max(abs(sc), 0.15) * sign(sc), q.y);
  float sole = min(sdSeg(q, vec2(-0.2, 0.12), vec2(0.05, -0.02)), sdSeg(q, vec2(0.05, -0.02), vec2(0.2, -0.03))) - 0.014;
  float heel = sdSeg(q, vec2(-0.18, 0.11), vec2(-0.17, -0.03)) - 0.012;
  float upper = max(length((q - vec2(0.12, 0.02)) / vec2(1.6, 1.0)) - 0.075, -q.y);
  upper = min(upper, max(sdSeg(q, vec2(-0.2, 0.13), vec2(0.06, 0.03)) - 0.035, q.y - 0.13));
  float shoe = min(min(sole, heel), upper) * 1.25 * max(abs(sc), 0.15);
  vec3 red = vec3(0.85, 0.05, 0.12) * (0.55 + 0.45 * abs(sc));
  red += vec3(1.0, 0.8, 0.85) * 0.6 * exp(-length(q - vec2(0.1 * sign(sc), 0.07)) * 25.0);
  col = mix(col, red, fill(shoe, PX));
  // Sparkles twinkle round the shoe.
  for (int i = 0; i < 3; i++) {
    float fi = float(i), tw = pow(max(sin(t * 2.0 + fi * 2.1), 0.0), 4.0);
    vec2 s = p - vec2(0.3 + fi * 0.25, 0.48 + 0.1 * h21(vec2(fi, 3.0)));
    float arms = max(smoothstep(0.06, 0.0, abs(s.x) + abs(s.y) * 4.0), smoothstep(0.06, 0.0, abs(s.y) + abs(s.x) * 4.0));
    col = mix(col, vec3(1.0), arms * tw);
  }
  // The price burst turns slowly; its digits blink.
  vec2 b = rot(t * 0.3) * (p - vec2(1.08, 0.74));
  float a = atan(b.y, b.x), burst = length(b) - 0.13 - 0.035 * (1.0 - abs(fract(a * 12.0 / (2.0 * PI)) * 2.0 - 1.0));
  col = mix(col, vec3(0.6, 0.35, 0.0), fill(burst - 0.01, PX));
  col = mix(col, vec3(1.0, 0.88, 0.15), fill(burst, PX));
  float blink = step(0.5, fract(t * 1.2));
  vec2 dg = p - vec2(1.08, 0.74);
  col = mix(col, mix(vec3(0.75, 0.0, 0.1), vec3(1.0), blink), max(seg7((dg - vec2(-0.1, -0.06)) / 0.06, 9), seg7((dg - vec2(-0.01, -0.06)) / 0.06, 9)));
  // The ticker bar with chevrons running.
  col = mix(col, vec3(0.85, 0.1, 0.4), step(uv.y, 0.1));
  return mix(col, vec3(1.0), step(uv.y, 0.1) * step(0.55, fract(uv.x * 10.0 + abs(uv.y - 0.05) * 6.0 - t * 1.5)) * step(abs(uv.y - 0.05), 0.025) * 0.85);
}
// A hallway: the lights fail and return, and the figure is closer each time.
// A green exit sign glows at the far end through the dark.
vec3 chHall(vec2 uv, float t) {
  vec2 p = (uv - vec2(0.5, 0.52)) * ASP;
  float cyc = mod(t, 9.0), k = floor(cyc / 1.8);
  float on = step(0.25, fract(cyc / 1.8)) * (0.85 + 0.15 * h21(vec2(floor(t * 14.0), 2.0)));
  // A ray into a box hall: walls at x = 1, floor and ceiling at y = 0.8.
  float tx = 1.0 / max(abs(p.x), 1e-3), ty = 0.8 / max(abs(p.y), 1e-3), z = min(min(tx, ty), 9.0);
  vec2 w = p * z;
  vec3 col;
  float tube = 0.0, exitc = 0.0;
  if (z >= 9.0) {
    col = mix(vec3(0.3, 0.29, 0.25), vec3(0.16, 0.11, 0.08), step(abs(w.x), 0.35) * step(w.y, 0.2));
    exitc = step(abs(w.x), 0.25) * step(abs(w.y - 0.42), 0.09);
  } else if (tx < ty) {
    col = vec3(0.42, 0.43, 0.35);
    col = mix(col, vec3(0.24, 0.17, 0.11), step(abs(mod(z + 1.0, 3.0) - 1.5), 0.45) * step(w.y, 0.4));
    col = mix(col, vec3(0.2, 0.19, 0.16), step(w.y, -0.68));
  } else if (p.y < 0.0) {
    col = mix(vec3(0.34, 0.32, 0.28), vec3(0.2, 0.19, 0.18), mod(floor(w.x * 2.0) + floor(z * 2.0), 2.0));
  } else {
    col = vec3(0.26, 0.26, 0.24);
    tube = step(abs(w.x), 0.12) * step(mod(z, 3.0), 0.45);
  }
  // Each tube lights the stretch below it; the far end falls into dark.
  col *= 0.03 + on * exp(-z * 0.18) * (0.7 + 0.5 * exp(-abs(mod(z, 3.0) - 0.3) * 1.2));
  col += vec3(1.0, 1.0, 0.9) * tube * (0.08 + 0.92 * on);
  col += vec3(0.15, 0.9, 0.4) * exitc + vec3(0.05, 0.3, 0.12) * 0.4 * exp(-length(p - vec2(0.0, 0.047)) * 25.0);
  // The figure: pale gown, dark hair, a face and two dark eyes.
  float zf = 8.0 - k * 1.5;
  vec2 f = p * zf;
  float lf = on * (0.25 + 0.75 * exp(-zf * 0.15));
  float gown = max(abs(f.x) - 0.16 - (0.3 - f.y) * 0.12, abs(f.y + 0.25) - 0.55);
  gown = min(gown, sdSeg(vec2(abs(f.x), f.y), vec2(0.17, 0.25), vec2(0.21, -0.25)) - 0.04);
  col = mix(col, vec3(0.82, 0.82, 0.78) * lf, fill(gown / zf, PX));
  col = mix(col, vec3(0.02), fill(min(length(f - vec2(0.0, 0.5)) - 0.17, sdBox(f - vec2(0.0, 0.28), vec2(0.17, 0.2), 0.06)) / zf, PX));
  col = mix(col, vec3(0.88, 0.86, 0.82) * lf, fill((length((f - vec2(0.0, 0.48)) / vec2(0.75, 1.0)) - 0.1) / zf, PX));
  col = mix(col, vec3(0.01), fill((length(vec2(abs(f.x) - 0.035, f.y - 0.5)) - 0.022) / zf, PX));
  // A red wash at the end of each cycle; grain and a dark edge.
  col = mix(col, vec3(0.6, 0.02, 0.02) * (0.4 + col.r), step(8.6, cyc) * 0.8);
  col *= 0.88 + 0.24 * h21(floor(uv * vec2(80.0, 60.0)) + floor(t * 24.0));
  return col * (1.0 - 0.4 * smoothstep(0.4, 0.85, length((uv - 0.5) * vec2(1.2, 1.0))));
}
// Dark woods under the moon: rows of trunks fade into mist.
// Pairs of eyes open between the trees, blink, and close again.
vec3 chWoods(vec2 uv, float t) {
  vec2 p = uv * ASP;
  vec3 col = mix(vec3(0.03, 0.04, 0.07), vec3(0.08, 0.1, 0.16), uv.y);
  vec2 m = p - vec2(1.0, 0.8);
  col += vec3(0.5, 0.55, 0.7) * 0.3 * exp(-length(m) * 5.0);
  col = mix(col, vec3(0.85, 0.87, 0.8), fill(length(m) - 0.07, PX));
  for (int k = 0; k < 3; k++) {
    float fk = float(k), sc = 5.0 - fk * 1.5, cx = p.x * sc + fk * 3.7;
    float id = floor(cx), fx = fract(cx) - 0.5 - 0.3 * (h21(vec2(id, fk + 5.0)) - 0.5), w = 0.08 + 0.08 * h21(vec2(id, fk));
    // Eyes sit behind the nearest row of trunks.
    if (k == 2) {
      for (int i = 0; i < 6; i++) {
        float fi = float(i), T = t * 0.13 + fi * 0.37, ph = fract(T), n = floor(T);
        vec2 c = vec2(0.1 + 1.1 * h21(vec2(fi, n)), 0.2 + 0.4 * h21(vec2(fi + 4.0, n)));
        float open = smoothstep(0.0, 0.12, ph) * smoothstep(0.6, 0.45, ph) * step(0.04, abs(fract(t * 0.6 + fi * 0.3) - 0.5));
        vec2 q = p - c - vec2(0.01 * sin(t * 0.7 + fi), 0.0);
        vec2 e = vec2(abs(q.x) - 0.03, q.y) / vec2(1.0, max(open, 0.01));
        float d = length(e) - 0.018;
        vec3 ec = mix(vec3(1.0, 0.85, 0.2), vec3(1.0, 0.2, 0.08), step(0.5, h21(vec2(fi, 9.0))));
        col += ec * 0.35 * exp(-max(length(vec2(abs(q.x) - 0.03, q.y)) - 0.02, 0.0) * 40.0) * open;
        col = mix(col, ec, fill(d, PX) * step(0.05, open));
      }
    }
    // A trunk: misty far, black near; the near ones catch the moon.
    vec3 tc = mix(vec3(0.12, 0.14, 0.2), vec3(0.01, 0.01, 0.02), fk / 2.0);
    tc += vec3(0.25, 0.28, 0.35) * smoothstep(w - 0.05, w, fx) * fk * 0.5;
    col = mix(col, tc, step(abs(fx), w));
    col = mix(col, vec3(0.18, 0.2, 0.26), smoothstep(0.5, 0.8, fbm(vec2(p.x * 3.0 + t * 0.05 * (fk + 1.0), p.y * 8.0 + fk))) * smoothstep(0.35, 0.05, uv.y) * 0.5);
  }
  return mix(col, vec3(0.02, 0.025, 0.03), step(uv.y, 0.06 + 0.02 * vn(vec2(uv.x * 20.0, 1.0))));
}
// A tornado walks the plains under a green sky; debris circles it.
// Lightning flickers in the wall cloud; the warning bar flashes below.
vec3 chTornado(vec2 uv, float t) {
  vec3 col = mix(vec3(0.42, 0.52, 0.36), vec3(0.14, 0.19, 0.16), uv.y);
  float fl = step(0.97, h21(vec2(floor(t * 3.0), 1.0)));
  col = mix(col, vec3(0.08, 0.1, 0.09), smoothstep(0.4, 0.7, fbm(vec2(uv.x * 3.0 + t * 0.1, uv.y * 3.0))) * smoothstep(0.55, 0.75, uv.y));
  col += vec3(0.7, 0.75, 0.9) * fl * 0.35 * smoothstep(0.4, 0.9, uv.y);
  col = mix(col, vec3(0.95, 0.95, 1.0), fill(abs(uv.x - 0.82 - 0.03 * sin(uv.y * 40.0)) - 0.004, PX) * step(0.7, uv.y) * fl);
  // Rain curtains hang from the cloud on the right.
  col = mix(col, vec3(0.3, 0.36, 0.32), smoothstep(0.55, 0.85, uv.x) * smoothstep(0.85, 0.3, uv.y) * 0.4 * (0.7 + 0.3 * vn(vec2(uv.x * 30.0 + uv.y * 10.0, t))));
  // The plains: a farmhouse and trees on the skyline, fence posts near.
  const float gy = 0.22;
  col = mix(col, vec3(0.1, 0.12, 0.08), fill(max(sdBox((uv - vec2(0.15, gy + 0.03)) * ASP, vec2(0.05, 0.035), 0.0), (uv.y - gy - 0.06) + abs(uv.x - 0.15) * 0.6 - 0.02), PX));
  col = mix(col, vec3(0.1, 0.12, 0.08), fill(length((uv - vec2(0.27, gy + 0.04)) * ASP) - 0.04, PX));
  col = mix(col, vec3(0.32, 0.33, 0.2) * (0.8 + 0.2 * vn(uv * vec2(40.0, 10.0))), step(uv.y, gy));
  col = mix(col, vec3(0.12, 0.12, 0.08), step(abs(fract(uv.x * 8.0) - 0.5), 0.03) * step(abs(uv.y - 0.15), 0.035));
  // The funnel: a turning cylinder, banded, widening into the cloud.
  float cx = 0.5 + 0.15 * sin(t * 0.3);
  float y = (uv.y - gy) / 0.6, xc = cx + 0.05 * sin(y * 5.0 + t * 2.0) * y, w = 0.02 + 0.14 * y * y;
  float u = (uv.x - xc) / w, z = sqrt(max(1.0 - u * u, 0.0));
  vec3 fc = mix(vec3(0.2, 0.22, 0.19), vec3(0.52, 0.54, 0.46), 0.3 + 0.5 * z - 0.25 * u);
  fc *= 0.85 + 0.15 * step(0.5, fract(y * 8.0 - t * 2.0 + asin(clamp(u, -1.0, 1.0)) * 0.6));
  col = mix(col, fc, smoothstep(1.0, 0.85, abs(u)) * step(0.0, y) * step(y, 1.0));
  // A dust cloud boils at the foot.
  vec2 dq = (uv - vec2(cx, gy + 0.02)) * ASP;
  col = mix(col, vec3(0.38, 0.34, 0.26), fill(length(dq / vec2(1.6, 0.8)) - 0.08 + 0.04 * (fbm(dq * 12.0 + vec2(t, 0.0)) - 0.5), 0.02) * 0.85);
  // Debris circles the funnel and hides behind it.
  for (int i = 0; i < 8; i++) {
    float fi = float(i), a = t * 3.0 + fi * 0.8, h = fract(t * 0.3 + fi * 0.13);
    vec2 d = vec2(cx + 0.05 * sin(h * 5.0 + t * 2.0) * h + cos(a) * (0.05 + h * 0.15), gy + h * 0.5);
    vec2 r = rot(a * 2.0) * ((uv - d) * ASP);
    col = mix(col, vec3(0.1), fill(sdBox(r, vec2(0.012, 0.007), 0.0), PX) * step(0.0, sin(a)));
  }
  // The warning bar: red and amber, chevrons running.
  float bar = step(uv.y, 0.1);
  col = mix(col, mix(vec3(0.8, 0.0, 0.0), vec3(1.0, 0.75, 0.0), step(0.5, fract(t * 1.5))), bar);
  return mix(col, vec3(1.0), bar * step(0.55, fract(uv.x * 10.0 + abs(uv.y - 0.05) * 6.0 - t * 1.2)) * step(abs(uv.y - 0.05), 0.025));
}
float qkTrace(float x, float t) {
  float amp = pow(0.5 + 0.5 * sin(t * 0.4 - (1.0 - x) * 2.0), 3.0);
  return 0.14 + (vn(vec2(x * 25.0 + t * 8.0, 2.0)) - 0.5) * 0.24 * amp;
}
// An earthquake sways the towers; windows go dark and dust rises.
// Below, the seismograph pen scratches a bold trace.
vec3 chQuake(vec2 uv, float t) {
  float amp = pow(0.5 + 0.5 * sin(t * 0.4), 3.0);
  float sh = (vn(vec2(t * 25.0, 1.0)) - 0.5) * 0.04 * amp;
  vec2 s = uv + vec2(sh, sh * 0.4) * 0.3;
  vec3 col = mix(vec3(0.75, 0.62, 0.5), vec3(0.45, 0.5, 0.62), s.y);
  // Towers sway from their feet; the tall ones sway more.
  for (int i = 0; i < 6; i++) {
    float fi = float(i), x0 = 0.08 + fi * 0.17, h = 0.42 + 0.25 * h21(vec2(fi, 3.0)), tilt = sh * (1.0 + fi * 0.3);
    vec2 q = s - vec2(x0 + tilt * (s.y - 0.3) * 4.0, 0.3);
    float b = step(abs(q.x), 0.055) * step(0.0, q.y) * step(q.y, h - 0.3);
    vec3 bc = mix(vec3(0.42, 0.4, 0.42), vec3(0.28, 0.27, 0.3), step(0.0, q.x)) - 0.03 * fi;
    vec2 wc = vec2(fract(q.x / 0.037 + 0.5), fract(q.y / 0.05));
    float win = step(abs(wc.x - 0.5), 0.22) * step(abs(wc.y - 0.5), 0.22) * step(q.y, h - 0.34);
    float lit = step(0.35 + 0.5 * amp, h21(floor(vec2(q.x / 0.037 + 0.5, q.y / 0.05)) + fi * 7.0 + floor(t * 4.0) * amp));
    bc = mix(bc, mix(vec3(0.15, 0.15, 0.2), vec3(1.0, 0.85, 0.45), lit), win);
    col = mix(col, bc, b);
  }
  // Dust rolls up from the streets when the shaking is strong.
  col = mix(col, vec3(0.62, 0.56, 0.48), smoothstep(0.45, 0.75, fbm(vec2(s.x * 4.0 + t * 0.3, s.y * 5.0 - t * 0.5))) * amp * smoothstep(0.65, 0.3, s.y) * 0.8);
  // The seismograph: paper rolls left; the pen marks the shaking.
  if (uv.y < 0.28) {
    col = vec3(0.95, 0.93, 0.88);
    col = mix(col, vec3(0.78, 0.82, 0.92), step(abs(fract(uv.x * 6.0 + t * 0.3) - 0.5), 0.012) * 0.8);
    float y = qkTrace(uv.x, t), sl = (qkTrace(uv.x + 0.004, t) - y) / 0.004 * 0.75;
    float d = abs(uv.y - y) / sqrt(1.0 + sl * sl);
    col = mix(col, vec3(0.1, 0.1, 0.15), smoothstep(0.014, 0.008, d) * step(uv.x, 0.85));
    col = mix(col, vec3(0.85, 0.1, 0.1), fill(length((uv - vec2(0.85, qkTrace(0.85, t))) * ASP) - 0.02, PX));
    col = mix(col, vec3(0.3, 0.3, 0.32), step(0.265, uv.y));
  }
  return col;
}
// A tsunami rolls in from the sea and curls over the seaside town.
// Its face glows teal where the sun shines through; foam tears off the lip.
vec3 chWave(vec2 uv, float t) {
  float ph = mod(t, 10.0) / 10.0;
  vec3 col = mix(vec3(0.92, 0.82, 0.7), vec3(0.45, 0.6, 0.8), uv.y);
  col += vec3(1.0, 0.9, 0.7) * 0.3 * exp(-length((uv - vec2(0.2, 0.75)) * ASP) * 4.0);
  col = mix(col, vec3(0.2, 0.42, 0.6), step(uv.y, 0.4));
  // The beach and the town: houses with red roofs, a palm or two.
  col = mix(col, vec3(0.85, 0.75, 0.55), step(uv.y, 0.26 + 0.02 * sin(uv.x * 5.0)) * smoothstep(0.75, 0.7, uv.x));
  col = mix(col, vec3(0.15, 0.35, 0.5), step(uv.y, 0.26) * smoothstep(0.7, 0.75, uv.x));
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    vec2 q = (uv - vec2(0.08 + fi * 0.15, 0.26)) * ASP;
    col = mix(col, vec3(0.95, 0.88, 0.75) * (0.85 + 0.2 * step(q.x, 0.0)), fill(sdBox(q - vec2(0.0, 0.04), vec2(0.05, 0.04), 0.0), PX));
    col = mix(col, vec3(0.75, 0.22, 0.15), fill(max(q.y - 0.12 + abs(q.x) * 0.8, 0.08 - q.y), PX));
    col = mix(col, vec3(0.2, 0.3, 0.4), fill(sdBox(q - vec2(0.015, 0.045), vec2(0.014, 0.014), 0.0), PX));
  }
  vec2 pq = (uv - vec2(0.64, 0.26)) * ASP;
  col = mix(col, vec3(0.3, 0.2, 0.12), fill(sdSeg(pq, vec2(0.0), vec2(0.02, 0.2)) - 0.008, PX));
  for (int j = 0; j < 4; j++) {
    float a = float(j) * 1.0 + 0.3 + 0.1 * sin(t * 2.0 + float(j));
    col = mix(col, vec3(0.15, 0.4, 0.2), fill(sdSeg(pq, vec2(0.02, 0.2), vec2(0.02, 0.2) + 0.08 * vec2(cos(a), sin(a) - 0.4)) - 0.01, PX));
  }
  // The wave: a wall that leans forward at the top.
  float front = 1.45 - ph * 1.7, H = 0.62, base = 0.12;
  float lip = smoothstep(base + H * 0.35, base + H, uv.y), edge = front - 0.16 * lip * lip;
  float x = uv.x - edge, h = base + H * smoothstep(-0.02, 0.1, x) * (1.0 - 0.45 * smoothstep(0.2, 0.8, x));
  float body = step(edge, uv.x) * step(uv.y, h);
  vec3 face = mix(vec3(0.03, 0.18, 0.32), vec3(0.2, 0.7, 0.72), smoothstep(base, base + H, uv.y));
  face *= 0.85 + 0.2 * fbm(vec2(uv.x * 6.0, uv.y * 3.0 - t * 0.8));
  face *= 1.0 - 0.45 * smoothstep(0.08, 0.0, x) * smoothstep(0.4, 0.9, lip) * step(uv.y, h - 0.04);
  col = mix(col, face, body);
  // Foam on the crest and the lip; spray torn off above.
  float foam = smoothstep(0.03, 0.0, abs(uv.y - h)) + smoothstep(0.025, 0.0, abs(uv.x - edge)) * smoothstep(base + H * 0.55, base + H * 0.8, uv.y);
  col = mix(col, vec3(0.95, 0.97, 1.0), clamp(foam, 0.0, 1.0) * step(edge - 0.02, uv.x) * step(uv.y, h + 0.03));
  col = mix(col, vec3(0.92, 0.95, 0.97), smoothstep(0.5, 0.75, fbm(vec2(uv.x * 8.0 + t, uv.y * 6.0))) * step(edge, uv.x + 0.05) * smoothstep(0.1, 0.0, uv.y - h) * step(h, uv.y) * 0.8);
  // The warning bar runs along the top.
  float bar = step(0.88, uv.y);
  col = mix(col, vec3(0.8, 0.05, 0.05), bar);
  return mix(col, vec3(1.0), bar * step(0.55, fract(uv.x * 10.0 + abs(uv.y - 0.94) * 6.0 + t)) * step(abs(uv.y - 0.94), 0.025));
}
// The market crashes: red candles fall, the average slides down.
// A big arrow dives; the edges glow red; the loss counts on.
vec3 chCrash(vec2 uv, float t) {
  vec3 col = mix(vec3(0.03, 0.03, 0.05), vec3(0.06, 0.05, 0.08), uv.y);
  col += vec3(0.05) * step(0.46, abs(fract(uv.y * 4.0) - 0.5));
  // The average: a smooth fall that resets to the top.
  float sx = uv.x * 12.0 + t * 1.5, ma = 0.8 - fract(sx * 0.6 / 40.0) * 0.75 - 0.01;
  col += vec3(0.6, 0.05, 0.05) * 0.14 * step(uv.y, ma) * smoothstep(0.0, 0.5, uv.y - ma + 0.5);
  // Candles: each one lower than the last, with a rare green bounce.
  float i = floor(sx), x = fract(sx);
  float lvl = 0.8 - fract(i * 0.6 / 40.0) * 0.75 + 0.06 * (h21(vec2(i, 1.0)) - 0.5);
  bool up = h21(vec2(i, 4.0)) > 0.82;
  float top = lvl + 0.01 + 0.04 * h21(vec2(i, 2.0)), bot = lvl - 0.05 - 0.04 * h21(vec2(i, 3.0));
  vec3 cc = up ? vec3(0.2, 0.9, 0.45) : vec3(0.95, 0.18, 0.15);
  col = mix(col, cc * 0.8, step(abs(x - 0.5), 0.07) * step(bot - 0.035, uv.y) * step(uv.y, top + 0.035));
  col = mix(col, cc * (0.8 + 0.3 * smoothstep(0.32, 0.0, abs(x - 0.4))), step(abs(x - 0.5), 0.32) * step(bot, uv.y) * step(uv.y, top));
  col = mix(col, vec3(1.0, 0.7, 0.2), smoothstep(0.014, 0.007, abs(uv.y - ma)));
  // The arrow dives with a soft red glow that breathes.
  float pulse = 0.5 + 0.5 * sin(t * 4.0);
  vec2 ar = rot(0.7) * ((uv - vec2(0.8, 0.62)) * ASP) / 1.3;
  float arrow = min(sdBox(ar - vec2(0.0, 0.06), vec2(0.03, 0.1), 0.0), max(abs(ar.x) * 1.2 + ar.y + 0.06, -ar.y - 0.15));
  col += vec3(1.0, 0.1, 0.1) * 0.35 * exp(-max(arrow, 0.0) * 18.0) * (0.6 + 0.4 * pulse);
  col = mix(col, vec3(0.04, 0.02, 0.03), fill(arrow - 0.016, PX));
  col = mix(col, mix(vec3(0.85, 0.1, 0.1), vec3(1.0, 0.45, 0.4), pulse), fill(arrow, PX));
  col += vec3(0.5, 0.02, 0.02) * 0.3 * pulse * smoothstep(0.35, 0.8, length((uv - 0.5) * vec2(1.2, 1.0)));
  // The loss: a minus sign and two digits that keep counting.
  vec2 q = uv * ASP;
  float dg = max(fill(sdBox(q - vec2(0.1, 0.86), vec2(0.035, 0.013), 0.0), PX), max(seg7((q - vec2(0.16, 0.78)) / 0.08, int(mod(floor(t * 3.0), 10.0))), seg7((q - vec2(0.26, 0.78)) / 0.08, int(mod(floor(t * 7.0), 10.0)))));
  return mix(col, vec3(1.0, 0.2, 0.18), dg);
}
// Pixel shades drop onto a smiley; a glint runs across them.
// The smile turns to a smirk, then the shades lift away.
vec3 chShades(vec2 uv, float t) {
  vec2 p = (uv - vec2(0.5, 0.45)) * ASP;
  vec3 col = hue(fract(t * 0.05)) * 0.35 + 0.12;
  col += 0.07 * step(0.0, sin(atan(p.y, p.x) * 10.0 + t * 0.5));
  float ph = mod(t, 6.0), land = smoothstep(2.3, 2.5, ph) * (1.0 - smoothstep(5.4, 5.6, ph));
  // The smiley: a lit yellow ball over a soft shadow.
  col *= 1.0 - 0.3 * fill(length(p - vec2(0.03, -0.04)) - 0.33, 0.04);
  float r = length(p);
  vec3 face = mix(vec3(1.0, 0.72, 0.08), vec3(1.0, 0.93, 0.5), smoothstep(0.32, 0.0, length(p - vec2(-0.1, 0.12))));
  face *= 0.78 + 0.22 * smoothstep(0.33, 0.22, r);
  col = mix(col, face, fill(r - 0.32, PX));
  vec2 m = p - vec2(0.0, 0.05);
  col = mix(col, vec3(0.3, 0.12, 0.05), fill(abs(length(m) - 0.2) - 0.022, PX) * step(m.y, -0.08 + land * 0.12 * smoothstep(0.0, 0.2, m.x)));
  col = mix(col, vec3(0.3, 0.12, 0.05), fill(length((vec2(abs(p.x), p.y) - vec2(0.1, 0.08)) / vec2(1.0, 1.5)) - 0.035, PX));
  // The shades fall in pixel steps, land, and lift at the end.
  float y = mix(0.6 - pow(min(ph / 2.4, 1.0), 2.0) * 0.56, 0.62, smoothstep(5.4, 6.0, ph));
  vec2 g = floor((p - vec2(-0.256, y)) / 0.032);
  float lens = step(0.0, g.y) * step(g.y, 2.0) * (step(0.0, g.x) * step(g.x, 6.0) + step(9.0, g.x) * step(g.x, 15.0));
  lens = max(lens, step(3.0, g.y) * step(g.y, 3.0) * step(-1.0, g.x) * step(g.x, 16.0));
  col = mix(col, vec3(0.02), min(lens, 1.0));
  // A glint sweeps the lenses once they land.
  float sw = (ph - 2.6) * 24.0 - 3.0;
  float glint = step(abs(g.x - g.y - sw), 0.5) * step(g.y, 2.0) + step(abs(g.y - 2.0), 0.0) * (step(abs(g.x - 1.0), 0.0) + step(abs(g.x - 10.0), 0.0));
  return mix(col, vec3(1.0), min(glint, 1.0) * min(lens, 1.0) * step(ph, 5.4));
}
// Buffering forever over a frozen, dimmed picture.
// The spinner turns; the bar crawls to ninety-nine and starts again.
vec3 chBuffer(vec2 uv, float t) {
  vec2 p = (uv - vec2(0.5, 0.58)) * ASP;
  vec3 col = mix(vec3(0.35, 0.5, 0.7), vec3(0.6, 0.7, 0.85), uv.y);
  col = mix(col, vec3(1.0, 0.9, 0.6), smoothstep(0.14, 0.08, length((uv - vec2(0.78, 0.78)) * ASP)));
  col = mix(col, vec3(0.3, 0.42, 0.28), smoothstep(0.03, -0.03, uv.y - 0.38 - 0.08 * sin(uv.x * 5.0 + 1.0)));
  col = mix(col, vec3(0.2, 0.3, 0.2), smoothstep(0.03, -0.03, uv.y - 0.25 - 0.05 * sin(uv.x * 8.0 + 3.0)));
  col *= 0.3;
  // The spinner: eight dots, the lead one biggest, with a soft glow.
  float lead = floor(t * 8.0);
  for (int i = 0; i < 8; i++) {
    float fi = float(i), aa = (lead - fi) / 8.0 * 2.0 * PI, k = 1.0 - fi / 8.0;
    vec2 c = 0.13 * vec2(cos(aa), sin(aa));
    col += vec3(0.6, 0.8, 1.0) * 0.12 * k * exp(-length(p - c) * 30.0);
    col = mix(col, vec3(0.95) * (0.3 + 0.7 * k), fill(length(p - c) - 0.018 - 0.012 * k, PX));
  }
  // The bar: a rounded track, a blue fill with a moving sheen.
  float prog = min(0.99, 1.0 - exp(-mod(t, 14.0) * 0.6));
  vec2 b = (uv - vec2(0.5, 0.3)) * ASP;
  float track = sdBox(b, vec2(0.34, 0.022), 0.022);
  col = mix(col, vec3(0.18, 0.18, 0.2), fill(track, PX));
  float fx = b.x + 0.34;
  vec3 fc = vec3(0.25, 0.55, 1.0) + vec3(0.5) * smoothstep(0.06, 0.0, abs(fract(fx * 2.0 - t * 0.8) - 0.5)) * 0.5;
  col = mix(col, fc, fill(track, PX) * step(fx, 0.68 * prog + 0.01));
  // The percentage, in bold digits beside the bar.
  int pc = int(prog * 100.0);
  vec2 q = uv * ASP;
  return mix(col, vec3(0.92), max(seg7((q - vec2(0.595, 0.08)) / 0.06, pc / 10), seg7((q - vec2(0.675, 0.08)) / 0.06, pc - (pc / 10) * 10)));
}
// One advert for another toy on the desk.
vec3 toyAd(int k, vec2 p, float t) {
  vec3 col;
  if (k == 0) {
    // A prism splits a white beam into a fan of colour.
    col = mix(vec3(0.05, 0.04, 0.1), vec3(0.12, 0.1, 0.2), p.y + 0.5);
    float a = atan(p.y, p.x - 0.08);
    float fan = step(0.1, p.x) * step(abs(a), 0.4) * step(length(p), 0.66);
    col = mix(col, hue(floor(clamp((a + 0.4) / 0.8, 0.0, 0.99) * 6.0) / 6.0 * 0.8) * (0.8 + 0.2 * sin(t * 3.0 - length(p) * 20.0)), fan);
    col = mix(col, vec3(1.0), fill(sdSeg(p, vec2(-0.7, 0.06), vec2(-0.08, 0.0)) - 0.012, PX));
    float tri = max(abs(p.x) * 1.73 + p.y - 0.18, -p.y - 0.17);
    col = mix(col, mix(col, vec3(0.7, 0.85, 1.0), 0.35), fill(tri, PX));
    col = mix(col, vec3(0.95), fill(abs(tri) - 0.008, PX));
  } else if (k == 1) {
    // Bubble wrap: bubbles pop one by one; each pop leaves a flat dimple.
    col = vec3(0.1, 0.3, 0.3);
    vec2 h = p * 6.0, r = vec2(1.0, 1.732), hh = r * 0.5;
    vec2 a = mod(h, r) - hh, b = mod(h - hh, r) - hh, gv = dot(a, a) < dot(b, b) ? a : b, id = h - gv;
    float pt = h21(id + floor(t / 2.5)), pop = step(pt, fract(t / 2.5) * 1.2);
    float d = length(gv);
    vec3 bub = mix(vec3(0.3, 0.8, 0.7), vec3(0.75, 1.0, 0.95), smoothstep(0.4, 0.0, length(gv - vec2(-0.12, 0.12))));
    col = mix(col, mix(bub, vec3(0.15, 0.4, 0.38), pop), fill(d - 0.4, 0.03));
    col = mix(col, vec3(1.0), fill(length(gv - vec2(-0.14, 0.14)) - 0.07, 0.03) * (1.0 - pop));
    col = mix(col, vec3(1.0), fill(d - 0.4, 0.03) * pop * smoothstep(0.08, 0.0, fract(t / 2.5) * 1.2 - pt) * 0.7);
  } else if (k == 2) {
    // A spiral galaxy turns with a bright core.
    col = vec3(0.02, 0.02, 0.06);
    vec2 q = rot(0.4) * p;
    q.y *= 1.8;
    float r = length(q), a = atan(q.y, q.x) - t * 0.4;
    float arm = pow(0.5 + 0.5 * cos(2.0 * (a - log(r + 0.02) * 3.0)), 3.0);
    col += mix(vec3(0.4, 0.5, 1.0), vec3(1.0, 0.8, 0.6), smoothstep(0.4, 0.0, r)) * arm * smoothstep(0.55, 0.05, r) * 0.9;
    col += vec3(1.0, 0.9, 0.7) * exp(-r * 12.0);
  } else if (k == 3) {
    // Pin art: a hand presses up through a bed of pins.
    col = vec3(0.12, 0.12, 0.14);
    vec2 g = fract(p * 10.0) - 0.5, id = (floor(p * 10.0) + 0.5) / 10.0;
    vec2 hc = vec2(0.1 * sin(t * 0.9), -0.05);
    vec2 hq = id - hc;
    float hand = min(length(hq / vec2(1.0, 0.85)) - 0.15, sdSeg(hq, vec2(-0.16, 0.0), vec2(-0.27, 0.12)) - 0.035);
    for (int j = 0; j < 4; j++) hand = min(hand, sdSeg(hq, vec2(-0.09 + float(j) * 0.06, 0.1), vec2(-0.09 + float(j) * 0.06, 0.28 - abs(float(j) - 1.5) * 0.03)) - 0.028);
    float lift = smoothstep(0.03, -0.03, hand);
    vec3 pin = mix(vec3(0.45, 0.46, 0.5), vec3(0.95, 0.95, 1.0), lift);
    pin *= 0.7 + 0.5 * smoothstep(0.3, 0.0, length(g - vec2(-0.12, 0.12)));
    col = mix(col, pin, fill(length(g) - 0.28 - 0.1 * lift, 0.04));
  } else {
    // Magnet balls circle and snap in and out.
    col = mix(vec3(0.15, 0.08, 0.12), vec3(0.25, 0.12, 0.2), p.y + 0.5);
    float snap = 0.3 + 0.03 * pow(abs(sin(t * 2.0)), 8.0);
    for (int i = 0; i < 12; i++) {
      float a = float(i) / 12.0 * 2.0 * PI + t * 0.3;
      vec2 c = vec2(cos(a), sin(a)) * snap;
      vec3 bc = mix(vec3(0.9, 0.2, 0.2), vec3(0.2, 0.35, 0.95), mod(float(i), 2.0));
      bc = bc * (0.6 + 0.5 * smoothstep(0.08, 0.0, length(p - c - vec2(-0.025, 0.025)))) + vec3(1.0) * 0.6 * fill(length(p - c - vec2(-0.025, 0.025)) - 0.015, 0.01);
      col = mix(col, bc, fill(length(p - c) - 0.075, PX));
    }
  }
  return col;
}
// Adverts for the other toys: prism, bubble wrap, galaxy, pin art, magnets.
// Each ad slides in over the last; a coloured frame marks each one.
vec3 chToys(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  float T = t / 2.5, f = fract(T);
  int k = int(mod(floor(T), 5.0)), kn = int(mod(floor(T) + 1.0, 5.0));
  float bx = 1.0 - smoothstep(0.88, 1.0, f) * 1.05;
  bool next = uv.x > bx;
  vec3 col = next ? toyAd(kn, p, t) : toyAd(k, p, t);
  col = mix(col, vec3(1.0), step(abs(uv.x - bx), 0.012) * step(0.88, f));
  vec3 fr = hue(float(next ? kn : k) / 5.0 + 0.05);
  return mix(col, fr, step(0.94, max(abs(uv.x - 0.5), abs(uv.y - 0.5)) * 2.0));
}
// A warm spark breathes on cream, each ray swelling in turn.
// Below it, lines of text type out and a cursor blinks.
vec3 chClaude(vec2 uv, float t) {
  vec2 p = (uv - vec2(0.5, 0.58)) * ASP;
  vec3 col = mix(vec3(0.97, 0.95, 0.9), vec3(0.9, 0.87, 0.8), smoothstep(0.1, 0.9, length((uv - vec2(0.5, 0.55)) * ASP)));
  float r = length(p), a = atan(p.y, p.x) + t * 0.1;
  float n = 12.0, k = floor(a / (2.0 * PI) * n + 0.5), ca = k / n * 2.0 * PI;
  vec2 d = vec2(cos(ca - t * 0.1), sin(ca - t * 0.1));
  float wave = 0.5 + 0.5 * sin(t * 2.0 - k * 0.5236);
  float len = (0.19 + 0.09 * h21(vec2(k, 7.0))) * (0.9 + 0.15 * wave);
  float spark = min(sdSeg(p, d * 0.03, d * len) - 0.024 - 0.008 * wave, r - 0.065);
  // A warm halo, then the spark itself.
  col = mix(col, vec3(0.98, 0.86, 0.78), fill(spark - 0.025, 0.04) * 0.4);
  col = mix(col, mix(vec3(0.8, 0.36, 0.22), vec3(0.9, 0.5, 0.34), wave * smoothstep(0.05, 0.3, r)), fill(spark, PX));
  // Two lines of text type out under it, then clear.
  float typed = fract(t * 0.1) * 2.4;
  vec2 q = uv - vec2(0.2, 0.0);
  float w1 = min(typed, 1.0) * 0.6, w2 = clamp(typed - 1.0, 0.0, 1.0) * 0.38;
  float gap = step(0.18, fract(q.x * 7.0 + 0.3 * step(0.12, q.y)));
  float lines = step(0.0, q.x) * gap * (step(abs(q.y - 0.17), 0.016) * step(q.x, w1) + step(abs(q.y - 0.1), 0.016) * step(q.x, w2));
  col = mix(col, vec3(0.45, 0.42, 0.38), lines);
  // The cursor blinks at the end of the line being typed.
  vec2 cp = typed < 1.0 ? vec2(0.2 + w1 + 0.015, 0.17) : vec2(0.2 + w2 + 0.015, 0.1);
  return mix(col, vec3(0.2, 0.18, 0.16), step(0.5, fract(t * 1.1)) * step(abs(uv.x - cp.x), 0.006) * step(abs(uv.y - cp.y), 0.03));
}
// A submarine cruises through sunlit water; sonar pings spread.
// Its portholes glow; bubbles trail off the screw; kelp sways below.
vec3 chSub(vec2 uv, float t) {
  vec3 col = mix(vec3(0.0, 0.06, 0.12), vec3(0.05, 0.32, 0.45), uv.y);
  col += vec3(0.3, 0.6, 0.6) * 0.25 * pow(0.5 + 0.5 * sin((uv.x + uv.y * 0.35) * 14.0 + sin(t * 0.4)), 4.0) * smoothstep(0.2, 1.0, uv.y);
  // A school of fish far off.
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    vec2 fq = (uv - vec2(fract(0.3 - t * 0.03 + fi * 0.03) * 1.4 - 0.2, 0.75 + 0.05 * sin(fi * 2.0 + t))) * ASP;
    col = mix(col, vec3(0.03, 0.15, 0.25), fill(min(length(fq / vec2(1.0, 0.45)) - 0.02, sdBox(fq - vec2(0.022, 0.0), vec2(0.008, 0.01), 0.0)), PX) * 0.8);
  }
  // The seabed with kelp swaying.
  col = mix(col, vec3(0.02, 0.08, 0.1), step(uv.y, 0.12 + 0.04 * sin(uv.x * 7.0)));
  for (int i = 0; i < 4; i++) {
    float fi = float(i), x0 = i < 2 ? 0.06 + fi * 0.07 : 0.8 + fi * 0.05, h = 0.35 + 0.15 * h21(vec2(fi, 2.0));
    float off = 0.025 * sin(uv.y * 10.0 - t * 1.5 + fi) * uv.y;
    col = mix(col, vec3(0.05, 0.2, 0.1), step(abs(uv.x - x0 - off), 0.009) * step(uv.y, h));
  }
  vec2 c = vec2(fract(t * 0.04 + 0.3) * 1.5 - 0.25, 0.45 + 0.03 * sin(t * 0.5));
  vec2 q = (uv - c) * ASP;
  // The sonar ping: a bold ring that fades as it spreads.
  float ping = fract(t * 0.5);
  col += vec3(0.4, 1.0, 0.8) * fill(abs(length(q) - ping * 0.8) - 0.008, 0.006) * (1.0 - ping) * 0.6;
  // A headlamp beam reaches forward from the nose.
  vec2 hb = q - vec2(0.26, 0.0);
  col += vec3(0.7, 0.9, 0.8) * 0.25 * smoothstep(0.02, -0.02, abs(hb.y) - hb.x * 0.25) * step(0.0, hb.x) * exp(-hb.x * 3.0);
  // The hull: a lit cylinder with a tower, periscope and screw.
  float hull = min(sdBox(q, vec2(0.22, 0.04), 0.04), sdBox(q - vec2(0.03, 0.06), vec2(0.04, 0.035), 0.01));
  hull = min(hull, sdBox(q - vec2(0.04, 0.12), vec2(0.006, 0.03), 0.0));
  hull = min(hull, sdBox(q - vec2(-0.26, 0.0), vec2(0.012, 0.04 * abs(sin(t * 6.0)) + 0.012), 0.0));
  col = mix(col, mix(vec3(0.12, 0.14, 0.17), vec3(0.45, 0.5, 0.52), smoothstep(-0.07, 0.09, q.y)), fill(hull, PX));
  for (int i = 0; i < 3; i++) {
    vec2 w = q - vec2(0.12 - float(i) * 0.08, 0.0);
    col += vec3(1.0, 0.8, 0.4) * 0.25 * exp(-length(w) * 30.0);
    col = mix(col, vec3(1.0, 0.88, 0.55), fill(length(w) - 0.016, PX));
  }
  // Bubbles rise from the screw.
  for (int i = 0; i < 6; i++) {
    float fi = float(i), f = fract(t * 0.4 + fi / 6.0);
    vec2 b = (uv - c - vec2(-0.2 - f * 0.1 + 0.01 * sin(f * 20.0), f * 0.25)) * ASP;
    float r = 0.008 + 0.008 * h21(vec2(fi, 3.0));
    col = mix(col, vec3(0.6, 0.85, 0.95), fill(length(b) - r, PX) * 0.45 * (1.0 - f));
    col = mix(col, vec3(1.0), fill(length(b + vec2(r * 0.35, -r * 0.35)) - r * 0.45, PX) * (1.0 - f));
  }
  return col;
}
// A peach bounces in the fruit bowl; an aubergine sidles up beside it.
// Both shine; hearts float up once they are close.
vec3 chFruit(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  vec3 col = mix(vec3(1.0, 0.85, 0.75), vec3(1.0, 0.68, 0.75), uv.y);
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    col += vec3(1.0, 0.92, 0.9) * 0.15 * fill(length(p - vec2(-0.55 + fi * 0.28, 0.25 + 0.15 * h21(vec2(fi, 1.0)))) - 0.06 - 0.03 * h21(vec2(fi, 2.0)), 0.03);
  }
  col = mix(col, vec3(0.85, 0.5, 0.55), step(p.y, -0.2));
  float ph = mod(t, 8.0), near = smoothstep(0.0, 5.0, ph);
  // The peach: squashes as it lands, a soft shadow under it.
  float bo = abs(sin(t * 4.0));
  col *= 1.0 - 0.25 * fill(length((p - vec2(0.25, -0.21)) / vec2(1.0, 0.22)) - 0.2 + 0.03 * bo, 0.03);
  vec2 q = p - vec2(0.25, -0.05 + 0.03 * bo);
  q /= vec2(1.0 + 0.06 * (1.0 - bo), 1.0 - 0.06 * (1.0 - bo));
  float peach = min(length(q - vec2(-0.07, 0.0)) - 0.15, length(q - vec2(0.07, 0.0)) - 0.15);
  vec3 pc = mix(vec3(0.95, 0.45, 0.3), vec3(1.0, 0.78, 0.5), smoothstep(-0.15, 0.15, q.y));
  pc = mix(pc, vec3(0.9, 0.25, 0.25), smoothstep(0.15, 0.0, length(q - vec2(0.1, -0.03))) * 0.5);
  pc *= (0.75 + 0.25 * smoothstep(0.0, -0.06, peach)) * (1.0 - 0.35 * smoothstep(0.03, 0.0, abs(q.x)));
  pc += vec3(1.0, 0.95, 0.9) * 0.3 * smoothstep(0.1, 0.0, length(q - vec2(-0.1, 0.07)));
  col = mix(col, pc, fill(peach, PX));
  col = mix(col, vec3(0.3, 0.6, 0.25), fill(length(rot(0.5) * (q - vec2(0.06, 0.16)) / vec2(1.0, 0.45)) - 0.05, PX));
  // The aubergine sidles in, swaying, with a gloss streak.
  col *= 1.0 - 0.25 * fill(length((p - vec2(mix(-0.75, -0.12, near), -0.21)) / vec2(1.0, 0.22)) - 0.14, 0.03);
  vec2 a = rot(-0.5 + 0.15 * sin(t * 2.0)) * (p - vec2(mix(-0.75, -0.12, near), -0.02));
  float aub = min(length(a / vec2(1.0, 2.2)) - 0.09, length((a - vec2(0.0, 0.12)) / vec2(1.0, 1.8)) - 0.06);
  vec3 ac = mix(vec3(0.28, 0.07, 0.38), vec3(0.58, 0.22, 0.68), smoothstep(-0.05, 0.08, a.x));
  ac += vec3(1.0, 0.9, 1.0) * 0.6 * smoothstep(0.016, 0.0, abs(a.x + 0.04 - a.y * 0.1)) * smoothstep(-0.12, 0.0, a.y) * smoothstep(0.18, 0.08, a.y);
  col = mix(col, ac, fill(aub, PX));
  col = mix(col, vec3(0.25, 0.5, 0.18), fill(min(sdBox(a - vec2(0.0, 0.25), vec2(0.045, 0.025), 0.015), length((vec2(abs(a.x), a.y) - vec2(0.04, 0.22)) / vec2(1.0, 0.5)) - 0.025), PX));
  // Hearts rise once the two are close.
  for (int i = 0; i < 5; i++) {
    float f = fract(t * 0.5 + float(i) * 0.2);
    vec2 hp = (p - vec2(0.05 + 0.1 * sin(f * 6.0 + float(i)), -0.1 + f * 0.6)) / 0.06;
    float hd = sdHeart(hp + vec2(0.0, 0.5)), on = step(4.5, ph) * (1.0 - f);
    col += vec3(1.0, 0.3, 0.5) * 0.25 * exp(-max(hd, 0.0) * 3.0) * on;
    col = mix(col, vec3(1.0, 0.2, 0.4), fill(hd * 0.06, PX) * on);
  }
  return col;
}
// A hotel door: a sign and a sock hang on the handle.
// The door rattles, coloured light flickers under it, the picture tilts.
vec3 chDoor(vec2 uv, float t) {
  float busy = step(0.3, fract(t * 0.2)), sh = (vn(vec2(t * 9.0, 0.0)) - 0.5) * 0.012 * busy;
  vec2 p = (uv - vec2(0.5 + sh, 0.0)) * ASP;
  vec3 col = mix(vec3(0.5, 0.3, 0.28), vec3(0.6, 0.38, 0.33), step(0.5, fract(uv.x * 10.0))) * (0.8 + 0.25 * uv.y);
  // Wall lamps either side throw warm light.
  for (int i = 0; i < 2; i++) {
    vec2 l = uv * ASP - vec2(0.12 + float(i) * 1.09, 0.62);
    col += vec3(1.0, 0.75, 0.4) * 0.35 * exp(-length(l) * 6.0);
    col = mix(col, vec3(1.0, 0.85, 0.6), fill(sdBox(l, vec2(0.025, 0.04), 0.015), PX));
  }
  // The carpet, lit from under the door in shifting colours.
  vec3 glow = hue(fract(t * 0.3)) * (0.7 + 0.3 * h21(vec2(floor(t * 10.0), 3.0))) * busy + vec3(1.0, 0.8, 0.5) * (1.0 - busy) * 0.7;
  col = mix(col, vec3(0.35, 0.06, 0.08) + glow * 0.3 * exp(-uv.y * 30.0) * smoothstep(0.45, 0.2, abs(p.x)), step(uv.y, 0.06));
  // The door: frame, leaf, two bevelled panels.
  col = mix(col, vec3(0.22, 0.12, 0.07), step(abs(p.x), 0.34) * step(p.y, 0.88) * step(0.06 * ASP.y, p.y));
  vec3 leaf = vec3(0.38, 0.2, 0.1) * (0.85 + 0.25 * smoothstep(0.3, -0.3, p.x));
  for (int i = 0; i < 2; i++) {
    float pnl = sdBox(p - vec2(0.0, i == 0 ? 0.64 : 0.27), vec2(0.2, i == 0 ? 0.13 : 0.17), 0.01);
    leaf = mix(leaf, vec3(0.55, 0.32, 0.18), fill(abs(pnl + 0.012) - 0.012, PX) * step(0.0, p.y - (i == 0 ? 0.64 : 0.27) + p.x));
    leaf = mix(leaf, vec3(0.28, 0.14, 0.07), fill(pnl + 0.024, PX));
  }
  col = mix(col, leaf, step(abs(p.x), 0.3) * step(p.y, 0.85) * step(0.06, p.y));
  col = mix(col, glow * 1.2, step(abs(p.x), 0.3) * step(abs(p.y - 0.075), 0.015));
  // The handle with a glint; the sign swings from it.
  vec2 h = p - vec2(0.22, 0.42);
  col = mix(col, vec3(0.85, 0.68, 0.28) + vec3(0.5) * smoothstep(0.02, 0.0, length(h - vec2(-0.008, 0.008))), fill(length(h) - 0.028, PX));
  vec2 s = rot(0.25 * sin(t * 3.0)) * h;
  col = mix(col, vec3(0.2), fill(sdSeg(s, vec2(0.0), vec2(0.0, -0.05)) - 0.005, PX));
  col = mix(col, vec3(0.95, 0.92, 0.84), fill(sdBox(s - vec2(0.0, -0.13), vec2(0.065, 0.085), 0.012), PX));
  col = mix(col, vec3(0.8, 0.1, 0.15), fill(sdBox(s - vec2(0.0, -0.13), vec2(0.045, 0.016), 0.0), PX));
  // The striped sock hangs off the handle.
  vec2 k = h - vec2(-0.06, -0.08);
  float sock = min(sdBox(k, vec2(0.022, 0.06), 0.012), sdBox(k - vec2(-0.03, -0.06), vec2(0.035, 0.02), 0.014));
  col = mix(col, mix(vec3(0.95), vec3(0.2, 0.4, 0.9), step(0.5, fract(k.y * 20.0))), fill(sock, PX));
  // The picture on the wall rattles with the door.
  vec2 fr = rot(0.06 * sin(t * 7.0) * busy) * (uv * ASP - vec2(0.17, 0.42));
  col = mix(col, vec3(0.8, 0.62, 0.25), fill(sdBox(fr, vec2(0.08, 0.06), 0.0), PX));
  vec3 art = mix(vec3(0.45, 0.65, 0.8), vec3(0.3, 0.55, 0.3), step(fr.y, -0.01 + 0.015 * sin(fr.x * 40.0)));
  return mix(col, art, fill(sdBox(fr, vec2(0.06, 0.042), 0.0), PX));
}
// Lovers' lane: a car parked above the city lights rocks under the moon.
// Its windows are steamed and glow; two heads lean close; hearts rise.
vec3 chCar(vec2 uv, float t) {
  vec2 p0 = uv * ASP;
  vec3 col = mix(vec3(0.03, 0.04, 0.12), vec3(0.12, 0.1, 0.26), uv.y);
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    vec2 sp = vec2(h21(vec2(fi, 1.0)) * 1.2, 0.62 + 0.36 * h21(vec2(fi, 2.0)));
    col += vec3(0.9, 0.9, 1.0) * (0.5 + 0.5 * sin(t * 1.5 + fi * 2.0)) * 0.7 * exp(-length(p0 - sp) * 110.0);
  }
  vec2 m = p0 - vec2(1.06, 0.78);
  col += vec3(0.6, 0.6, 0.8) * 0.25 * exp(-length(m) * 6.0);
  col = mix(col, vec3(0.95, 0.92, 0.8) - 0.12 * smoothstep(0.55, 0.7, fbm(m * 25.0)), fill(length(m) - 0.07, PX));
  // City lights far below, out of focus.
  col = mix(col, vec3(0.05, 0.05, 0.12), step(uv.y, 0.4));
  for (int i = 0; i < 10; i++) {
    float fi = float(i);
    vec2 c = vec2(h21(vec2(fi, 5.0)) * 1.33, 0.31 + 0.08 * h21(vec2(fi, 6.0)));
    col += mix(vec3(1.0, 0.75, 0.35), vec3(0.6, 0.8, 1.0), step(0.7, h21(vec2(fi, 7.0)))) * 0.35 * fill(length(p0 - c) - 0.012 - 0.01 * h21(vec2(fi, 8.0)), 0.01);
  }
  // The hilltop and a tree.
  col = mix(col, vec3(0.03, 0.05, 0.04), step(uv.y, 0.28 + 0.05 * sin(uv.x * 3.0)));
  vec2 tq = p0 - vec2(0.1, 0.55);
  col = mix(col, vec3(0.02, 0.03, 0.03), fill(min(length(tq / vec2(1.2, 1.0)) - 0.13 + 0.04 * (fbm(tq * 10.0) - 0.5), sdBox(tq + vec2(0.0, 0.2), vec2(0.015, 0.12), 0.0)), PX));
  // The car rocks now and then.
  float rock = sin(t * 9.0) * 0.014 * step(0.25, fract(t * 0.15));
  vec2 p = rot(rock) * ((uv - vec2(0.48, 0.32)) * ASP);
  p.y -= abs(rock) * 0.5;
  float body = min(sdBox(p, vec2(0.32, 0.06), 0.04), sdBox(p - vec2(-0.03, 0.09), vec2(0.17, 0.06), 0.05));
  vec3 bc = mix(vec3(0.3, 0.04, 0.08), vec3(0.6, 0.1, 0.15), smoothstep(-0.08, 0.06, p.y)) + vec3(0.5, 0.5, 0.7) * 0.4 * smoothstep(-0.02, 0.0, body) * step(0.0, p.y);
  col = mix(col, bc, fill(body, PX));
  col = mix(col, vec3(0.75, 0.78, 0.85), fill(sdBox(p - vec2(0.0, -0.05), vec2(0.34, 0.009), 0.005), PX));
  col += vec3(1.0, 0.1, 0.1) * 0.5 * exp(-length(p - vec2(-0.34, 0.0)) * 25.0);
  // The steamed windows glow; two heads lean in behind them.
  float win = min(sdBox(p - vec2(-0.1, 0.1), vec2(0.06, 0.035), 0.015), sdBox(p - vec2(0.05, 0.1), vec2(0.06, 0.035), 0.015));
  float lean = 0.015 * smoothstep(-0.5, 1.0, sin(t * 0.5));
  float heads = min(length(p - vec2(-0.08 + lean, 0.09)) - 0.03, length(p - vec2(0.03 - lean, 0.09)) - 0.03);
  vec3 steam = mix(vec3(0.82, 0.62, 0.68), vec3(0.98, 0.85, 0.85), fbm(p * 14.0 + t * 0.1));
  steam = mix(steam, vec3(0.45, 0.25, 0.32), smoothstep(0.02, -0.02, heads) * 0.7);
  col = mix(col, steam, fill(win, PX));
  col = mix(col, vec3(0.04), fill(min(length(p - vec2(-0.2, -0.07)) - 0.05, length(p - vec2(0.2, -0.07)) - 0.05), PX));
  col = mix(col, vec3(0.6, 0.62, 0.68), fill(min(length(p - vec2(-0.2, -0.07)), length(p - vec2(0.2, -0.07))) - 0.02, PX));
  // Hearts float up from the roof.
  for (int i = 0; i < 2; i++) {
    float f = fract(t * 0.3 + float(i) * 0.5);
    float hd = sdHeart((p - vec2(0.03 * sin(f * 8.0 + float(i)), 0.2 + f * 0.4)) / 0.06 + vec2(0.0, 0.5));
    col += vec3(1.0, 0.3, 0.45) * 0.3 * exp(-max(hd, 0.0) * 3.0) * (1.0 - f);
    col = mix(col, vec3(1.0, 0.3, 0.45), fill(hd * 0.06, PX) * (1.0 - f));
  }
  return col;
}
// A banana peels itself in the spotlight between red curtains.
// Strips fall open one at a time; a pink boa sways above.
vec3 chBanana(vec2 uv, float t) {
  vec2 p = (uv - vec2(0.5, 0.18)) * ASP;
  vec3 col = mix(vec3(0.08, 0.02, 0.05), vec3(0.45, 0.08, 0.18), smoothstep(0.6, 0.0, length(p * vec2(1.3, 0.8) - vec2(0.0, 0.3))));
  // The stage floor with a pool of light.
  col = mix(col, vec3(0.25, 0.06, 0.08) + vec3(0.7, 0.4, 0.35) * 0.5 * smoothstep(0.3, 0.0, length((p - vec2(0.0, -0.04)) / vec2(1.0, 0.25))), step(uv.y, 0.12));
  // Velvet curtains, folded, at both sides.
  float cx = abs(uv.x - 0.5) + 0.02 * sin(uv.y * 5.0 + t * 0.5);
  col = mix(col, vec3(0.55, 0.06, 0.1) * (0.45 + 0.55 * (0.5 + 0.5 * cos(uv.x * 60.0))), smoothstep(0.37, 0.38, cx));
  float ph = clamp(mod(t, 9.0) / 6.0, 0.0, 1.0);
  vec2 q = rot(0.08 * sin(t * 2.0)) * p;
  // The fruit: a cream cylinder, lit from the front.
  float u = clamp(q.x / 0.065, -1.0, 1.0);
  col = mix(col, vec3(1.0, 0.95, 0.75) * (0.65 + 0.35 * sqrt(1.0 - u * u)) + vec3(0.3) * smoothstep(0.5, 0.0, abs(u + 0.35)), fill(sdSeg(q, vec2(0.0), vec2(0.0, 0.46)) - 0.065, PX));
  vec2 pivot = vec2(0.0, 0.48);
  for (int i = 0; i < 3; i++) {
    float side = float(i) - 1.0, open = clamp(ph * 3.0 - float(i) * 0.7, 0.0, 1.0);
    vec2 r = rot(side * open * 2.4) * (q - pivot);
    float strip = sdBox(r - vec2(side * 0.03, -0.2), vec2(0.04, 0.2), 0.03);
    float show = i == 1 ? step(open, 0.5) : 1.0;
    vec3 pc = mix(vec3(1.0, 0.85, 0.15), vec3(0.95, 0.9, 0.6), step(0.0, r.x * side) * step(0.3, open));
    pc *= 0.75 + 0.25 * smoothstep(0.04, -0.02, abs(r.x - side * 0.03));
    pc = mix(pc, vec3(0.35, 0.22, 0.08), smoothstep(-0.34, -0.38, r.y));
    col = mix(col, pc, fill(strip, PX) * show);
  }
  col = mix(col, vec3(0.35, 0.25, 0.1), fill(sdBox(q - pivot - vec2(0.0, 0.03), vec2(0.02, 0.03), 0.01), PX));
  // The boa: fluffy pink puffs on a swaying line.
  for (int i = 0; i < 18; i++) {
    float fi = float(i) / 17.0;
    vec2 b = p - vec2(-0.3 + fi * 0.6, 0.3 + 0.08 * sin(fi * 6.0 + t * 2.0));
    float d = length(b) - 0.038 - 0.012 * vn(vec2(atan(b.y, b.x) * 2.0 + fi * 9.0, t));
    col = mix(col, mix(vec3(0.9, 0.3, 0.6), vec3(1.0, 0.6, 0.85), smoothstep(-0.03, 0.03, b.y)), fill(d, 0.012));
  }
  return col;
}
// A champagne bottle shakes, shakes, then the cork pops.
// Foam gushes from the neck under soft party lights.
vec3 chBubbly(vec2 uv, float t) {
  vec2 p = (uv - vec2(0.5, 0.0)) * ASP;
  vec3 col = mix(vec3(0.12, 0.04, 0.1), vec3(0.42, 0.14, 0.25), uv.y);
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    vec2 c = vec2(-0.6 + fi * 0.25, 0.55 + 0.35 * h21(vec2(fi, 1.0)));
    col += mix(vec3(1.0, 0.8, 0.4), vec3(1.0, 0.45, 0.7), h21(vec2(fi, 2.0))) * 0.2 * fill(length(p - c) - 0.05 - 0.03 * h21(vec2(fi, 3.0)), 0.025);
  }
  float ph = mod(t, 6.0), pop = step(3.0, ph), f = clamp((ph - 3.0) / 3.0, 0.0, 1.0);
  float shake = 0.04 * sin(t * 30.0) * smoothstep(1.2, 3.0, ph) * (1.0 - pop);
  vec2 q = rot(-0.35 + shake) * (p - vec2(-0.1, 0.05));
  // The bottle: dark green glass with a bold highlight, foil and label.
  float bottle = min(sdBox(q - vec2(0.0, 0.2), vec2(0.09, 0.2), 0.05), sdBox(q - vec2(0.0, 0.48), vec2(0.035, 0.1), 0.02));
  vec3 glass = vec3(0.05, 0.2, 0.1) * (0.7 + 0.5 * smoothstep(0.09, -0.05, q.x)) + vec3(0.7, 0.9, 0.75) * 0.5 * smoothstep(0.018, 0.0, abs(q.x + 0.05 - q.y * 0.02)) * step(q.y, 0.35);
  col = mix(col, glass, fill(bottle, PX));
  col = mix(col, vec3(0.9, 0.78, 0.35) * (0.7 + 0.4 * smoothstep(0.04, -0.03, q.x)), fill(sdBox(q - vec2(0.0, 0.5), vec2(0.04, 0.07), 0.012), PX));
  col = mix(col, vec3(0.95, 0.9, 0.78), fill(sdBox(q - vec2(0.0, 0.2), vec2(0.075, 0.065), 0.01), PX));
  col = mix(col, vec3(0.75, 0.1, 0.15), fill(sdBox(q - vec2(0.0, 0.2), vec2(0.075, 0.018), 0.0), PX));
  // The cork wiggles out, then flies off spinning.
  vec2 tip = vec2(0.0, 0.6);
  vec2 cq = rot(f * 12.0) * (q - tip - vec2(0.012 * sin(t * 30.0) * (1.0 - pop), 0.02 * smoothstep(1.5, 3.0, ph) + f * 1.2));
  col = mix(col, vec3(0.78, 0.58, 0.36), fill(sdBox(cq, vec2(0.032, 0.035), 0.012), PX));
  // The gush: a foam column, then a spray of blobs that fall.
  float gush = sdSeg(q, tip, tip + vec2(0.02 * sin(t * 20.0), 0.35 * smoothstep(0.0, 0.15, f) * (1.0 - smoothstep(0.5, 1.0, f)))) - 0.03 - 0.01 * sin(q.y * 40.0 + t * 30.0);
  col = mix(col, vec3(1.0, 0.97, 0.88), fill(gush, PX) * pop);
  for (int i = 0; i < 24; i++) {
    float fi = float(i), a = (h21(vec2(fi, 1.0)) - 0.5) * 0.9, sp = 0.4 + 0.8 * h21(vec2(fi, 2.0));
    vec2 d = tip + vec2(sin(a), cos(a)) * f * sp - vec2(0.0, f * f * 0.3);
    col = mix(col, vec3(1.0, 0.97, 0.85), pop * fill(length(q - d) - 0.014 - 0.02 * f, PX) * (1.0 - f * 0.7));
  }
  return col;
}
vec3 channel(int ch, vec2 uv, float t, float s, vec2 look) {
  if (ch == 50) return chRaid(uv, t);
  if (ch == 51) return chBombers(uv, t);
  if (ch == 52) return chBarrage(uv, t);
  if (ch == 53) return chSearch(uv, t);
  if (ch == 54) return chFleet(uv, t);
  if (ch == 55) return chLate(uv, t);
  if (ch == 56) return chSteam(uv, t);
  if (ch == 57) return chSax(uv, t);
  if (ch == 58) return chHeels(uv, t);
  if (ch == 59) return chHall(uv, t);
  if (ch == 60) return chWoods(uv, t);
  if (ch == 61) return chTornado(uv, t);
  if (ch == 62) return chQuake(uv, t);
  if (ch == 63) return chWave(uv, t);
  if (ch == 64) return chCrash(uv, t);
  if (ch == 65) return chShades(uv, t);
  if (ch == 66) return chBuffer(uv, t);
  if (ch == 67) return chToys(uv, t);
  if (ch == 68) return chClaude(uv, t);
  if (ch == 69) return chSub(uv, t);
  if (ch == 70) return chFruit(uv, t);
  if (ch == 71) return chDoor(uv, t);
  if (ch == 72) return chCar(uv, t);
  if (ch == 73) return chBanana(uv, t);
  if (ch == 74) return chBubbly(uv, t);
  return chSnow(uv, t);
}
`,
`const vec2 ASP = vec2(4.0 / 3.0, 1.0);
const float PX = 1.0 / 120.0;
// Static: grain at tile pixels, a rolling bright band, a tearing sync line.
vec3 chSnow(vec2 uv, float t) {
  float f = mod(floor(t * 30.0), 97.0);
  // The sync tears: one line band slips sideways for a moment.
  float tear = step(0.92, h21(vec2(floor(t * 2.0), 5.0))) * smoothstep(0.06, 0.0, abs(uv.y - h21(vec2(floor(t * 2.0), 6.0))));
  vec2 px = floor((uv + vec2(tear * 0.08, 0.0)) * vec2(160.0, 120.0));
  float n = h21(px + f * vec2(17.0, 23.0));
  float l = h21(vec2(px.y, f));
  n = mix(n, l, 0.22);
  // A soft bright band rolls up the screen.
  float roll = 0.8 + 0.2 * sin((uv.y + t * 0.4) * 6.283) + 0.15 * smoothstep(0.1, 0.0, abs(fract(uv.y - t * 0.15) - 0.5));
  // A faint colour fringe, as on an old set.
  float c = h21(px + f * vec2(29.0, 7.0));
  vec3 col = vec3(n) + (vec3(c, 0.5, 1.0 - c) - 0.5) * 0.08;
  // The tube is darker at its edges.
  vec2 e = uv - 0.5;
  return col * roll * (1.0 - 0.6 * dot(e, e));
}
float sdHeart(vec2 p) {
  p.x = abs(p.x);
  if (p.y + p.x > 1.0) return sqrt(dot(p - vec2(0.25, 0.75), p - vec2(0.25, 0.75))) - sqrt(2.0) / 4.0;
  vec2 a = p - vec2(0.0, 1.0), b = p - 0.5 * max(p.x + p.y, 0.0);
  return sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y);
}
// A seven-segment digit in a box one wide and two tall.
float seg7(vec2 p, int d) {
  int m = d == 0 ? 63 : d == 1 ? 6 : d == 2 ? 91 : d == 3 ? 79 : d == 4 ? 102 : d == 5 ? 109 : d == 6 ? 125 : d == 7 ? 7 : d == 8 ? 127 : 111;
  float c = 0.0;
  if ((m & 1) != 0) c = max(c, fill(sdBox(p - vec2(0.5, 1.9), vec2(0.36, 0.08), 0.04), 0.03));
  if ((m & 2) != 0) c = max(c, fill(sdBox(p - vec2(0.9, 1.45), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 4) != 0) c = max(c, fill(sdBox(p - vec2(0.9, 0.55), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 8) != 0) c = max(c, fill(sdBox(p - vec2(0.5, 0.1), vec2(0.36, 0.08), 0.04), 0.03));
  if ((m & 16) != 0) c = max(c, fill(sdBox(p - vec2(0.1, 0.55), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 32) != 0) c = max(c, fill(sdBox(p - vec2(0.1, 1.45), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 64) != 0) c = max(c, fill(sdBox(p - vec2(0.5, 1.0), vec2(0.36, 0.08), 0.04), 0.03));
  return c;
}
float stars2(vec2 uv, float k) { return step(k, h21(floor(uv * vec2(160.0, 120.0)))); }
// Film grain for the old-footage channels.
float grain(vec2 uv, float t, float k) { return 1.0 - k + 2.0 * k * h21(floor(uv * vec2(160.0, 120.0)) + floor(t * 20.0)); }
// A burlesque shadow dances on a lit blind in a night window.
// Two feather fans sweep and keep everything covered.
vec3 chFans(vec2 uv, float t) {
  vec2 p = (uv - vec2(0.5, 0.0)) * ASP;
  vec3 col = mix(vec3(0.98, 0.62, 0.32), vec3(0.88, 0.36, 0.28), uv.y);
  col += vec3(1.0, 0.8, 0.5) * 0.3 * exp(-length(p - vec2(0.2, 0.72)) * 3.0);
  col *= 0.9 + 0.1 * step(0.5, fract(uv.y * 14.0));
  // The dancer's shadow, soft at the edges, swaying.
  vec2 q = p - vec2(0.04 * sin(t * 1.5), 0.0);
  float fig = length((q - vec2(0.0, 0.78)) / vec2(0.85, 1.0)) - 0.07;
  fig = min(fig, sdSeg(q, vec2(0.0, 0.7), vec2(0.0, 0.62)) - 0.025);
  float waist = 0.06 + 0.04 * smoothstep(0.45, 0.6, q.y) + 0.06 * smoothstep(0.38, 0.2, q.y) * smoothstep(0.0, 0.2, q.y);
  fig = min(fig, max(abs(q.x) - waist, max(q.y - 0.62, -q.y)));
  fig = min(fig, min(sdSeg(q, vec2(-0.04, 0.05), vec2(-0.06, -0.2)), sdSeg(q, vec2(0.04, 0.05), vec2(0.07, -0.2))) - 0.03);
  col = mix(col, vec3(0.2, 0.06, 0.08), fill(fig, 0.012));
  // Feather fans: scalloped tips, ribs in two tones.
  for (int i = 0; i < 2; i++) {
    float side = i == 0 ? -1.0 : 1.0, fi = float(i);
    vec2 r = rot(side * (0.4 + 0.5 * sin(t * 1.2 + fi * 3.14))) * (q - vec2(side * 0.14, 0.42 + 0.08 * sin(t * 1.2 + fi)));
    float ang = atan(r.x, r.y), rad = length(r);
    float fan = max(rad - 0.26 - 0.025 * abs(sin(ang * 9.0)), (abs(ang) - 1.15) * rad);
    col = mix(col, vec3(0.14, 0.04, 0.07) * (0.85 + 0.25 * step(0.5, fract(ang * 9.0 / PI))), fill(fan, 0.01));
  }
  // The window frame and the dark brick wall around it.
  vec2 w = abs(uv - 0.5) - vec2(0.42, 0.43);
  float frame = max(w.x, w.y);
  vec2 bq = uv * vec2(8.0, 16.0);
  bq.x += 0.5 * mod(floor(bq.y), 2.0);
  vec3 brick = vec3(0.16, 0.08, 0.07) * (0.8 + 0.3 * h21(floor(bq))) * (0.6 + 0.4 * step(0.1, fract(bq.y)) * step(0.06, fract(bq.x)));
  col = mix(col, vec3(0.1, 0.06, 0.05), step(0.0, frame));
  return mix(col, brick, step(0.025, frame));
}
// Under the covers: the sheet heaves in a lamplit bedroom.
// Two pairs of feet poke out at the end and curl.
vec3 chSheets(vec2 uv, float t) {
  vec2 p = uv * ASP;
  vec3 col = mix(vec3(0.26, 0.11, 0.13), vec3(0.42, 0.2, 0.22), uv.y) * (0.9 + 0.1 * step(0.5, fract(uv.x * 8.0)));
  // A lamp glows on the wall at the left.
  vec2 lq = p - vec2(0.14, 0.74);
  col += vec3(1.0, 0.7, 0.4) * 0.4 * exp(-length(lq) * 4.0);
  col = mix(col, vec3(1.0, 0.82, 0.55), fill(max(abs(lq.x) - 0.05 - lq.y * 0.3, abs(lq.y) - 0.04), PX));
  col = mix(col, vec3(0.18, 0.09, 0.06), step(uv.y, 0.22));
  // The bed: a dark frame, a tall headboard, a pillow.
  const float bed = 0.3;
  col = mix(col, vec3(0.2, 0.1, 0.06), fill(sdBox(p - vec2(0.68, 0.24), vec2(0.52, 0.06), 0.01), PX));
  col = mix(col, vec3(0.3, 0.15, 0.08) * (0.8 + 0.3 * smoothstep(1.27, 1.17, p.x)), fill(sdBox(p - vec2(1.22, 0.45), vec2(0.05, 0.25), 0.04), PX));
  float heave = 0.5 + 0.5 * sin(t * 4.0);
  float h = bed + 0.06 + 0.11 * exp(-pow((p.x - 0.62) / 0.2, 2.0)) * (0.8 + 0.4 * heave) + 0.07 * exp(-pow((p.x - 0.85) / 0.12, 2.0)) * (1.2 - 0.4 * heave);
  col = mix(col, vec3(0.98, 0.95, 0.95) * (0.8 + 0.2 * smoothstep(-0.03, 0.03, p.x - 1.05)), fill(sdBox(p - vec2(1.07, bed + 0.1), vec2(0.07, 0.04), 0.03), PX));
  // The sheet: lit along its top, soft folds running down it.
  vec3 sc = mix(vec3(0.72, 0.52, 0.6), vec3(0.98, 0.88, 0.9), smoothstep(h - 0.1, h, uv.y));
  sc *= 0.9 + 0.1 * sin(p.x * 25.0 + (h - uv.y) * 12.0 + heave);
  col = mix(col, sc, fill(max(uv.y - h, max(0.18 - p.x, p.x - 1.16)), PX) * step(0.2, uv.y));
  // Four feet poke out; the toes curl in time.
  for (int i = 0; i < 4; i++) {
    float fi = float(i), curl = 0.5 + 0.5 * sin(t * 6.0 + (i < 2 ? 0.0 : 1.5));
    vec2 f = p - vec2(0.14, bed + 0.035 + fi * 0.045);
    float foot = length(f / vec2(0.065, 0.021)) - 1.0;
    vec2 toe = rot(curl * 0.8) * (f - vec2(-0.055, 0.0));
    foot = min(foot * 0.021, length(toe - vec2(-0.014, 0.0)) - 0.016);
    vec3 skin = i < 2 ? vec3(0.95, 0.75, 0.62) : vec3(0.62, 0.42, 0.32);
    col = mix(col, skin * (0.8 + 0.25 * smoothstep(-0.02, 0.02, f.y)), fill(foot, PX));
  }
  return col;
}
// Glossy lips pout, part and blow a kiss; a heart puffs out.
// Kiss marks stamp the glass around them in lipstick.
vec3 chLips(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  vec3 col = mix(vec3(0.1, 0.02, 0.07), vec3(0.25, 0.04, 0.14), uv.y);
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    col += vec3(1.0, 0.4, 0.6) * 0.1 * fill(length(p - vec2(-0.6 + fi * 0.3, 0.2 + 0.25 * h21(vec2(fi, 1.0)))) - 0.07, 0.03);
  }
  // Kiss marks, each with the lines of the lips in it.
  for (int i = 0; i < 4; i++) {
    float fi = float(i), k = floor(t * 0.5 + fi * 0.25);
    vec2 c = vec2((h21(vec2(k, fi)) - 0.5) * 1.1, (h21(vec2(k, fi + 3.0)) - 0.5) * 0.75), m = (p - c) / 0.07;
    c.y += 0.25 * sign(c.y) * step(abs(c.x), 0.4);
    m = (p - c) / 0.07;
    float mark = max(min(length((m - vec2(0.0, 0.3)) / vec2(1.0, 0.45)) - 0.9, length((m + vec2(0.0, 0.3)) / vec2(1.0, 0.5)) - 0.85), 0.12 - abs(m.y));
    float lines = 0.75 + 0.25 * step(0.0, sin(m.x * 8.0));
    col = mix(col, vec3(0.8, 0.1, 0.3) * lines, fill(mark * 0.07, PX) * 0.75 * smoothstep(1.0, 0.8, fract(t * 0.5 + fi * 0.25)));
  }
  // The lips: a cupid's bow above, a full lower lip, a dark parting.
  float open = 0.5 + 0.5 * sin(t * 1.3), pucker = smoothstep(0.6, 1.0, sin(t * 0.7));
  float w = mix(0.36, 0.2, pucker), x = p.x / w;
  float top = 0.12 * (1.0 - x * x) + 0.03 * (1.0 - smoothstep(0.0, 0.25, abs(abs(x) - 0.22))) - 0.035 * (1.0 - smoothstep(0.0, 0.14, abs(x)));
  float bot = -0.14 * (1.0 - x * x), gap = 0.03 * open * (1.0 - pucker);
  float upper = max(abs(p.x) - w, max(gap - p.y, p.y - top));
  float lower = max(abs(p.x) - w, max(bot - p.y, p.y + gap));
  col = mix(col, vec3(0.2, 0.0, 0.04), fill(max(abs(p.x) - w * 0.85, abs(p.y) - gap - 0.004), PX));
  col = mix(col, vec3(0.95, 0.92, 0.88), fill(max(abs(p.x) - w * 0.45, max(gap * 0.3 - p.y, p.y - gap)), PX) * step(0.4, open));
  float vu = clamp((p.y - gap) / max(top - gap, 0.01), 0.0, 1.0), vl = clamp((-p.y - gap) / max(-bot - gap, 0.01), 0.0, 1.0);
  col = mix(col, vec3(0.85, 0.05, 0.15) * (0.95 - 0.35 * vu), fill(upper, PX));
  col = mix(col, vec3(0.85, 0.05, 0.15) * (0.7 + 0.4 * sin(vl * PI)), fill(lower, PX));
  // Gloss on both lips.
  col += vec3(1.0, 0.8, 0.85) * 0.6 * fill(length((p - vec2(-0.25 * w, -0.075)) / vec2(2.2, 0.7)) - 0.025, 0.015) * fill(lower, PX);
  col += vec3(1.0, 0.8, 0.85) * 0.35 * fill(length((p - vec2(0.3 * w, 0.06)) / vec2(2.0, 0.6)) - 0.015, 0.012) * fill(upper, PX);
  // The kiss: a heart puffs out and floats away.
  float kf = fract(t * 0.7 / (2.0 * PI) + 0.1);
  float hd = sdHeart((p - vec2(0.05 * sin(kf * 8.0), 0.05 + kf * 0.4)) / (0.04 + 0.1 * kf) + vec2(0.0, 0.5));
  float hon = smoothstep(0.0, 0.05, kf) * (1.0 - kf) * step(kf, 0.6);
  col += vec3(1.0, 0.3, 0.5) * 0.3 * exp(-max(hd, 0.0) * 3.0) * hon;
  return mix(col, vec3(1.0, 0.35, 0.55), fill(hd * 0.06, PX) * hon);
}
// Art house: two figures sway under a mosaic in warm, grainy film.
// A black bar dances over them; a light leak drifts by.
vec3 chCensor(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  vec3 col = mix(vec3(0.3, 0.14, 0.22), vec3(0.62, 0.32, 0.35), uv.y) * (0.85 + 0.15 * sin(uv.x * 30.0 + sin(uv.y * 4.0) * 2.0));
  // The mosaic: big cells over the middle.
  bool mz = abs(p.x) < 0.3 && abs(p.y + 0.06) < 0.24;
  vec2 s = mz ? ((floor(uv * vec2(16.0, 12.0)) + 0.5) / vec2(16.0, 12.0) - 0.5) * ASP : p;
  float sway = 0.03 * sin(t * 2.0);
  float a = min(length((s - vec2(-0.1 + sway, 0.24)) / vec2(0.8, 1.0)) - 0.075, sdBox(s - vec2(-0.1 + sway, -0.08), vec2(0.08, 0.24), 0.07));
  float b = min(length((s - vec2(0.1 - sway, 0.22)) / vec2(0.8, 1.0)) - 0.07, sdBox(s - vec2(0.1 - sway, -0.1), vec2(0.075, 0.24), 0.07));
  col = mix(col, vec3(0.95, 0.72, 0.6) * (0.8 + 0.3 * smoothstep(0.05, -0.08, s.x + 0.1 - sway)), mz ? step(a, 0.0) : fill(a, PX));
  col = mix(col, vec3(0.68, 0.42, 0.33) * (0.8 + 0.3 * smoothstep(0.15, 0.0, s.x - 0.1 + sway)), mz ? step(b, 0.0) : fill(b, PX));
  col = mix(col, vec3(0.02), fill(sdBox(p - vec2(0.0, 0.23 + 0.02 * sin(t * 3.0)), vec2(0.26, 0.035), 0.0), PX));
  // Warm light leak, grain, a dark edge and letterbox bars.
  col += vec3(1.0, 0.55, 0.2) * 0.3 * exp(-length(p - vec2(0.6 * sin(t * 0.2), 0.3)) * 3.0);
  col *= 0.88 + 0.24 * h21(floor(uv * vec2(80.0, 60.0)) + floor(t * 24.0));
  col *= 1.0 - 0.4 * smoothstep(0.4, 0.85, length((uv - 0.5) * vec2(1.2, 1.0)));
  return mix(col, vec3(0.01), step(0.42, abs(uv.y - 0.5)));
}
// A washing line in a sunny garden: lace, stockings and smalls flutter.
// Clouds drift; each piece ripples in the breeze on its peg.
vec3 chLine(vec2 uv, float t) {
  vec3 col = mix(vec3(0.98, 0.85, 0.7), vec3(0.55, 0.72, 0.95), uv.y);
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    vec2 cq = (uv - vec2(fract(0.2 + fi * 0.55 + t * 0.01) * 1.5 - 0.25, 0.86 - fi * 0.08)) * ASP;
    col = mix(col, vec3(1.0), fill(length(cq / vec2(2.2, 1.0)) - 0.05 + 0.03 * (fbm(cq * 8.0 + fi) - 0.5), 0.02) * 0.85);
  }
  // A hedge, then the lawn in mowing stripes.
  col = mix(col, vec3(0.15, 0.32, 0.15) * (0.8 + 0.3 * fbm(uv * vec2(20.0, 10.0))), step(uv.y, 0.3 + 0.03 * (fbm(vec2(uv.x * 12.0, 1.0)) - 0.5)));
  col = mix(col, mix(vec3(0.42, 0.62, 0.3), vec3(0.5, 0.7, 0.35), step(0.5, fract(uv.x * 5.0 + uv.y * 2.0))), step(uv.y, 0.2));
  // Posts and the sagging line.
  col = mix(col, vec3(0.45, 0.32, 0.2), step(abs(abs(uv.x - 0.5) - 0.47), 0.012) * step(uv.y, 0.75));
  float ly = 0.72 - 0.08 * sin(uv.x * PI);
  col = mix(col, vec3(0.35), fill(abs(uv.y - ly) - 0.004, PX));
  for (int i = 0; i < 5; i++) {
    float fi = float(i), x0 = 0.15 + fi * 0.175;
    col *= 1.0 - 0.15 * fill(length((uv - vec2(x0 + 0.03, 0.12)) * ASP / vec2(1.0, 0.25)) - 0.06, 0.03);
    vec2 q = rot(0.12 * sin(t * 2.0 + fi * 1.3)) * ((uv - vec2(x0, 0.72 - 0.08 * sin(x0 * PI))) * ASP);
    q.x += 0.012 * sin(q.y * 25.0 - t * 6.0 + fi) * min(-q.y * 6.0, 1.0);
    vec3 c = (i == 0 || i == 3) ? vec3(0.9, 0.1, 0.25) : i == 1 ? vec3(0.12, 0.08, 0.12) : vec3(1.0, 0.72, 0.85);
    float d;
    if (i == 1 || i == 4) {
      d = min(sdSeg(q, vec2(0.0, 0.0), vec2(0.0, -0.22)) - 0.024, sdSeg(q, vec2(0.0, -0.22), vec2(0.045, -0.24)) - 0.022);
      c = mix(c, c * 0.5, step(-0.04, q.y));
    } else if (i == 2) {
      d = min(max(min(length(q - vec2(-0.05, -0.02)) - 0.05, length(q - vec2(0.05, -0.02)) - 0.05), q.y + 0.02), sdSeg(q, vec2(-0.1, -0.02), vec2(0.1, -0.02)) - 0.006);
      d = min(d, min(sdSeg(q, vec2(-0.08, 0.0), vec2(-0.05, -0.03)), sdSeg(q, vec2(0.08, 0.0), vec2(0.05, -0.03))) - 0.006);
      c = mix(c, vec3(1.0, 0.9, 0.95), fill(abs(d + 0.01) - 0.006, PX));
    } else {
      d = max(abs(q.x) - 0.08 - q.y * 0.6, max(q.y, -q.y - 0.12));
      c = mix(c, vec3(1.0, 0.95, 0.9), fill(length(fract(q * 14.0) - 0.5) - 0.18, 0.06));
    }
    col = mix(col, c * (0.85 + 0.2 * smoothstep(0.05, -0.05, q.x)), fill(d, PX));
    col = mix(col, vec3(0.65, 0.48, 0.3), fill(sdBox(q - vec2(0.0, 0.005), vec2(0.009, 0.022), 0.003), PX));
  }
  return col;
}
// Through a keyhole in a brass plate: a warm room with a folding screen.
// Clothes sail over the screen, one after another, into a pile.
vec3 chPeep(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  float key = min(length(p - vec2(0.0, 0.1)) - 0.17, max(abs(p.x) - 0.05 - 0.12 * smoothstep(0.05, -0.4, p.y), max(p.y - 0.05, -p.y - 0.42)));
  // The room: a warm wall, a lamp's glow, the floor.
  vec3 room = mix(vec3(0.55, 0.26, 0.18), vec3(0.88, 0.58, 0.36), uv.y);
  room += vec3(1.0, 0.8, 0.5) * 0.3 * exp(-length(p - vec2(-0.12, 0.22)) * 5.0);
  room = mix(room, vec3(0.38, 0.2, 0.13), step(p.y, -0.32));
  // A head bobs behind the screen.
  room = mix(room, vec3(0.18, 0.08, 0.06), fill(length(p - vec2(0.05 + 0.02 * sin(t * 2.0), 0.11)) - 0.05, PX));
  // The folding screen: three panels, arched tops, gilt borders.
  float sx = (p.x + 0.25) / 0.5 * 3.0, fx = fract(sx), top = 0.05 + 0.03 * sin(fx * PI);
  vec2 lq = vec2((fx - 0.5) * 0.5 / 3.0, p.y + 0.18);
  vec3 sc = mix(vec3(0.78, 0.62, 0.42), vec3(0.6, 0.45, 0.3), mod(floor(sx), 2.0));
  sc = mix(sc, vec3(0.95, 0.8, 0.4), fill(abs(sdBox(lq, vec2(0.055, 0.17), 0.02)) - 0.005, PX));
  room = mix(room, sc, step(abs(p.x), 0.25) * fill(max(p.y - top, -p.y - 0.42), PX));
  // A garment flies over the screen, turning, and lands on the pile.
  float f = fract(t * 0.4), k = mod(floor(t * 0.4), 4.0);
  vec3 cloth = k < 1.0 ? vec3(0.85, 0.1, 0.2) : k < 2.0 ? vec3(0.1) : k < 3.0 ? vec3(1.0, 0.75, 0.85) : vec3(0.9, 0.9, 0.95);
  vec2 gq = rot(f * 6.0) * (p - vec2(0.05 + f * 0.31, 0.08 + f * 0.35 - f * f * 0.83));
  room = mix(room, cloth, fill(length(gq / vec2(1.6, 0.6)) - 0.05, PX) * step(f, 0.95));
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    vec3 pc = i == 0 ? vec3(0.85, 0.1, 0.2) : i == 1 ? vec3(0.1) : i == 2 ? vec3(1.0, 0.75, 0.85) : vec3(0.9, 0.9, 0.95);
    room = mix(room, pc, fill(length((p - vec2(0.36 + 0.02 * sin(fi * 3.0), -0.39 + fi * 0.018)) / vec2(2.5, 1.0)) - 0.03, PX) * step(fi, k - 1.0 + step(0.95, f)));
  }
  // The hole darkens near its rim.
  room *= 1.0 - 0.45 * smoothstep(-0.08, 0.0, key);
  // The door: bold wood grain, a brass plate, light spilling from the hole.
  vec3 door = mix(vec3(0.12, 0.07, 0.04), vec3(0.2, 0.11, 0.06), step(0.5, fract(uv.x * 14.0 + fbm(uv * vec2(3.0, 1.0)) * 2.0)));
  float plate = sdBox(p - vec2(0.0, -0.06), vec2(0.24, 0.44), 0.1);
  vec3 brass = mix(vec3(0.36, 0.25, 0.1), vec3(0.8, 0.62, 0.3), smoothstep(-0.3, 0.3, p.x * 0.4 + p.y * 0.6));
  brass = mix(brass, vec3(1.0, 0.85, 0.5), fill(abs(plate + 0.015) - 0.008, PX) * 0.3);
  door = mix(door, brass, fill(plate, PX));
  door += vec3(1.0, 0.7, 0.4) * 0.3 * exp(-max(key, 0.0) * 40.0) * step(0.0, key);
  return mix(door, room, fill(key, PX));
}
// Old test footage: a flash, a fireball, then the mushroom climbs.
// A dust skirt rolls out; a ring of cloud forms; the film flickers.
vec3 chNuke(vec2 uv, float t) {
  float ph = mod(t, 12.0), rise = 1.0 - exp(-ph * 0.35), ch = 0.05 + rise * 0.55, fr = floor(t * 18.0);
  uv.x += 0.003 * (h21(vec2(fr, 5.0)) - 0.5);
  vec2 p = (uv - vec2(0.5, 0.25)) * ASP;
  vec3 col = mix(vec3(0.75, 0.72, 0.66), vec3(0.5, 0.52, 0.56), uv.y);
  col = mix(col, vec3(0.6, 0.58, 0.54), step(uv.y, 0.29 + 0.02 * sin(uv.x * 9.0)));
  col = mix(col, vec3(0.55, 0.5, 0.42) * (0.85 + 0.2 * fbm(uv * vec2(8.0, 20.0))), step(uv.y, 0.25));
  // A test tower and a hut stand on the plain.
  col = mix(col, vec3(0.2), fill(min(sdBox(p - vec2(-0.45, 0.06), vec2(0.008, 0.06), 0.0), sdBox(p - vec2(0.48, 0.015), vec2(0.04, 0.015), 0.0)), PX));
  // The stem: a rolling column, lit from the left.
  float sw = 0.03 + 0.04 * rise + 0.02 * fbm(vec2(p.y * 8.0, t));
  float stem = max(abs(p.x) - sw, max(-p.y, p.y - ch));
  vec3 smoke = mix(vec3(1.0, 0.95, 0.85), mix(vec3(0.95, 0.9, 0.82), vec3(0.7, 0.66, 0.62), rise), smoothstep(1.0, 4.0, ph));
  col = mix(col, smoke * (0.75 + 0.3 * smoothstep(sw, -sw, p.x)), fill(stem, PX));
  // The cap: a rolling dome, bright on top, dark underneath.
  vec2 cq = (p - vec2(0.0, ch)) / vec2(0.12 + 0.18 * rise, 0.07 + 0.08 * rise);
  float cap = length(cq) - 1.0 + 0.25 * fbm(cq * 2.0 + vec2(0.0, -t * 0.3));
  vec3 cc = smoke * (0.6 + 0.45 * smoothstep(-0.8, 0.8, cq.y - cq.x * 0.3)) * (0.85 + 0.25 * fbm(cq * 3.0 + vec2(t * 0.2, -t * 0.4)));
  col = mix(col, cc, fill(cap * 0.08, PX));
  // A ring of cloud around the stem; the dust skirt rolls out.
  col = mix(col, vec3(0.92), fill(abs(length((p - vec2(0.0, ch * 0.7)) / vec2(1.0, 0.25)) - (0.15 + rise * 0.25)) - 0.015, 0.02) * smoothstep(0.3, 1.0, rise) * 0.55);
  float skirt = max(abs(p.x) - rise * 0.7, abs(p.y - 0.01) - 0.02 - 0.03 * rise) + 0.03 * (fbm(p * 10.0 - vec2(0.0, t)) - 0.5);
  col = mix(col, vec3(0.8, 0.76, 0.68), fill(skirt, 0.01) * step(0.3, ph));
  col = mix(col, vec3(1.0), exp(-ph * 3.0));
  // Black and white film: grain, flicker, a scratch, a dark edge.
  col = vec3(dot(col, vec3(0.3, 0.55, 0.15)));
  col *= (0.88 + 0.24 * h21(floor(uv * vec2(80.0, 60.0)) + fr)) * (0.93 + 0.1 * h21(vec2(fr, 2.0)));
  col = mix(col, vec3(0.9), step(abs(uv.x - h21(vec2(floor(t * 3.0), 7.0))), 0.005) * step(0.6, h21(vec2(floor(t * 3.0), 8.0))) * 0.5);
  return col * (1.0 - 0.45 * smoothstep(0.4, 0.85, length((uv - 0.5) * vec2(1.2, 1.0))));
}
// Under the microscope: spiked virions drift toward a cell.
// They turn as they come; the cell wall glows; the scope rings the view.
vec3 chVirus(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  vec3 col = mix(vec3(0.04, 0.1, 0.09), vec3(0.1, 0.25, 0.2), fbm(p * 3.0 + t * 0.05));
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    vec2 c = vec2(fract(h21(vec2(fi, 7.0)) + t * 0.01) * 1.5 - 0.75, h21(vec2(fi, 8.0)) - 0.5);
    col += vec3(0.3, 0.6, 0.4) * 0.12 * fill(length(p - c) - 0.05, 0.04);
  }
  // The cell: a wobbling wall that glows, a dark nucleus.
  vec2 cq = p - vec2(0.38, -0.3);
  float cell = length(cq) - 0.34 - 0.02 * sin(atan(cq.y, cq.x) * 7.0 + t);
  col = mix(col, vec3(0.55, 0.22, 0.42) * (0.8 + 0.25 * fbm(cq * 6.0)), fill(cell, PX));
  col = mix(col, vec3(0.35, 0.1, 0.28), fill(length(cq - vec2(0.03, 0.06)) - 0.12, 0.01));
  col += vec3(1.0, 0.5, 0.8) * 0.6 * fill(abs(cell + 0.012) - 0.01, PX);
  // The virions: shaded balls ringed with knobbed spikes.
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    vec2 c = vec2(-0.6 + fract(h21(vec2(fi, 1.0)) + t * 0.02 * (1.0 + fi * 0.2)) * 1.2, -0.35 + 0.7 * h21(vec2(fi, 2.0)) + 0.05 * sin(t * 0.7 + fi));
    vec2 q = rot(t * 0.3 + fi) * (p - c);
    float r = length(q), a = atan(q.y, q.x), ca = (floor(a / (2.0 * PI) * 10.0 + 0.5) / 10.0) * 2.0 * PI;
    vec2 d = vec2(cos(ca), sin(ca));
    float spike = min(sdSeg(q, d * 0.05, d * 0.09) - 0.008, length(q - d * 0.095) - 0.016);
    vec3 vc = mix(vec3(0.7, 0.85, 0.3), vec3(0.95, 0.45, 0.2), step(0.5, h21(vec2(fi, 3.0))));
    col = mix(col, vc * 0.75, fill(spike, PX));
    vec2 lp = rot(-(t * 0.3 + fi)) * q;
    float sh = 0.55 + 0.6 * smoothstep(0.08, -0.06, length(lp - vec2(-0.025, 0.025)));
    col = mix(col, vc * sh, fill(r - 0.065, PX));
  }
  return col * smoothstep(0.66, 0.6, length(p));
}
// A computer virus: warning windows pile up, each with a skull.
// The cursor darts about; the screen tears, then starts again.
vec3 chMalware(vec2 uv, float t) {
  float cyc = mod(t, 8.0), n = floor(cyc * 1.6);
  uv.x += (h21(vec2(floor(uv.y * 15.0), floor(t * 20.0))) - 0.5) * 0.12 * step(7.4, cyc);
  vec3 col = mix(vec3(0.0, 0.42, 0.45), vec3(0.0, 0.55, 0.55), uv.y);
  for (int i = 0; i < 3; i++) col = mix(col, vec3(0.9), fill(sdBox((uv - vec2(0.06, 0.82 - float(i) * 0.18)) * ASP, vec2(0.03, 0.03), 0.004), PX));
  for (int i = 0; i < 12; i++) {
    float fi = float(i);
    if (fi > n) break;
    vec2 q = (uv - vec2(0.22 + 0.56 * h21(vec2(fi, 4.0)), 0.25 + 0.5 * h21(vec2(fi, 5.0)))) * ASP;
    col *= 1.0 - 0.35 * fill(sdBox(q - vec2(0.015, -0.015), vec2(0.21, 0.14), 0.0), 0.01);
    float win = sdBox(q, vec2(0.21, 0.14), 0.0);
    vec3 wc = vec3(0.76);
    wc = mix(wc, mix(vec3(0.0, 0.0, 0.5), vec3(0.1, 0.4, 0.85), (q.x + 0.21) / 0.42), step(0.1, q.y));
    wc = mix(wc, vec3(0.8, 0.05, 0.05), fill(sdBox(q - vec2(0.18, 0.12), vec2(0.016, 0.014), 0.0), PX));
    vec2 s = q - vec2(-0.12, -0.01);
    wc = mix(wc, vec3(0.08), fill(min(length(s / vec2(1.0, 0.9)) - 0.055, sdBox(s - vec2(0.0, -0.05), vec2(0.03, 0.018), 0.006)), PX));
    wc = mix(wc, vec3(0.76), fill(length(vec2(abs(s.x) - 0.022, s.y - 0.005)) - 0.016, PX));
    wc = mix(wc, vec3(0.3), fill(sdBox(q - vec2(0.06, 0.03), vec2(0.09, 0.01), 0.0), PX) + fill(sdBox(q - vec2(0.03, 0.0), vec2(0.06, 0.01), 0.0), PX));
    wc = mix(wc, vec3(0.95), fill(sdBox(q - vec2(0.1, -0.09), vec2(0.06, 0.025), 0.0), PX));
    wc = mix(wc, vec3(0.62), fill(sdBox(q - vec2(0.105, -0.095), vec2(0.055, 0.02), 0.0), PX));
    col = mix(col, wc, fill(win, PX));
  }
  // The cursor darts from window to window.
  float ct = t * 1.6;
  vec2 cp = mix(vec2(h21(vec2(floor(ct), 1.0)), h21(vec2(floor(ct), 2.0))), vec2(h21(vec2(floor(ct) + 1.0, 1.0)), h21(vec2(floor(ct) + 1.0, 2.0))), smoothstep(0.0, 0.4, fract(ct)));
  vec2 a = (uv - (0.2 + cp * 0.6)) * ASP;
  float arrow = max(-a.x, max((a.y + a.x) * 0.707, (-0.1 + 0.43 * a.x - a.y) * 0.92));
  col = mix(col, vec3(0.0), fill(arrow - 0.008, PX));
  return mix(col, vec3(1.0), fill(arrow, PX));
}
// A cooking show: an egg fries in a pan and sizzles.
// The white sets and crisps at the edge; bubbles pop; steam curls up.
vec3 chEgg(vec2 uv, float t) {
  vec2 p = (uv - vec2(0.45, 0.45)) * ASP, e = p / vec2(1.0, 0.7);
  vec2 tile = fract(uv * vec2(8.0, 6.0));
  vec3 col = mix(vec3(0.85, 0.86, 0.84), vec3(0.95, 0.95, 0.92), step(0.5, fract((floor(uv.x * 8.0) + floor(uv.y * 6.0)) * 0.5)));
  col = mix(col, vec3(0.7, 0.7, 0.68), step(min(tile.x, tile.y), 0.03));
  // The pan: a dark bowl with a bright rim, a handle and a rivet.
  float pan = length(e) - 0.36;
  col *= 1.0 - 0.3 * fill(length((p - vec2(0.03, -0.04)) / vec2(1.0, 0.7)) - 0.38, 0.04);
  col = mix(col, vec3(0.25, 0.25, 0.27), fill(sdBox(p - vec2(0.56, -0.02), vec2(0.18, 0.028), 0.022), PX));
  col = mix(col, vec3(0.55), fill(length(p - vec2(0.42, -0.02)) - 0.012, PX));
  col = mix(col, vec3(0.55, 0.56, 0.58) * (0.8 + 0.3 * smoothstep(-0.2, 0.2, p.y)), fill(pan, PX));
  col = mix(col, vec3(0.1, 0.1, 0.11) + vec3(0.12) * smoothstep(0.3, 0.0, length(e - vec2(-0.1, 0.12))), fill(pan + 0.025, PX));
  // Oil shimmers in the pan.
  col += vec3(0.5, 0.45, 0.3) * 0.25 * smoothstep(0.6, 0.85, fbm(e * 5.0 + vec2(t * 0.3, 0.0))) * fill(pan + 0.03, PX);
  // The white: it sets from clear to white, with a crisp brown lace edge.
  float cook = clamp(mod(t, 10.0) / 6.0, 0.0, 1.0), white = length(e) - 0.2 - 0.03 * sin(atan(e.y, e.x) * 5.0 + 1.0);
  col = mix(col, mix(vec3(0.75, 0.8, 0.75), vec3(1.0, 0.99, 0.96), cook), fill(white, PX));
  col = mix(col, vec3(0.72, 0.45, 0.22), fill(abs(white) - 0.012 - 0.008 * fbm(e * 30.0), PX) * cook);
  // Bubbles rise in the white and pop.
  for (int i = 0; i < 5; i++) {
    float fi = float(i), f = fract(t * 0.6 + fi * 0.37), a = fi * 1.3 + floor(t * 0.6 + fi * 0.37);
    vec2 bc = vec2(cos(a), sin(a)) * (0.13 + 0.03 * h21(vec2(fi, 2.0)));
    col = mix(col, vec3(1.0), fill(length(e - bc) - 0.008 - 0.012 * f, PX) * step(f, 0.85) * cook * 0.7);
  }
  // The yolk: a domed gold, wobbling, with a bright highlight.
  vec2 yq = e - vec2(0.03, 0.02) - vec2(0.004 * sin(t * 7.0), 0.0);
  col = mix(col, mix(vec3(1.0, 0.55, 0.02), vec3(1.0, 0.8, 0.2), smoothstep(0.08, 0.0, length(yq - vec2(-0.02, 0.02)))), fill(length(yq) - 0.075, PX));
  col = mix(col, vec3(1.0, 0.97, 0.85), fill(length(yq - vec2(-0.025, 0.025)) - 0.018, PX) * 0.85);
  // Oil spits jump at the edge of the white.
  for (int i = 0; i < 4; i++) {
    float fi = float(i), f = fract(t * 1.3 + fi * 0.29), a = fi * 1.7 + floor(t * 1.3 + fi * 0.29) * 2.1;
    vec2 sp = vec2(cos(a), sin(a) * 0.7) * 0.24 + vec2(0.0, sin(f * PI) * 0.06);
    col = mix(col, vec3(1.0, 0.95, 0.75), fill(length(p - sp) - 0.01, PX) * step(f, 0.9));
  }
  // Steam curls up off the pan.
  float st = smoothstep(0.55, 0.8, fbm(vec2(p.x * 5.0 + sin(p.y * 6.0 - t), p.y * 3.0 - t * 0.6))) * smoothstep(0.1, 0.3, p.y) * smoothstep(0.55, 0.3, p.y);
  return mix(col, vec3(1.0), st * 0.5 * step(abs(p.x), 0.3));
}
// Football from the stand roof: two teams chase the ball.
// The stand's shadow lies across the grass; the goals sit at each end.
vec3 chPitch(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  vec3 col = mix(vec3(0.15, 0.5, 0.2), vec3(0.19, 0.57, 0.25), step(0.5, fract(uv.x * 8.0)));
  float lw = 0.008;
  float l = fill(abs(p.x) - lw, PX) * step(abs(p.y), 0.45) + fill(abs(length(p) - 0.12) - lw, PX);
  l += fill(abs(abs(p.x) - 0.6) - lw, PX) * step(abs(p.y), 0.45) + fill(abs(abs(p.y) - 0.45) - lw, PX) * step(abs(p.x), 0.6);
  l += fill(abs(abs(p.x) - 0.48) - lw, PX) * step(abs(p.y), 0.18) + fill(abs(abs(p.y) - 0.18) - lw, PX) * step(0.48, abs(p.x)) * step(abs(p.x), 0.6);
  col = mix(col, vec3(0.95), min(l, 1.0));
  // The goals: white frames with pale nets.
  vec2 g = vec2(abs(p.x) - 0.63, p.y);
  col = mix(col, vec3(0.85), fill(sdBox(g, vec2(0.025, 0.08), 0.0), PX) * 0.5);
  col = mix(col, vec3(1.0), fill(abs(sdBox(g, vec2(0.025, 0.08), 0.0)) - 0.006, PX));
  vec2 ball = vec2(0.45 * sin(t * 0.37), 0.3 * sin(t * 0.53 + 1.0));
  for (int i = 0; i < 10; i++) {
    float fi = float(i);
    vec2 home = vec2((fi < 5.0 ? -0.4 : 0.4) + 0.15 * sin(fi * 2.0), -0.3 + mod(fi, 5.0) * 0.15);
    vec2 pp = mix(home, ball, 0.35 + 0.1 * sin(t + fi));
    col *= 1.0 - 0.4 * fill(length(p - pp - vec2(0.012, -0.012)) - 0.03, PX);
    col = mix(col, fi < 5.0 ? vec3(0.9, 0.15, 0.15) : vec3(0.15, 0.3, 0.9), fill(length(p - pp) - 0.03, PX));
    col = mix(col, vec3(1.0, 0.85, 0.7), fill(length(p - pp - vec2(-0.006, 0.006)) - 0.012, PX));
  }
  col *= 1.0 - 0.4 * fill(length(p - ball - vec2(0.01, -0.01)) - 0.016, PX);
  col = mix(col, vec3(1.0), fill(length(p - ball) - 0.017, PX));
  return col * (1.0 - 0.3 * smoothstep(0.2, 0.3, p.y + 0.05 * sin(p.x * 3.0)));
}
// Tennis from above: a long rally in front of a full stand.
// The ball trails as it flies; each player swings as it arrives.
vec3 chTennis(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  vec3 col = mix(vec3(0.2, 0.45, 0.7), vec3(0.25, 0.55, 0.35), step(abs(p.x), 0.55) * step(abs(p.y), 0.32));
  // The crowd fills the stands above and below.
  float stand = step(0.42, abs(p.y));
  vec2 cg = p * vec2(16.0, 24.0), cf = fract(cg) - 0.5;
  vec3 crowd = mix(vec3(0.18, 0.2, 0.28), hue(h21(floor(cg))) * 0.45 + 0.3, fill(length(cf * vec2(1.0, 1.5)) - 0.35, 0.1) * step(0.35, h21(floor(cg) + 3.0)));
  col = mix(col, crowd, stand);
  float lw = 0.008;
  float l = fill(abs(abs(p.x) - 0.55) - lw, PX) * step(abs(p.y), 0.32) + fill(abs(abs(p.y) - 0.32) - lw, PX) * step(abs(p.x), 0.55);
  l += fill(abs(abs(p.y) - 0.24) - lw, PX) * step(abs(p.x), 0.55) + fill(abs(abs(p.x) - 0.3) - lw, PX) * step(abs(p.y), 0.24) + fill(abs(p.y) - lw, PX) * step(abs(p.x), 0.3);
  col = mix(col, vec3(0.95), min(l, 1.0));
  // The net, with its shadow.
  col *= 1.0 - 0.3 * fill(abs(p.x - 0.02) - 0.01, PX) * step(abs(p.y), 0.38);
  col = mix(col, vec3(0.92), fill(abs(p.x) - 0.008, PX) * step(abs(p.y), 0.38));
  float k = floor(t * 0.4), s = fract(t * 0.4), dir = mod(k, 2.0) < 1.0 ? 1.0 : -1.0;
  // The ball: a shadow on the court, a trail, the ball up in the air.
  for (int i = 0; i < 4; i++) {
    float si = clamp(s - float(i) * 0.03, 0.0, 1.0);
    vec2 b = vec2(mix(-0.5, 0.5, si) * dir, mix(0.2 * sin(k * 2.3), 0.2 * sin((k + 1.0) * 2.3), si));
    if (i == 0) col = mix(col, vec3(0.1), fill(length((p - b) / vec2(1.0, 0.6)) - 0.014, PX) * 0.4);
    col = mix(col, vec3(0.85, 1.0, 0.2), fill(length(p - b - vec2(0.0, sin(si * PI) * 0.05)) - 0.016 + float(i) * 0.003, PX) * (1.0 - float(i) * 0.3));
  }
  // The players: each swings its racket as the ball comes to it.
  for (int i = 0; i < 2; i++) {
    float side = i == 0 ? -1.0 : 1.0;
    vec2 pp = vec2(0.6 * side, 0.2 * sin(k * 2.3 + ((dir > 0.0) == (i == 0) ? 0.0 : 2.3)));
    float sw = (i == 0) == (dir < 0.0) ? smoothstep(0.8, 1.0, s) : smoothstep(0.15, 0.0, s);
    vec2 rk = pp + rot(side * (1.0 - sw * 2.0)) * vec2(-side * 0.06, 0.03);
    col *= 1.0 - 0.35 * fill(length(p - pp - vec2(0.015, -0.015)) - 0.035, PX);
    col = mix(col, vec3(0.3, 0.2, 0.1), fill(sdSeg(p, pp, rk) - 0.006, PX));
    col = mix(col, vec3(0.95, 0.85, 0.3), fill(length(p - rk) - 0.02, PX));
    col = mix(col, i == 0 ? vec3(0.95) : vec3(0.95, 0.4, 0.2), fill(length(p - pp) - 0.035, PX));
  }
  return col;
}
// Bowling, down the lane: the ball hooks in and the pins scatter.
// Lane lights glow overhead; the oiled boards shine.
vec3 chBowl(vec2 uv, float t) {
  float ph = mod(t, 5.0);
  const float hz = 0.62;
  vec3 col = mix(vec3(0.08, 0.04, 0.12), vec3(0.15, 0.06, 0.2), uv.y);
  for (int i = 0; i < 3; i++) col += hue(0.75 + float(i) * 0.1) * 0.4 * fill(abs(uv.y - 0.82 - float(i) * 0.05) - 0.008, 0.01) * step(abs(uv.x - 0.5), 0.3 - float(i) * 0.05);
  if (uv.y < hz + 0.02) {
    float z = 0.25 / (hz + 0.02 - uv.y), x = (uv.x - 0.5) * ASP.x * z;
    vec3 lane = mix(vec3(0.85, 0.65, 0.4), vec3(0.75, 0.55, 0.32), step(0.5, fract(x * 8.0)) * smoothstep(5.0, 1.5, z));
    lane += vec3(0.4, 0.35, 0.5) * 0.35 * smoothstep(0.3, 0.0, abs(x)) * smoothstep(1.0, 3.0, z);
    vec2 aq = vec2(fract(x * 3.0 + 0.5) - 0.5, z - 1.4);
    lane = mix(lane, vec3(0.45, 0.25, 0.15), step(abs(aq.x) * 2.0 + aq.y * 0.6, 0.12) * step(-0.2, aq.y) * step(abs(x), 0.4));
    col = mix(vec3(0.12, 0.08, 0.14), lane, step(abs(x), 0.5));
    col = mix(col, vec3(0.05), step(abs(abs(x) - 0.58), 0.08));
    col *= 0.5 + 0.5 * smoothstep(4.5, 1.5, z);
  }
  // The ball: rolls in from the near end, hooking toward the pocket.
  float bt = clamp(ph / 2.5, 0.0, 1.0), bzz = mix(0.7, 2.4, bt * bt * 0.3 + bt * 0.7) + max(ph - 2.5, 0.0) * 1.2;
  float bx = 0.2 * sin(bt * 2.5) * (1.0 - bt) + 0.05;
  float hit = max(ph - 2.5, 0.0);
  // Pins: ten in a triangle, drawn back to front; they fly once struck.
  for (int j = 0; j < 10; j++) {
    int i = 9 - j;
    float fi = float(i), row = i < 1 ? 0.0 : i < 3 ? 1.0 : i < 6 ? 2.0 : 3.0;
    float ix = fi - (row * (row + 1.0) * 0.5) - row * 0.5;
    vec3 w = vec3(ix * 0.18, 0.0, 2.4 + row * 0.15);
    w += vec3((h21(vec2(fi, floor(t / 5.0))) - 0.5) * 1.2, 0.5 * hit * (1.0 - hit * 0.4), 0.6) * hit;
    vec2 base = vec2(0.5 + w.x / (ASP.x * w.z), hz + 0.02 - (0.25 - w.y) / w.z);
    vec2 q = rot(hit * 6.0 * (h21(vec2(fi, 3.0)) - 0.5)) * ((uv - base) * ASP * w.z);
    float pin = min(length((q - vec2(0.0, 0.12)) / vec2(0.06, 0.12)) - 1.0, min(sdBox(q - vec2(0.0, 0.25), vec2(0.028, 0.05), 0.0), length(q - vec2(0.0, 0.32)) - 0.045) / 0.06);
    vec3 pc = vec3(0.95) * (0.75 + 0.3 * smoothstep(0.06, -0.04, q.x));
    pc = mix(pc, vec3(0.85, 0.1, 0.1), step(abs(q.y - 0.255), 0.016));
    col = mix(col, pc, fill(pin * 0.06 / w.z, PX));
  }
  vec3 bw = vec3(bx, 0.11, bzz);
  vec2 bc = vec2(0.5 + bw.x / (ASP.x * bw.z), hz + 0.02 - (0.25 - bw.y) / bw.z);
  float br = 0.11 / bw.z, bd = length((uv - bc) * ASP);
  vec3 ballc = vec3(0.1, 0.2, 0.7) * (0.5 + 0.7 * smoothstep(br, 0.0, length((uv - bc) * ASP - vec2(-0.3, 0.3) * br))) + vec3(1.0) * 0.6 * fill(length((uv - bc) * ASP - vec2(-0.4, 0.4) * br) - br * 0.18, PX);
  return mix(col, ballc, fill(bd - br, PX) * step(bzz, 3.2));
}
// A rubber duck bobs in a bubble bath against tiled walls.
// Foam piles round it; its reflection wobbles; bubbles drift up.
vec3 chDuck(vec2 uv, float t) {
  vec2 tile = fract(uv * vec2(7.0, 5.0));
  vec3 col = mix(vec3(0.6, 0.85, 0.95), vec3(0.82, 0.94, 1.0), uv.y) * (0.92 + 0.08 * smoothstep(0.5, 0.0, length(tile - vec2(0.3, 0.7))));
  col = mix(col, vec3(0.5, 0.7, 0.8), step(min(tile.x, tile.y), 0.04));
  // The tub rim behind the water.
  float water = 0.35 + 0.02 * sin(uv.x * 12.0 + t * 2.0);
  col = mix(col, vec3(0.96, 0.97, 0.98) * (0.85 + 0.15 * smoothstep(0.47, 0.42, uv.y)), step(uv.y, 0.47) * step(water, uv.y));
  vec2 c = vec2(0.5 + 0.1 * sin(t * 0.4), water + 0.02 * sin(t * 2.0));
  vec2 p = rot(0.1 * sin(t * 1.7)) * ((uv - c) * ASP);
  // The duck: a lit yellow body, a wing, an orange beak, a bright eye.
  float body = min(length((p - vec2(0.0, 0.06)) / vec2(1.4, 0.9)) - 0.12, length(p - vec2(0.1, 0.2)) - 0.07);
  vec3 dc = mix(vec3(0.95, 0.65, 0.05), vec3(1.0, 0.92, 0.35), smoothstep(-0.05, 0.25, p.y - p.x * 0.3));
  dc = mix(dc, vec3(0.95, 0.72, 0.08), fill(length((p - vec2(-0.03, 0.07)) / vec2(1.6, 0.8)) - 0.06, PX) * step(p.y, 0.1));
  col = mix(col, dc, fill(body, PX));
  vec2 bq = p - vec2(0.18, 0.19);
  col = mix(col, mix(vec3(1.0, 0.45, 0.05), vec3(1.0, 0.65, 0.2), step(0.0, bq.y)), fill(sdBox(bq, vec2(0.045, 0.014), 0.012), PX));
  col = mix(col, vec3(0.05), fill(length(p - vec2(0.12, 0.23)) - 0.017, PX));
  col = mix(col, vec3(1.0), fill(length(p - vec2(0.115, 0.235)) - 0.006, PX));
  // Under the waterline: bath water, and the duck's wobbling reflection.
  if (uv.y < water) {
    col = mix(vec3(0.5, 0.75, 0.9), vec3(0.65, 0.85, 0.95), uv.y / water);
    vec2 rq = vec2(uv.x + 0.008 * sin(uv.y * 60.0 + t * 3.0), 2.0 * water - uv.y);
    vec2 rp = rot(0.1 * sin(t * 1.7)) * ((rq - c) * ASP);
    float rd = min(length((rp - vec2(0.0, 0.06)) / vec2(1.4, 0.9)) - 0.12, length(rp - vec2(0.1, 0.2)) - 0.07);
    col = mix(col, vec3(0.95, 0.8, 0.3), fill(rd, 0.01) * 0.4 * smoothstep(water - 0.25, water, uv.y));
  }
  // Foam piles along the water in shaded bubbles.
  for (int i = 0; i < 12; i++) {
    float fi = float(i), r = 0.03 + 0.015 * h21(vec2(fi, 1.0));
    vec2 bp = (uv - vec2(fract(fi * 0.17 + 0.05 * sin(t + fi)), water + 0.01 * sin(t * 2.0 + fi))) * ASP;
    col = mix(col, mix(vec3(0.85, 0.92, 1.0), vec3(1.0), smoothstep(r, 0.0, length(bp - vec2(-0.3, 0.3) * r))), fill(length(bp) - r, PX));
  }
  // A few loose bubbles drift up the wall.
  for (int i = 0; i < 3; i++) {
    float fi = float(i), f = fract(t * 0.1 + fi * 0.33);
    vec2 bp = (uv - vec2(0.2 + fi * 0.3 + 0.03 * sin(t + fi), water + f * 0.6)) * ASP;
    col = mix(col, vec3(0.92, 0.97, 1.0), fill(length(bp) - 0.018, PX) * 0.6 * (1.0 - f));
    col = mix(col, vec3(1.0), fill(length(bp - vec2(-0.006, 0.006)) - 0.006, PX) * (1.0 - f));
  }
  return col;
}
// A humpback blows, breaches, hangs with fins out, and crashes back.
// Spray flies up; a ring of foam spreads where it lands.
vec3 chWhale(vec2 uv, float t) {
  vec3 col = mix(vec3(0.8, 0.86, 0.94), vec3(0.4, 0.6, 0.85), uv.y);
  col = mix(col, vec3(0.95), smoothstep(0.55, 0.75, fbm(vec2(uv.x * 3.0 + t * 0.02, uv.y * 8.0))) * smoothstep(0.55, 0.8, uv.y) * 0.7);
  const float sea = 0.35;
  float ph = mod(t, 7.0) / 7.0, y = sea - 0.2 + sin(clamp(ph * 1.6, 0.0, 1.0) * PI) * 0.45;
  // A far boat on the horizon.
  col = mix(col, vec3(0.2, 0.22, 0.28), fill(sdBox((uv - vec2(0.15, sea + 0.01)) * ASP, vec2(0.04, 0.008), 0.004), PX));
  col = mix(col, vec3(0.2, 0.22, 0.28), fill(sdBox((uv - vec2(0.15, sea + 0.03)) * ASP, vec2(0.012, 0.015), 0.0), PX));
  // The blow: a puff of mist before the breach.
  float bl = smoothstep(0.0, 0.05, ph) * (1.0 - smoothstep(0.05, 0.2, ph));
  col = mix(col, vec3(0.97), fill(length((uv - vec2(0.48, sea + 0.06 + ph * 0.4)) * ASP / vec2(1.0, 1.6)) - 0.05 * bl, 0.02) * bl);
  // The whale: dark back, pale grooved throat, long pale fins.
  vec2 p = rot(0.9 - ph * 1.6) * ((uv - vec2(0.45 + ph * 0.15, y)) * ASP);
  float whale = min(length(p / vec2(2.6, 1.0)) - 0.07, sdBox(p - vec2(-0.2, 0.0), vec2(0.03, 0.05), 0.01));
  float fin = sdSeg(p, vec2(0.06, -0.03), vec2(0.0 + 0.04 * sin(ph * 6.0), -0.16)) - 0.016;
  vec3 wc = mix(vec3(0.92, 0.92, 0.88), vec3(0.12, 0.16, 0.24), smoothstep(-0.02, 0.03, p.y));
  wc = mix(wc, vec3(0.7, 0.7, 0.68), step(p.y, -0.01) * step(0.5, fract(p.y * 50.0)) * step(0.0, p.x));
  col = mix(col, mix(vec3(0.85, 0.86, 0.84), vec3(0.15, 0.18, 0.25), smoothstep(-0.01, 0.01, p.x - 0.03)), fill(fin, PX) * step(sea - 0.05, uv.y));
  col = mix(col, wc, fill(whale, PX));
  // The sea, glinting in the sun.
  if (uv.y < sea + 0.01 * sin(uv.x * 20.0 + t)) {
    col = mix(vec3(0.05, 0.2, 0.4), vec3(0.15, 0.35, 0.55), uv.y / sea);
    col += vec3(1.0, 0.95, 0.8) * 0.4 * smoothstep(0.7, 0.9, vn(vec2(uv.x * 25.0 + t * 0.5, uv.y * 60.0))) * smoothstep(0.1, sea, uv.y);
  }
  // The crash: spray columns and a spreading ring of foam.
  float splash = step(0.6, ph) * (1.0 - ph) * 2.5;
  for (int i = 0; i < 10; i++) {
    float fi = float(i), f = fract(ph * 3.0 + fi * 0.1);
    col = mix(col, vec3(0.97), fill(length((uv - vec2(0.55 + (fi - 5.0) * 0.09 * f, sea + sin(f * PI) * 0.18)) * ASP) - 0.02 + 0.01 * f, PX) * splash);
  }
  float ring = abs(length((uv - vec2(0.6, sea - 0.03)) * ASP / vec2(1.0, 0.25)) - (ph - 0.6) * 0.8) - 0.02;
  return mix(col, vec3(0.95), fill(ring, 0.01) * step(0.6, ph) * (1.0 - ph) * 2.0);
}
// Lift-off: the engines light, smoke billows out, the rocket climbs.
// The tower stands by; the flame lights the smoke from inside.
vec3 chRocket(vec2 uv, float t) {
  float ph = mod(t, 9.0), lift = max(0.0, ph - 2.0), fl = step(1.0, ph);
  vec3 col = mix(vec3(0.98, 0.7, 0.5), vec3(0.3, 0.45, 0.8), uv.y);
  col = mix(col, vec3(0.3, 0.3, 0.32), step(uv.y, 0.15));
  // The launch tower: two legs and bold cross braces.
  vec2 tq = uv - vec2(0.33, 0.15);
  float tw = min(abs(tq.x + 0.02), abs(tq.x - 0.02)) - 0.005;
  float br = abs(fract(tq.y * 12.0) - 0.5 - (tq.x / 0.04) * 0.5) - 0.06;
  col = mix(col, vec3(0.45, 0.15, 0.1), step(min(tw, br * 0.04), 0.0) * step(abs(tq.x), 0.025) * step(0.0, tq.y) * step(tq.y, 0.45));
  vec2 p = (uv - vec2(0.5, 0.2 + lift * lift * 0.05)) * ASP;
  // The flame: a white core in an orange plume.
  float flame = abs(p.x) - 0.03 - (-p.y) * 0.15, fy = -0.18 - 0.05 * sin(t * 30.0);
  col += vec3(1.0, 0.6, 0.25) * 0.5 * exp(-length(p - vec2(0.0, -0.08)) * 8.0) * fl;
  col = mix(col, mix(vec3(1.0, 0.97, 0.75), vec3(1.0, 0.45, 0.1), clamp(-p.y * 5.0, 0.0, 1.0)), fill(max(flame, max(p.y, fy - p.y)), PX) * fl);
  // The rocket: white with dark bands and a red nose, lit from the left.
  float body = min(sdBox(p - vec2(0.0, 0.12), vec2(0.035, 0.12), 0.01), max(abs(p.x) - 0.07 + p.y * 0.4, max(p.y - 0.06, -p.y)));
  vec3 rc = vec3(0.95) * (0.7 + 0.35 * smoothstep(0.035, -0.035, p.x));
  rc = mix(rc, vec3(0.15), step(abs(p.y - 0.1), 0.012) + step(abs(p.y - 0.17), 0.008));
  col = mix(col, rc, fill(body, PX));
  col = mix(col, vec3(0.85, 0.15, 0.1) * (0.7 + 0.35 * smoothstep(0.03, -0.03, p.x)), fill(max(length(p - vec2(0.0, 0.24)) - 0.035, 0.24 - p.y), PX));
  // Smoke billows out along the pad, lit orange near the flame.
  float sm = smoothstep(0.5, 0.65, fbm(vec2(uv.x * 6.0 - sign(uv.x - 0.5) * t * 0.3, uv.y * 4.0 - t * 0.4)));
  float reach = 0.15 + 0.25 * smoothstep(0.5, 0.0, abs(uv.x - 0.5)) * min(ph - 1.0, 2.0) * 0.5;
  vec3 smc = mix(vec3(0.92, 0.9, 0.88), vec3(1.0, 0.7, 0.45), exp(-length(p - vec2(0.0, -0.1)) * 6.0) * fl);
  return mix(col, smc, sm * step(uv.y, reach) * fl);
}
// Northern lights ripple in curtains over a pine forest and a still lake.
// The curtains fold and drift; the lake holds a soft copy of them.
vec3 chAurora(vec2 uv, float t) {
  float lake = 0.24;
  vec2 q = uv;
  if (uv.y < lake) q = vec2(uv.x + 0.006 * sin(uv.y * 80.0 + t), 2.0 * lake + 0.06 - uv.y);
  vec3 col = mix(vec3(0.0, 0.02, 0.06), vec3(0.02, 0.06, 0.15), q.y);
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    vec2 sp = vec2(h21(vec2(fi, 1.0)), 0.6 + 0.38 * h21(vec2(fi, 2.0)));
    col += vec3(0.85, 0.9, 1.0) * 0.6 * exp(-length((q - sp) * ASP) * 110.0);
  }
  for (int i = 0; i < 3; i++) {
    float fi = float(i), y = 0.55 + 0.12 * sin(q.x * 4.0 + t * 0.3 + fi * 1.7) + fi * 0.06;
    float band = smoothstep(0.0, 0.18, q.y - y + 0.18) * smoothstep(0.3, 0.0, q.y - y);
    float rays = 0.55 + 0.45 * sin(q.x * 30.0 + fbm(vec2(q.x * 4.0, t * 0.3)) * 8.0);
    vec3 ac = mix(vec3(0.1, 1.0, 0.5), vec3(0.7, 0.3, 1.0), smoothstep(y - 0.05, y + 0.25, q.y) * (0.4 + fi * 0.3));
    col += ac * band * rays * 0.45;
  }
  if (uv.y < lake) col = col * 0.55 + vec3(0.0, 0.02, 0.05);
  // Pines along the shore: bold stacked triangles.
  float base = lake + 0.02, tree = 1.0;
  float cx = uv.x * 14.0, id = floor(cx), fx = fract(cx) - 0.5, h = 0.1 + 0.1 * h21(vec2(id, 4.0));
  float ty = (uv.y - base) / h;
  tree = step(abs(fx), 0.45 * (1.0 - fract(ty * 3.0) * 0.6) * (1.0 - ty * 0.6)) * step(0.0, ty) * step(ty, 1.0);
  col = mix(col, vec3(0.01, 0.02, 0.03), max(tree, step(abs(uv.y - base + 0.01), 0.012)));
  return col;
}
// A faceted mirror ball turns; beams cut the haze; spots wheel over the walls.
// The floor lights up in squares; dancers bob on it.
vec3 chDisco(vec2 uv, float t) {
  vec2 p = (uv - vec2(0.5, 0.7)) * ASP;
  vec3 col = mix(vec3(0.04, 0.02, 0.08), vec3(0.1, 0.03, 0.14), uv.y);
  for (int i = 0; i < 8; i++) {
    float fi = float(i), a = t * 0.5 + fi * 0.785;
    vec2 sp = vec2(0.5 + 0.55 * cos(a), 0.55 + 0.22 * sin(a * 1.3 + fi)) * ASP;
    col += hue(fi / 8.0) * 0.5 * fill(length(uv * ASP - sp) - 0.018, 0.012);
  }
  for (int i = 0; i < 6; i++) {
    float fi = float(i), a = t * 0.8 + fi * 1.05;
    vec2 d = normalize(vec2(cos(a), sin(a) * 0.5 - 0.6));
    float along = dot(p, d), across = abs(p.x * d.y - p.y * d.x);
    col += hue(fi / 6.0 + t * 0.1) * 0.3 * smoothstep(0.035 + along * 0.08, 0.0, across) * step(0.0, along);
  }
  col = mix(col, vec3(0.45), fill(abs(uv.x - 0.5) - 0.003, PX) * step(0.84, uv.y));
  // The ball: square facets on a sphere, each its own shade, some flashing.
  const float R = 0.14;
  float r = length(p);
  if (r < R) {
    vec3 n = vec3(p / R, sqrt(1.0 - r * r / (R * R)));
    vec2 ll = vec2(atan(n.x, n.z) + t * 0.8, asin(n.y));
    vec2 cell = floor(ll * vec2(8.0, 8.0) / PI);
    float lit = 0.35 + 0.5 * h21(cell) * (0.4 + 0.6 * n.z) + 0.3 * smoothstep(0.3, 0.0, length(n.xy - vec2(-0.35, 0.4)));
    vec3 fc = vec3(lit) * mix(vec3(1.0), hue(h21(cell + 5.0)), 0.25);
    fc += vec3(1.0) * step(0.93, h21(cell + floor(t * 4.0))) * 0.8;
    col = mix(col, fc * (1.0 - 0.3 * step(0.86, max(fract(ll.x * 8.0 / PI), fract(ll.y * 8.0 / PI)))), fill(r - R, PX));
  }
  // The floor: big squares in perspective, lighting up two at a time.
  if (uv.y < 0.28) {
    float z = 0.12 / (0.3 - uv.y), x = (uv.x - 0.5) * ASP.x * z;
    vec2 id = floor(vec2(x * 2.0, z * 2.0)), f = fract(vec2(x * 2.0, z * 2.0));
    vec3 fl = hue(h21(id + floor(t * 2.0))) * (0.35 + 0.5 * step(0.6, h21(id * 3.0 + floor(t * 2.0))));
    col = fl * step(0.06, min(min(f.x, f.y), min(1.0 - f.x, 1.0 - f.y))) * smoothstep(3.0, 0.5, z) + vec3(0.03, 0.01, 0.05);
  }
  // Three dancers bob on the floor.
  for (int i = 0; i < 3; i++) {
    float fi = float(i), b = abs(sin(t * 4.0 + fi * 1.3)) * 0.02;
    vec2 q = (uv - vec2(0.22 + fi * 0.28, 0.12 + b)) * ASP;
    float d = min(length(q - vec2(0.0, 0.2)) - 0.035, sdBox(q - vec2(0.0, 0.07), vec2(0.035, 0.09), 0.03));
    d = min(d, sdSeg(q, vec2(0.0, 0.14), vec2(0.07 * sign(sin(t * 2.0 + fi)), 0.24 + 0.03 * sin(t * 4.0))) - 0.012);
    col = mix(col, vec3(0.02, 0.01, 0.03), fill(d, PX));
  }
  return col;
}
// One reel symbol: cherries, a bell, a bar or a seven.
vec3 slotSym(float k, vec2 s, vec3 bg) {
  vec3 c = bg;
  if (k < 0.5) {
    c = mix(c, vec3(0.2, 0.55, 0.15), fill(min(sdSeg(s, vec2(-0.4, -0.2), vec2(0.1, 0.6)), sdSeg(s, vec2(0.4, -0.2), vec2(0.1, 0.6))) - 0.08, 0.03));
    c = mix(c, vec3(0.85, 0.08, 0.1), fill(min(length(s - vec2(-0.4, -0.3)), length(s - vec2(0.4, -0.3))) - 0.38, 0.03));
    c = mix(c, vec3(1.0, 0.7, 0.7), fill(length(s - vec2(-0.5, -0.15)) - 0.1, 0.03));
  } else if (k < 1.5) {
    float bell = max(length(s / vec2(1.0, 1.2) - vec2(0.0, 0.1)) - 0.65, -s.y - 0.55);
    c = mix(c, mix(vec3(0.8, 0.5, 0.0), vec3(1.0, 0.82, 0.2), smoothstep(0.3, -0.4, s.x)), fill(bell, 0.03));
    c = mix(c, vec3(0.6, 0.4, 0.05), fill(length(s - vec2(0.0, -0.65)) - 0.15, 0.03));
  } else if (k < 2.5) {
    c = mix(c, vec3(0.95, 0.75, 0.2), fill(sdBox(s, vec2(0.85, 0.35), 0.1), 0.03));
    c = mix(c, vec3(0.08), fill(sdBox(s, vec2(0.75, 0.25), 0.06), 0.03));
  } else {
    c = mix(c, vec3(0.9, 0.08, 0.1), seg7(s * 0.5 + vec2(0.5, 1.0), 7));
  }
  return c;
}
// A slot machine: three reels spin and stop; every other pull lands sevens.
// Bulbs chase round the cabinet; on a win, coins pour down.
vec3 chSlots(vec2 uv, float t) {
  vec3 col = mix(vec3(0.45, 0.04, 0.08), vec3(0.75, 0.12, 0.14), uv.y);
  float ph = mod(t, 6.0), win = mod(floor(t / 6.0), 2.0), party = win * step(4.0, ph);
  // Bulbs along the top and bottom chase round.
  for (int r = 0; r < 2; r++) {
    float y = r == 0 ? 0.9 : 0.1, cx = uv.x * 12.0, k = floor(cx);
    vec2 bq = vec2((fract(cx) - 0.5) / 12.0, uv.y - y) * ASP;
    float on = step(0.5, fract(k * 0.25 - t * (1.5 + 3.0 * party)));
    col = mix(col, mix(vec3(0.4, 0.3, 0.1), vec3(1.0, 0.92, 0.5), on), fill(length(bq) - 0.022, PX));
    col += vec3(1.0, 0.8, 0.3) * 0.25 * on * exp(-length(bq) * 30.0);
  }
  // The chrome bezel round the reel window.
  vec2 wq = (uv - vec2(0.5, 0.5)) * ASP;
  col = mix(col, mix(vec3(0.5, 0.5, 0.55), vec3(0.95), smoothstep(-0.25, 0.25, wq.y)), fill(sdBox(wq, vec2(0.55, 0.27), 0.03), PX));
  for (int i = 0; i < 3; i++) {
    float fi = float(i), stopT = 2.0 + fi * 0.7;
    vec2 q = uv - vec2(0.2 + fi * 0.3, 0.5);
    if (abs(q.x) < 0.12 && abs(q.y) < 0.22) {
      float fin = win > 0.5 ? 3.0 : floor(h21(vec2(fi, floor(t / 6.0))) * 3.0);
      vec3 rc = vec3(0.96);
      if (ph < stopT) {
        // Spinning: symbols stream past, smeared top to bottom.
        float sy = q.y / 0.15 + ph * 20.0, k = mod(floor(sy), 4.0);
        rc = mix(rc, slotSym(k, vec2(q.x * ASP.x / 0.09, (fract(sy) - 0.5) * 2.0 * 0.6), rc), 0.6);
      } else {
        float bounce = 0.02 * exp(-(ph - stopT) * 8.0) * sin((ph - stopT) * 30.0);
        rc = slotSym(fin, (q + vec2(0.0, bounce)) * ASP / 0.09, rc);
      }
      // The reel is a drum: dark at top and bottom.
      col = rc * (0.55 + 0.45 * cos(q.y / 0.22 * 1.2));
    }
  }
  // The lever on the right, pulled at the start of each go.
  float pull = smoothstep(0.0, 0.15, ph) * (1.0 - smoothstep(0.3, 0.6, ph));
  vec2 lv = vec2(0.96, 0.5 + 0.2 * (1.0 - 2.0 * pull));
  col = mix(col, vec3(0.7), fill(sdSeg(uv * ASP, vec2(0.96, 0.5) * ASP, lv * ASP) - 0.01, PX));
  col = mix(col, vec3(0.85, 0.1, 0.1), fill(length((uv - lv) * ASP) - 0.03, PX));
  // On a win, coins tumble down the screen.
  for (int i = 0; i < 8; i++) {
    float fi = float(i), f = fract(t * 0.7 + fi * 0.13);
    vec2 cq = (uv - vec2(0.08 + fi * 0.12, 1.05 - f * 1.2)) * ASP;
    cq.x /= 0.3 + 0.7 * abs(sin(t * 6.0 + fi));
    col = mix(col, mix(vec3(0.8, 0.55, 0.05), vec3(1.0, 0.9, 0.4), smoothstep(0.02, -0.02, cq.x + cq.y)), fill(length(cq) - 0.025, PX) * party);
  }
  return col;
}
// A green terminal scrolls lines of code in bold word blocks.
// Keywords glow amber; the cursor blinks; the glass bulges.
vec3 chHack(vec2 uv, float t) {
  vec2 c = uv - 0.5, q = 0.5 + c * (1.0 + 0.1 * dot(c, c));
  float cy = q.y * 10.0 + t * 0.8, row = floor(cy), fy = fract(cy);
  float indent = floor(h21(vec2(row, 1.0)) * 4.0) * 0.04 + 0.04, x = indent, word = 0.0, kw = 0.0;
  bool blank = h21(vec2(row, 30.0)) < 0.15, note = h21(vec2(row, 20.0)) > 0.85;
  for (int k = 0; k < 5; k++) {
    float fk = float(k), w = 0.04 + 0.12 * h21(vec2(row, fk + 2.0));
    if (q.x > x && q.x < x + w && x + w < 0.92) { word = 1.0; kw = step(0.78, h21(vec2(row, fk + 10.0))); }
    x += w + 0.03;
  }
  float glyph = word * step(0.3, fy) * step(fy, 0.72) * (blank ? 0.0 : 1.0);
  vec3 ink = note ? vec3(0.1, 0.45, 0.15) : mix(vec3(0.25, 1.0, 0.35), vec3(1.0, 0.75, 0.2), kw);
  vec3 col = mix(vec3(0.0, 0.04, 0.01), ink, glyph);
  col += vec3(0.1, 0.4, 0.12) * 0.12 * (1.0 - abs(fy - 0.5) * 2.0) * word * (blank ? 0.0 : 1.0);
  // The cursor blinks on the bottom line.
  col = mix(col, vec3(0.3, 1.0, 0.4), step(abs(q.x - 0.1 - 0.02 * floor(mod(t * 6.0, 20.0))), 0.015) * step(abs(q.y - 0.06), 0.025) * step(0.5, fract(t * 2.0)));
  col *= 0.9 + 0.1 * step(0.5, fract(uv.y * 60.0));
  col *= 1.0 - 0.5 * smoothstep(0.3, 0.75, length(c * vec2(1.2, 1.0)));
  return col * step(abs(q.x - 0.5), 0.5) * step(abs(q.y - 0.5), 0.5);
}
// Aerobics in a bright studio: a dancer jumps to the beat.
// Headband, ponytail, leg warmers; shapes spin behind; the grid floor glows.
vec3 chAerobics(vec2 uv, float t) {
  vec3 col = mix(vec3(1.0, 0.4, 0.7), vec3(0.3, 0.9, 1.0), clamp(uv.x + 0.2 * sin(t), 0.0, 1.0));
  vec2 s1 = rot(t * 0.5) * ((uv - vec2(0.15, 0.75)) * ASP);
  col = mix(col, vec3(1.0, 0.9, 0.2), fill(max(abs(s1.x) * 1.73 + s1.y - 0.1, -s1.y - 0.05), PX));
  col = mix(col, vec3(0.1, 0.3, 0.5), fill(abs(length((uv - vec2(0.85, 0.72)) * ASP) - 0.08) - 0.018, PX));
  vec2 zz = (uv - vec2(0.82, 0.38)) * ASP;
  col = mix(col, vec3(0.95), fill(abs(zz.y - 0.03 * (abs(fract(zz.x * 8.0 - t) - 0.5) * 4.0 - 1.0)) - 0.01, PX) * step(abs(zz.x), 0.12));
  // The floor: a glowing grid in perspective.
  if (uv.y < 0.22) {
    float z = 0.1 / (0.24 - uv.y), x = (uv.x - 0.5) * ASP.x * z;
    float g = max(step(0.42, abs(fract(x * 2.0 + 0.5) - 0.5)), step(0.42, abs(fract(z * 2.0 - t) - 0.5)));
    col = mix(vec3(0.25, 0.05, 0.3), vec3(1.0, 0.35, 0.8), g * smoothstep(3.0, 0.5, z));
  }
  float b = sin(t * 4.0);
  vec2 p = (uv - vec2(0.5, 0.15 + abs(b) * 0.03)) * ASP;
  // The dancer: skin limbs, leotard, leg warmers, a swinging ponytail.
  vec3 skin = vec3(0.82, 0.52, 0.4);
  col = mix(col, vec3(0.45, 0.25, 0.1), fill(sdSeg(p, vec2(0.02, 0.66), vec2(0.07 + 0.03 * b, 0.6 - 0.04 * abs(b))) - 0.018, PX));
  float limbs = 1e3, warm = 1e3;
  for (int i = 0; i < 2; i++) {
    float sx = i == 0 ? -1.0 : 1.0;
    limbs = min(limbs, sdSeg(p, vec2(0.0, 0.52), vec2(sx * 0.12, 0.52 + 0.12 * b)) - 0.016);
    limbs = min(limbs, sdSeg(p, vec2(sx * 0.12, 0.52 + 0.12 * b), vec2(sx * 0.16, 0.66 + 0.06 * b)) - 0.014);
    vec2 ft = vec2(sx * (0.08 + 0.04 * b), 0.0);
    limbs = min(limbs, sdSeg(p, vec2(0.0, 0.3), ft) - 0.022);
    warm = min(warm, sdSeg(p, mix(vec2(0.0, 0.3), ft, 0.6), ft) - 0.03);
    col = mix(col, vec3(0.95), fill(sdBox(p - ft - vec2(sx * 0.015, -0.005), vec2(0.035, 0.015), 0.008), PX));
  }
  col = mix(col, skin * 0.9, fill(limbs, PX));
  col = mix(col, mix(vec3(1.0, 0.85, 0.2), vec3(0.95, 0.6, 0.1), step(0.5, fract(p.y * 25.0))), fill(warm, PX));
  col = mix(col, skin, fill(length(p - vec2(0.0, 0.62)) - 0.05, PX));
  col = mix(col, vec3(1.0, 0.2, 0.5), fill(sdBox(p - vec2(0.0, 0.64), vec2(0.055, 0.012), 0.004), PX));
  vec3 leo = mix(vec3(0.05, 0.55, 0.45), vec3(0.2, 0.85, 0.65), smoothstep(0.03, -0.03, p.x));
  return mix(col, leo, fill(max(sdBox(p - vec2(0.0, 0.42), vec2(0.045, 0.12), 0.02), p.y - 0.53), PX));
}
// An octopus drifts over the reef; its arms curl and its colour shifts.
// Caustics ripple over the sand; bubbles rise.
vec3 chOcto(vec2 uv, float t) {
  vec3 col = mix(vec3(0.0, 0.1, 0.2), vec3(0.05, 0.32, 0.48), uv.y);
  col += vec3(0.3, 0.6, 0.7) * 0.15 * pow(0.5 + 0.5 * sin((uv.x - uv.y * 0.3) * 12.0 + sin(t * 0.3)), 4.0) * uv.y;
  // The sand, lit by moving caustics, and rocks with coral.
  float sand = 0.12 + 0.03 * sin(uv.x * 9.0);
  vec2 cq = uv * vec2(10.0, 14.0);
  float caus = pow(abs(sin(cq.x + sin(cq.y * 0.8 + t)) * sin(cq.y + sin(cq.x * 0.7 - t * 0.8))), 0.5);
  col = mix(col, vec3(0.7, 0.58, 0.4) * (0.75 + 0.35 * caus), step(uv.y, sand));
  col = mix(col, vec3(0.12, 0.18, 0.22), fill(length((uv - vec2(0.1, 0.12)) * ASP / vec2(1.6, 1.0)) - 0.08, PX));
  col = mix(col, vec3(0.8, 0.35, 0.45), fill(length((uv - vec2(0.88, 0.16)) * ASP) - 0.05 + 0.02 * sin(atan(uv.y - 0.16, uv.x - 0.88) * 7.0), PX));
  vec2 p = (uv - vec2(0.5, 0.55 + 0.04 * sin(t))) * ASP;
  vec3 oc = mix(vec3(0.85, 0.3, 0.4), vec3(0.95, 0.55, 0.25), 0.5 + 0.5 * sin(t * 0.4));
  // Eight arms, each curling along its length, pale underneath.
  for (int i = 0; i < 8; i++) {
    float fi = float(i), a = -PI * 0.5 + (fi - 3.5) * 0.28, d = 1e9;
    vec2 prev = vec2(cos(a), sin(a)) * 0.05 + vec2(0.0, -0.05);
    for (int j = 1; j <= 6; j++) {
      float u = float(j) / 6.0, aa = a + 0.5 * sin(t * 2.0 + fi + u * 3.0) * u;
      vec2 q = prev + vec2(cos(aa), sin(aa)) * 0.05;
      d = min(d, sdSeg(p, prev, q) - 0.026 * (1.0 - u * 0.8));
      prev = q;
    }
    col = mix(col, oc * (0.7 + 0.2 * step(0.5, fi / 8.0 + 0.3)) + vec3(0.2, 0.15, 0.1) * smoothstep(-0.01, -0.02, d), fill(d, PX));
  }
  // The mantle: shaded, mottled, with slit-pupil eyes.
  vec2 m = (p - vec2(0.0, 0.06)) / vec2(1.0, 1.25);
  vec3 mc = oc * (0.7 + 0.4 * smoothstep(0.12, -0.05, length(m - vec2(-0.04, 0.05)))) * (0.85 + 0.25 * smoothstep(0.45, 0.65, fbm(m * 12.0 + t * 0.1)));
  col = mix(col, mc, fill(length(m) - 0.12, PX));
  for (int i = 0; i < 2; i++) {
    vec2 e = p - vec2(i == 0 ? -0.045 : 0.045, 0.02);
    col = mix(col, vec3(1.0, 0.95, 0.75), fill(length(e) - 0.024, PX));
    col = mix(col, vec3(0.05), fill(sdBox(e, vec2(0.017, 0.006), 0.003), PX));
  }
  // Bubbles rise from behind the reef.
  for (int i = 0; i < 4; i++) {
    float fi = float(i), f = fract(t * 0.2 + fi * 0.25);
    vec2 b = (uv - vec2(0.12 + 0.02 * sin(f * 20.0 + fi), 0.18 + f * 0.85)) * ASP;
    col = mix(col, vec3(0.7, 0.9, 1.0), fill(length(b) - 0.012 - 0.005 * fi, PX) * 0.5);
  }
  return col;
}
// A camel caravan crosses the dunes under a huge setting sun.
// Riders sway on the humps; sand blows off the dune crests.
vec3 chCamels(vec2 uv, float t) {
  vec3 col = mix(vec3(1.0, 0.55, 0.25), vec3(0.55, 0.22, 0.42), uv.y);
  vec2 sq = (uv - vec2(0.7, 0.42)) * ASP;
  col += vec3(1.0, 0.6, 0.3) * 0.35 * exp(-length(sq) * 4.0);
  col = mix(col, vec3(1.0, 0.85, 0.5) - vec3(0.0, 0.1, 0.1) * step(0.5, fract(sq.y * 12.0 + sin(sq.x * 30.0 + t) * 0.15)) * step(sq.y, -0.04), fill(length(sq) - 0.16, PX));
  // A far dune range, then the near dune lit on one side.
  float far = 0.36 + 0.04 * sin(uv.x * 4.0 + 2.0);
  col = mix(col, vec3(0.65, 0.3, 0.28), step(uv.y, far));
  float h = 0.3 + 0.06 * sin(uv.x * 6.0 + 1.0), sl = cos(uv.x * 6.0 + 1.0);
  col = mix(col, mix(vec3(0.38, 0.16, 0.18), vec3(0.85, 0.48, 0.3), smoothstep(-0.3, 0.6, sl)) * (0.88 + 0.12 * sin((uv.y - h) * 35.0 + uv.x * 12.0)), step(uv.y, h));
  col = mix(col, vec3(1.0, 0.75, 0.5), smoothstep(0.5, 0.8, fbm(vec2(uv.x * 8.0 - t * 0.8, uv.y * 20.0))) * smoothstep(0.05, 0.0, abs(uv.y - h - 0.02)) * 0.6);
  for (int i = 0; i < 4; i++) {
    float fi = float(i), x = fract(t * 0.03 + fi * 0.12) * 1.4 - 0.2, gait = sin(t * 4.0 + fi);
    vec2 p = (uv - vec2(x, 0.3 + 0.06 * sin(x * 6.0 + 1.0))) * ASP;
    float d = min(length((p - vec2(0.0, 0.1)) / vec2(1.6, 1.0)) - 0.04, length(p - vec2(-0.01, 0.135)) - 0.025);
    d = min(d, min(sdSeg(p, vec2(0.05, 0.11), vec2(0.08, 0.16)) - 0.012, length((p - vec2(0.09, 0.16)) / vec2(1.6, 1.0)) - 0.017));
    for (int j = 0; j < 4; j++) {
      float lx = -0.045 + float(j) * 0.03;
      d = min(d, sdSeg(p, vec2(lx, 0.09), vec2(lx + 0.015 * gait * (mod(float(j), 2.0) * 2.0 - 1.0), 0.0)) - 0.008);
    }
    // A rider on the hump, swaying with the stride.
    vec2 r = p - vec2(-0.01 + 0.004 * gait, 0.16);
    d = min(d, min(sdSeg(r, vec2(0.0), vec2(0.0, 0.05)) - 0.014, length(r - vec2(0.0, 0.07)) - 0.014));
    col = mix(col, vec3(0.18, 0.07, 0.11), fill(d, PX));
  }
  return col;
}
// A ski jumper slides down the in-run and flies in a V over the hill.
// Snow sprays where the jumper lands; flags line the slope.
vec3 chSki(vec2 uv, float t) {
  vec3 col = mix(vec3(0.75, 0.85, 1.0), vec3(0.4, 0.6, 0.95), uv.y);
  // Far peaks, white on blue.
  float pk = 0.55 + 0.15 * abs(fract(uv.x * 2.2 + 0.3) - 0.5) * 2.0 - 0.1 * abs(fract(uv.x * 3.7) - 0.5);
  col = mix(col, mix(vec3(0.6, 0.68, 0.85), vec3(0.95, 0.97, 1.0), smoothstep(pk - 0.15, pk, uv.y)), step(uv.y, pk));
  // The in-run on its trestle, and the landing hill.
  float ramp = max(0.8 - uv.x * 0.9, 0.15 + 0.1 * uv.x);
  col = mix(col, vec3(0.3, 0.25, 0.25), step(uv.y, 0.8 - uv.x * 0.9) * step(uv.x, 0.45) * step(0.5, fract(uv.x * 20.0)) * step(0.36, uv.y) * 0.8);
  col = mix(col, vec3(0.92, 0.95, 1.0) * (0.85 + 0.15 * smoothstep(0.0, 0.1, ramp - uv.y)), step(uv.y, 0.15 + 0.1 * uv.x));
  col = mix(col, vec3(0.88, 0.92, 1.0), fill(abs(uv.y - (0.8 - uv.x * 0.9) + 0.01) - 0.012, PX) * step(uv.x, 0.45));
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    vec2 q = uv - vec2(0.7 + fi * 0.06, 0.15 + 0.1 * (0.7 + fi * 0.06));
    col = mix(col, vec3(0.1, 0.35, 0.2), step(abs(q.x) * 3.0, 0.08 - q.y) * step(0.0, q.y));
  }
  for (int i = 0; i < 6; i++) {
    float fi = float(i), fx = 0.5 + fi * 0.08;
    col = mix(col, hue(fi / 6.0), fill(sdBox((uv - vec2(fx, 0.165 + 0.1 * fx + 0.02)) * ASP, vec2(0.012, 0.01), 0.0), PX));
  }
  // The jumper: crouched on the in-run, then a V in flight.
  float x = mod(t, 5.0) / 5.0 * 1.2, fly = step(0.45, x);
  float y = x < 0.45 ? 0.8 - x * 0.9 : 0.395 + (x - 0.45) * 0.15 - (x - 0.45) * (x - 0.45) * 1.0;
  vec2 p = rot(-0.35 - 0.25 * fly) * ((uv - vec2(x, y + 0.025)) * ASP);
  float vee = 0.12 * fly;
  float skis = min(sdSeg(p, vec2(-0.05, -0.014), vec2(0.07, -0.014 + vee * 0.3)), sdSeg(p, vec2(-0.05, -0.014), vec2(0.07, -0.014 - vee * 0.3))) - 0.006;
  float body = min(sdBox(p - vec2(0.0, 0.005), vec2(0.045, 0.012), 0.008), length(p - vec2(0.05, 0.02)) - 0.013);
  col = mix(col, vec3(0.2), fill(skis, PX));
  col = mix(col, vec3(0.9, 0.1, 0.2), fill(body, PX));
  // Snow sprays up where the jumper lands.
  float land = smoothstep(0.98, 1.05, x) * (1.0 - smoothstep(1.05, 1.2, x));
  vec2 sp = (uv - vec2(1.03, 0.25)) * ASP;
  return mix(col, vec3(1.0), fill(length(sp / vec2(1.6, 1.0)) - 0.06 * land + 0.02 * (vn(sp * 50.0 + t) - 0.5), 0.01) * land);
}
// A candle on the window sill at night; the flame leans and steadies.
// Its light flickers on the glass; wax drips; a thread of smoke rises.
vec3 chCandle(vec2 uv, float t) {
  vec2 p = (uv - vec2(0.5, 0.0)) * ASP;
  float lean = 0.03 * sin(t * 1.3) + 0.01 * sin(t * 7.0), flick = 0.9 + 0.1 * sin(t * 11.0) * sin(t * 5.3);
  // The night window: deep blue glass, a moon, the frame cross.
  vec3 col = mix(vec3(0.03, 0.04, 0.12), vec3(0.08, 0.1, 0.22), uv.y);
  col = mix(col, vec3(0.85, 0.85, 0.78), fill(length(p - vec2(-0.42, 0.78)) - 0.06, PX));
  col = mix(col, vec3(0.08, 0.05, 0.04), max(fill(abs(p.x - 0.33) - 0.025, PX), fill(abs(uv.y - 0.62) - 0.02, PX) * step(0.1, uv.y)));
  col += vec3(1.0, 0.6, 0.25) * 0.35 * flick * exp(-length(p - vec2(0.0, 0.55)) * 3.5);
  // The sill.
  col = mix(col, vec3(0.3, 0.18, 0.1) * (0.8 + 0.3 * flick * exp(-abs(p.x) * 3.0)), step(uv.y, 0.06));
  // The candle: warm wax lit from the flame, with drips down its side.
  float cand = sdBox(p - vec2(0.0, 0.26), vec2(0.07, 0.2), 0.01);
  cand = min(cand, min(sdBox(p - vec2(-0.05, 0.38), vec2(0.014, 0.08), 0.012), sdBox(p - vec2(0.04, 0.35), vec2(0.012, 0.1), 0.012)));
  vec3 wax = mix(vec3(0.75, 0.68, 0.58), vec3(1.0, 0.93, 0.8), smoothstep(0.1, 0.45, p.y)) * (0.8 + 0.25 * smoothstep(0.07, -0.05, p.x - lean));
  col = mix(col, wax, fill(cand, PX));
  col = mix(col, vec3(0.1), fill(sdSeg(p, vec2(0.0, 0.46), vec2(0.0, 0.5)) - 0.005, PX));
  // The flame: a blue base, a gold body, a white core.
  vec2 f = p - vec2(lean * 0.5, 0.56);
  f.x -= lean * (f.y + 0.06) * 2.0;
  col += vec3(1.0, 0.7, 0.3) * 0.4 * flick * exp(-length(f) * 18.0);
  col = mix(col, vec3(0.3, 0.4, 1.0), fill(length((f + vec2(0.0, 0.045)) / vec2(0.6, 0.6)) - 0.018, PX) * 0.6);
  col = mix(col, vec3(1.0, 0.72, 0.18), fill(length(f / vec2(0.6, 1.4)) - 0.04, PX));
  col = mix(col, vec3(1.0, 0.98, 0.85), fill(length((f + vec2(0.0, 0.01)) / vec2(0.5, 1.1)) - 0.02, PX));
  // A thin curl of smoke rises when the flame steadies.
  float sx = p.x - lean - 0.02 * sin(p.y * 15.0 - t * 2.0) * (p.y - 0.62);
  return mix(col, vec3(0.6, 0.6, 0.65), fill(abs(sx) - 0.01, PX) * smoothstep(0.64, 0.7, p.y) * smoothstep(0.95, 0.75, p.y) * 0.4);
}
vec3 channel(int ch, vec2 uv, float t, float s, vec2 look) {
  if (ch == 75) return chFans(uv, t);
  if (ch == 76) return chSheets(uv, t);
  if (ch == 77) return chLips(uv, t);
  if (ch == 78) return chCensor(uv, t);
  if (ch == 79) return chLine(uv, t);
  if (ch == 80) return chPeep(uv, t);
  if (ch == 81) return chNuke(uv, t);
  if (ch == 82) return chVirus(uv, t);
  if (ch == 83) return chMalware(uv, t);
  if (ch == 84) return chEgg(uv, t);
  if (ch == 85) return chPitch(uv, t);
  if (ch == 86) return chTennis(uv, t);
  if (ch == 87) return chBowl(uv, t);
  if (ch == 88) return chDuck(uv, t);
  if (ch == 89) return chWhale(uv, t);
  if (ch == 90) return chRocket(uv, t);
  if (ch == 91) return chAurora(uv, t);
  if (ch == 92) return chDisco(uv, t);
  if (ch == 93) return chSlots(uv, t);
  if (ch == 94) return chHack(uv, t);
  if (ch == 95) return chAerobics(uv, t);
  if (ch == 96) return chOcto(uv, t);
  if (ch == 97) return chCamels(uv, t);
  if (ch == 98) return chSki(uv, t);
  if (ch == 99) return chCandle(uv, t);
  return chSnow(uv, t);
}
`,
`const vec2 ASP = vec2(4.0 / 3.0, 1.0);
const float PX = 1.0 / 120.0;
// Static: grain at tile pixels, a rolling bright band, a tearing sync line.
vec3 chSnow(vec2 uv, float t) {
  float f = mod(floor(t * 30.0), 97.0);
  // The sync tears: one line band slips sideways for a moment.
  float tear = step(0.92, h21(vec2(floor(t * 2.0), 5.0))) * smoothstep(0.06, 0.0, abs(uv.y - h21(vec2(floor(t * 2.0), 6.0))));
  vec2 px = floor((uv + vec2(tear * 0.08, 0.0)) * vec2(160.0, 120.0));
  float n = h21(px + f * vec2(17.0, 23.0));
  float l = h21(vec2(px.y, f));
  n = mix(n, l, 0.22);
  // A soft bright band rolls up the screen.
  float roll = 0.8 + 0.2 * sin((uv.y + t * 0.4) * 6.283) + 0.15 * smoothstep(0.1, 0.0, abs(fract(uv.y - t * 0.15) - 0.5));
  // A faint colour fringe, as on an old set.
  float c = h21(px + f * vec2(29.0, 7.0));
  vec3 col = vec3(n) + (vec3(c, 0.5, 1.0 - c) - 0.5) * 0.08;
  // The tube is darker at its edges.
  vec2 e = uv - 0.5;
  return col * roll * (1.0 - 0.6 * dot(e, e));
}
float sdHeart(vec2 p) {
  p.x = abs(p.x);
  if (p.y + p.x > 1.0) return sqrt(dot(p - vec2(0.25, 0.75), p - vec2(0.25, 0.75))) - sqrt(2.0) / 4.0;
  vec2 a = p - vec2(0.0, 1.0), b = p - 0.5 * max(p.x + p.y, 0.0);
  return sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y);
}
// A seven-segment digit in a box one wide and two tall.
float seg7(vec2 p, int d) {
  int m = d == 0 ? 63 : d == 1 ? 6 : d == 2 ? 91 : d == 3 ? 79 : d == 4 ? 102 : d == 5 ? 109 : d == 6 ? 125 : d == 7 ? 7 : d == 8 ? 127 : 111;
  float c = 0.0;
  if ((m & 1) != 0) c = max(c, fill(sdBox(p - vec2(0.5, 1.9), vec2(0.36, 0.08), 0.04), 0.03));
  if ((m & 2) != 0) c = max(c, fill(sdBox(p - vec2(0.9, 1.45), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 4) != 0) c = max(c, fill(sdBox(p - vec2(0.9, 0.55), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 8) != 0) c = max(c, fill(sdBox(p - vec2(0.5, 0.1), vec2(0.36, 0.08), 0.04), 0.03));
  if ((m & 16) != 0) c = max(c, fill(sdBox(p - vec2(0.1, 0.55), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 32) != 0) c = max(c, fill(sdBox(p - vec2(0.1, 1.45), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 64) != 0) c = max(c, fill(sdBox(p - vec2(0.5, 1.0), vec2(0.36, 0.08), 0.04), 0.03));
  return c;
}
float stars2(vec2 uv, float k) { return step(k, h21(floor(uv * vec2(160.0, 120.0)))); }
// Film grain for the old-footage channels.
float grain(vec2 uv, float t, float k) { return 1.0 - k + 2.0 * k * h21(floor(uv * vec2(160.0, 120.0)) + floor(t * 20.0)); }
// Two champagne flutes clink over a steaming hot tub at dusk.
// Lamps glow under the water; steam curls up under a string of bulbs.
vec3 chHotTub(vec2 uv, float t) {
  vec2 a = uv * ASP;
  vec3 col = mix(vec3(0.5, 0.22, 0.3), vec3(0.07, 0.05, 0.18), smoothstep(0.4, 1.0, uv.y));
  for (int i = 0; i < 7; i++) {
    float bx = 0.08 + float(i) * 0.14;
    vec2 b = vec2(bx, 0.92 - 0.4 * (0.25 - (bx - 0.5) * (bx - 0.5)));
    float d = length((uv - b) * ASP);
    col += vec3(1.0, 0.7, 0.35) * (smoothstep(0.022, 0.012, d) + 0.25 * exp(-d * 18.0)) * (0.85 + 0.15 * sin(t * 3.0 + float(i) * 2.0));
  }
  float hill = 0.5 + 0.035 * sin(uv.x * 6.0 + 1.0) + 0.015 * sin(uv.x * 17.0);
  col = mix(col, vec3(0.08, 0.04, 0.12), step(uv.y, hill));
  vec2 e = (uv - vec2(0.5, 0.29)) * ASP / vec2(0.56, 0.16);
  float r = length(e);
  // The deck: planks run toward the hills.
  if (uv.y < 0.44) {
    float pl = fract((uv.x - 0.5) / (uv.y + 0.3) * 3.0);
    col = vec3(0.3, 0.16, 0.1) * (0.7 + 0.5 * uv.y) * (1.0 - 0.45 * step(0.88, pl));
    col += vec3(0.05, 0.3, 0.32) * exp(-max(r - 1.0, 0.0) * 2.5) * 0.6;
  }
  // The tub wall: teak slats on a cylinder.
  float ex = e.x / 1.16, arc = 0.29 - 0.1856 * sqrt(max(1.0 - ex * ex, 0.0));
  if (abs(ex) < 1.0 && uv.y < arc && uv.y > arc - 0.09) {
    col = vec3(0.42, 0.24, 0.13) * (0.45 + 0.55 * sqrt(1.0 - ex * ex)) * (1.0 - 0.35 * step(0.85, fract(e.x * 5.0)));
  }
  // The rim, lit along its top.
  if (r < 1.16) col = mix(vec3(0.34, 0.19, 0.1), vec3(0.66, 0.42, 0.24), smoothstep(-0.8, 1.0, e.y)) + vec3(0.2, 0.12, 0.06) * smoothstep(0.05, 0.0, abs(r - 1.08));
  // The far inner wall shows above the water line.
  float wr = length((uv - vec2(0.5, 0.265)) * ASP / vec2(0.56, 0.16));
  if (r < 1.0) col = vec3(0.12, 0.35, 0.42) * (0.6 + 0.4 * e.y);
  if (r < 1.0 && wr < 1.0) {
    float w = 0.5 + 0.5 * sin(e.x * 6.0 + sin(e.y * 7.0 + t * 1.1) * 1.4 + t * 0.6) * sin(e.y * 8.0 - t * 0.9 + sin(e.x * 3.0 - t * 0.5));
    vec3 wc = mix(vec3(0.02, 0.28, 0.4), vec3(0.25, 0.9, 0.88), exp(-wr * wr * 1.8));
    wc += vec3(0.5, 0.9, 0.85) * smoothstep(0.7, 0.95, w) * 0.35;
    float froth = smoothstep(0.55, 0.8, vn(e * 5.0 + vec2(t * 0.7, -t * 1.6))) * smoothstep(0.9, 0.2, wr);
    col = mix(wc, vec3(0.92, 0.98, 1.0), froth * 0.65);
  }
  // Steam rises off the water and thins out.
  float st = fbm(vec2(uv.x * 3.5 + sin(uv.y * 4.0 + t * 0.3) * 0.4, uv.y * 2.5 - t * 0.35));
  float sm = smoothstep(0.48, 0.78, st) * smoothstep(0.24, 0.4, uv.y) * smoothstep(0.85, 0.45, uv.y) * smoothstep(0.42, 0.16, abs(uv.x - 0.5));
  col = mix(col, vec3(0.85, 0.8, 0.9), sm * 0.55);
  // Two flutes swing in, touch at the rims, and part.
  float f = fract(t / 4.0);
  float k = smoothstep(0.15, 0.42, f) * (1.0 - smoothstep(0.6, 0.85, f));
  for (int i = 0; i < 2; i++) {
    float sx = i == 0 ? -1.0 : 1.0;
    vec2 p = rot(-sx * (0.2 + 0.12 * k)) * (a - vec2(0.667 + sx * (0.12 + 0.1 * (1.0 - k)), 0.03));
    float gl = sdBox(p - vec2(0.0, 0.18), vec2(0.042, 0.09), 0.035);
    float sg = min(sdBox(p - vec2(0.0, 0.05), vec2(0.01, 0.045), 0.0), sdBox(p - vec2(0.0, 0.007), vec2(0.046, 0.007), 0.004));
    col = mix(col, vec3(0.75, 0.85, 0.95), fill(min(gl, sg), PX) * 0.35);
    col += vec3(0.35) * smoothstep(0.016, 0.0, abs(gl)) * step(0.1, p.y);
    float lvl = 0.22 + 0.01 * sin(p.x * 30.0 + t * 9.0) * k;
    vec3 gold = mix(vec3(0.8, 0.45, 0.1), vec3(1.0, 0.86, 0.42), smoothstep(0.1, lvl, p.y));
    col = mix(col, gold, fill(max(gl + 0.007, p.y - lvl), PX));
    col = mix(col, vec3(1.0, 0.97, 0.88), fill(max(gl + 0.007, abs(p.y - lvl - 0.008) - 0.009), PX));
    col += vec3(0.55) * fill(abs(p.x + 0.025) - 0.007, PX) * fill(gl + 0.005, PX) * step(0.11, p.y);
  }
  // A short sparkle where the rims meet.
  float sp = smoothstep(0.38, 0.42, f) * exp(-max(f - 0.42, 0.0) * 18.0);
  vec2 q = a - vec2(0.667, 0.29);
  float star = exp(-length(q) * 25.0) + exp(-abs(q.x) * 55.0 - abs(q.y) * 9.0) + exp(-abs(q.y) * 55.0 - abs(q.x) * 9.0);
  return col + vec3(1.0, 0.95, 0.8) * star * sp;
}
// A seven-segment digit with bars twice as thick as seg7.
float segBold(vec2 p, int d) {
  int m = d == 0 ? 63 : d == 1 ? 6 : d == 2 ? 91 : d == 3 ? 79 : d == 4 ? 102 : d == 5 ? 109 : d == 6 ? 125 : d == 7 ? 7 : d == 8 ? 127 : 111;
  float c = 0.0;
  if ((m & 1) != 0) c = max(c, fill(sdBox(p - vec2(0.5, 1.84), vec2(0.34, 0.16), 0.08), 0.03));
  if ((m & 2) != 0) c = max(c, fill(sdBox(p - vec2(0.84, 1.42), vec2(0.16, 0.42), 0.08), 0.03));
  if ((m & 4) != 0) c = max(c, fill(sdBox(p - vec2(0.84, 0.58), vec2(0.16, 0.42), 0.08), 0.03));
  if ((m & 8) != 0) c = max(c, fill(sdBox(p - vec2(0.5, 0.16), vec2(0.34, 0.16), 0.08), 0.03));
  if ((m & 16) != 0) c = max(c, fill(sdBox(p - vec2(0.16, 0.58), vec2(0.16, 0.42), 0.08), 0.03));
  if ((m & 32) != 0) c = max(c, fill(sdBox(p - vec2(0.16, 1.42), vec2(0.16, 0.42), 0.08), 0.03));
  if ((m & 64) != 0) c = max(c, fill(sdBox(p - vec2(0.5, 1.0), vec2(0.34, 0.16), 0.08), 0.03));
  return c;
}
// A pink phone rings on a turning hot-pink burst; lipstick lips on the handset.
// The number below flashes between gold and pink.
vec3 chCallNow(vec2 uv, float t) {
  vec2 a = uv * ASP;
  vec2 c = a - vec2(0.667, 0.62);
  float ang = atan(c.y, c.x) + t * 0.15;
  vec3 col = mix(vec3(0.5, 0.03, 0.32), vec3(0.82, 0.14, 0.48), step(0.0, sin(ang * 8.0)));
  col = mix(col, vec3(1.0, 0.45, 0.7), exp(-length(c) * 3.5) * 0.6);
  col *= 0.65 + 0.35 * smoothstep(1.1, 0.2, length(c));
  // The ring comes in two bursts, then a pause.
  float f = fract(t * 0.4);
  float env = step(f, 0.18) + step(0.24, f) * step(f, 0.42);
  float sh = sin(t * 45.0) * env;
  vec2 rc = vec2(0.667 + 0.012 * sh, 0.62);
  float ra = 0.12 + 0.07 * sh;
  // Ring arcs on both sides of the handset.
  vec2 dc = a - rc;
  for (int i = 0; i < 2; i++) {
    float R = 0.27 + 0.06 * float(i) + 0.025 * fract(t * 3.0);
    col = mix(col, vec3(1.0, 0.9, 0.95), fill(abs(length(dc) - R) - 0.011, PX) * step(abs(dc.y), 0.4 * length(dc)) * env);
  }
  vec2 p = rot(ra) * dc;
  // The coiled cord loops from the base up to the handset.
  vec2 A = vec2(0.47, 0.31), B = rc + rot(-ra) * vec2(-0.2, -0.05), C = vec2(0.22, 0.12);
  vec2 prev = A;
  float dcord = 1e9, uc = 0.0;
  for (int j = 1; j <= 10; j++) {
    float u = float(j) / 10.0;
    vec2 q = mix(mix(A, C, u), mix(C, B, u), u);
    vec2 pa = a - prev, ba = q - prev;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    float d = length(pa - ba * h);
    if (d < dcord) { dcord = d; uc = (float(j - 1) + h) / 10.0; }
    prev = q;
  }
  col = mix(col, mix(vec3(0.7, 0.16, 0.42), vec3(1.0, 0.58, 0.78), step(0.5, fract(uc * 22.0))), fill(dcord - 0.017, PX));
  // The base: a tapered pink box with a rotary dial.
  vec2 b = a - vec2(0.667, 0.33);
  float db = sdBox(vec2(b.x * (1.0 + b.y * 2.5), b.y), vec2(0.2, 0.07), 0.05);
  col = mix(col, vec3(1.0, 0.5, 0.72) * (0.55 + 0.55 * smoothstep(-0.07, 0.07, b.y)), fill(db, PX));
  float dd = length(b - vec2(0.0, 0.0));
  col = mix(col, vec3(1.0, 0.86, 0.93), fill(dd - 0.056, PX));
  col = mix(col, vec3(0.78, 0.28, 0.52), fill(abs(dd - 0.037) - 0.01, PX));
  col = mix(col, vec3(0.95, 0.42, 0.66), fill(dd - 0.016, PX));
  // The handset: a glossy handle with a cup at each end.
  float dh = min(sdSeg(p, vec2(-0.16, 0.0), vec2(0.16, 0.0)) - 0.034, min(sdBox(p - vec2(-0.17, -0.045), vec2(0.05, 0.03), 0.028), sdBox(p - vec2(0.17, -0.045), vec2(0.05, 0.03), 0.028)));
  col = mix(col, vec3(0.45, 0.04, 0.22), fill(dh - 0.006, PX) * 0.7);
  col = mix(col, vec3(1.0, 0.52, 0.74) * (0.6 + 0.5 * smoothstep(-0.08, 0.035, p.y)), fill(dh, PX));
  col += vec3(0.5) * exp(-pow(length((p - vec2(-0.07, 0.016)) / vec2(0.08, 0.009)), 2.0)) * fill(dh, PX);
  // Red lips kissed onto the handle, with a dark parting.
  vec2 l = (p - vec2(0.06, -0.002)) / 0.055;
  float lips = min(length((l - vec2(0.0, 0.25)) / vec2(1.4, 0.5)) - 0.6, length((l + vec2(0.0, 0.2)) / vec2(1.3, 0.55)) - 0.6);
  col = mix(col, vec3(0.85, 0.02, 0.18), fill(lips, 0.06));
  col = mix(col, vec3(0.4, 0.0, 0.08), fill(lips, 0.06) * fill(abs(l.y - 0.02) - 0.13, 0.05));
  // The number panel, with a drop shadow under each digit.
  vec2 pn = a - vec2(0.655, 0.12);
  col = mix(col, vec3(0.16, 0.02, 0.13), fill(sdBox(pn, vec2(0.27, 0.1), 0.04), PX));
  vec3 nc = mix(vec3(1.0, 0.4, 0.7), vec3(1.0, 0.9, 0.3), step(0.35, fract(t * 1.2)));
  for (int i = 0; i < 4; i++) {
    int dg = i == 0 ? 0 : i == 2 ? 6 : 9;
    vec2 q = (a - vec2(0.437 + float(i) * 0.12, 0.045)) / 0.075;
    col = mix(col, vec3(0.05, 0.0, 0.05), segBold(q - vec2(0.12, -0.12), dg));
    col = mix(col, nc, segBold(q, dg));
  }
  return col;
}
// A waterbed rolls in slow waves under a satin heart pillow.
// A lava lamp glows on the night stand; the wallpaper has big rings.
vec3 chWaterbed(vec2 uv, float t) {
  vec2 a = uv * ASP;
  vec2 g = fract(a * 4.0) - 0.5;
  float rg = length(g);
  vec3 col = vec3(0.28, 0.13, 0.08);
  col = mix(col, vec3(0.55, 0.26, 0.1), smoothstep(0.02, 0.0, abs(rg - 0.32) - 0.07));
  col = mix(col, vec3(0.78, 0.45, 0.15), smoothstep(0.02, 0.0, abs(rg - 0.13) - 0.05));
  vec2 L = (a - vec2(0.16, 0.3)) / 1.3;
  col *= 0.35 + 0.9 * exp(-length(L - vec2(0.0, 0.2)) * 2.2);
  col += vec3(0.9, 0.3, 0.08) * exp(-length(L - vec2(0.0, 0.2)) * 9.0) * 0.35;
  // The night stand, with one drawer.
  vec2 ns = a - vec2(0.16, 0.15);
  float dn = sdBox(ns, vec2(0.13, 0.15), 0.01);
  col = mix(col, vec3(0.22, 0.11, 0.06) * (0.7 + 0.6 * exp(-length(L) * 4.0)), fill(dn, PX));
  col = mix(col, vec3(0.1, 0.05, 0.03), fill(abs(ns.y - 0.03) - 0.008, PX) * fill(dn, PX));
  col = mix(col, vec3(0.8, 0.6, 0.3), fill(length(ns - vec2(0.0, 0.075)) - 0.016, PX));
  // The lava lamp: a cone base, a glowing bottle and a cap.
  float dlb = max(abs(L.x) - (0.05 - L.y * 0.4), abs(L.y - 0.035) - 0.035);
  float dbt = max(abs(L.x) - (0.05 - (L.y - 0.07) * 0.12), abs(L.y - 0.195) - 0.125);
  float dcp = max(abs(L.x) - (0.026 - (L.y - 0.32) * 0.3), abs(L.y - 0.345) - 0.025);
  col = mix(col, vec3(0.75, 0.6, 0.35) * (0.5 + 0.5 * smoothstep(0.03, -0.03, L.x)), fill(min(dlb, dcp), PX));
  float v = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec2 bp = vec2(0.012 * sin(t * 0.7 + fi), 0.1 + 0.19 * (0.5 + 0.5 * sin(t * 0.35 + fi * 2.1)));
    float br = 0.024 + 0.008 * fi;
    v += br * br / max(dot(L - bp, L - bp), 1e-5);
  }
  vec3 lava = mix(vec3(0.6, 0.06, 0.14), vec3(1.0, 0.5, 0.12), smoothstep(0.8, 1.2, v));
  col = mix(col, lava * (0.8 + 0.3 * smoothstep(0.03, -0.03, L.x)), fill(dbt, PX));
  // The headboard: padded cells in red velvet.
  vec2 hb = a - vec2(1.27, 0.36);
  vec2 tc = fract(rot(0.785) * hb / 0.075) - 0.5;
  col = mix(col, vec3(0.5, 0.08, 0.12) * (0.55 + 0.5 * (1.0 - length(tc) * 1.4)) * (0.6 + 0.5 * exp(-length(L) * 1.5)), fill(sdBox(hb, vec2(0.07, 0.3), 0.04), PX));
  // The frame: walnut with a lit top edge.
  vec2 fr = a - vec2(0.83, 0.14);
  float dfr = sdBox(fr, vec2(0.47, 0.08), 0.015);
  col = mix(col, mix(vec3(0.2, 0.1, 0.05), vec3(0.42, 0.24, 0.12), smoothstep(-0.08, 0.08, fr.y)) * (1.0 - 0.3 * fill(abs(fr.y + 0.02) - 0.006, PX)), fill(dfr, PX));
  // The vinyl: water rolls in long waves, lit along each crest.
  float env = 0.6 + 0.4 * sin(t * 0.45);
  float top = 0.36 + 0.03 * sin(a.x * 10.0 - t * 1.8) * env + 0.012 * sin(a.x * 23.0 - t * 2.7);
  float dtop = 0.3 * cos(a.x * 10.0 - t * 1.8) * env + 0.276 * cos(a.x * 23.0 - t * 2.7);
  float edge = min(a.x - 0.38, 1.2 - a.x);
  top -= 0.06 * (1.0 - smoothstep(0.0, 0.07, edge));
  if (edge > 0.0 && a.y > 0.21 && a.y < top) {
    vec3 vin = mix(vec3(0.04, 0.12, 0.35), vec3(0.15, 0.5, 0.8), smoothstep(0.21, top, a.y));
    vin += vec3(0.1, 0.2, 0.25) * smoothstep(0.6, 1.0, sin(a.x * 8.0 - t * 1.8 + a.y * 6.0));
    float hl = smoothstep(0.0, 0.25, -dtop) * smoothstep(0.035, 0.0, top - a.y);
    col = vin + vec3(0.7, 0.55, 0.45) * hl * 0.8;
  }
  // The heart pillow rides the waves near the headboard.
  float px = 1.06;
  float ptop = 0.36 + 0.03 * sin(px * 10.0 - t * 1.8) * env + 0.012 * sin(px * 23.0 - t * 2.7);
  float pslope = 0.3 * cos(px * 10.0 - t * 1.8) * env + 0.276 * cos(px * 23.0 - t * 2.7);
  vec2 hp = rot(atan(pslope) * 0.8) * (a - vec2(px, ptop + 0.045)) / 0.11 + vec2(0.0, 0.5);
  float dhp = sdHeart(hp);
  col = mix(col, mix(vec3(0.55, 0.02, 0.1), vec3(1.0, 0.25, 0.35), smoothstep(-0.2, 0.9, hp.y)), fill(dhp, 0.03));
  col += vec3(0.6, 0.4, 0.4) * exp(-pow(length((hp - vec2(-0.25, 0.72)) / vec2(0.22, 0.1)), 2.0)) * fill(dhp, 0.03);
  // A shag rug at the bottom.
  float sg = vn(vec2(a.x * 40.0, a.y * 12.0 + sin(a.x * 9.0)));
  return mix(col, vec3(0.7, 0.35, 0.1) * (0.55 + 0.6 * sg), step(a.y, 0.06 + 0.01 * sg));
}
// A strawberry dips into a bowl of cream and comes up coated.
// A drop falls off the tip; soft lights blur behind.
vec3 chStrawberry(vec2 uv, float t) {
  vec2 a = uv * ASP;
  vec3 col = mix(vec3(0.98, 0.82, 0.76), vec3(0.82, 0.5, 0.56), uv.y);
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    vec2 c = vec2(0.12 + fi * 0.27 + 0.02 * sin(t * 0.2 + fi), 0.55 + 0.3 * h21(vec2(fi, 3.0)));
    col = mix(col, vec3(1.0, 0.93, 0.86), smoothstep(0.1, 0.085, length(a - c)) * 0.35);
  }
  // A gingham cloth on the table.
  float gv = 0.5 * (step(0.5, fract(a.x * 7.0)) + step(0.5, fract(a.y * 14.0)));
  if (uv.y < 0.13) col = mix(vec3(0.98, 0.94, 0.92), vec3(0.85, 0.15, 0.2), gv * 0.85) * (0.8 + 1.5 * uv.y);
  col *= 1.0 - 0.35 * exp(-pow(length((a - vec2(0.667, 0.07)) / vec2(0.36, 0.04)), 2.0));
  // The dip: down slowly, hold, up, then the coat drips away.
  float f = fract(t / 8.0);
  float down = smoothstep(0.05, 0.35, f), up = smoothstep(0.5, 0.8, f);
  vec2 bc = vec2(0.667 + 0.01 * sin(t * 0.7), 0.64 - 0.26 * (down - up));
  float coat = -0.34 + 0.26 * down - 0.26 * smoothstep(0.85, 1.0, f);
  // The cream surface, shaded by the berry above it.
  float el = length((a - vec2(0.667, 0.3)) / vec2(0.32, 0.07));
  if (el < 1.0) {
    col = vec3(1.0, 0.96, 0.9) * (0.88 + 0.12 * fbm(vec2(a.x * 6.0, a.y * 18.0) + t * 0.05));
    col *= 1.0 - 0.25 * exp(-pow(length((a - vec2(bc.x, 0.3)) / vec2(0.14, 0.03)), 2.0)) * smoothstep(0.35, 0.0, bc.y - 0.44);
  }
  // The berry: glossy red, seeds in dimples, pale near the leaves.
  vec2 q = a - bc;
  float R = 0.16;
  vec2 qq = vec2(q.x * (1.0 + max(-q.y, 0.0) * 2.6), q.y * 0.92);
  float db = length(qq) - R;
  vec3 n = normalize(vec3(qq / R, sqrt(max(1.0 - dot(qq, qq) / (R * R), 0.0))));
  vec3 Ld = normalize(vec3(-0.5, 0.7, 0.6));
  float dif = max(dot(n, Ld), 0.0), spe = pow(max(dot(n, normalize(Ld + vec3(0.0, 0.0, 1.0))), 0.0), 30.0);
  vec3 bcol = mix(vec3(0.78, 0.04, 0.08), vec3(0.95, 0.5, 0.4), smoothstep(0.07, 0.17, q.y) * 0.45);
  vec2 gq = q / 0.06;
  vec2 cell = vec2(fract(gq.x + 0.5 * mod(floor(gq.y), 2.0)), fract(gq.y)) - 0.5;
  bcol *= 1.0 - 0.35 * smoothstep(0.36, 0.2, length(cell));
  bcol = mix(bcol, vec3(1.0, 0.85, 0.35), step(length(cell * vec2(1.0, 0.8)), 0.19));
  bcol = bcol * (0.25 + 0.9 * dif) + vec3(1.0, 0.92, 0.92) * spe * 0.7;
  float cl = coat + 0.015 * sin(q.x * 30.0 + 2.0);
  vec3 ccol = vec3(1.0, 0.97, 0.92) * (0.5 + 0.55 * dif) + vec3(1.0) * spe * 0.4;
  bcol = mix(bcol, ccol, smoothstep(0.004, -0.004, q.y - cl));
  if (a.y > 0.3) col = mix(col, bcol, fill(db, PX));
  // A drop stretches off the tip, lets go and falls.
  float gd = smoothstep(0.6, 0.9, f) * step(0.04, coat + 0.34);
  float fall = max(f - 0.9, 0.0) * 10.0;
  vec2 tip = bc + vec2(0.0, -R / 0.92);
  vec2 drop = tip - vec2(0.0, 0.05 * gd + fall * fall * 0.4);
  float ddr = length(a - drop) - 0.018 * gd;
  if (fall == 0.0) ddr = min(ddr, sdSeg(a, tip + vec2(0.0, 0.02), drop) - 0.009 * gd);
  if (a.y > 0.3) col = mix(col, vec3(1.0, 0.97, 0.92) * (0.75 + 0.3 * smoothstep(0.01, -0.01, a.x - drop.x)), fill(ddr, PX) * step(0.001, gd));
  // A lip of cream rises where the berry breaks the surface.
  float y0 = 0.3 - bc.y;
  float hw = sqrt(max(R * R - y0 * y0 * 0.8464, 0.0)) / (1.0 + max(-y0, 0.0) * 2.6);
  col = mix(col, vec3(1.0, 0.98, 0.94), fill(abs(a.y - 0.305) - 0.009, PX) * smoothstep(hw + 0.05, hw, abs(a.x - bc.x)) * step(0.001, hw));
  // The leaves and the stem, held from above the frame.
  vec2 ct = bc + vec2(0.0, 0.155);
  vec2 lq = (a - ct) * vec2(1.0, 2.6);
  float la = atan(lq.y, lq.x);
  float leaf = length(lq) - 0.12 * (0.45 + 0.55 * pow(abs(cos(la * 2.5)), 0.6));
  col = mix(col, mix(vec3(0.1, 0.32, 0.08), vec3(0.4, 0.7, 0.22), smoothstep(-0.06, 0.06, lq.y)), fill(leaf, PX));
  col = mix(col, vec3(0.2, 0.4, 0.12), fill(sdSeg(a, ct, ct + vec2(0.03, 0.6)) - 0.01, PX));
  // The bowl: white glaze, a lit rim and a bright stripe on the left.
  float bx = a.x - 0.667;
  float arcF = 0.3 - 0.07 * sqrt(max(1.0 - (bx / 0.32) * (bx / 0.32), 0.0));
  float w = 0.32 - 0.12 * pow(clamp((0.3 - a.y) / 0.24, 0.0, 1.0), 2.0);
  if (a.y > 0.06 && a.y < arcF && abs(bx) < w) {
    float u = bx / w;
    col = vec3(0.82, 0.88, 0.96) * (0.55 + 0.45 * cos(u * 1.3)) + vec3(0.25) * exp(-pow(u + 0.45, 2.0) * 40.0);
    col += vec3(0.15) * smoothstep(0.025, 0.0, arcF - a.y);
  }
  return col;
}
// A motel at night: the neon heart buzzes, a car pulls in, a curtain closes.
// Wet asphalt mirrors the sign; lamps glow over each door.
vec3 chMotel(vec2 uv, float t) {
  vec2 a = uv * ASP;
  vec3 col = mix(vec3(0.14, 0.06, 0.2), vec3(0.02, 0.03, 0.1), smoothstep(0.3, 1.0, uv.y));
  col = mix(col, vec3(0.05, 0.03, 0.09), step(uv.y, 0.4 + 0.05 * sin(uv.x * 4.0 + 1.0) + 0.02 * sin(uv.x * 11.0)));
  float T = mod(t, 12.0);
  // The neon buzzes off and on in short bursts, then holds steady.
  float burst = step(0.7, h21(vec2(floor(t * 0.5), 7.0)));
  float on = 1.0 - burst * step(h21(vec2(floor(t * 8.0), 4.0)), 0.45);
  vec3 neon = vec3(1.0, 0.2, 0.5);
  float curtain = smoothstep(6.5, 8.0, T) - smoothstep(10.5, 12.0, T);
  float ri = floor((uv.x - 0.24) / 0.152), lx = uv.x - 0.24 - ri * 0.152;
  float lit = max(step(0.35, h21(vec2(ri, floor(t / 12.0)))), step(abs(ri - 2.0), 0.1));
  // The rooms: stucco, a door and a window each, a lamp over the door.
  if (uv.x > 0.22 && uv.y > 0.2 && uv.y < 0.55) {
    col = vec3(0.3, 0.2, 0.19) * (0.7 + 0.5 * smoothstep(0.55, 0.25, uv.y));
    if (uv.x > 0.24 && ri < 5.0) {
      col += vec3(0.5, 0.35, 0.18) * exp(-length((vec2(lx, uv.y) - vec2(0.04, 0.43)) * ASP) * 18.0) * 0.6;
      col = mix(col, vec3(0.08, 0.25, 0.28), step(abs(lx - 0.04), 0.02) * step(uv.y, 0.39));
      if (abs(lx - 0.11) < 0.032 && abs(uv.y - 0.315) < 0.045) {
        vec3 wc = mix(vec3(0.05, 0.05, 0.1), vec3(1.0, 0.75, 0.42), lit);
        float cx = (lx - 0.078) / 0.064;
        if (ri == 2.0 && cx < curtain) wc = vec3(0.75, 0.1, 0.2) * (0.6 + 0.4 * step(0.5, fract(cx * 3.0))) * (0.8 + 0.3 * lit);
        col = wc;
      }
    }
    // The walkway roof, with a pink trim stripe.
    col = mix(col, vec3(0.18, 0.1, 0.12), step(0.5, uv.y));
    col = mix(col, vec3(0.85, 0.35, 0.45), step(abs(uv.y - 0.515), 0.012));
  }
  // The lot: wet asphalt, painted bays, mirrored light.
  if (uv.y < 0.2) {
    col = vec3(0.06, 0.06, 0.09) + vec3(0.03) * vn(a * vec2(8.0, 30.0));
    col = mix(col, vec3(0.55, 0.55, 0.5), step(fract((uv.x + uv.y * 0.8) * 6.0), 0.07) * step(0.04, uv.y) * step(uv.y, 0.17) * step(0.25, uv.x));
    float wob = 0.006 * sin(uv.y * 70.0 + t * 2.0);
    col += neon * on * exp(-pow((uv.x + wob - 0.1) / 0.035, 2.0)) * (0.2 + 0.4 * smoothstep(0.0, 0.2, uv.y));
    if (uv.x > 0.24 && ri < 5.0) col += vec3(1.0, 0.75, 0.42) * lit * (1.0 - step(abs(ri - 2.0), 0.1) * curtain) * exp(-pow((lx + wob - 0.11) / 0.025, 2.0)) * 0.3 * smoothstep(0.0, 0.2, uv.y);
  }
  // The pole sign: a neon heart over a blinking arrow.
  col = mix(col, vec3(0.25, 0.22, 0.25), step(abs(a.x - 0.133), 0.008) * step(0.2, uv.y) * step(uv.y, 0.66));
  vec2 hp = (a - vec2(0.133, 0.74)) / 0.12 + vec2(0.0, 0.5);
  float dh = sdHeart(hp);
  col += neon * on * exp(-max(dh, 0.0) * 4.0) * 0.25;
  col = mix(col, vec3(0.16, 0.03, 0.09), fill(dh, 0.03));
  col = mix(col, mix(vec3(0.35, 0.1, 0.2), vec3(1.0, 0.75, 0.85), on), fill(abs(dh + 0.13) - 0.085, 0.03));
  vec2 q = a - vec2(0.2, 0.56);
  float arw = min(sdBox(q, vec2(0.06, 0.016), 0.0), max(abs(q.y) + q.x - 0.115, 0.05 - q.x));
  col = mix(col, mix(vec3(0.3, 0.22, 0.08), vec3(1.0, 0.85, 0.3), step(0.5, fract(t * 0.7))), fill(arw, PX));
  // The car pulls in, parks, goes dark, then drives off.
  float cx0 = T < 10.5 ? mix(1.55, 0.8, 1.0 - pow(1.0 - clamp(T / 4.0, 0.0, 1.0), 3.0)) : mix(0.8, -0.45, pow((T - 10.5) / 1.5, 2.0));
  float lamps = 1.0 - step(6.0, T) * step(T, 10.0);
  vec2 c = a - vec2(cx0, 0.07);
  float lb = -(c.x + 0.16);
  if (lb > 0.0) col += vec3(1.0, 0.9, 0.6) * exp(-lb * 3.0) * smoothstep(0.03 + lb * 0.22, 0.0, abs(c.y + 0.01)) * 0.5 * lamps;
  float body = sdBox(c - vec2(0.0, 0.035), vec2(0.16, 0.03), 0.02);
  float cab = sdBox(c - vec2(0.02, 0.08), vec2(0.085, 0.026), 0.024);
  col = mix(col, vec3(0.12, 0.2, 0.5) * (0.6 + 0.6 * smoothstep(0.0, 0.07, c.y)), fill(min(body, cab), PX));
  col = mix(col, vec3(0.1, 0.12, 0.2) + vec3(0.25, 0.15, 0.1) * lamps, fill(cab + 0.012, PX));
  col = mix(col, vec3(0.75, 0.8, 0.85), fill(abs(c.y - 0.038) - 0.005, PX) * fill(body, PX));
  for (int i = 0; i < 2; i++) {
    float wd = length(c - vec2(i == 0 ? -0.1 : 0.1, 0.005));
    col = mix(col, vec3(0.03), fill(wd - 0.028, PX));
    col = mix(col, vec3(0.5, 0.52, 0.55), fill(wd - 0.012, PX));
  }
  col = mix(col, vec3(1.0, 0.95, 0.7), fill(length(c - vec2(-0.16, 0.04)) - 0.014, PX) * (0.3 + 0.7 * lamps));
  col += vec3(1.0, 0.1, 0.1) * exp(-length(c - vec2(0.165, 0.04)) * 50.0) * 0.8;
  return col;
}
// A curvy hourglass pours its sand, then turns over and starts again.
// A lamp lights it from the left; its shadow falls across the desk.
vec3 chHourglass(vec2 uv, float t) {
  vec2 a = uv * ASP;
  vec3 col = mix(vec3(0.12, 0.07, 0.06), vec3(0.26, 0.16, 0.12), uv.y);
  col += vec3(0.35, 0.22, 0.12) * exp(-length(a - vec2(0.2, 0.85)) * 2.5);
  if (uv.y < 0.14) col = vec3(0.3, 0.16, 0.08) * (0.6 + 0.4 * vn(vec2(a.x * 3.0, a.y * 40.0))) * (0.7 + 2.0 * uv.y);
  col *= 1.0 - 0.45 * exp(-pow(length((a - vec2(0.86, 0.12)) / vec2(0.26, 0.022)), 2.0));
  float T = mod(t, 11.5);
  float pr = clamp(T / 10.0, 0.0, 1.0);
  vec2 p = rot(PI * smoothstep(10.0, 11.5, T)) * (a - vec2(0.667, 0.52));
  // The glass: two round bulbs meet at a narrow neck.
  float u = clamp(abs(p.y) / 0.34, 0.0, 1.0);
  float w = 0.018 + 0.17 * smoothstep(0.0, 0.62, u) * (1.0 - 0.3 * smoothstep(0.75, 1.0, u));
  float inG = fill(max(abs(p.x) - w, abs(p.y) - 0.34), PX);
  col = mix(col, col * 0.7 + vec3(0.1, 0.12, 0.14), inG);
  // The sand: a dipped top pile, a falling stream, a cone below.
  float s0 = 0.04 * (1.0 - smoothstep(0.0, 0.4, T));
  float hT = 0.3 * (1.0 - pr), hB = 0.3 * pr;
  float dip = 0.05 * smoothstep(0.0, 0.05, hT) * step(T, 10.0) * (1.0 - abs(p.x) / max(w, 0.01));
  float sand = step(s0, p.y) * step(p.y, s0 + hT - dip);
  sand += step(p.y, -0.34 + hB + 0.05 * smoothstep(0.0, 0.05, hB) - abs(p.x) * 0.45);
  float sc = min(sand, 1.0) * inG;
  float flow = step(T, 10.0) * step(0.004, hT);
  sc = max(sc, fill(abs(p.x) - 0.009, PX) * step(-0.34 + hB, p.y) * step(p.y, s0 + 0.01) * flow);
  vec3 sandC = mix(vec3(0.7, 0.45, 0.2), vec3(1.0, 0.82, 0.5), smoothstep(w, -w, p.x)) * (0.9 + 0.2 * h21(floor(a * vec2(80.0, 60.0))));
  col = mix(col, sandC, sc);
  // Light on the glass: a bright stripe and lit edges.
  col += vec3(0.45) * fill(abs(p.x + w * 0.55) - 0.009, PX) * inG * step(0.06, abs(p.y));
  col += vec3(0.22) * smoothstep(0.012, 0.0, abs(abs(p.x) - w)) * step(abs(p.y), 0.34);
  // The frame: turned posts and two caps.
  float dp = max(abs(abs(p.x) - 0.215) - (0.014 + 0.007 * sin(p.y * 45.0)), abs(p.y) - 0.34);
  vec3 wood = vec3(0.45, 0.22, 0.1);
  col = mix(col, wood * (0.55 + 0.6 * smoothstep(0.02, -0.02, abs(p.x) - 0.215)), fill(dp, PX));
  float dc = sdBox(vec2(p.x, abs(p.y) - 0.365), vec2(0.25, 0.026), 0.012);
  col = mix(col, wood * (0.5 + 0.7 * smoothstep(-0.026, 0.026, sign(p.y) * (abs(p.y) - 0.365))), fill(dc, PX));
  return col;
}
// The marble statue's distance field: head, neck and torso.
float statueD(vec2 p) {
  float head = length((p - vec2(0.0, 0.74)) / vec2(0.8, 1.0)) - 0.085;
  float neck = sdBox(p - vec2(0.0, 0.6), vec2(0.035, 0.07), 0.02);
  float tor = sdBox(p - vec2(0.0, 0.3), vec2(0.21 - 0.07 * smoothstep(0.48, 0.12, p.y), 0.26), 0.11);
  float h = clamp(0.5 + 0.5 * (tor - neck) / 0.04, 0.0, 1.0);
  return min(mix(tor, neck, h) - 0.04 * h * (1.0 - h), head);
}
// A red silk sheet slips slowly from a marble statue's shoulder.
// The statue stands in a lit niche; the silk shines along its folds.
vec3 chStatue(vec2 uv, float t) {
  vec2 p = (uv - vec2(0.5, 0.0)) * ASP;
  float arch = p.y < 0.6 ? abs(p.x) - 0.34 : length(p - vec2(0.0, 0.6)) - 0.34;
  vec3 col = mix(vec3(0.3, 0.24, 0.2), vec3(0.08, 0.09, 0.13), fill(arch, PX));
  col += vec3(0.3, 0.24, 0.18) * exp(-length(p - vec2(-0.15, 0.7)) * 3.0) * fill(arch, PX);
  col = mix(col, vec3(0.36, 0.33, 0.3), step(p.y, 0.05));
  // The marble: lit from the upper left, veined, with soft eye shade.
  float d = statueD(p);
  vec2 g = vec2(statueD(p + vec2(0.004, 0.0)) - d, statueD(p + vec2(0.0, 0.004)) - d) / 0.004;
  vec3 n = normalize(vec3(g * (1.0 - smoothstep(0.0, 0.07, -d)), 0.6));
  float dif = max(dot(n, normalize(vec3(-0.6, 0.5, 0.6))), 0.0);
  vec3 mb = mix(vec3(0.86, 0.84, 0.8), vec3(0.97, 0.95, 0.92), fbm(p * 5.0));
  mb *= 1.0 - 0.25 * smoothstep(0.04, 0.0, abs(fbm(p * 4.0 + 3.0) - 0.5));
  for (int i = 0; i < 2; i++) mb *= 1.0 - 0.35 * exp(-pow(length((p - vec2(i == 0 ? -0.03 : 0.03, 0.75)) / 0.02), 2.0));
  mb *= 1.0 - 0.15 * step(0.775, p.y) * (0.5 + 0.5 * sin(p.x * 60.0 + p.y * 30.0));
  col = mix(col, mb * (0.3 + 0.85 * dif) + vec3(0.08, 0.06, 0.05), fill(d, PX));
  // The silk: its edge slides down the chest and back up.
  float edge = 0.36 - p.x * 0.55 - 0.12 * (0.5 - 0.5 * cos(t * 0.35)) + 0.015 * sin(p.x * 25.0 + t * 0.5);
  col *= 1.0 - 0.3 * smoothstep(0.035, 0.0, p.y - edge) * step(edge, p.y) * fill(d, PX);
  float silk = step(p.y, edge) * max(fill(d - 0.03, PX), step(p.y, 0.15) * step(abs(p.x), 0.3 + 0.03 * sin(p.y * 20.0)));
  float fo = 0.5 + 0.5 * sin(p.x * 16.0 + sin(p.y * 6.0 + p.x * 3.0) * 2.0 + t * 0.2);
  vec3 sc = mix(vec3(0.45, 0.03, 0.08), vec3(0.9, 0.18, 0.26), fo) + vec3(1.0, 0.6, 0.6) * pow(fo, 8.0) * 0.45;
  sc += vec3(0.35, 0.1, 0.12) * smoothstep(0.022, 0.0, edge - p.y);
  return mix(col, sc, silk * step(0.05, p.y));
}
// The lipstick and its cap, with coverage in alpha.
vec4 lipObj(vec2 a, float t) {
  vec4 o = vec4(0.0);
  float up = smoothstep(0.0, 1.0, 0.5 + 0.5 * sin(t * 0.5));
  float sl = 0.55 * cos(up * 8.0);
  float sleeve = 0.42 + 0.04 + 0.05 * up;
  float u = (a.x - 0.52) / 0.075;
  // The bullet: red wax with a slanted tip that turns as it rises.
  float top = sleeve + 0.02 + 0.15 * up + sl * (a.x - 0.52);
  float db = max(abs(a.x - 0.52) - 0.056, max(a.y - top, sleeve - 0.03 - a.y));
  vec3 red = vec3(0.75, 0.02, 0.12) * (0.35 + 0.75 * cos(u * 1.2)) + vec3(1.0, 0.8, 0.8) * exp(-pow((u + 0.45) * 5.0, 2.0)) * 0.5;
  red = mix(red, vec3(0.95, 0.25, 0.35) * (0.7 + 0.4 * cos(u)), smoothstep(0.03, 0.0, top - a.y) * smoothstep(-0.2, 0.2, sl));
  o = mix(o, vec4(red, 1.0), fill(db, PX));
  // Gold: a bright band and a dark band round each cylinder.
  float gc = cos(u * 1.4 + 0.5);
  vec3 gold = vec3(0.95, 0.72, 0.3) * (0.3 + 0.9 * gc * gc) + vec3(1.0, 0.95, 0.8) * pow(max(gc, 0.0), 30.0) * 0.8;
  o = mix(o, vec4(gold * 0.85, 1.0), fill(sdBox(a - vec2(0.52, (sleeve + 0.42) * 0.5), vec2(0.066, (sleeve - 0.42) * 0.5), 0.004), PX));
  o = mix(o, vec4(gold, 1.0), fill(sdBox(a - vec2(0.52, 0.31), vec2(0.075, 0.11), 0.012), PX));
  o = mix(o, vec4(gold * 0.55, 1.0), fill(abs(a.y - 0.37) - 0.007, PX) * fill(abs(a.x - 0.52) - 0.075, PX));
  // The cap lies on its side, open end toward the lipstick.
  float v = (a.y - 0.26) / 0.06;
  float cv = cos(v * 1.4 + 0.5);
  vec3 capC = vec3(0.95, 0.72, 0.3) * (0.3 + 0.9 * cv * cv) + vec3(1.0, 0.95, 0.8) * pow(max(cv, 0.0), 30.0) * 0.8;
  o = mix(o, vec4(capC, 1.0), fill(sdBox(a - vec2(0.98, 0.26), vec2(0.16, 0.06), 0.03), PX));
  o = mix(o, vec4(0.15, 0.08, 0.04, 1.0), fill(length((a - vec2(0.83, 0.26)) / vec2(0.022, 0.05)) - 1.0, 0.1));
  return o;
}
// A lipstick twists up out of its gold case; the slanted tip turns.
// The cap lies beside it; both shine on a glossy pink floor.
vec3 chLipstick(vec2 uv, float t) {
  vec2 a = uv * ASP;
  vec3 col = mix(vec3(0.95, 0.72, 0.75), vec3(0.6, 0.28, 0.38), uv.y);
  col += vec3(0.1, 0.05, 0.06) * sin(a.x * 5.0 + a.y * 3.0 + sin(a.y * 4.0) * 1.5);
  col += vec3(0.25, 0.18, 0.18) * exp(-length(a - vec2(0.45, 0.7)) * 3.0);
  if (uv.y < 0.2) {
    col = mix(vec3(0.7, 0.36, 0.46), vec3(0.95, 0.66, 0.72), uv.y / 0.2);
    vec4 r = lipObj((vec2(a.x, 0.4 - a.y) - vec2(0.667, 0.2)) / 1.4 + vec2(0.667, 0.2), t);
    col = mix(col, r.rgb, r.a * 0.35 * smoothstep(0.0, 0.2, a.y));
    col *= 1.0 - 0.3 * exp(-pow(length((a - vec2(0.8, 0.2)) / vec2(0.4, 0.015)), 2.0));
  }
  vec4 o = lipObj((a - vec2(0.667, 0.2)) / 1.4 + vec2(0.667, 0.2), t);
  return mix(col, o.rgb, o.a);
}
// The height of the face that pushes out through the static.
float snowFaceH(vec2 p) {
  float r = length(p / vec2(0.2, 0.26));
  float h = sqrt(max(1.0 - r * r, 0.0)) * 0.2;
  h += 0.05 * exp(-pow(p.x / 0.028, 2.0) - pow((p.y + 0.01) / 0.065, 2.0));
  h -= 0.045 * (exp(-pow(length(p - vec2(-0.075, 0.06)) / 0.04, 2.0)) + exp(-pow(length(p - vec2(0.075, 0.06)) / 0.04, 2.0)));
  h += 0.02 * exp(-pow((p.y - 0.11) / 0.025, 2.0) - pow(p.x / 0.12, 2.0));
  h -= 0.035 * exp(-pow(length((p - vec2(0.0, -0.12)) / vec2(0.065, 0.028)), 2.0));
  return h;
}
// A face presses out through the static, like a face under a sheet.
// The snow stretches over it and takes its light and shade.
vec3 chSnowFace(vec2 uv, float t) {
  vec2 p = (uv - vec2(0.5, 0.47)) * ASP;
  float s = fract(t / 9.0);
  float em = smoothstep(0.1, 0.5, s) * (1.0 - smoothstep(0.75, 0.98, s));
  float h = snowFaceH(p);
  vec2 g = vec2(snowFaceH(p + vec2(0.004, 0.0)) - h, snowFaceH(p + vec2(0.0, 0.004)) - h) / 0.004 * em;
  vec3 n = normalize(vec3(-g * 1.2, 1.0));
  float dif = clamp(dot(n, normalize(vec3(-0.5, 0.6, 0.65))), 0.0, 1.0);
  vec2 w = uv + n.xy * 0.04;
  float fr = floor(t * 30.0);
  float fm = smoothstep(0.0, 0.03, h) * em;
  float sn = mix(h21(floor(w * vec2(160.0, 120.0)) + fr * 13.0), h21(vec2(floor(w.y * 120.0), fr)), 0.25);
  sn = mix(sn, 0.6, 0.35 * fm);
  float shade = mix(0.8, 0.04 + 1.5 * dif, fm);
  float roll = 1.0 + 0.18 * smoothstep(0.1, 0.0, abs(fract(uv.y - t * 0.15) - 0.5));
  return vec3(sn * shade * roll) * vec3(0.95, 1.0, 1.05);
}
// A porcelain doll turns her head toward you, holds, and turns away.
// Her cheek has a crack; ringlets hang beside a lace collar.
vec3 chDoll(vec2 uv, float t) {
  vec3 col = mix(vec3(0.42, 0.28, 0.3), vec3(0.5, 0.45, 0.38), step(0.5, fract(uv.x * 10.0)));
  col *= (0.25 + 0.5 * smoothstep(1.1, 0.0, uv.x)) * (0.6 + 0.4 * uv.y);
  col = mix(col, vec3(0.2, 0.11, 0.06), step(uv.y, 0.07));
  vec2 p = (uv - vec2(0.5, 0.55)) * ASP;
  float T = mod(t, 10.0);
  float face = smoothstep(2.0, 5.0, T) - smoothstep(8.5, 10.0, T);
  float yaw = 1.4 * (1.0 - face);
  // The dress, the neck and a scalloped lace collar.
  col = mix(col, vec3(0.35, 0.04, 0.08) * (0.5 + 0.6 * smoothstep(0.2, -0.2, p.x)), fill(sdBox(p - vec2(0.0, -0.42), vec2(0.27, 0.22), 0.11), PX));
  col = mix(col, vec3(0.9, 0.85, 0.8) * (0.6 + 0.4 * smoothstep(0.05, -0.05, p.x)), fill(sdBox(p - vec2(0.0, -0.17), vec2(0.045, 0.06), 0.02), PX));
  vec2 cp = (p - vec2(0.0, -0.21)) / vec2(1.6, 1.0);
  float ca = atan(cp.y, cp.x);
  float cr = length(cp);
  col = mix(col, vec3(0.95, 0.93, 0.88) * (0.7 + 0.3 * smoothstep(0.1, -0.1, p.x)), fill(max(0.075 - cr, cr - 0.12 - 0.015 * abs(sin(ca * 8.0))), 0.004) * step(cp.y, 0.02));
  // Ringlets: stacked curls on each side, behind the head.
  for (int i = 0; i < 2; i++) {
    float sx = i == 0 ? -1.0 : 1.0;
    vec2 rq = p - vec2(sx * 0.165, 0.0);
    float ry = clamp(rq.y, -0.24, 0.0);
    vec2 cq = vec2(rq.x, rq.y - (floor(ry / 0.05) + 0.5) * 0.05);
    float rd = max(length(cq) - 0.032, max(rq.y, -0.25 - rq.y));
    col = mix(col, vec3(0.42, 0.18, 0.07) * (0.5 + 0.6 * smoothstep(0.03, -0.03, cq.x + cq.y)), fill(rd, PX));
  }
  // The head: a porcelain sphere with painted features in its own frame.
  vec2 hp = rot(0.12 * face) * p;
  vec2 q = hp / vec2(0.92, 1.0) / 0.17;
  float dh = length(q) - 1.0;
  vec3 n = vec3(q, sqrt(max(1.0 - dot(q, q), 0.0)));
  vec3 nl = vec3(n.x * cos(yaw) - n.z * sin(yaw), n.y, n.x * sin(yaw) + n.z * cos(yaw));
  vec3 Ld = normalize(vec3(-0.5, 0.5, 0.7));
  float dif = max(dot(n, Ld), 0.0);
  float spe = pow(max(dot(n, normalize(Ld + vec3(0.0, 0.0, 1.0))), 0.0), 40.0);
  vec3 hc = vec3(0.96, 0.9, 0.86);
  float fz = step(0.15, nl.z);
  hc = mix(hc, vec3(1.0, 0.55, 0.55), (exp(-pow(length(nl.xy - vec2(-0.45, -0.2)) / 0.2, 2.0)) + exp(-pow(length(nl.xy - vec2(0.45, -0.2)) / 0.2, 2.0))) * 0.6 * fz);
  for (int i = 0; i < 2; i++) {
    vec2 e = nl.xy - vec2(i == 0 ? -0.36 : 0.36, 0.12);
    float ew = length(e / vec2(1.0, 0.8));
    hc = mix(hc, vec3(0.98), step(ew, 0.21) * fz);
    hc = mix(hc, mix(vec3(0.1, 0.25, 0.6), vec3(0.3, 0.55, 0.95), smoothstep(0.1, -0.12, e.y)), step(length(e), 0.15) * fz);
    hc = mix(hc, vec3(0.02), step(length(e), 0.07) * fz);
    hc = mix(hc, vec3(1.0), step(length(e - vec2(-0.05, 0.06)), 0.05) * fz);
    hc = mix(hc, vec3(0.1, 0.05, 0.05), step(abs(ew - 0.22), 0.04) * step(0.0, e.y) * fz);
  }
  hc = mix(hc, vec3(0.75, 0.05, 0.12), step(length((nl.xy - vec2(0.0, -0.44)) / vec2(0.14, 0.07)), 1.0) * fz);
  float crack = min(sdSeg(nl.xy, vec2(0.12, 0.8), vec2(0.26, 0.45)), min(sdSeg(nl.xy, vec2(0.26, 0.45), vec2(0.17, 0.26)), sdSeg(nl.xy, vec2(0.17, 0.26), vec2(0.3, 0.02))));
  hc = mix(hc, vec3(0.25, 0.2, 0.2), step(crack, 0.045) * step(0.0, nl.z));
  float hair = max(step(0.42 + 0.06 * abs(sin(nl.x * 9.0)), nl.y), step(nl.z, -0.15));
  hc = mix(hc, vec3(0.45, 0.2, 0.08) * (0.8 + 0.3 * sin(atan(nl.x, nl.z) * 10.0 + nl.y * 6.0)), hair);
  col = mix(col, hc * (0.3 + 0.85 * dif) + vec3(1.0) * spe * 0.5 * (1.0 - hair), fill(dh, 0.04));
  return col;
}
// The rocking chair seen side on: rockers, legs, seat, arm and ladder back.
float rockD(vec2 p) {
  float d = max(abs(length(p - vec2(0.0, 0.6)) - 0.6) - 0.012, abs(p.x) - 0.2);
  d = min(d, min(sdSeg(p, vec2(-0.1, 0.01), vec2(-0.1, 0.17)), sdSeg(p, vec2(0.1, 0.01), vec2(0.11, 0.17))) - 0.012);
  d = min(d, sdBox(p - vec2(0.0, 0.17), vec2(0.13, 0.016), 0.006));
  d = min(d, sdSeg(p, vec2(0.11, 0.17), vec2(0.19, 0.55)) - 0.014);
  d = min(d, sdSeg(p, vec2(0.15, 0.17), vec2(0.24, 0.52)) - 0.01);
  for (int i = 0; i < 3; i++) {
    float y = 0.3 + float(i) * 0.08;
    d = min(d, sdSeg(p, vec2(0.11 + (y - 0.17) * 0.21, y), vec2(0.15 + (y - 0.17) * 0.257, y - 0.01)) - 0.009);
  }
  d = min(d, sdSeg(p, vec2(0.17, 0.56), vec2(0.26, 0.53)) - 0.016);
  d = min(d, sdSeg(p, vec2(-0.11, 0.29), vec2(0.14, 0.31)) - 0.012);
  return min(d, sdSeg(p, vec2(-0.09, 0.17), vec2(-0.1, 0.29)) - 0.01);
}
// An empty rocking chair rocks in a shaft of moonlight.
// A bare branch crosses the window; the chair's shadow rocks on the floor.
vec3 chRocking(vec2 uv, float t) {
  vec2 a = uv * ASP;
  vec3 col = vec3(0.07, 0.075, 0.1) * (0.7 + 0.3 * uv.y);
  // The floor: boards that widen toward you.
  if (uv.y < 0.22) col = vec3(0.09, 0.07, 0.06) * (1.0 - 0.4 * step(0.88, fract(0.9 / (uv.y + 0.12))));
  // The window: night sky, the moon, a bare branch, thick bars.
  vec2 wq = uv - vec2(0.74, 0.665);
  float inW = step(abs(wq.x), 0.12) * step(abs(wq.y), 0.215);
  if (inW > 0.0) {
    vec3 sky = mix(vec3(0.12, 0.16, 0.3), vec3(0.05, 0.07, 0.16), uv.y);
    vec2 mq = (uv - vec2(0.8, 0.79)) * ASP;
    sky += vec3(0.45, 0.5, 0.6) * exp(-length(mq) * 9.0) * 0.6;
    sky = mix(sky, vec3(0.9, 0.92, 0.85), fill(length(mq) - 0.045, PX));
    float br = min(sdSeg(a, vec2(0.8, 0.62), vec2(1.02, 0.72)) - 0.01, min(sdSeg(a, vec2(0.9, 0.665), vec2(0.95, 0.82)) - 0.007, sdSeg(a, vec2(0.95, 0.69), vec2(1.1, 0.66)) - 0.007));
    sky = mix(sky, vec3(0.02, 0.02, 0.04), fill(br, PX));
    col = sky;
    col = mix(col, vec3(0.04, 0.035, 0.04), max(step(abs(wq.x), 0.008), step(abs(wq.y - 0.02), 0.008)));
  }
  col = mix(col, vec3(0.05, 0.04, 0.04), (1.0 - inW) * step(abs(wq.x), 0.135) * step(abs(wq.y), 0.23));
  // Sheer curtains sway at both sides of the window.
  for (int i = 0; i < 2; i++) {
    float sx = i == 0 ? -1.0 : 1.0;
    float cx = wq.x - sx * (0.11 - 0.012 * sin(t * 0.7 + wq.y * 6.0 + float(i)));
    col = mix(col, vec3(0.55, 0.58, 0.65), step(abs(cx), 0.035 + 0.01 * wq.y) * step(abs(wq.y), 0.23) * (0.25 + 0.1 * sin(wq.x * 90.0 + t)));
  }
  // The moon shaft: the window swept down to the floor.
  vec2 dirB = vec2(-0.32, -0.565);
  float lo = max(max(min((uv.x - 0.62) / dirB.x, (uv.x - 0.86) / dirB.x), min((uv.y - 0.45) / dirB.y, (uv.y - 0.88) / dirB.y)), 0.0);
  float hi = min(min(max((uv.x - 0.62) / dirB.x, (uv.x - 0.86) / dirB.x), max((uv.y - 0.45) / dirB.y, (uv.y - 0.88) / dirB.y)), 1.0);
  col += vec3(0.25, 0.3, 0.42) * step(lo, hi) * (1.0 - inW) * (0.25 + 0.1 * fbm(a * 6.0 + vec2(t * 0.1, 0.0))) * 0.6;
  // The rocking: the chair rolls on its rockers.
  float th = 0.16 * sin(t * 1.4);
  vec2 base = vec2(0.53, 0.1);
  vec2 C = base + vec2(-th * 0.6, 0.6);
  // The lit patch on the floor, cut by the bars and the chair's shadow.
  float px = uv.x - (0.2 - uv.y) * 0.6;
  if (uv.y < 0.2 && uv.y > 0.02 && px > 0.18 && px < 0.5) {
    float wu = (px - 0.18) / 0.32, wv = (uv.y - 0.02) / 0.18;
    float lit = 1.0 - max(step(abs(wu - 0.5), 0.045), step(abs(wv - 0.55), 0.06));
    float hgt = (base.y - a.y) / 0.35;
    vec2 sw = vec2(a.x + hgt * 0.9, base.y + hgt);
    float sh = step(0.0, hgt) * fill(rockD(rot(-th) * (sw - C) + vec2(0.0, 0.6)), 0.006);
    col += vec3(0.32, 0.36, 0.48) * lit * (1.0 - sh) * smoothstep(0.0, 0.08, min(min(wu, 1.0 - wu), min(wv, 1.0 - wv)) + 0.04);
  }
  // The chair: dark wood with a cold moon rim on its far edges.
  vec2 cq = rot(-th) * (a - C) + vec2(0.0, 0.6);
  float d = rockD(cq);
  float rim = fill(d, PX) * (1.0 - fill(rockD(cq + vec2(0.012, 0.01)), PX));
  col = mix(col, vec3(0.11, 0.07, 0.05), fill(d, PX));
  return col + vec3(0.4, 0.45, 0.6) * rim * 0.8;
}
// The headstones: round tops, a cross, a tall obelisk.
float graveD(vec2 q, int k) {
  if (k == 1) return min(sdBox(q - vec2(0.0, 0.08), vec2(0.014, 0.08), 0.0), sdBox(q - vec2(0.0, 0.115), vec2(0.045, 0.013), 0.0));
  if (k == 2) return max(max(abs(q.x) - (0.034 - q.y * 0.06), q.y - 0.22 + abs(q.x) * 1.8), -q.y);
  return min(sdBox(q - vec2(0.0, 0.05), vec2(0.045, 0.05), 0.0), length(q - vec2(0.0, 0.1)) - 0.045);
}
// A blood moon hangs over the graves; mist creeps between the stones.
// A hand claws up out of the earth, flexes, and sinks back.
vec3 chGrave(vec2 uv, float t) {
  vec2 a = uv * ASP;
  vec3 col = mix(vec3(0.3, 0.04, 0.05), vec3(0.04, 0.01, 0.05), smoothstep(0.2, 1.0, uv.y));
  vec2 m = a - vec2(0.95, 0.72);
  float md = length(m);
  col += vec3(0.6, 0.08, 0.05) * exp(-md * 5.0) * 0.6;
  vec3 moon = vec3(0.88, 0.2, 0.1) * (0.75 + 0.35 * fbm(m * 14.0 + 2.0)) * (0.7 + 0.3 * sqrt(max(1.0 - md * md / 0.0169, 0.0)));
  col = mix(col, moon, fill(md - 0.13, PX));
  float cl = smoothstep(0.5, 0.7, fbm(vec2(a.x * 4.0 - t * 0.05, a.y * 12.0))) * smoothstep(0.5, 0.65, uv.y) * smoothstep(0.95, 0.7, uv.y);
  col = mix(col, vec3(0.08, 0.02, 0.04), cl * 0.7);
  // A bat flaps across the sky.
  vec2 bp = a - vec2(mod(t * 0.12, 1.8) - 0.2, 0.78 + 0.04 * sin(t * 0.9));
  float fl = sin(t * 12.0);
  float bat = min(length(bp / vec2(1.0, 1.4)) - 0.012, sdSeg(vec2(abs(bp.x), bp.y), vec2(0.008, 0.0), vec2(0.055, 0.02 * fl)) - 0.009);
  col = mix(col, vec3(0.02, 0.01, 0.02), fill(bat, PX));
  // A dead tree.
  float tr = sdSeg(a, vec2(0.12, 0.2), vec2(0.16, 0.55)) - 0.025;
  tr = min(tr, sdSeg(a, vec2(0.16, 0.55), vec2(0.1, 0.8)) - 0.015);
  tr = min(tr, sdSeg(a, vec2(0.16, 0.55), vec2(0.3, 0.72)) - 0.014);
  tr = min(tr, sdSeg(a, vec2(0.3, 0.72), vec2(0.42, 0.75)) - 0.009);
  tr = min(tr, sdSeg(a, vec2(0.1, 0.8), vec2(0.05, 0.9)) - 0.008);
  tr = min(tr, sdSeg(a, vec2(0.23, 0.64), vec2(0.25, 0.82)) - 0.009);
  col = mix(col, vec3(0.03, 0.01, 0.02), fill(tr, PX));
  // The ground and the stones, rimmed by the moon on their right.
  float gy = 0.24 + 0.04 * sin(a.x * 3.0 + 0.5) + 0.015 * sin(a.x * 11.0);
  col = mix(col, mix(vec3(0.04, 0.02, 0.03), vec3(0.2, 0.04, 0.04), smoothstep(gy - 0.03, gy, a.y)), step(a.y, gy));
  for (int i = 0; i < 5; i++) {
    float gx = i == 0 ? 0.24 : i == 1 ? 0.42 : i == 2 ? 0.66 : i == 3 ? 0.95 : 1.18;
    int k = i == 2 ? 1 : i == 4 ? 2 : 0;
    float sc = i == 0 ? 0.75 : 1.0;
    vec2 q = rot(i == 0 ? 0.2 : i == 3 ? -0.08 : 0.0) * (a - vec2(gx, 0.24 + 0.04 * sin(gx * 3.0 + 0.5) + 0.015 * sin(gx * 11.0) - 0.02)) / sc;
    float d = graveD(q, k);
    float rim = 1.0 - fill(graveD(q - vec2(0.012, 0.006), k), PX);
    col = mix(col, mix(vec3(0.17, 0.15, 0.17), vec3(0.75, 0.3, 0.28), rim * 0.8), fill(d, PX));
  }
  // The hand rises, its fingers open and curl, then it sinks.
  float T = mod(t, 10.0);
  float rise = smoothstep(0.5, 4.5, T) - smoothstep(8.0, 9.8, T);
  float curl = (0.5 - 0.5 * cos((T - 4.5) * 2.2)) * step(4.5, T) * rise;
  float y0 = 0.12;
  vec2 h = a - vec2(0.75, y0 - 0.24 + 0.24 * rise);
  float hd = min(sdBox(h - vec2(0.0, 0.05), vec2(0.024, 0.08), 0.012), sdBox(h - vec2(0.0, 0.15), vec2(0.036, 0.035), 0.015));
  for (int j = 0; j < 4; j++) {
    float fj = float(j);
    float ang = (fj - 1.5) * 0.2;
    vec2 b0 = vec2(-0.027 + fj * 0.018, 0.18);
    vec2 b1 = b0 + vec2(sin(ang), cos(ang)) * 0.045;
    vec2 b2 = b1 + vec2(sin(ang - curl * 1.6), cos(ang - curl * 1.6)) * 0.036;
    hd = min(hd, min(sdSeg(h, b0, b1), sdSeg(h, b1, b2)) - 0.009);
  }
  hd = min(hd, sdSeg(h, vec2(-0.034, 0.14), vec2(-0.075, 0.18 - curl * 0.02)) - 0.01);
  vec3 skin = vec3(0.55, 0.6, 0.5) * (0.5 + 0.6 * smoothstep(-0.03, 0.03, h.x));
  skin = mix(skin, vec3(0.2, 0.17, 0.2), step(h.y, 0.035 + 0.01 * sin(h.x * 120.0)));
  col = mix(col, skin, fill(hd, PX) * step(y0, a.y));
  col = mix(col, vec3(0.12, 0.06, 0.05), fill(length((a - vec2(0.75, y0)) / vec2(0.1, 0.022)) - 1.0, 0.1) * step(a.y, y0 + 0.02));
  for (int j = 0; j < 3; j++) {
    float fj = float(j);
    float ft = fract(T * 0.4 + fj * 0.33);
    vec2 dp = vec2(0.75 + (fj - 1.0) * 0.04 + (fj - 1.0) * ft * 0.05, y0 + 0.24 * rise * (1.0 - ft * ft) + 0.02);
    col = mix(col, vec3(0.15, 0.08, 0.06), fill(length(a - dp) - 0.011, PX) * step(0.3, rise) * step(T, 8.0));
  }
  // Mist drifts low over everything.
  float fg = smoothstep(0.45, 0.8, fbm(vec2(a.x * 2.5 - t * 0.08, a.y * 7.0 + t * 0.03))) * smoothstep(0.34, 0.08, uv.y);
  return mix(col, vec3(0.5, 0.28, 0.3), fg * 0.55);
}
// A phone rings in a dark bedroom; the alarm clock reads three.
// Moonlight falls through the blinds; the red digits light the table.
vec3 chThreeAM(vec2 uv, float t) {
  vec2 a = uv * ASP;
  vec3 col = vec3(0.04, 0.045, 0.07) * (0.8 + 0.4 * uv.y);
  float bx = uv.x + (uv.y - 0.45) * 0.35;
  float blind = step(0.08, bx) * step(bx, 0.5) * step(0.42, uv.y) * step(uv.y, 0.95) * step(0.45, fract(uv.y * 14.0));
  col += vec3(0.2, 0.25, 0.38) * blind * (0.6 + 0.4 * smoothstep(0.42, 0.9, uv.y));
  // The bedside table, its front edge catching the light.
  if (uv.y < 0.3) col = mix(vec3(0.04, 0.025, 0.025), vec3(0.13, 0.08, 0.06), smoothstep(0.0, 0.3, uv.y));
  col = mix(col, vec3(0.2, 0.12, 0.09), step(abs(uv.y - 0.3), 0.012));
  // The clock: big red digits, a blinking colon, a red glow.
  vec2 cc = a - vec2(1.0, 0.37);
  col += vec3(0.8, 0.05, 0.02) * exp(-length(cc * vec2(0.7, 1.5)) * 6.0) * 0.45;
  col = mix(col, vec3(0.06, 0.05, 0.06), fill(sdBox(cc, vec2(0.21, 0.085), 0.025), PX));
  col = mix(col, vec3(0.12, 0.02, 0.02), fill(sdBox(cc, vec2(0.18, 0.062), 0.01), PX));
  float dg = max(segBold((a - vec2(0.85, 0.31)) / 0.06, 3), max(segBold((a - vec2(0.98, 0.31)) / 0.06, 0), segBold((a - vec2(1.09, 0.31)) / 0.06, 0)));
  dg = max(dg, (fill(length(a - vec2(0.945, 0.345)) - 0.01, PX) + fill(length(a - vec2(0.945, 0.395)) - 0.01, PX)) * step(0.5, fract(t)));
  col = mix(col, vec3(1.0, 0.12, 0.05), dg);
  // The ring comes in two bursts, then a pause.
  float f = fract(t * 0.4);
  float env = step(f, 0.18) + step(0.24, f) * step(f, 0.42);
  float sh = sin(t * 50.0) * env;
  vec2 b = a - vec2(0.45 + 0.006 * sh, 0.36);
  for (int i = 0; i < 2; i++) {
    float R = 0.22 + 0.06 * float(i) + 0.025 * fract(t * 3.0);
    col = mix(col, vec3(0.6, 0.65, 0.8), fill(abs(length(b - vec2(0.0, 0.06)) - R) - 0.01, PX) * step(abs(b.y - 0.06), 0.4 * length(b - vec2(0.0, 0.06))) * env * 0.7);
  }
  // A black rotary phone with a moonlit rim.
  float db = sdBox(vec2(b.x * (1.0 + b.y * 3.0), b.y), vec2(0.16, 0.055), 0.04);
  col = mix(col, vec3(0.05, 0.05, 0.06) + vec3(0.14, 0.15, 0.2) * smoothstep(0.0, 0.06, b.y - b.x * 0.3), fill(db, PX));
  float dd = length(b - vec2(0.0, -0.005));
  col = mix(col, vec3(0.3, 0.3, 0.33), fill(abs(dd - 0.032) - 0.011, PX));
  col = mix(col, vec3(0.6, 0.6, 0.62), fill(dd - 0.011, PX));
  vec2 hb = rot(0.08 * sh) * (b - vec2(0.0, 0.08 + 0.018 * env * abs(sh)));
  float dh = min(sdSeg(hb, vec2(-0.12, 0.0), vec2(0.12, 0.0)) - 0.024, min(sdBox(hb - vec2(-0.14, -0.028), vec2(0.04, 0.022), 0.02), sdBox(hb - vec2(0.14, -0.028), vec2(0.04, 0.022), 0.02)));
  col = mix(col, vec3(0.04, 0.04, 0.05) + vec3(0.25, 0.28, 0.38) * smoothstep(0.0, 0.024, hb.y), fill(dh, PX));
  return col;
}
// A hillside burns at night; the fire front walks along the ridge.
// Smoke towers up lit from below; the lake doubles the glow.
vec3 chWildfire(vec2 uv, float t) {
  vec2 a = uv * ASP;
  float fx = mod(t * 0.03 + 0.4, 1.2) - 0.1;
  float near = exp(-pow((uv.x - fx) / 0.25, 2.0));
  vec3 col = mix(vec3(0.35, 0.08, 0.03), vec3(0.04, 0.02, 0.05), smoothstep(0.35, 1.0, uv.y));
  col += vec3(0.5, 0.15, 0.03) * near * smoothstep(1.0, 0.4, uv.y) * 0.25;
  float hill = 0.42 + 0.1 * sin(uv.x * 4.0 + 0.5) + 0.03 * sin(uv.x * 13.0);
  float hs = uv.y - hill;
  // Smoke leans right and widens as it climbs.
  float plume = exp(-pow((uv.x - fx - hs * 0.5) / (0.06 + hs * 0.45), 2.0)) * step(0.0, hs);
  float sm = smoothstep(0.35, 0.75, fbm(vec2((uv.x - fx) * 4.0 - hs * 2.0, hs * 3.0 - t * 0.4))) * plume;
  col = mix(col, mix(vec3(0.7, 0.28, 0.08), vec3(0.12, 0.09, 0.1), smoothstep(0.0, 0.35, hs)), min(sm * 1.3, 0.9));
  // Flames stand tallest at the front and linger behind it.
  float H = 0.22 * exp(-pow((uv.x - fx) / 0.13, 2.0)) + 0.05 * exp(-pow((uv.x - fx + 0.15) / 0.1, 2.0));
  float n = fbm(vec2(uv.x * 22.0, uv.y * 6.0 - t * 3.0));
  float r = hs / max(H, 0.001);
  vec3 fc = mix(mix(vec3(1.0, 0.95, 0.6), vec3(1.0, 0.45, 0.05), smoothstep(0.0, 0.5, r)), vec3(0.7, 0.1, 0.02), smoothstep(0.5, 1.0, r));
  col = mix(col, fc, step(hs, H * (n * 1.5 - 0.1)) * step(-0.01, hs) * step(0.004, H));
  // The slope: burnt with embers behind the front, a glowing line at it.
  if (hs < 0.0) {
    float burnt = step(uv.x, fx + (hill - uv.y) * 0.3);
    col = vec3(0.04, 0.03, 0.03) + vec3(0.6, 0.15, 0.02) * near * smoothstep(-0.12, 0.0, hs) * 0.5;
    col += vec3(1.0, 0.3, 0.05) * smoothstep(0.55, 0.8, fbm(a * 12.0 + t * 0.2)) * exp(-max(fx - uv.x, 0.0) * 4.0) * burnt * 0.8;
    col += vec3(1.0, 0.55, 0.1) * exp(-pow((uv.x - fx - (hill - uv.y) * 0.3) / 0.012, 2.0)) * (0.6 + 0.4 * n);
  }
  // Pines on the ridge: whole ahead of the fire, bare trunks behind it.
  float cell = floor(uv.x / 0.08);
  float cx = (cell + 0.5 + 0.3 * (h21(vec2(cell, 1.0)) - 0.5)) * 0.08;
  float th = 0.07 + 0.06 * h21(vec2(cell, 7.0));
  vec2 q = uv - vec2(cx, 0.42 + 0.1 * sin(cx * 4.0 + 0.5) + 0.03 * sin(cx * 13.0) - 0.005);
  float pine = step(abs(q.x) * ASP.x, (th - q.y) * 0.35) * step(0.0, q.y) * step(q.y, th);
  float trunk = step(abs(q.x) * ASP.x, 0.009) * step(0.0, q.y) * step(q.y, th * 0.8);
  col = mix(col, vec3(0.02, 0.015, 0.02), cx > fx ? pine : trunk);
  // Sparks rise and drift off the front.
  for (int i = 0; i < 10; i++) {
    float fi = float(i), ft = fract(t * 0.35 + fi / 10.0);
    vec2 sp = vec2(fx + (h21(vec2(fi, floor(t * 0.35 + fi / 10.0))) - 0.5) * 0.2 + ft * 0.12 + 0.02 * sin(ft * 9.0 + fi), 0.45 + ft * 0.45);
    col += vec3(1.0, 0.55, 0.15) * smoothstep(0.012, 0.004, length((uv - sp) * ASP)) * (1.0 - ft);
  }
  // The lake mirrors the fire in broken streaks.
  if (uv.y < 0.2) {
    float rip = 0.5 + 0.5 * sin(uv.y * 140.0 + sin(uv.x * 25.0 + t) * 2.0 + t * 1.5);
    col = vec3(0.02, 0.02, 0.04) + vec3(1.0, 0.4, 0.08) * exp(-pow((uv.x - fx) / 0.12, 2.0)) * smoothstep(0.0, 0.2, uv.y) * (0.3 + 0.7 * rip) * 0.7;
    col += vec3(0.35, 0.1, 0.03) * near * 0.3;
  }
  return col;
}
// A listing tanker bleeds oil into a grey sea at dawn.
// The slick shines in rainbow bands; an orange boom rings it.
vec3 chOil(vec2 uv, float t) {
  vec2 a = uv * ASP;
  float hz = 0.56;
  vec3 col = mix(vec3(0.74, 0.68, 0.65), vec3(0.45, 0.5, 0.58), smoothstep(hz, 1.0, uv.y));
  col += vec3(0.25, 0.15, 0.08) * exp(-length((uv - vec2(0.2, hz)) * vec2(1.5, 4.0)) * 2.0);
  col = mix(col, vec3(0.55, 0.55, 0.6), smoothstep(0.5, 0.75, fbm(vec2(uv.x * 3.0 + t * 0.01, uv.y * 10.0))) * 0.5 * step(hz, uv.y));
  // A gull wheels over the ship.
  vec2 gq = a - vec2(0.35 + 0.08 * sin(t * 0.3), 0.82 + 0.03 * sin(t * 0.5));
  float flap = sin(t * 5.0);
  col = mix(col, vec3(0.2, 0.2, 0.22), fill(min(sdSeg(gq, vec2(-0.03, 0.008 * flap), vec2(0.0, 0.0)), sdSeg(gq, vec2(0.0, 0.0), vec2(0.03, 0.008 * flap))) - 0.006, PX));
  if (uv.y < hz) {
    float dz = hz - uv.y;
    vec2 sp = vec2((uv.x - 0.5) / dz, 1.0 / dz);
    float wv = vn(sp * vec2(1.5, 0.15) + vec2(t * 0.2, t * 0.1));
    vec3 sea = mix(vec3(0.34, 0.36, 0.38), vec3(0.08, 0.12, 0.15), smoothstep(0.0, 0.4, dz)) + vec3(0.08) * (wv - 0.5);
    // The slick: black where thick, rainbow where it thins.
    vec2 e = (uv - vec2(0.52, 0.42)) / vec2(0.45, 0.13) + 0.7 * (vec2(fbm(uv * 3.0), fbm(uv * 3.0 + 5.0)) - 0.5);
    float fb = fbm(uv * vec2(4.0, 10.0) + vec2(t * 0.03, 0.0));
    float th = 1.0 - length(e) + 0.9 * (fb - 0.5);
    vec3 rb = mix(sea, hue(fract(th * 1.8 + fb * 0.5 + t * 0.02)) * 0.55 + 0.12, 0.75);
    vec3 oil = vec3(0.015, 0.015, 0.02) + vec3(0.15) * smoothstep(0.65, 0.9, wv);
    sea = mix(sea, mix(rb, oil, smoothstep(0.25, 0.4, th)), smoothstep(0.0, 0.02, th));
    col = sea;
    // The boom: orange floats on a ring round the slick.
    vec2 e2 = (a - vec2(0.69, 0.42)) / vec2(0.66, 0.16);
    float l2 = length(e2);
    float gd = length(vec2(e2.x / 0.66, e2.y / 0.16)) / max(l2, 1e-4);
    float ds = abs(l2 - 1.0) / gd;
    col = mix(col, vec3(1.0, 0.45, 0.08) * (0.7 + 0.3 * step(0.0, e2.y)), fill(ds - 0.011, PX) * step(0.3, fract(atan(e2.y, e2.x) * 8.0)));
  }
  // The tanker, listing and rocking: dark hull, red boot-top, white bridge.
  vec2 q = rot(0.04 + 0.012 * sin(t * 0.4)) * (a - vec2(0.75, 0.53));
  float hull = max(sdBox(q - vec2(0.0, 0.03), vec2(0.48, 0.035), 0.01), -q.x - 0.4 - (q.y + 0.005) * 1.2);
  hull = max(hull, -q.y - 0.005);
  vec3 hc = mix(vec3(0.5, 0.12, 0.08), vec3(0.12, 0.13, 0.15) * (0.7 + 0.5 * smoothstep(0.0, 0.065, q.y)), step(0.014, q.y));
  col = mix(col, hc, fill(hull, PX));
  float br = sdBox(q - vec2(0.38, 0.11), vec2(0.06, 0.05), 0.005);
  col = mix(col, vec3(0.88, 0.86, 0.82) * (0.7 + 0.3 * smoothstep(0.06, -0.06, q.x - 0.38)), fill(br, PX));
  col = mix(col, vec3(0.1, 0.12, 0.15), fill(br, PX) * step(abs(q.y - 0.135), 0.009));
  col = mix(col, vec3(0.08), fill(sdBox(q - vec2(0.43, 0.18), vec2(0.022, 0.03), 0.004), PX));
  col = mix(col, vec3(0.7, 0.15, 0.1), fill(sdBox(q - vec2(0.43, 0.185), vec2(0.022, 0.008), 0.0), PX));
  col = mix(col, vec3(0.15), fill(sdSeg(q, vec2(-0.36, 0.06), vec2(-0.36, 0.14)) - 0.006, PX));
  // Oil pours from a split in the hull.
  vec2 lk = a - vec2(0.62, 0.52);
  return mix(col, vec3(0.02), fill(sdBox(lk - vec2(0.0, -0.01), vec2(0.012 + max(-lk.y, 0.0) * 0.6, 0.02), 0.005), PX));
}
// A polar bear stands on a melting floe; a berg calves into the sea.
// The low sun turns the ice pink and gold; ripples spread from the splash.
vec3 chIce(vec2 uv, float t) {
  vec2 a = uv * ASP;
  float sea = 0.36;
  vec3 col = mix(vec3(0.98, 0.78, 0.7), vec3(0.45, 0.6, 0.82), smoothstep(sea, 1.0, uv.y));
  col += vec3(0.5, 0.3, 0.1) * exp(-length((a - vec2(0.14, sea + 0.04)) * vec2(1.0, 2.5)) * 4.0);
  col = mix(col, vec3(1.0, 0.92, 0.75), fill(length(a - vec2(0.14, sea + 0.05)) - 0.04, PX));
  float T = mod(t, 10.0);
  // The berg: two peaks, faces lit pink on the left, blue on the right.
  vec2 b = (a - vec2(1.05, sea)) / 1.25;
  float top = max(0.34 - abs(b.x - 0.04) * 1.5, 0.2 - abs(b.x + 0.18) * 1.1);
  float lit = step(b.x, 0.04 - (b.y - 0.1) * 0.3);
  vec3 bc = mix(vec3(0.45, 0.62, 0.85), mix(vec3(1.0, 0.85, 0.82), vec3(0.95, 0.75, 0.75), step(b.x, -0.1 + b.y * 0.5)), lit);
  if (b.x > -0.1 && b.y > 0.0 && b.y < top) col = bc;
  // The left shoulder breaks off, tips over and drops into the sea.
  float fallT = clamp((T - 6.0) / 1.5, 0.0, 1.0);
  vec2 piv = vec2(-0.3, 0.0);
  vec2 cq = rot(-1.3 * fallT * fallT) * (b - piv + vec2(0.0, 0.25 * fallT * fallT)) + piv;
  float ctop = 0.2 - abs(cq.x + 0.18) * 1.1;
  float chunk = step(cq.x, -0.1) * step(0.0, cq.y) * step(cq.y, ctop) * step(0.0, b.y) * smoothstep(0.0, 1.5, T) * step(T, 7.5);
  col = mix(col, mix(vec3(1.0, 0.85, 0.82), vec3(0.95, 0.75, 0.75), step(cq.x, -0.2 + cq.y * 0.6)), chunk);
  // The sea: the berg and the sun mirrored, glints on the sun path.
  if (uv.y < sea) {
    vec3 w = mix(vec3(0.05, 0.2, 0.3), vec3(0.2, 0.38, 0.5), uv.y / sea);
    vec2 mb = vec2(b.x, -b.y * 1.4 + 0.01 * sin(a.x * 40.0 + t * 2.0));
    float mtop = max(0.34 - abs(mb.x - 0.04) * 1.5, 0.2 - abs(mb.x + 0.18) * 1.1);
    w = mix(w, vec3(0.75, 0.7, 0.8), step(-0.1, mb.x) * step(0.0, mb.y) * step(mb.y, mtop) * 0.35);
    w += vec3(1.0, 0.85, 0.6) * step(0.78, vn(vec2(a.x * 30.0, a.y * 50.0 - t))) * exp(-pow((a.x - 0.14) / 0.07, 2.0)) * 0.8;
    col = w;
    // Ripples spread from the splash.
    vec2 re = (a - vec2(0.55, sea - 0.02)) / vec2(1.0, 0.25);
    float R = (T - 7.5) * 0.12;
    col += vec3(0.5, 0.6, 0.7) * smoothstep(0.035, 0.0, abs(length(re) - R)) * step(7.5, T) * (1.0 - (T - 7.5) / 2.5);
    // Small floes drift by.
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      vec2 fp = vec2(mod(0.2 + fi * 0.45 + t * 0.015, 1.6) - 0.15, 0.22 - fi * 0.07);
      float dfp = sdBox(a - fp, vec2(0.035 + 0.01 * fi, 0.012), 0.008);
      col = mix(col, mix(vec3(0.55, 0.72, 0.88), vec3(0.95, 0.97, 1.0), step(fp.y, a.y)), fill(dfp, PX));
    }
  }
  // The splash: a white plume where the chunk hits.
  float sT = clamp((T - 7.2) / 1.6, 0.0, 1.0);
  float sH = 0.16 * sin(PI * sT);
  vec2 s = a - vec2(0.55, sea - 0.01);
  col = mix(col, vec3(0.95, 0.97, 1.0), step(s.y, sH * (1.0 - abs(s.x) / 0.08)) * step(-0.01, s.y) * step(0.4, fbm(s * 20.0 + t)) * step(0.001, sH));
  // The floe shrinks and grows as it melts and freezes.
  float fw = 0.17 - 0.05 * (0.5 - 0.5 * cos(t * 0.25));
  vec2 fl = a - vec2(0.3, sea + 0.01);
  float dfl = sdBox(fl, vec2(fw, 0.013), 0.008);
  col = mix(col, mix(vec3(0.55, 0.72, 0.88), vec3(1.0, 0.96, 0.94), step(0.0, fl.y)), fill(dfl, PX));
  // The bear: cream body, a head that turns to watch the berg.
  vec2 bq = a - vec2(0.3, sea + 0.11);
  float hd = 0.01 * sin(t * 0.8);
  float bear = length(bq / vec2(1.8, 1.0)) - 0.05;
  bear = min(bear, length(bq - vec2(0.1, 0.012 + hd)) - 0.032);
  bear = min(bear, length((bq - vec2(0.135, 0.004 + hd)) / vec2(1.4, 1.0)) - 0.018);
  bear = min(bear, length(bq - vec2(0.085, 0.042 + hd)) - 0.011);
  for (int i = 0; i < 4; i++) bear = min(bear, sdBox(bq - vec2(-0.065 + float(i) * 0.043, -0.055), vec2(0.012, 0.03), 0.008));
  col = mix(col, vec3(0.97, 0.93, 0.82) * (0.55 + 0.5 * smoothstep(0.05, -0.05, bq.x - bq.y)), fill(bear, PX));
  col = mix(col, vec3(0.05), fill(length(bq - vec2(0.152, 0.008 + hd)) - 0.008, PX));
  return mix(col, vec3(0.05), fill(length(bq - vec2(0.115, 0.022 + hd)) - 0.006, PX));
}
// A price tag swings on its string; a new sticker slaps on every few seconds.
// Each sticker shows a higher price; the shelves behind are a blur.
vec3 chInflation(vec2 uv, float t) {
  vec2 a = uv * ASP;
  vec3 col = vec3(0.2, 0.18, 0.2);
  float row = floor(uv.y * 3.0), fy = fract(uv.y * 3.0);
  float gx = a.x / 0.14 + row * 0.37;
  vec3 bxc = hue(h21(vec2(floor(gx), row))) * 0.55 + 0.2;
  float bx = smoothstep(0.0, 0.25, fract(gx)) * smoothstep(1.0, 0.75, fract(gx));
  col = mix(col, bxc, bx * smoothstep(0.15, 0.3, fy) * smoothstep(0.95, 0.8, fy) * 0.8);
  col = mix(col, vec3(0.75, 0.72, 0.7), smoothstep(0.08, 0.0, abs(fy - 0.12)) * 0.6);
  col *= 0.7;
  // The tag hangs from a string and swings.
  vec2 pv = vec2(0.667, 1.05);
  vec2 q = rot(0.12 * sin(t * 1.3)) * (a - pv) + pv - vec2(0.667, 0.45);
  col = mix(col, vec3(0.85, 0.82, 0.75), fill(abs(q.x) - 0.006, PX) * step(0.15, q.y));
  float tag = sdBox(q, vec2(0.38, 0.21), 0.05);
  col = mix(col, vec3(0.0), fill(sdBox(q - vec2(0.012, -0.015), vec2(0.38, 0.21), 0.05), 0.02) * 0.35);
  col = mix(col, vec3(0.96, 0.93, 0.85) * (0.85 + 0.15 * smoothstep(-0.2, 0.2, q.y)), fill(tag, PX));
  col = mix(col, vec3(0.25, 0.2, 0.2), fill(length(q - vec2(0.0, 0.15)) - 0.018, PX));
  // Stickers stack up; the newest one lands with a slap.
  float T = mod(t, 12.5);
  float k = floor(T / 2.5);
  for (int j = 0; j < 5; j++) {
    float fj = float(j);
    if (fj > k) break;
    float s = fj == k ? 1.0 + 0.4 * exp(-(T - k * 2.5) * 12.0) : 1.0;
    vec2 c = vec2(0.03 * (h21(vec2(fj, 2.0)) - 0.5), -0.03 + 0.02 * (h21(vec2(fj, 5.0)) - 0.5));
    vec2 sq = rot((h21(vec2(fj, 1.0)) - 0.5) * 0.35) * (q - c) / s;
    float ds = sdBox(sq, vec2(0.3, 0.13), 0.03);
    col = mix(col, vec3(0.0), fill(sdBox(sq - vec2(0.01, -0.012), vec2(0.3, 0.13), 0.03), 0.02) * 0.3);
    col = mix(col, mod(fj, 2.0) < 0.5 ? vec3(1.0, 0.85, 0.2) : vec3(1.0, 0.6, 0.15), fill(ds, PX));
    if (fj == k) {
      float P = k < 0.5 ? 199.0 : k < 1.5 ? 249.0 : k < 2.5 ? 399.0 : k < 3.5 ? 649.0 : 999.0;
      float dg = 0.0;
      for (int i = 0; i < 3; i++) {
        int dv = int(mod(floor(P / pow(10.0, float(2 - i))), 10.0));
        dg = max(dg, segBold((sq - vec2(i == 0 ? -0.25 : i == 1 ? -0.09 : 0.04, -0.1)) / 0.1, dv));
      }
      dg = max(dg, fill(length(sq - vec2(-0.12, -0.085)) - 0.016, PX));
      float arw = min(sdBox(sq - vec2(0.22, -0.04), vec2(0.016, 0.05), 0.0), max(abs(sq.x - 0.22) + sq.y - 0.1, 0.02 - sq.y));
      dg = max(dg, fill(arw, PX));
      col = mix(col, vec3(0.8, 0.05, 0.1), dg);
    }
  }
  return col;
}
// Election night in the studio: four parties' bars race up and down.
// Lights sweep the stage; the leader's bar glows; a ticker runs below.
vec3 chElection(vec2 uv, float t) {
  vec2 a = uv * ASP;
  vec3 col = mix(vec3(0.02, 0.03, 0.12), vec3(0.06, 0.1, 0.3), uv.y);
  for (int i = 0; i < 2; i++) {
    vec2 d = a - vec2(i == 0 ? 0.3 : 1.03, 1.05);
    float ba = atan(d.x, -d.y) - sin(t * 0.4 + float(i) * 2.5) * 0.5;
    col += vec3(0.2, 0.3, 0.6) * smoothstep(0.12, 0.0, abs(ba)) * 0.35 * smoothstep(1.2, 0.2, length(d));
  }
  if (uv.y < 0.2) col = mix(vec3(0.02, 0.03, 0.1), vec3(0.06, 0.08, 0.22), uv.y / 0.2);
  float hmax = 0.0;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    hmax = max(hmax, 0.5 + 0.5 * sin(t * (0.6 + fi * 0.13) + fi * 1.7));
  }
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float h01 = 0.5 + 0.5 * sin(t * (0.6 + fi * 0.13) + fi * 1.7);
    float h = 0.12 + 0.42 * h01;
    float x = 0.27 + fi * 0.265;
    vec3 c = i == 0 ? vec3(0.9, 0.2, 0.2) : i == 1 ? vec3(0.2, 0.4, 0.95) : i == 2 ? vec3(0.95, 0.8, 0.2) : vec3(0.3, 0.8, 0.4);
    float lead = step(hmax - 0.001, h01);
    c *= 1.0 + 0.25 * lead * (0.5 + 0.5 * sin(t * 4.0));
    // A box: lit front, dark right side, bright top.
    float sx = a.x - x - 0.09;
    col = mix(col, c * 0.5, step(0.0, sx) * step(sx, 0.035) * step(0.2 + sx * 0.714, a.y) * step(a.y, 0.2 + h + sx * 0.714));
    float tx = a.x - (a.y - 0.2 - h) * 1.4;
    col = mix(col, c * 1.25 + 0.1, step(0.2 + h, a.y) * step(a.y, 0.225 + h) * step(abs(tx - x), 0.09));
    col = mix(col, c * (0.7 + 0.4 * smoothstep(0.2, 0.2 + h, a.y)), step(abs(a.x - x), 0.09) * step(0.2, a.y) * step(a.y, 0.2 + h));
    col += c * 0.25 * lead * exp(-max(abs(a.x - x) - 0.09, 0.0) * 30.0) * step(0.2, a.y) * step(a.y, 0.22 + h);
    // The bar's mirror on the glossy floor.
    col = mix(col, c * 0.5, step(abs(a.x - x), 0.09) * step(0.4 - a.y, 0.2 + h) * step(a.y, 0.2) * 0.35 * smoothstep(0.06, 0.2, a.y));
    // The share above each bar, in two bold digits.
    float pct = floor(12.0 + h01 * 45.0);
    float dg = max(segBold((a - vec2(x - 0.055, 0.25 + h)) / 0.045, int(pct / 10.0)), segBold((a - vec2(x + 0.005, 0.25 + h)) / 0.045, int(mod(pct, 10.0))));
    col = mix(col, vec3(1.0), dg);
  }
  // The ticker: a red band with white word blocks running left.
  if (uv.y < 0.07) {
    col = vec3(0.55, 0.05, 0.08);
    float tx = a.x + t * 0.15;
    float cell = floor(tx / 0.14);
    float wl = 0.03 + 0.08 * h21(vec2(cell, 4.0));
    col = mix(col, vec3(0.95), step(fract(tx / 0.14) * 0.14, wl) * step(abs(uv.y - 0.035), 0.011));
  }
  return col;
}
// A night jam seen through a wet windshield: rows of brake lights.
// Drops gather on the glass; the wiper sweeps them away.
vec3 chGridlock(vec2 uv, float t) {
  vec2 a = uv * ASP;
  float hz = 0.55;
  vec3 col = mix(vec3(0.14, 0.06, 0.14), vec3(0.03, 0.03, 0.08), smoothstep(hz, 1.0, uv.y));
  if (uv.y < hz) col = vec3(0.035, 0.035, 0.045);
  // Lamps line the right shoulder.
  for (int k = 0; k < 5; k++) {
    float z = 1.0 + float(k) * 1.2;
    vec2 lp = vec2(0.5 + 0.9 / z, hz + 0.45 / z);
    col += vec3(1.0, 0.6, 0.25) * exp(-length((uv - lp) * ASP) * z * 18.0) * 0.8;
  }
  // A green sign gantry over the road.
  vec2 sg = (uv - vec2(0.58, hz + 0.2)) * ASP;
  col = mix(col, vec3(0.05, 0.35, 0.18) * (0.8 + 0.3 * step(0.02, sg.y)), fill(sdBox(sg, vec2(0.13, 0.035), 0.005), PX));
  col = mix(col, vec3(0.1), fill(sdBox(sg - vec2(0.0, 0.045), vec2(0.4, 0.008), 0.0), PX));
  // The cars, far rows first, brake lights flaring as they inch on.
  for (int k = 3; k >= 0; k--) {
    for (int L = 0; L < 3; L++) {
      float fk = float(k), fl = float(L);
      float z = 1.3 + fk * 1.0 + 0.3 * h21(vec2(fk, fl));
      vec2 c = (uv - vec2(0.5 + (fl - 1.0) * 0.5 / z, hz - 0.3 / z)) * ASP * z;
      float on = step(0.35, h21(vec2(fk * 3.0 + fl, floor(t * 0.5 + h21(vec2(fl, fk)) * 3.0))));
      float body = min(sdBox(c - vec2(0.0, 0.07), vec2(0.17, 0.06), 0.02), sdBox(c - vec2(0.0, 0.16), vec2(0.12, 0.05), 0.03));
      col = mix(col, vec3(0.07, 0.07, 0.09), fill(body, 0.012));
      col = mix(col, vec3(0.14, 0.11, 0.15), fill(sdBox(c - vec2(0.0, 0.16), vec2(0.1, 0.035), 0.02), 0.012));
      for (int s = 0; s < 2; s++) {
        vec2 tl = vec2(s == 0 ? -0.12 : 0.12, 0.09);
        vec3 red = vec3(1.0, 0.1, 0.05);
        col = mix(col, red * (0.3 + 0.7 * on), fill(sdBox(c - tl, vec2(0.035, 0.018), 0.005), 0.012));
        col += red * on * exp(-length(c - tl) * 12.0) * 0.5;
        col += red * on * 0.25 * exp(-pow((c.x - tl.x) / 0.04, 2.0)) * step(c.y, 0.0) * exp(c.y * 6.0);
      }
    }
  }
  // The car's own frame: roof, pillars and a dark dash.
  col = mix(col, vec3(0.02), max(step(0.94, uv.y), max(step(a.x, 0.06 + uv.y * 0.1), step(1.27 - uv.y * 0.1, a.x))));
  col = mix(col, vec3(0.03, 0.03, 0.05) + vec3(0.05, 0.08, 0.12) * smoothstep(0.1, 0.0, abs(a.x - 0.35)), step(uv.y, 0.09 + 0.02 * sin(a.x * 3.0)));
  // Drops gather on the glass; the wiper clears them.
  float tw = mod(t, 5.0);
  float wa = 1.9 * sin(PI * clamp(tw / 1.2, 0.0, 1.0));
  vec2 pv = vec2(0.25, -0.05);
  vec2 gi = floor(a / 0.12);
  vec2 dc = (gi + 0.3 + 0.4 * vec2(h21(gi + 7.0), h21(gi + 11.0))) * 0.12;
  float dr = 0.022 + 0.014 * h21(gi + 5.0);
  float da = atan(dc.y - pv.y, dc.x - pv.x);
  float vis = step(0.45, h21(gi + 3.0)) * max(step(1.2 + 3.6 * h21(gi + 13.0), tw), step(tw, 0.6) * step(wa, da));
  vec2 o = (a - dc) / dr;
  float dm = fill(length(o) - 1.0, 0.15) * vis * step(0.1, uv.y) * step(uv.y, 0.93);
  vec3 drop = mix(vec3(0.4, 0.08, 0.07), vec3(0.08, 0.06, 0.14), smoothstep(-0.6, 0.6, o.y)) + vec3(0.7) * smoothstep(0.35, 0.15, length(o - vec2(-0.35, 0.35)));
  col = mix(col, mix(col * 1.6, drop, 0.55) * (1.0 - 0.5 * smoothstep(0.6, 1.0, length(o))), dm);
  vec2 wd = vec2(cos(wa), sin(wa));
  float wp = min(sdSeg(a, pv + wd * 0.1, pv + wd * 1.1) - 0.012, sdSeg(a, pv, pv + wd * 0.6) - 0.008);
  return mix(col, vec3(0.02), fill(wp, PX));
}
// A black hole bends light around it; its disk wraps over and under.
// The near side of the disk crosses in front; the left side burns brighter.
vec3 chBlackHole(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  float r = length(p);
  vec2 q = p - p / max(r, 1e-3) * min(0.012 / max(r, 1e-3), r * 0.9);
  vec3 col = vec3(0.01, 0.0, 0.03) + vec3(0.25, 0.08, 0.35) * smoothstep(0.4, 0.85, fbm(q * 3.0 + 1.0)) + vec3(0.05, 0.12, 0.3) * smoothstep(0.45, 0.9, fbm(q * 2.0 + 7.0));
  vec2 sg = floor(q / 0.06);
  vec2 sc = (sg + 0.2 + 0.6 * vec2(h21(sg), h21(sg + 3.0))) * 0.06;
  col += vec3(0.9, 0.9, 1.0) * smoothstep(0.01, 0.003, length(q - sc)) * step(0.82, h21(sg + 9.0));
  // The flat disk: hot inside, red outside, spinning faster near the hole.
  vec2 d = p / vec2(1.0, 0.22);
  float rd = length(d);
  float spin = atan(d.y, d.x) + t * 0.5 / max(rd * 3.0, 0.3);
  float tex = fbm(vec2(cos(spin), sin(spin)) * 2.5 + rd * 9.0);
  vec3 dcol = mix(mix(vec3(1.0, 0.95, 0.8), vec3(1.0, 0.45, 0.08), smoothstep(0.15, 0.32, rd)), vec3(0.6, 0.1, 0.03), smoothstep(0.3, 0.45, rd));
  float dop = 0.55 + 0.8 * smoothstep(0.35, -0.35, p.x);
  float dm = smoothstep(0.46, 0.38, rd) * smoothstep(0.13, 0.16, rd);
  col += dcol * dm * (0.45 + 0.9 * tex) * dop * step(0.0, p.y);
  // The far side, lensed into a ring: wide over the top, thin underneath.
  float sh = atan(p.y, p.x) + t * 1.0;
  float tex2 = fbm(vec2(cos(sh), sin(sh)) * 2.5 + r * 9.0);
  float wd = mix(0.035, 0.085, smoothstep(-0.5, 0.5, p.y / max(r, 1e-3)));
  float halo = smoothstep(0.115 + wd, 0.115 + wd * 0.4, r) * smoothstep(0.108, 0.118, r);
  col = mix(col, mix(vec3(1.0, 0.9, 0.7), vec3(1.0, 0.45, 0.1), smoothstep(0.115, 0.2, r)) * (0.5 + 0.8 * tex2) * (0.55 + 0.8 * smoothstep(0.15, -0.15, p.x)), clamp(halo, 0.0, 1.0));
  // The shadow and its bright photon ring.
  col = mix(col, vec3(0.0), smoothstep(0.108, 0.1, r));
  col += vec3(1.0, 0.85, 0.6) * smoothstep(0.009, 0.0, abs(r - 0.111)) * 0.9;
  // The near side of the disk passes in front.
  return mix(col, dcol * (0.5 + 0.8 * tex) * dop, dm * step(p.y, 0.0));
}
// Asteroids tumble past in layers, lit hard from a sun off to the left.
// Near rocks are big and fast; far ones are small, slow and hazy.
vec3 chAsteroids(vec2 uv, float t) {
  vec2 p = uv * ASP;
  vec3 col = vec3(0.01, 0.01, 0.03) + vec3(0.12, 0.05, 0.18) * smoothstep(0.45, 0.85, fbm(p * 2.0 + vec2(t * 0.01, 0.0)));
  vec2 sg = floor(p / 0.07);
  col += vec3(0.8, 0.85, 1.0) * smoothstep(0.01, 0.003, length(p - (sg + 0.2 + 0.6 * vec2(h21(sg), h21(sg + 3.0))) * 0.07)) * step(0.8, h21(sg + 9.0));
  col += vec3(1.0, 0.85, 0.6) * exp(-length(p - vec2(-0.15, 0.75)) * 2.8) * 0.6;
  vec3 Ld = normalize(vec3(-0.8, 0.3, 0.5));
  for (int i = 0; i < 8; i++) {
    float fi = float(i), z = fi / 7.0;
    float r = 0.03 + 0.14 * z * sqrt(z);
    float sp = 0.03 + 0.17 * z;
    vec2 c = vec2(fract(h21(vec2(fi, 2.0)) - t * sp) * (1.5 + 2.0 * r) - 0.1 - r, 0.12 + 0.76 * h21(vec2(fi, 3.0)));
    float spin = t * (h21(vec2(fi, 4.0)) - 0.5) * 1.5;
    vec2 q = rot(spin) * (p - c);
    float th = atan(q.y, q.x);
    float R = r * (0.82 + 0.25 * vn(vec2(cos(th), sin(th)) * 1.8 + fi * 7.0));
    float d = length(q) - R;
    vec2 qn = q / R;
    vec3 n = normalize(vec3(qn, sqrt(max(1.0 - dot(qn, qn), 0.0)) + 0.15));
    n = vec3(rot(-spin) * n.xy, n.z);
    float cr = vn(qn * 3.0 + fi * 3.0);
    float dif = max(dot(n, Ld), 0.0);
    vec3 rc = mix(vec3(0.5, 0.45, 0.4), vec3(0.42, 0.36, 0.3), h21(vec2(fi, 6.0))) * (0.7 + 0.5 * cr);
    vec3 shade = rc * (0.06 + 1.2 * dif) + vec3(0.03, 0.04, 0.08);
    shade = mix(vec3(0.05, 0.04, 0.08), shade, 0.4 + 0.6 * z);
    col = mix(col, shade, fill(d, PX));
  }
  return col;
}
// A green anchor reads the alien news from behind a studio desk.
// One big eye roves and blinks; tentacles shuffle papers; glyphs run below.
vec3 chAlienNews(vec2 uv, float t) {
  vec2 p = uv * ASP;
  vec3 col = mix(vec3(0.2, 0.08, 0.3), vec3(0.08, 0.04, 0.16), uv.y);
  col += vec3(0.15, 0.05, 0.25) * smoothstep(0.3, 0.0, abs(fract(p.x * 3.0) - 0.5) - 0.2) * 0.4;
  // The monitor: a ringed planet turns on a dark screen.
  vec2 m = p - vec2(0.3, 0.66);
  col = mix(col, vec3(0.03, 0.05, 0.1), fill(sdBox(m, vec2(0.2, 0.15), 0.02), PX));
  col = mix(col, vec3(0.12, 0.12, 0.18), fill(abs(sdBox(m, vec2(0.2, 0.15), 0.02)) - 0.008, PX));
  vec2 pl = rot(0.3) * m;
  float pr = length(m);
  vec3 pc = mix(vec3(0.9, 0.5, 0.2), vec3(0.95, 0.75, 0.4), step(0.5, fract(m.y * 18.0 + sin(m.x * 20.0 + t) * 0.3))) * (0.4 + 0.7 * smoothstep(0.06, -0.06, m.x));
  float ring = abs(length(pl / vec2(1.0, 0.28)) - 0.13) - 0.018;
  col = mix(col, vec3(0.85, 0.75, 0.55), fill(ring, PX) * step(0.0, pl.y));
  col = mix(col, pc, fill(pr - 0.08, PX) * step(m.y, 0.15));
  col = mix(col, vec3(0.85, 0.75, 0.55), fill(ring, PX) * step(pl.y, 0.0));
  // The anchor: suit, shirt and tie under a big green head.
  vec2 h = p - vec2(0.88, 0.6);
  col = mix(col, vec3(0.12, 0.12, 0.18), fill(sdBox(p - vec2(0.88, 0.3), vec2(0.2, 0.14), 0.08), PX));
  col = mix(col, vec3(0.95), fill(max(abs(p.x - 0.88) - (p.y - 0.28) * 0.5, p.y - 0.44), PX));
  col = mix(col, vec3(0.85, 0.1, 0.15), fill(sdBox(p - vec2(0.88, 0.36), vec2(0.016 + (0.44 - p.y) * 0.08, 0.06), 0.004), PX));
  // Two antennae bob on top of the head.
  for (int i = 0; i < 2; i++) {
    float sx = i == 0 ? -1.0 : 1.0;
    vec2 tip = vec2(0.88 + sx * 0.09, 0.86 + 0.015 * sin(t * 3.0 + sx));
    col = mix(col, vec3(0.45, 0.75, 0.3), fill(sdSeg(p, vec2(0.88 + sx * 0.05, 0.72), tip) - 0.008, PX));
    col = mix(col, vec3(1.0, 0.5, 0.8), fill(length(p - tip) - 0.022, PX));
  }
  float hd = length(h / vec2(1.0, 1.15)) - 0.16;
  col = mix(col, vec3(0.5, 0.85, 0.35) * (0.6 + 0.5 * smoothstep(0.1, -0.1, h.x - h.y * 0.5)), fill(hd, PX));
  // One big eye: it roves, and blinks now and then.
  vec2 e = h - vec2(0.0, 0.04);
  float blink = smoothstep(0.0, 0.08, abs(fract(t * 0.23) - 0.5) - 0.04);
  col = mix(col, vec3(1.0), fill(length(e / vec2(1.0, max(blink, 0.05))) - 0.07, PX));
  col = mix(col, vec3(0.05), fill(length(e - vec2(0.035 * sin(t * 0.7), 0.0)) - 0.03, PX) * step(0.5, blink));
  // The mouth opens and shuts as it talks.
  float talk = 0.3 + 0.7 * abs(sin(t * 7.0)) * step(0.4, fract(t * 0.3));
  col = mix(col, vec3(0.15, 0.03, 0.08), fill(length((h - vec2(0.0, -0.085)) / vec2(1.0, 0.25 + 0.5 * talk)) - 0.045, PX));
  // The desk, with a lit cyan strip.
  col = mix(col, vec3(0.3, 0.3, 0.42) * (0.7 + 0.5 * smoothstep(0.0, 0.3, uv.y)), step(uv.y, 0.3 + 0.03 * cos((p.x - 0.67) * 2.0)));
  col = mix(col, vec3(0.3, 0.9, 1.0), step(abs(uv.y - 0.24), 0.012) * step(0.2, uv.y));
  // Tentacles shuffle papers on the desk.
  for (int i = 0; i < 2; i++) {
    float sx = i == 0 ? -1.0 : 1.0;
    vec2 prev = vec2(0.88 + sx * 0.17, 0.36);
    float dt = 1e9;
    for (int j = 1; j <= 5; j++) {
      float u = float(j) / 5.0;
      vec2 nx = prev + vec2(sx * 0.035, -0.012 + 0.02 * sin(t * 2.5 + u * 4.0 + sx));
      dt = min(dt, sdSeg(p, prev, nx) - 0.022 * (1.0 - u * 0.5));
      prev = nx;
    }
    col = mix(col, vec3(0.45, 0.78, 0.3), fill(dt, PX));
  }
  col = mix(col, vec3(0.95, 0.95, 0.9), fill(sdBox(rot(0.1 * sin(t * 2.5)) * (p - vec2(0.66, 0.33)), vec2(0.07, 0.022), 0.004), PX));
  // The lower third: a live box and running alien glyphs.
  if (uv.y < 0.18 && uv.y > 0.07) {
    col = vec3(0.75, 0.1, 0.6);
    col = mix(col, vec3(0.9, 0.15, 0.15), step(p.x, 0.16));
    float gx = p.x + t * 0.12;
    vec2 gc = vec2(fract(gx / 0.07) * 0.07, uv.y - 0.125);
    float gi = floor(gx / 0.07);
    float g = 1e9;
    g = min(g, sdBox(gc - vec2(0.015 + 0.03 * h21(vec2(gi, 1.0)), 0.0), vec2(0.007, 0.035), 0.0));
    g = min(g, sdBox(gc - vec2(0.035, -0.02 + 0.04 * h21(vec2(gi, 2.0))), vec2(0.022, 0.007), 0.0));
    g = min(g, abs(length(gc - vec2(0.035, 0.0)) - 0.02) - 0.006 + step(0.5, h21(vec2(gi, 3.0))));
    col = mix(col, vec3(1.0, 0.95, 0.6), fill(g, PX) * step(0.18, p.x));
  }
  if (uv.y < 0.07) col = vec3(0.1, 0.05, 0.15);
  return col;
}
// A space station drifts over the Earth's limb at the edge of night.
// Gold arrays catch the sun; city glow shows past the terminator.
vec3 chStation(vec2 uv, float t) {
  vec2 p = uv * ASP;
  vec3 col = vec3(0.0, 0.0, 0.02);
  vec2 sg = floor(p / 0.08);
  col += vec3(0.8, 0.85, 1.0) * smoothstep(0.009, 0.002, length(p - (sg + 0.2 + 0.6 * vec2(h21(sg), h21(sg + 3.0))) * 0.08)) * step(0.85, h21(sg + 9.0));
  // The Earth: oceans, land and cloud sliding by, night on the right.
  vec2 ec = vec2(0.5, -1.55);
  float er = length(p - ec) - 1.9;
  vec2 ep = (p - ec) * 1.2 + vec2(t * 0.04, 0.0);
  vec3 earth = mix(vec3(0.04, 0.16, 0.45), vec3(0.2, 0.42, 0.18), smoothstep(0.5, 0.56, fbm(ep * 2.0)));
  earth = mix(earth, vec3(0.95), smoothstep(0.52, 0.72, fbm(ep * 3.0 + vec2(t * 0.02, 3.0))) * 0.85);
  float day = smoothstep(1.05, 0.75, p.x);
  vec3 night = vec3(0.01, 0.015, 0.04) + vec3(1.0, 0.6, 0.2) * smoothstep(0.62, 0.75, fbm(ep * 5.0)) * smoothstep(0.5, 0.56, fbm(ep * 2.0)) * 0.6;
  earth = mix(night, earth, day);
  earth += vec3(1.0, 0.9, 0.7) * exp(-pow(length(p - vec2(0.35, 0.22)) / 0.12, 2.0)) * 0.35 * day;
  col = mix(col, earth, fill(er, PX));
  col += vec3(0.3, 0.55, 1.0) * exp(-abs(er) * 30.0) * (0.25 + 0.75 * day) * 0.9;
  // The station: truss, modules, radiators and four gold arrays.
  vec2 s = rot(0.15 + 0.05 * sin(t * 0.25)) * (p - vec2(0.72 + 0.03 * sin(t * 0.2), 0.68));
  float trs = sdBox(s, vec2(0.3, 0.009), 0.0);
  col = mix(col, vec3(0.55, 0.55, 0.6), fill(trs, PX));
  for (int i = 0; i < 4; i++) {
    vec2 wc = vec2(i < 2 ? -0.2 : 0.2, mod(float(i), 2.0) < 0.5 ? 0.07 : -0.07);
    vec2 wq = s - wc;
    float dw = sdBox(wq, vec2(0.065, 0.055), 0.0);
    vec2 cg = fract(wq / vec2(0.033, 0.0275));
    vec3 wcol = mix(vec3(0.75, 0.5, 0.15), vec3(1.0, 0.8, 0.35), step(0.5, abs(cg.x - 0.5) + abs(cg.y - 0.5) * 0.3)) * (0.8 + 0.3 * smoothstep(0.06, -0.06, wq.x));
    col = mix(col, wcol, fill(dw, PX));
    col = mix(col, vec3(0.3, 0.25, 0.15), fill(dw, PX) * max(step(0.9, cg.x), step(0.88, cg.y)));
    col = mix(col, vec3(0.55, 0.55, 0.6), fill(sdBox(wq - vec2(0.0, -wc.y * 0.4), vec2(0.004, abs(wc.y) * 0.4), 0.0), PX));
  }
  float mods = min(sdBox(s, vec2(0.025, 0.07), 0.02), sdBox(s - vec2(0.0, -0.05), vec2(0.08, 0.022), 0.02));
  col = mix(col, vec3(0.88, 0.88, 0.85) * (0.5 + 0.6 * smoothstep(0.03, -0.03, s.x + s.y * 0.3)), fill(mods, PX));
  col = mix(col, vec3(0.95), fill(sdBox(s - vec2(0.09, 0.06), vec2(0.03, 0.035), 0.0), PX));
  // A sun flare on the left edge.
  return col + vec3(1.0, 0.9, 0.75) * exp(-length(p - vec2(-0.05, 0.9)) * 4.0) * 0.5;
}
// A rover crawls across Mars and leaves its tracks in the dust.
// A dust devil wanders on the plain; two small moons hang in the sky.
vec3 chRover(vec2 uv, float t) {
  vec2 a = uv * ASP;
  vec3 col = mix(vec3(0.92, 0.7, 0.52), vec3(0.62, 0.42, 0.36), smoothstep(0.45, 1.0, uv.y));
  col += vec3(0.4, 0.35, 0.3) * exp(-length(a - vec2(1.05, 0.82)) * 6.0);
  col = mix(col, vec3(1.0, 0.98, 0.9), fill(length(a - vec2(1.05, 0.82)) - 0.022, PX));
  col = mix(col, vec3(0.5, 0.45, 0.45), fill(length(a - vec2(0.3, 0.88)) - 0.012, PX));
  col = mix(col, vec3(0.5, 0.45, 0.45), fill(length(a - vec2(0.48, 0.8)) - 0.008, PX));
  // Far mesas, then nearer hills, hazier with distance.
  float m1 = 0.52 + 0.06 * step(0.3, fract(uv.x * 1.3 + 0.2)) * step(fract(uv.x * 1.3 + 0.2), 0.65) + 0.01 * sin(uv.x * 30.0);
  col = mix(col, vec3(0.78, 0.55, 0.42), step(uv.y, m1));
  float m2 = 0.47 + 0.04 * sin(uv.x * 6.0 + 1.0);
  col = mix(col, vec3(0.7, 0.42, 0.28), step(uv.y, m2));
  // The plain, rough with fine noise and scattered rocks.
  if (uv.y < 0.42 + 0.01 * sin(uv.x * 9.0)) {
    col = mix(vec3(0.62, 0.3, 0.15), vec3(0.75, 0.42, 0.24), fbm(a * vec2(4.0, 12.0)));
    col *= 0.85 + 0.25 * uv.y / 0.42;
    for (int i = 0; i < 9; i++) {
      float fi = float(i);
      float ry = 0.04 + 0.34 * h21(vec2(fi, 1.0));
      float rs = (0.45 - ry) * 0.09;
      vec2 rc = vec2(1.4 * h21(vec2(fi, 2.0)), ry);
      float dr = length((a - rc) / vec2(1.3, 1.0)) - rs;
      col *= 1.0 - 0.35 * fill(length((a - rc - vec2(rs * 0.6, -rs * 0.3)) / vec2(2.0, 0.6)) - rs, 0.01);
      col = mix(col, vec3(0.38, 0.18, 0.1) * (0.7 + 0.6 * smoothstep(-rs, rs, a.y - rc.y)), fill(dr, PX) * step(rc.y, a.y + rs));
    }
  }
  // A dust devil spins far off.
  float dx = 0.25 + 0.1 * sin(t * 0.15);
  float dy = uv.y - 0.44;
  float dw = 0.02 + dy * 0.15;
  float dev = smoothstep(dw, dw * 0.3, abs(uv.x - dx - 0.03 * sin(dy * 20.0 - t * 4.0))) * step(0.0, dy) * smoothstep(0.35, 0.1, dy);
  col = mix(col, vec3(0.85, 0.62, 0.45), dev * 0.5 * (0.6 + 0.4 * vn(vec2(uv.x * 30.0, dy * 20.0 - t * 5.0))));
  // The tracks: two tread bands behind the rover.
  float x = fract(t * 0.025 + 0.4) * 1.7 - 0.3;
  for (int i = 0; i < 2; i++) {
    float ty = i == 0 ? 0.215 : 0.24;
    col = mix(col, vec3(0.45, 0.2, 0.1), step(abs(a.y - ty), 0.008) * step(a.x, x - 0.09) * (0.6 + 0.4 * step(0.5, fract(a.x * 45.0))));
  }
  // The rover: six wheels, a white deck, a mast with a camera head.
  vec2 p = a - vec2(x, 0.25);
  col = mix(col, vec3(0.35, 0.15, 0.08), fill(length((p - vec2(0.03, -0.01)) / vec2(2.4, 0.4)) - 0.06, 0.02) * 0.6);
  float sus = min(sdSeg(p, vec2(-0.08, 0.02), vec2(0.0, 0.05)) - 0.007, sdSeg(p, vec2(0.0, 0.05), vec2(0.08, 0.02)) - 0.007);
  col = mix(col, vec3(0.3, 0.28, 0.28), fill(sus, PX));
  col = mix(col, vec3(0.85, 0.83, 0.78) * (0.7 + 0.35 * smoothstep(0.0, 0.05, p.y - 0.05)), fill(sdBox(p - vec2(0.0, 0.075), vec2(0.1, 0.025), 0.008), PX));
  col = mix(col, vec3(0.75, 0.7, 0.6), fill(sdBox(p - vec2(-0.105, 0.085), vec2(0.022, 0.03), 0.006), PX));
  col = mix(col, vec3(0.8, 0.78, 0.72), fill(sdSeg(p, vec2(0.065, 0.1), vec2(0.065, 0.2)) - 0.007, PX));
  vec2 hq = rot(0.3 * sin(t * 0.4)) * (p - vec2(0.065, 0.215));
  col = mix(col, vec3(0.85, 0.83, 0.78), fill(sdBox(hq, vec2(0.03, 0.017), 0.006), PX));
  col = mix(col, vec3(0.1, 0.12, 0.18), fill(length(hq - vec2(0.02, 0.0)) - 0.008, PX));
  for (int i = 0; i < 3; i++) {
    vec2 wq = p - vec2(-0.08 + float(i) * 0.08, 0.0);
    col = mix(col, vec3(0.15, 0.14, 0.15), fill(length(wq) - 0.026, PX));
    col = mix(col, vec3(0.5, 0.48, 0.45), fill(length(wq) - 0.01, PX));
  }
  // Dust kicks up behind the back wheel.
  float kick = fbm(vec2(p.x * 20.0 + t * 3.0, p.y * 20.0));
  return mix(col, vec3(0.85, 0.6, 0.42), smoothstep(0.5, 0.75, kick) * exp(-length((p - vec2(-0.13, 0.02)) / vec2(1.5, 1.0)) * 18.0) * 0.8);
}
// A flight down a swirling wormhole toward a bright far mouth.
// Through the mouth: another sky, with a ringed planet.
vec3 chWormhole(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  p += vec2(0.03 * sin(t * 0.4), 0.02 * cos(t * 0.3)) * smoothstep(0.6, 0.0, length(p));
  float r = length(p) + 1e-3;
  float z = 0.25 / r + t * 0.8;
  float an = atan(p.y, p.x) + z * 0.4;
  // The walls: streaky plasma that twists as it rushes past.
  float w = fbm(vec2(cos(an), sin(an)) * 1.5 + vec2(z * 0.8, 0.0));
  vec3 col = mix(vec3(0.25, 0.05, 0.5), vec3(0.1, 0.65, 1.0), smoothstep(0.35, 0.7, w));
  col += vec3(0.9, 0.8, 1.0) * pow(smoothstep(0.55, 0.85, w), 2.0) * 0.6;
  col *= 0.6 + 0.6 * smoothstep(0.85, 1.0, fract(z));
  col *= smoothstep(0.85, 0.15, r) * 0.9 + 0.1;
  col += vec3(0.6, 0.8, 1.0) * exp(-r * 9.0) * 0.6;
  // The far mouth: a pink sky and a ringed planet, edged in white light.
  float R = 0.09 + 0.006 * sin(t * 2.0);
  vec2 m = p / R;
  vec3 sky = mix(vec3(1.0, 0.55, 0.35), vec3(0.55, 0.2, 0.45), m.y * 0.5 + 0.5);
  vec2 pq = m - vec2(0.25, -0.15);
  sky = mix(sky, vec3(0.95, 0.8, 0.55) * (0.5 + 0.6 * smoothstep(0.3, -0.3, pq.x + pq.y)), fill(length(pq) - 0.4, 0.04));
  sky = mix(sky, vec3(1.0, 0.92, 0.75), fill(abs(length(rot(0.35) * pq / vec2(1.0, 0.25)) - 0.62) - 0.06, 0.04) * max(step(0.4, length(pq)), step((rot(0.35) * pq).y, 0.0)));
  col = mix(col, sky, fill(r - R, PX));
  return col + vec3(0.85, 0.95, 1.0) * smoothstep(0.012, 0.0, abs(r - R)) * 0.9;
}
vec3 channel(int ch, vec2 uv, float t, float s, vec2 look) {
  if (ch == 100) return chHotTub(uv, t);
  if (ch == 101) return chCallNow(uv, t);
  if (ch == 102) return chWaterbed(uv, t);
  if (ch == 103) return chStrawberry(uv, t);
  if (ch == 104) return chMotel(uv, t);
  if (ch == 105) return chHourglass(uv, t);
  if (ch == 106) return chStatue(uv, t);
  if (ch == 107) return chLipstick(uv, t);
  if (ch == 108) return chSnowFace(uv, t);
  if (ch == 109) return chDoll(uv, t);
  if (ch == 110) return chRocking(uv, t);
  if (ch == 111) return chGrave(uv, t);
  if (ch == 112) return chThreeAM(uv, t);
  if (ch == 113) return chWildfire(uv, t);
  if (ch == 114) return chOil(uv, t);
  if (ch == 115) return chIce(uv, t);
  if (ch == 116) return chInflation(uv, t);
  if (ch == 117) return chElection(uv, t);
  if (ch == 118) return chGridlock(uv, t);
  if (ch == 119) return chBlackHole(uv, t);
  if (ch == 120) return chAsteroids(uv, t);
  if (ch == 121) return chAlienNews(uv, t);
  if (ch == 122) return chStation(uv, t);
  if (ch == 123) return chRover(uv, t);
  if (ch == 124) return chWormhole(uv, t);
  return chSnow(uv, t);
}
`,
`const vec2 ASP = vec2(4.0 / 3.0, 1.0);
const float PX = 1.0 / 120.0;
// Static: grain at tile pixels, a rolling bright band, a tearing sync line.
vec3 chSnow(vec2 uv, float t) {
  float f = mod(floor(t * 30.0), 97.0);
  // The sync tears: one line band slips sideways for a moment.
  float tear = step(0.92, h21(vec2(floor(t * 2.0), 5.0))) * smoothstep(0.06, 0.0, abs(uv.y - h21(vec2(floor(t * 2.0), 6.0))));
  vec2 px = floor((uv + vec2(tear * 0.08, 0.0)) * vec2(160.0, 120.0));
  float n = h21(px + f * vec2(17.0, 23.0));
  float l = h21(vec2(px.y, f));
  n = mix(n, l, 0.22);
  // A soft bright band rolls up the screen.
  float roll = 0.8 + 0.2 * sin((uv.y + t * 0.4) * 6.283) + 0.15 * smoothstep(0.1, 0.0, abs(fract(uv.y - t * 0.15) - 0.5));
  // A faint colour fringe, as on an old set.
  float c = h21(px + f * vec2(29.0, 7.0));
  vec3 col = vec3(n) + (vec3(c, 0.5, 1.0 - c) - 0.5) * 0.08;
  // The tube is darker at its edges.
  vec2 e = uv - 0.5;
  return col * roll * (1.0 - 0.6 * dot(e, e));
}
float sdHeart(vec2 p) {
  p.x = abs(p.x);
  if (p.y + p.x > 1.0) return sqrt(dot(p - vec2(0.25, 0.75), p - vec2(0.25, 0.75))) - sqrt(2.0) / 4.0;
  vec2 a = p - vec2(0.0, 1.0), b = p - 0.5 * max(p.x + p.y, 0.0);
  return sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y);
}
// A seven-segment digit in a box one wide and two tall.
float seg7(vec2 p, int d) {
  int m = d == 0 ? 63 : d == 1 ? 6 : d == 2 ? 91 : d == 3 ? 79 : d == 4 ? 102 : d == 5 ? 109 : d == 6 ? 125 : d == 7 ? 7 : d == 8 ? 127 : 111;
  float c = 0.0;
  if ((m & 1) != 0) c = max(c, fill(sdBox(p - vec2(0.5, 1.9), vec2(0.36, 0.08), 0.04), 0.03));
  if ((m & 2) != 0) c = max(c, fill(sdBox(p - vec2(0.9, 1.45), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 4) != 0) c = max(c, fill(sdBox(p - vec2(0.9, 0.55), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 8) != 0) c = max(c, fill(sdBox(p - vec2(0.5, 0.1), vec2(0.36, 0.08), 0.04), 0.03));
  if ((m & 16) != 0) c = max(c, fill(sdBox(p - vec2(0.1, 0.55), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 32) != 0) c = max(c, fill(sdBox(p - vec2(0.1, 1.45), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 64) != 0) c = max(c, fill(sdBox(p - vec2(0.5, 1.0), vec2(0.36, 0.08), 0.04), 0.03));
  return c;
}
float stars2(vec2 uv, float k) { return step(k, h21(floor(uv * vec2(160.0, 120.0)))); }
// Film grain for the old-footage channels.
float grain(vec2 uv, float t, float k) { return 1.0 - k + 2.0 * k * h21(floor(uv * vec2(160.0, 120.0)) + floor(t * 20.0)); }
// A storm over a dark plain: a forked bolt strikes now and then.
// The clouds light from inside; rain hangs in curtains; a pond mirrors the strike.
vec3 chLightning(vec2 uv, float t) {
  vec2 a = uv * ASP;
  float k = floor(t * 0.7);
  float ft = fract(t * 0.7) / 0.7;
  float env = step(0.35, h21(vec2(k, 1.0))) * exp(-ft * 7.0);
  float bx = (0.2 + 0.6 * h21(vec2(k, 2.0))) * ASP.x;
  vec3 col = mix(vec3(0.05, 0.06, 0.1), vec3(0.12, 0.13, 0.2), uv.y) + vec3(0.2, 0.2, 0.3) * env * 0.6;
  // Heavy clouds, lit from inside near the bolt.
  float cl = smoothstep(0.35, 0.65, fbm(vec2(a.x * 2.5 + t * 0.03, a.y * 3.0)) + (uv.y - 0.55) * 0.8);
  col = mix(col, vec3(0.07, 0.07, 0.1) + vec3(0.55, 0.55, 0.75) * env * (0.3 + 0.7 * exp(-abs(a.x - bx) * 3.0)), cl);
  // The bolt: a jagged main channel and two side forks.
  float d = 1e9;
  vec2 prev = vec2(bx, 0.78), fork1 = prev, fork2 = prev;
  for (int i = 1; i <= 9; i++) {
    vec2 q = vec2(prev.x + (h21(vec2(k, float(i))) - 0.5) * 0.11, 0.78 - float(i) * 0.06);
    d = min(d, sdSeg(a, prev, q));
    if (i == 3) fork1 = q;
    if (i == 5) fork2 = q;
    prev = q;
  }
  float d2 = 1e9;
  vec2 b1 = fork1, b2 = fork2;
  for (int i = 1; i <= 4; i++) {
    vec2 n1 = b1 + vec2(0.04 + (h21(vec2(k, float(i) + 20.0)) - 0.5) * 0.05, -0.035);
    vec2 n2 = b2 + vec2(-0.045 + (h21(vec2(k, float(i) + 30.0)) - 0.5) * 0.05, -0.03);
    d2 = min(d2, min(sdSeg(a, b1, n1), sdSeg(a, b2, n2)));
    b1 = n1;
    b2 = n2;
  }
  col += vec3(0.85, 0.85, 1.0) * env * (fill(d - 0.006, PX) + fill(d2 - 0.003, PX) * 0.7 + 0.5 * exp(-min(d, d2 + 0.02) * 25.0));
  // Rain hangs below the clouds in grey curtains.
  float rn = smoothstep(0.55, 0.8, fbm(vec2(a.x * 6.0 + a.y * 1.5, a.y * 0.8 + t * 2.5)));
  col = mix(col, vec3(0.3, 0.32, 0.4) + vec3(0.4) * env, rn * 0.3 * smoothstep(0.75, 0.3, uv.y));
  // The plain, a lone tree on a rise, and a pond.
  float gy = 0.24 + 0.02 * sin(a.x * 5.0) + 0.05 * exp(-pow((a.x - 1.05) / 0.12, 2.0));
  vec3 gc = vec3(0.03, 0.04, 0.035) + vec3(0.1, 0.1, 0.14) * env;
  col = mix(col, gc, step(a.y, gy));
  float tree = min(sdSeg(a, vec2(1.05, 0.27), vec2(1.05, 0.36)) - 0.01, length((a - vec2(1.05, 0.4)) / vec2(1.3, 1.0)) - 0.055 - 0.015 * (fbm(a * 20.0) - 0.5));
  col = mix(col, vec3(0.01, 0.015, 0.015), fill(tree, PX));
  vec2 pd = (a - vec2(0.55, 0.11)) / vec2(0.32, 0.05);
  vec3 pc = vec3(0.07, 0.08, 0.13) + vec3(0.25, 0.25, 0.35) * env + vec3(0.9, 0.9, 1.0) * env * exp(-abs(a.x - prev.x) * 30.0) * 0.8;
  return mix(col, pc, fill(length(pd) - 1.0, 0.05));
}
// Fish weave through a coral reef under rippling light.
// A clownfish darts round its anemone; a school of tangs swims by.
vec3 chReef(vec2 uv, float t) {
  vec2 a = uv * ASP;
  vec3 col = mix(vec3(0.02, 0.2, 0.38), vec3(0.15, 0.55, 0.72), uv.y);
  float ray = 0.5 + 0.5 * sin((a.x - a.y * 0.4) * 9.0 + sin(t * 0.3) * 1.5);
  col += vec3(0.2, 0.35, 0.35) * pow(ray, 6.0) * uv.y * 0.5;
  col = mix(col, vec3(0.06, 0.3, 0.45), step(uv.y, 0.34 + 0.12 * fbm(vec2(a.x * 2.5, 2.0))));
  // Sand, lit by moving caustics.
  float sand = 0.12 + 0.02 * sin(a.x * 6.0);
  vec2 cq = a * vec2(10.0, 14.0);
  float caus = pow(abs(sin(cq.x + sin(cq.y * 0.8 + t)) * sin(cq.y + sin(cq.x * 0.7 - t * 0.8))), 0.5);
  col = mix(col, vec3(0.75, 0.66, 0.48) * (0.75 + 0.35 * caus), step(uv.y, sand));
  // A brain coral dome with deep grooves.
  vec2 bq = (a - vec2(0.25, 0.12)) / vec2(0.17, 0.12);
  float bg = 0.5 + 0.5 * sin(fbm(bq * 2.5) * 22.0);
  col = mix(col, mix(vec3(0.45, 0.38, 0.2), vec3(0.85, 0.75, 0.45), bg) * (0.55 + 0.5 * smoothstep(-0.2, 0.9, bq.y - bq.x * 0.3)), fill(length(bq) - 1.0, 0.04) * step(0.0, bq.y));
  // Staghorn coral: forked orange branches that sway.
  float sw = 0.04 * sin(t * 0.8);
  float st = 1e9;
  for (int i = 0; i < 3; i++) {
    float fi = float(i) - 1.0;
    vec2 b0 = vec2(0.6, 0.11), b1 = b0 + vec2(fi * 0.07 + sw, 0.12), b2 = b1 + vec2(fi * 0.05 - 0.03 + sw, 0.08), b3 = b1 + vec2(fi * 0.05 + 0.04 + sw, 0.07);
    st = min(st, min(sdSeg(a, b0, b1), min(sdSeg(a, b1, b2), sdSeg(a, b1, b3))));
  }
  col = mix(col, mix(vec3(0.85, 0.35, 0.2), vec3(1.0, 0.7, 0.5), smoothstep(0.15, 0.3, a.y)), fill(st - 0.018, PX));
  // A purple fan coral: ribs and a fine lattice.
  vec2 fq = rot(0.06 * sin(t * 0.6)) * (a - vec2(1.15, 0.12));
  float fa = atan(fq.x, fq.y), fr = length(fq);
  float fan = step(fr, 0.24 - 0.05 * abs(fa)) * step(abs(fa), 0.8);
  col = mix(col, mix(vec3(0.5, 0.15, 0.55), vec3(0.75, 0.3, 0.75), 0.3 + 0.7 * step(0.5, fract(fa * 10.0)) * step(0.5, fract(fr * 30.0))), fan);
  // The anemone: pink fingers that wave in the swell.
  float an = 1e9;
  for (int i = 0; i < 9; i++) {
    float fi = float(i) - 4.0;
    vec2 prev = vec2(0.92 + fi * 0.012, 0.1);
    for (int j = 1; j <= 3; j++) {
      float u = float(j) / 3.0;
      vec2 nx = prev + vec2(fi * 0.012 + 0.02 * sin(t * 1.5 + fi * 0.5 + u * 2.0), 0.035);
      an = min(an, sdSeg(a, prev, nx));
      prev = nx;
    }
  }
  col = mix(col, mix(vec3(0.75, 0.3, 0.6), vec3(1.0, 0.75, 0.85), smoothstep(0.12, 0.2, a.y)), fill(an - 0.012, PX));
  // The clownfish: orange, two white bands, a forked tail.
  float vx = cos(t * 0.9);
  vec2 cf = a - vec2(0.92 + 0.09 * sin(t * 0.9), 0.3 + 0.03 * sin(t * 1.7));
  cf.x *= sign(vx + 1e-4);
  float cb = length(cf / vec2(1.8, 1.0)) - 0.025;
  float ct = max(abs(cf.y) - (-cf.x - 0.035) * 0.8, max(cf.x + 0.035, -cf.x - 0.065));
  col = mix(col, vec3(1.0, 0.45, 0.05), fill(min(cb, ct), PX));
  col = mix(col, vec3(1.0), fill(cb, PX) * max(step(abs(cf.x - 0.015), 0.009), step(abs(cf.x + 0.02), 0.008)));
  col = mix(col, vec3(0.05), fill(length(cf - vec2(0.03, 0.006)) - 0.005, PX));
  // A school of blue tangs crosses together, each fish wagging.
  float sx = fract(-t * 0.05 + 0.3) * 1.9 - 0.3;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    vec2 fp = vec2(sx + mod(fi, 3.0) * 0.1 + 0.05 * floor(fi / 3.0), 0.55 + floor(fi / 3.0) * 0.08 + 0.02 * sin(t * 1.2 + fi));
    vec2 q = a - fp;
    q.y += 0.006 * sin(q.x * 60.0 + t * 10.0) * smoothstep(-0.02, 0.04, q.x);
    float fb = length(q / vec2(1.9, 1.0)) - 0.022;
    float fl = max(abs(q.y) - (q.x - 0.035) * 0.8, max(-q.x + 0.035, q.x - 0.06));
    col = mix(col, vec3(0.15, 0.3, 0.85) * (0.7 + 0.4 * smoothstep(-0.02, 0.02, q.y)), fill(fb, PX));
    col = mix(col, vec3(1.0, 0.85, 0.15), fill(fl, PX));
    col = mix(col, vec3(0.02), fill(length(q - vec2(-0.025, 0.006)) - 0.005, PX));
  }
  return col;
}
// Penguins waddle across the ice and belly-slide down to the sea.
// Bergs float behind; a splash rings out where each one dives.
vec3 chPenguins(vec2 uv, float t) {
  vec2 a = uv * ASP;
  vec3 col = mix(vec3(0.85, 0.9, 0.98), vec3(0.45, 0.65, 0.9), uv.y);
  // The sea and far bergs.
  float hz = 0.42;
  col = mix(col, vec3(0.15, 0.35, 0.55), step(uv.y, hz));
  for (int i = 0; i < 2; i++) {
    vec2 bq = a - vec2(i == 0 ? 0.25 : 0.9, hz);
    float bh = i == 0 ? 0.1 : 0.07;
    col = mix(col, mix(vec3(0.95, 0.97, 1.0), vec3(0.65, 0.78, 0.92), step(0.0, bq.x)), step(bq.y, bh - abs(bq.x) * 0.9) * step(0.0, bq.y));
  }
  // The ice shelf, flat on the left, sloping down to the water on the right.
  float gy = uv.x < 0.68 ? 0.34 : 0.34 - (uv.x - 0.68) * 0.75;
  gy = max(gy, 0.12);
  vec3 ice = mix(vec3(0.72, 0.82, 0.95), vec3(0.97, 0.98, 1.0), smoothstep(gy - 0.2, gy, uv.y));
  col = mix(col, ice, step(uv.y, gy) * step(uv.x, 0.98));
  if (uv.y < 0.12 || (uv.x > 0.98 && uv.y < hz)) col = mix(vec3(0.08, 0.25, 0.42), vec3(0.15, 0.35, 0.55), uv.y / hz);
  // Four penguins: waddle along the flat, then slide down the slope.
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float ph = fract(t * 0.045 + fi * 0.25);
    float x = ph < 0.7 ? mix(-0.1, 0.68, ph / 0.7) : mix(0.68, 1.02, (ph - 0.7) / 0.3);
    float slide = smoothstep(0.69, 0.73, ph);
    float gx = x < 0.68 ? 0.34 : max(0.34 - (x - 0.68) * 0.75, 0.12);
    float sink = smoothstep(0.93, 1.0, ph);
    vec2 base = vec2(x * ASP.x, gx - sink * 0.08);
    float tilt = 0.14 * sin(t * 7.0 + fi * 2.0) * (1.0 - slide) - slide * 1.25;
    vec2 p = rot(-tilt) * (a - base - vec2(0.0, 0.015 * slide));
    // The diver's splash ring.
    col = mix(col, vec3(0.95, 0.98, 1.0), smoothstep(0.02, 0.0, abs(length((a - vec2(1.3, 0.12)) / vec2(1.0, 0.3)) - (ph - 0.95) * 2.0)) * step(0.95, ph));
    if (a.y < 0.12 && ph > 0.93) continue;
    float body = length((p - vec2(0.0, 0.075)) / vec2(0.045, 0.075)) - 1.0;
    float head = length(p - vec2(0.006, 0.15)) - 0.03;
    float flip = length(rot(0.35 + 0.25 * sin(t * 7.0 + fi) * (1.0 - slide)) * (p - vec2(-0.03, 0.08)) / vec2(0.012, 0.045)) - 1.0;
    col = mix(col, vec3(0.06, 0.07, 0.1), fill(min(min(body * 0.045, head), flip * 0.012), PX));
    col = mix(col, vec3(0.97, 0.96, 0.93) * (0.7 + 0.3 * smoothstep(-0.02, 0.03, p.x)), fill(length((p - vec2(0.012, 0.065)) / vec2(0.03, 0.06)) - 1.0, 0.05));
    col = mix(col, vec3(1.0, 0.75, 0.15), fill(length((p - vec2(0.016, 0.125)) / vec2(0.018, 0.012)) - 1.0, 0.1));
    col = mix(col, vec3(0.95, 0.45, 0.1), fill(sdBox(p - vec2(0.042, 0.148), vec2(0.018, 0.007), 0.003), PX));
    col = mix(col, vec3(0.95, 0.5, 0.15), fill(sdBox(p - vec2(0.008, 0.002), vec2(0.022, 0.006), 0.004), PX) * (1.0 - slide));
  }
  return col;
}
// One bee seen from above, nose along +x, with coverage in alpha.
vec4 beeShape(vec2 q, float t) {
  vec4 o = vec4(0.0);
  float ab = length((q - vec2(-0.026, 0.0)) / vec2(1.5, 1.0)) - 0.02;
  vec3 band = mix(vec3(0.1, 0.06, 0.02), vec3(0.95, 0.7, 0.1), step(0.5, fract(q.x * 28.0 + 0.3)));
  o = mix(o, vec4(band * (0.6 + 0.6 * smoothstep(-0.02, 0.02, q.y)), 1.0), fill(ab, 0.004));
  o = mix(o, vec4(vec3(0.4, 0.26, 0.1) * (0.7 + 0.5 * smoothstep(-0.015, 0.015, q.y)), 1.0), fill(length(q - vec2(0.012, 0.0)) - 0.016, 0.004));
  o = mix(o, vec4(0.08, 0.05, 0.03, 1.0), fill(length(q - vec2(0.034, 0.0)) - 0.011, 0.004));
  float fl = 0.5 + 0.5 * sin(t * 60.0);
  for (int s = 0; s < 2; s++) {
    float sy = s == 0 ? 1.0 : -1.0;
    vec2 w = rot(sy * (0.5 + 0.3 * fl)) * (q - vec2(0.008, sy * 0.012));
    o = mix(o, vec4(0.9, 0.95, 1.0, 1.0), fill(length((w - vec2(-0.01, sy * 0.018)) / vec2(1.6, 0.8)) - 0.017, 0.004) * 0.55);
  }
  return o;
}
// Bees work a sunlit comb; one waggles out a figure of eight.
// Cells hold glossy honey, wax caps or dark hollows.
vec3 chBees(vec2 uv, float t) {
  vec2 a = uv * ASP;
  vec2 p = a * 7.0, r = vec2(1.0, 1.732), hh = r * 0.5;
  vec2 ca = mod(p, r) - hh, cb = mod(p - hh, r) - hh, gv = dot(ca, ca) < dot(cb, cb) ? ca : cb, id = p - gv;
  float hex = max(abs(gv.x) * 0.866 + abs(gv.y) * 0.5, abs(gv.y));
  float kind = h21(floor(id * 3.0));
  vec3 col = mix(vec3(0.2, 0.1, 0.03), vec3(0.5, 0.3, 0.1), smoothstep(0.1, 0.45, hex));
  if (kind < 0.6) {
    col = mix(vec3(0.55, 0.25, 0.02), vec3(1.0, 0.65, 0.1), smoothstep(0.45, 0.0, hex));
    col += vec3(1.0, 0.95, 0.8) * smoothstep(0.12, 0.0, length(gv - vec2(-0.12, 0.12))) * 0.8;
  } else if (kind < 0.82) {
    col = vec3(0.95, 0.82, 0.5) * (0.7 + 0.4 * smoothstep(0.3, -0.3, gv.x - gv.y));
  }
  col = mix(col, vec3(0.85, 0.6, 0.22) * (0.8 + 0.3 * smoothstep(0.0, 0.5, gv.y - gv.x)), smoothstep(0.4, 0.46, hex));
  col *= 0.7 + 0.4 * smoothstep(1.3, 0.0, length(a - vec2(0.35, 0.85)));
  // Four foragers wander; the dancer runs her eight in the middle.
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    vec2 pos, vel;
    if (i == 0) {
      float s = t * 0.8;
      float run = exp(-pow(sin(s) / 0.35, 2.0));
      pos = vec2(0.67 + 0.16 * sin(s), 0.5 + 0.07 * sin(2.0 * s));
      vel = vec2(0.16 * cos(s), 0.14 * cos(2.0 * s));
      pos += normalize(vec2(-vel.y, vel.x)) * 0.008 * sin(t * 40.0) * run;
    } else {
      float w1 = 0.13 + 0.03 * fi, w2 = 0.17 + 0.02 * fi;
      pos = vec2(0.67 + 0.5 * sin(t * w1 + fi * 2.0), 0.5 + 0.35 * sin(t * w2 + fi));
      vel = vec2(0.5 * w1 * cos(t * w1 + fi * 2.0), 0.35 * w2 * cos(t * w2 + fi));
    }
    col *= 1.0 - 0.3 * exp(-pow(length((a - pos - vec2(0.016, -0.024)) / vec2(0.08, 0.045)), 2.0));
    vec2 q = rot(-atan(vel.y, vel.x)) * (a - pos) / 1.8;
    vec4 b = beeShape(q, t + fi);
    col = mix(col, b.rgb, b.a);
  }
  return col;
}
// Mushrooms push up through the moss in a day-and-night time-lapse.
// At night the small cluster glows; at dawn the caps sag and sink.
vec3 chMushrooms(vec2 uv, float t) {
  vec2 a = uv * ASP;
  float g = fract(t / 12.0 + 0.35);
  float night = smoothstep(0.2, 0.45, g) * (1.0 - smoothstep(0.75, 0.95, g));
  float grow = smoothstep(0.02, 0.55, g) * (1.0 - smoothstep(0.82, 0.98, g));
  vec3 col = mix(mix(vec3(0.35, 0.42, 0.25), vec3(0.62, 0.72, 0.48), uv.y), mix(vec3(0.02, 0.04, 0.06), vec3(0.05, 0.08, 0.14), uv.y), night);
  for (int i = 0; i < 3; i++) {
    float x = i == 0 ? 0.12 : i == 1 ? 0.7 : 1.22;
    float w = i == 1 ? 0.05 : 0.08;
    col = mix(col, mix(vec3(0.22, 0.2, 0.14), vec3(0.03, 0.04, 0.06), night), smoothstep(w, w * 0.6, abs(a.x - x)) * 0.8);
  }
  // The moss, with a few fallen leaves.
  float fl = 0.22 + 0.02 * sin(a.x * 7.0);
  vec3 gl = vec3(0.4, 1.0, 0.7);
  float glow = exp(-length((a - vec2(1.1, 0.27)) / vec2(1.0, 0.7)) * 5.0) * night * grow;
  if (uv.y < fl) {
    col = mix(vec3(0.15, 0.3, 0.08), vec3(0.35, 0.5, 0.15), fbm(a * vec2(14.0, 20.0))) * mix(1.0, 0.2, night);
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      vec2 lq = rot(fi * 1.7) * (a - vec2(0.2 + fi * 0.33, 0.06 + 0.1 * h21(vec2(fi, 4.0))));
      col = mix(col, vec3(0.8, 0.4, 0.1) * mix(1.0, 0.25, night), fill(length(lq / vec2(1.0, 0.45)) - 0.03, PX));
    }
  }
  col += gl * glow * 0.35;
  // Five mushrooms: red spotted, brown, a tall bell, and a glowing cluster.
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float gi = clamp(grow * 1.4 - fi * 0.08, 0.0, 1.0);
    gi = gi * gi * (3.0 - 2.0 * gi);
    if (gi < 0.01) continue;
    float x = 0.14 + fi * 0.24;
    float hgt = (0.14 + 0.1 * h21(vec2(fi, 1.0))) * gi * (i == 3 ? 1.4 : i == 4 ? 0.5 : 1.0);
    float cw = (0.065 + 0.035 * h21(vec2(fi, 3.0))) * gi * (i == 4 ? 0.55 : 1.0);
    for (int k = 0; k < 3; k++) {
      if (i != 4 && k > 0) break;
      float fk = float(k) - 1.0;
      vec2 p = a - vec2(x + (i == 4 ? fk * 0.05 : 0.0), fl - 0.01);
      float hk = hgt * (i == 4 ? 1.0 - 0.3 * abs(fk) : 1.0);
      float sw = (i == 2 ? 0.022 : 0.013) * (0.4 + 0.6 * gi);
      vec3 sc = vec3(0.92, 0.88, 0.8) * (0.55 + 0.5 * smoothstep(sw, -sw, p.x)) * mix(1.0, 0.3, night);
      col = mix(col, sc, fill(sdBox(p - vec2(0.0, hk * 0.5), vec2(sw, hk * 0.5), sw * 0.5), PX));
      vec2 cq = p - vec2(0.0, hk);
      float cap = i == 3 ? length(cq / vec2(0.6, 1.3)) - cw : max(length(cq / vec2(1.0, 0.7)) - cw, -cq.y - 0.01);
      vec3 cc = i == 0 ? vec3(0.85, 0.12, 0.08) : i == 1 ? vec3(0.55, 0.32, 0.15) : i == 2 ? vec3(0.6, 0.38, 0.2) : i == 3 ? vec3(0.95, 0.93, 0.88) : vec3(0.6, 1.0, 0.8);
      cc *= (0.55 + 0.55 * smoothstep(cw, -cw, cq.x - cq.y * 0.5)) * mix(1.0, 0.3, night);
      if (i == 4) cc += gl * night * 0.9;
      cc *= 1.0 - 0.4 * smoothstep(0.82, 0.95, g);
      col = mix(col, cc, fill(cap, PX));
      if (i != 3) col = mix(col, vec3(0.3, 0.2, 0.15) * mix(1.0, 0.3, night), fill(cap, PX) * step(cq.y, 0.012) * step(abs(cq.x), cw * 0.95));
      if (i == 0) {
        float sp = min(min(length(cq - vec2(-0.4, 0.35) * cw), length(cq - vec2(0.4, 0.35) * cw)), min(length(cq - vec2(0.0, 0.58) * cw), min(length(cq - vec2(-0.75, 0.12) * cw), length(cq - vec2(0.75, 0.12) * cw))));
        col = mix(col, vec3(1.0) * mix(1.0, 0.35, night), fill(sp - 0.14 * cw, PX) * fill(cap, PX));
      }
    }
  }
  return col;
}
// A murmuration over the marsh at dusk: one dark cloud of birds.
// It folds and splits; waves of density run through it.
vec3 chStarlings(vec2 uv, float t) {
  vec2 a = uv * ASP;
  vec3 col = mix(vec3(1.0, 0.68, 0.42), vec3(0.42, 0.38, 0.62), smoothstep(0.1, 1.0, uv.y));
  col += vec3(0.5, 0.3, 0.1) * exp(-length((a - vec2(0.3, 0.18)) * vec2(1.0, 2.5)) * 3.0);
  col = mix(col, vec3(0.9, 0.55, 0.55), smoothstep(0.55, 0.8, fbm(vec2(a.x * 2.0 + t * 0.01, a.y * 9.0))) * 0.35 * smoothstep(0.4, 0.8, uv.y));
  // The flock: four moving lobes, merged, with density waves.
  float dn = 0.0;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    vec2 c = vec2(0.67 + 0.25 * sin(t * 0.21 + fi * 1.7) + 0.1 * sin(t * 0.37 + fi), 0.6 + 0.12 * sin(t * 0.29 + fi * 2.3));
    vec2 q = rot(t * 0.15 + fi * 0.8) * (a - c) / vec2(0.2 + 0.08 * sin(t * 0.3 + fi), 0.06 + 0.03 * sin(t * 0.4 + fi * 2.0));
    dn += exp(-dot(q, q));
  }
  dn *= 0.75 + 0.35 * sin(dot(a, vec2(0.8, 0.6)) * 25.0 - t * 3.0);
  vec3 dark = vec3(0.07, 0.05, 0.08);
  col = mix(col, dark, smoothstep(0.35, 1.0, dn) * 0.92);
  col = mix(col, dark, step(0.9, h21(floor(a * 60.0) + floor(t * 8.0))) * smoothstep(0.15, 0.35, dn) * (1.0 - smoothstep(0.35, 0.8, dn)) * 0.6);
  // A far spire, then the reeds and a channel of water.
  col = mix(col, vec3(0.2, 0.15, 0.2), step(abs(a.x - 1.15), 0.02) * step(uv.y, 0.27) + step(abs(a.x - 1.15), (0.36 - uv.y) * 0.15) * step(0.27, uv.y) * step(uv.y, 0.36));
  float rh = 0.12 + 0.05 * pow(abs(sin(a.x * 40.0 + sin(a.x * 7.0) * 3.0)), 3.0) + 0.02 * sin(a.x * 6.0);
  col = mix(col, vec3(0.12, 0.08, 0.1), step(uv.y, rh));
  if (uv.y < 0.07 && abs(a.x - 0.5) < 0.35) col = mix(vec3(0.9, 0.6, 0.45), vec3(0.5, 0.4, 0.55), uv.y / 0.07) * 0.8;
  return col;
}
// Rotation helpers for the dice.
mat3 dRotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 dRotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 dRotZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }
// Two red dice tumble onto the felt, bounce, and settle on a number.
// They hold, then lift away for the next throw.
vec3 chDice(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  vec3 ro = vec3(0.0, 3.2, -3.6);
  vec3 fw = normalize(vec3(0.0, 0.0, 0.3) - ro);
  vec3 rt = normalize(cross(vec3(0.0, 1.0, 0.0), fw));
  vec3 rd = normalize(fw * 1.6 + p.x * rt + p.y * cross(fw, rt));
  // The table: green felt, a printed arc, a padded rail.
  vec3 hp = ro + rd * (-ro.y / rd.y);
  vec3 col = mix(vec3(0.03, 0.25, 0.12), vec3(0.06, 0.42, 0.2), fbm(hp.xz * 3.0) * 0.5 + 0.5 * smoothstep(5.0, 1.0, length(hp.xz)));
  col = mix(col, vec3(0.85, 0.9, 0.8), smoothstep(0.05, 0.03, abs(length(hp.xz - vec2(0.0, 3.6)) - 2.4)));
  col = mix(col, vec3(0.3, 0.12, 0.06) * (0.6 + 0.4 * smoothstep(2.3, 2.6, hp.z)), step(2.3, hp.z));
  col = mix(col, vec3(0.05, 0.03, 0.03), step(2.9, hp.z));
  if (rd.y > -0.05) col = vec3(0.05, 0.03, 0.03);
  float f = fract(t / 4.5), kk = floor(t / 4.5);
  float ease = 1.0 - pow(1.0 - clamp(f / 0.45, 0.0, 1.0), 3.0);
  float tBest = 1e9;
  vec3 dcol = vec3(0.0);
  vec3 L = normalize(vec3(-0.5, 1.0, -0.4));
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    float h = 0.35;
    float xf = -0.5 + fi * 1.0, zf = 0.2 + 0.4 * fi;
    float ff = clamp(f / 0.45, 0.0, 1.0);
    float y = h + abs(sin(ff * PI * 2.5)) * (1.0 - ff) * 0.9 + pow(max(f - 0.85, 0.0) / 0.15, 2.0) * 4.0;
    vec3 c = vec3(mix(-3.5, xf, ease), y, mix(zf - 0.6, zf, ease));
    int n = int(floor(h21(vec2(kk, fi)) * 6.0));
    mat3 base = n == 0 ? mat3(1.0) : n == 1 ? dRotX(PI) : n == 2 ? dRotZ(PI * 0.5) : n == 3 ? dRotZ(-PI * 0.5) : n == 4 ? dRotX(-PI * 0.5) : dRotX(PI * 0.5);
    mat3 R = dRotY((h21(vec2(kk, fi + 5.0)) - 0.5) * 0.8) * base * dRotX((1.0 - ease) * (9.0 + fi * 3.0)) * dRotZ((1.0 - ease) * (6.0 - fi * 2.0));
    // A soft shadow under the die, fainter as it rises.
    float sh = exp(-dot(hp.xz - c.xz - vec2(0.12, 0.1), hp.xz - c.xz - vec2(0.12, 0.1)) / pow(0.35 + (y - h) * 0.4, 2.0));
    col *= 1.0 - 0.5 * sh / (1.0 + (y - h) * 2.0);
    vec3 lo = transpose(R) * (ro - c), ld = transpose(R) * rd;
    vec3 m = 1.0 / ld, nn = m * lo, kb = abs(m) * h;
    vec3 t1 = -nn - kb, t2 = -nn + kb;
    float tN = max(max(t1.x, t1.y), t1.z), tF = min(min(t2.x, t2.y), t2.z);
    if (tN < tF && tF > 0.0 && tN < tBest) {
      tBest = tN;
      vec3 nl = -sign(ld) * step(t1.yzx, t1.xyz) * step(t1.zxy, t1.xyz);
      vec3 P = lo + ld * tN;
      vec2 fu = abs(nl.x) > 0.5 ? P.yz / h : abs(nl.y) > 0.5 ? P.xz / h : P.xy / h;
      int v = nl.y > 0.5 ? 1 : nl.y < -0.5 ? 6 : nl.x > 0.5 ? 2 : nl.x < -0.5 ? 5 : nl.z > 0.5 ? 3 : 4;
      vec2 g = fu / 0.5;
      float pip = 0.0;
      if (v == 1 || v == 3 || v == 5) pip = max(pip, step(length(g), 0.36));
      if (v >= 2) pip = max(pip, step(min(length(g - vec2(1.0, 1.0)), length(g + vec2(1.0, 1.0))), 0.36));
      if (v >= 4) pip = max(pip, step(min(length(g - vec2(1.0, -1.0)), length(g + vec2(1.0, -1.0))), 0.36));
      if (v == 6) pip = max(pip, step(min(length(g - vec2(1.0, 0.0)), length(g + vec2(1.0, 0.0))), 0.36));
      vec3 nw = R * nl;
      float dif = max(dot(nw, L), 0.0), spe = pow(max(dot(reflect(rd, nw), L), 0.0), 24.0);
      vec3 base3 = mix(vec3(0.8, 0.05, 0.08), vec3(0.97, 0.95, 0.9), pip);
      dcol = base3 * (0.3 + 0.8 * dif) * (1.0 - 0.35 * smoothstep(0.82, 1.0, max(abs(fu.x), abs(fu.y)))) + vec3(1.0) * spe * 0.5;
    }
  }
  return tBest < 1e8 ? dcol : col;
}
// Two sock puppets argue in a cardboard theatre.
// They take turns to shout; now and then they bump heads.
vec3 chPuppets(vec2 uv, float t) {
  vec2 a = uv * ASP;
  // The painted backdrop: sky, sun and hills.
  vec3 col = mix(vec3(0.55, 0.8, 0.95), vec3(0.35, 0.6, 0.9), uv.y);
  col = mix(col, vec3(1.0, 0.85, 0.3), fill(length(a - vec2(1.0, 0.78)) - 0.08, PX));
  col = mix(col, vec3(0.45, 0.75, 0.3), step(uv.y, 0.42 + 0.06 * sin(uv.x * 7.0)));
  col = mix(col, vec3(0.3, 0.6, 0.25), step(uv.y, 0.35 + 0.05 * sin(uv.x * 5.0 + 2.0)));
  // Red velvet curtains at both sides.
  float cx = min(a.x, 1.333 - a.x);
  float cw = 0.16 + 0.02 * sin(uv.y * 6.0);
  col = mix(col, vec3(0.6, 0.05, 0.08) * (0.6 + 0.5 * abs(sin(cx * 50.0))), step(cx, cw));
  col = mix(col, vec3(0.55, 0.05, 0.08) * (0.8 + 0.2 * sin(a.x * 40.0)), step(0.9, uv.y));
  // Two socks: knit stripes, button eyes and felt mouths.
  float T = mod(t, 8.0);
  float bonk = smoothstep(6.6, 7.0, T) * (1.0 - smoothstep(7.0, 7.6, T));
  float turn = step(0.5, fract(t * 0.4));
  for (int i = 0; i < 2; i++) {
    float sx = i == 0 ? -1.0 : 1.0;
    float talking = i == 0 ? turn : 1.0 - turn;
    float open = talking * abs(sin(t * 14.0)) * (1.0 - bonk);
    vec2 p = a - vec2(0.667 + sx * (0.25 - 0.08 * bonk), 0.12);
    p.x *= -sx;
    p = rot(-0.08 * talking * sin(t * 7.0) + 0.2 * bonk) * p;
    vec3 sock = i == 0 ? vec3(0.3, 0.5, 0.9) : vec3(0.9, 0.3, 0.4);
    vec3 band = i == 0 ? vec3(0.95, 0.9, 0.4) : vec3(0.95, 0.95, 0.9);
    float body = min(sdBox(p - vec2(0.0, 0.08), vec2(0.07, 0.16), 0.06), length((p - vec2(0.05, 0.3)) / vec2(1.45, 1.0)) - 0.075);
    float mouth = max(max(abs(p.y - 0.29) - (p.x - 0.04) * (0.1 + 0.6 * open), 0.04 - p.x), length((p - vec2(0.05, 0.3)) / vec2(1.45, 1.0)) - 0.08);
    vec3 kc = mix(sock, band, step(0.6, fract(p.y * 9.0))) * (0.75 + 0.15 * step(0.5, fract(p.x * 45.0))) * (0.65 + 0.45 * smoothstep(-0.07, 0.07, p.x));
    col = mix(col, kc, fill(body, PX));
    col = mix(col, vec3(0.35, 0.02, 0.06), fill(mouth, PX) * step(0.01, open));
    col = mix(col, vec3(1.0, 0.45, 0.55), fill(length((p - vec2(0.1, 0.285)) / vec2(1.6, 0.6)) - 0.02, PX) * fill(mouth, PX) * step(0.2, open));
    for (int e = 0; e < 2; e++) {
      vec2 ec = e == 0 ? vec2(0.02, 0.35) : vec2(0.075, 0.345);
      float er = e == 0 ? 0.024 : 0.019;
      col = mix(col, vec3(0.08, 0.06, 0.1), fill(length(p - ec) - er, PX));
      col = mix(col, vec3(0.5, 0.5, 0.6), fill(length(p - ec - vec2(-0.007, 0.007)) - er * 0.3, PX));
      col = mix(col, vec3(0.1, 0.05, 0.05), fill(sdBox(rot(e == 0 ? -0.35 : 0.35) * (p - ec - vec2(0.0, er + 0.016)), vec2(0.022, 0.006), 0.003), PX) * (1.0 - talking));
    }
  }
  col += vec3(1.0, 0.95, 0.6) * smoothstep(0.06, 0.0, length(a - vec2(0.667, 0.42)) - 0.02 * sin(atan(a.y - 0.42, a.x - 0.667) * 5.0)) * bonk;
  // The stage front: a painted board.
  col = mix(col, vec3(0.55, 0.35, 0.2) * (0.8 + 0.2 * step(0.5, fract(a.x * 6.0))), step(uv.y, 0.14));
  return mix(col, vec3(0.95, 0.8, 0.3), step(abs(uv.y - 0.13), 0.01));
}
// Thick paint runs down a white wall, glossy and slow.
// Each new colour runs down over the last one.
vec3 chPaint(vec2 uv, float t) {
  vec2 a = uv * ASP;
  vec3 col = vec3(0.93, 0.91, 0.86) * (0.92 + 0.08 * fbm(a * 12.0)) * (0.85 + 0.15 * uv.y);
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    float P = 9.0 + 3.0 * h21(vec2(fi, 7.0));
    float ph = t / P + h21(vec2(fi, 1.0));
    float k = floor(ph), f = fract(ph);
    float x = (0.07 + fi * 0.14) * ASP.x;
    float dx = a.x - x;
    float wv = sin(uv.y * 18.0 + fi * 2.0) * 0.006;
    // The last drip stays as a full stripe under the new one.
    float wp = 0.05 + 0.012 * sin(uv.y * 9.0 + fi + k) + wv;
    vec3 cp = hue(h21(vec2(k - 1.0, fi)));
    float sp = sqrt(max(1.0 - (dx / wp) * (dx / wp), 0.0));
    col = mix(col, cp * (0.55 + 0.5 * sp) + vec3(1.0) * exp(-(dx / wp + 0.4) * (dx / wp + 0.4) * 16.0) * 0.35, fill(abs(dx) - wp, PX));
    // The new drip: thick near the top, a heavy bead at its front.
    float yEnd = 1.0 - f * 1.2;
    float w = 0.05 + 0.012 * sin(uv.y * 9.0 + fi + k + 1.0) + wv + 0.012 * smoothstep(0.3, 1.0, uv.y);
    vec3 cn = hue(h21(vec2(k, fi)));
    float s2 = sqrt(max(1.0 - (dx / w) * (dx / w), 0.0));
    float bead = length((a - vec2(x, yEnd + 0.01)) / vec2(1.0, 1.25)) - w * 1.35;
    float run = max(abs(dx) - w, yEnd - uv.y);
    float dd = min(run, bead);
    float bs = sqrt(max(1.0 - dot(a - vec2(x, yEnd + 0.01), a - vec2(x, yEnd + 0.01)) / (w * w * 1.8225), 0.0));
    float sh = max(s2 * step(yEnd, uv.y), bs);
    col = mix(col, vec3(0.0), fill(dd - 0.01, 0.02) * 0.15);
    col = mix(col, cn * (0.5 + 0.55 * sh) + vec3(1.0) * pow(sh, 6.0) * 0.4 * smoothstep(0.0, -0.5, dx / w + 0.3), fill(dd, PX));
  }
  return col;
}
// A red balloon slips away, up past the roofs and into the clouds.
// Chimneys smoke; birds cross; the balloon shrinks into the sky.
vec3 chBalloon(vec2 uv, float t) {
  vec2 a = uv * ASP;
  vec3 col = mix(vec3(0.75, 0.85, 0.95), vec3(0.32, 0.55, 0.92), uv.y);
  col = mix(col, vec3(1.0), smoothstep(0.55, 0.8, fbm(vec2(a.x * 2.0 - t * 0.02, a.y * 4.0))) * 0.7 * smoothstep(0.3, 0.7, uv.y));
  // The far roofs, blue with distance.
  float far = 0.3 + 0.05 * step(0.5, fract(a.x * 4.0)) + 0.03 * abs(sin(a.x * 12.0));
  col = mix(col, vec3(0.5, 0.58, 0.7), step(uv.y, far));
  // The near roofs: zinc slopes, chimneys with pots, lit dormers.
  float cell = floor(a.x / 0.3), cxl = fract(a.x / 0.3) * 0.3;
  float rh = 0.22 + 0.06 * h21(vec2(cell, 1.0));
  float roofY = rh + 0.08 - abs(cxl - 0.15) * 0.6;
  col = mix(col, vec3(0.32, 0.36, 0.42) * (0.75 + 0.35 * step(cxl, 0.15)), step(uv.y, roofY));
  col = mix(col, vec3(0.75, 0.62, 0.5) * (0.8 + 0.2 * step(0.5, fract(uv.y * 30.0))), step(uv.y, rh));
  float ch = sdBox(vec2(cxl - 0.22, uv.y - (rh + 0.11)), vec2(0.018, 0.05), 0.0);
  col = mix(col, vec3(0.55, 0.3, 0.22), fill(ch, PX));
  col = mix(col, vec3(0.7, 0.4, 0.3), fill(sdBox(vec2(cxl - 0.22, uv.y - rh - 0.165), vec2(0.022, 0.008), 0.0), PX));
  float smk = smoothstep(0.55, 0.75, fbm(vec2((cxl - 0.22) * 8.0 - (uv.y - rh) * 2.0 + cell, (uv.y - rh) * 4.0 - t * 0.6))) * exp(-abs(cxl - 0.22 - (uv.y - rh - 0.17) * 0.6) * 25.0) * step(rh + 0.17, uv.y);
  col = mix(col, vec3(0.85, 0.85, 0.88), smk * 0.6);
  for (int w = 0; w < 3; w++) {
    float wx = 0.05 + float(w) * 0.09;
    vec2 wq = vec2(cxl - wx - 0.02, uv.y - rh + 0.08);
    col = mix(col, mix(vec3(0.25, 0.3, 0.4), vec3(1.0, 0.8, 0.45), step(0.5, h21(vec2(cell, float(w))))), step(abs(wq.x), 0.018) * step(abs(wq.y), 0.03) * step(0.0, rh - 0.02 - uv.y));
  }
  // Two birds flap across.
  for (int i = 0; i < 2; i++) {
    vec2 bq = a - vec2(fract(t * 0.04 + float(i) * 0.1) * 1.6 - 0.1, 0.68 + 0.05 * float(i));
    float fl = 0.012 * sin(t * 8.0 + float(i));
    col = mix(col, vec3(0.15, 0.15, 0.2), fill(min(sdSeg(bq, vec2(-0.025, fl), vec2(0.0, 0.0)), sdSeg(bq, vec2(0.0, 0.0), vec2(0.025, fl))) - 0.005, PX));
  }
  // The balloon rises, drifts, and shrinks with distance.
  float f = fract(t * 0.06 + 0.05);
  float sc = mix(1.5, 0.4, f);
  vec2 bc = vec2(0.6 + 0.12 * sin(t * 0.5) + 0.25 * f, -0.12 + f * 1.2);
  vec2 p = (a - bc) / sc;
  vec2 st = vec2(0.0, -0.075);
  float dstr = 1e9;
  vec2 prev = st;
  for (int j = 1; j <= 3; j++) {
    float u = float(j) / 3.0;
    vec2 nx = st + vec2(0.025 * sin(t * 2.0 + u * 3.0) * u, -0.17 * u);
    dstr = min(dstr, sdSeg(p, prev, nx));
    prev = nx;
  }
  col = mix(col, vec3(0.2), fill(dstr - 0.006, PX / sc));
  float bd = length(p / vec2(0.85, 1.0)) - 0.075;
  vec2 bn = p / vec2(0.064, 0.075);
  float dif = 0.55 + 0.5 * dot(normalize(vec3(bn, sqrt(max(1.0 - dot(bn, bn), 0.0)))), normalize(vec3(-0.5, 0.6, 0.6)));
  col = mix(col, vec3(0.9, 0.08, 0.1) * dif, fill(bd, PX / sc));
  col = mix(col, vec3(1.0, 0.8, 0.8), fill(length((p - vec2(-0.024, 0.03)) / vec2(0.7, 1.0)) - 0.014, PX / sc));
  return mix(col, vec3(0.7, 0.05, 0.08), fill(length(p - vec2(0.0, -0.078)) - 0.01, PX / sc));
}
// A chrome box robot pops and locks on a lit dance floor.
// Each beat it snaps to a new pose; spotlights sweep the haze.
vec3 chRobot(vec2 uv, float t) {
  vec2 a = uv * ASP;
  vec3 col = mix(vec3(0.08, 0.04, 0.15), vec3(0.2, 0.08, 0.3), uv.y);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec2 d = a - vec2(0.25 + fi * 0.42, 1.05);
    float ba = atan(d.x, -d.y) - sin(t * 0.7 + fi * 2.0) * 0.45;
    col += hue(fi * 0.33 + 0.05) * smoothstep(0.13, 0.0, abs(ba)) * 0.25 * smoothstep(1.1, 0.2, length(d));
  }
  float beat = floor(t * 2.0);
  // The floor: tiles in perspective that change colour on the beat.
  if (uv.y < 0.22) {
    float dz = 0.26 - uv.y;
    vec2 g = vec2((uv.x - 0.5) / dz * 0.35, 0.12 / dz);
    vec2 gi = floor(g);
    vec3 tc = hue(h21(gi + beat * 0.37)) * (0.25 + 0.5 * step(0.5, h21(gi + beat)));
    vec2 gf = abs(fract(g) - 0.5);
    col = mix(vec3(0.03, 0.02, 0.05), tc, step(max(gf.x, gf.y), 0.44));
  }
  // The pose: eased from the last beat's pose to this one's.
  float e = smoothstep(0.0, 0.15, fract(t * 2.0));
  float l1 = mix(h21(vec2(beat - 1.0, 1.0)), h21(vec2(beat, 1.0)), e) * 3.0 - 1.5;
  float l2 = mix(h21(vec2(beat - 1.0, 2.0)), h21(vec2(beat, 2.0)), e) * 2.4 - 1.2;
  float r1 = mix(h21(vec2(beat - 1.0, 3.0)), h21(vec2(beat, 3.0)), e) * 3.0 - 1.5;
  float r2 = mix(h21(vec2(beat - 1.0, 4.0)), h21(vec2(beat, 4.0)), e) * 2.4 - 1.2;
  float tilt = mix(h21(vec2(beat - 1.0, 5.0)), h21(vec2(beat, 5.0)), e) * 0.5 - 0.25;
  float bob = 0.015 * (1.0 - e);
  vec2 p = a - vec2(0.667, 0.09);
  col *= 1.0 - 0.45 * exp(-pow(length(p / vec2(0.15, 0.025)), 2.0));
  // Legs, bent a little on each beat.
  float d = min(sdSeg(p, vec2(-0.05, 0.2 - bob), vec2(-0.06 - bob, 0.1)), sdSeg(p, vec2(-0.06 - bob, 0.1), vec2(-0.06, 0.02))) - 0.022;
  d = min(d, min(sdSeg(p, vec2(0.05, 0.2 - bob), vec2(0.06 + bob, 0.1)), sdSeg(p, vec2(0.06 + bob, 0.1), vec2(0.06, 0.02))) - 0.022);
  d = min(d, min(sdBox(p - vec2(-0.065, 0.012), vec2(0.04, 0.014), 0.006), sdBox(p - vec2(0.065, 0.012), vec2(0.04, 0.014), 0.006)));
  // Arms: shoulder, elbow and claw hand.
  vec2 ls = vec2(-0.1, 0.35 - bob), rs = vec2(0.1, 0.35 - bob);
  vec2 le = ls + vec2(-cos(l1), sin(l1)) * 0.08, re = rs + vec2(cos(r1), sin(r1)) * 0.08;
  vec2 lh = le + vec2(-cos(l1 + l2), sin(l1 + l2)) * 0.075, rh = re + vec2(cos(r1 + r2), sin(r1 + r2)) * 0.075;
  d = min(d, min(min(sdSeg(p, ls, le), sdSeg(p, le, lh)), min(sdSeg(p, rs, re), sdSeg(p, re, rh))) - 0.018);
  d = min(d, min(length(p - lh), length(p - rh)) - 0.022);
  float torso = sdBox(p - vec2(0.0, 0.29 - bob), vec2(0.085, 0.09), 0.015);
  d = min(d, torso);
  vec2 hp = rot(tilt) * (p - vec2(0.0, 0.43 - bob));
  float head = sdBox(hp, vec2(0.065, 0.05), 0.012);
  d = min(d, min(head, sdSeg(hp, vec2(0.0, 0.05), vec2(0.0, 0.1)) - 0.006));
  float cv = cos((p.x / 0.1) * 1.4 + 0.4);
  col = mix(col, vec3(0.55, 0.6, 0.7) * (0.35 + 0.8 * cv * cv) + vec3(0.6) * pow(max(cv, 0.0), 20.0), fill(d, PX));
  // Chest lights, LED eyes and a blinking antenna bulb.
  col = mix(col, vec3(0.08, 0.08, 0.12), fill(sdBox(p - vec2(0.0, 0.29 - bob), vec2(0.05, 0.04), 0.008), PX));
  for (int i = 0; i < 3; i++) col = mix(col, hue(float(i) * 0.3 + beat * 0.1), fill(length(p - vec2(-0.03 + float(i) * 0.03, 0.29 - bob)) - 0.011, PX) * step(0.4, h21(vec2(beat, float(i)))));
  col = mix(col, vec3(0.3, 1.0, 1.0), fill(min(sdBox(hp - vec2(-0.028, 0.005), vec2(0.018, 0.009), 0.004), sdBox(hp - vec2(0.028, 0.005), vec2(0.018, 0.009), 0.004)), PX));
  col = mix(col, vec3(1.0, 0.2, 0.25) * (0.4 + 0.6 * step(0.5, fract(t * 2.0))), fill(length(hp - vec2(0.0, 0.105)) - 0.016, PX));
  return col;
}
// The prize wheel spins and ticks to a stop.
// A rubber flapper bends on each peg; the winner glows.
vec3 chWheel(vec2 uv, float t) {
  vec2 a = uv * ASP;
  vec2 p = a - vec2(0.667, 0.47);
  float r = length(p), cyc = mod(t, 8.0), base = floor(t / 8.0) * 1.7;
  float spin = (cyc < 5.0 ? (1.0 - pow(1.0 - cyc / 5.0, 3.0)) * 12.0 : 12.0) + base;
  // A studio wall with a soft spotlight behind the wheel.
  vec3 col = mix(vec3(0.12, 0.03, 0.2), vec3(0.3, 0.08, 0.4), smoothstep(0.9, 0.0, r));
  col += vec3(0.25, 0.15, 0.3) * smoothstep(0.6, 0.2, length(p * vec2(0.8, 1.0)));
  // The stand: a gold post and a heavy foot.
  col = mix(col, vec3(0.75, 0.55, 0.2) * (0.6 + 0.5 * smoothstep(0.03, -0.02, p.x)), fill(sdBox(p - vec2(0.0, -0.3), vec2(0.035, 0.2), 0.0), PX));
  col = mix(col, vec3(0.65, 0.45, 0.15), fill(sdBox(p - vec2(0.0, -0.45), vec2(0.18, 0.03), 0.02), PX));
  // A drop shadow, then the wheel face.
  col *= 1.0 - 0.5 * smoothstep(0.42, 0.36, length(p - vec2(0.02, -0.02)));
  float ang = atan(p.y, p.x) + spin;
  float sf = fract(ang / (2.0 * PI)) * 12.0;
  float seg = floor(sf);
  // The winner: the segment under the pointer once the wheel stops.
  float top = floor(fract((PI * 0.5 + spin) / (2.0 * PI)) * 12.0);
  float win = step(5.0, cyc) * step(seg, top) * step(top, seg) * (0.5 + 0.5 * sin(t * 8.0));
  vec3 sc = hue(seg / 12.0) * (0.75 + 0.25 * mod(seg, 2.0));
  sc *= 0.75 + 0.35 * smoothstep(0.36, 0.0, r);
  sc *= 0.85 + 0.15 * smoothstep(0.0, 0.12, min(fract(sf), 1.0 - fract(sf)) * r * 6.0);
  sc += vec3(0.5, 0.45, 0.3) * win;
  if (r < 0.34) col = sc;
  // A big white star on every second segment.
  vec2 sp = rot(-(seg + 0.5) / 12.0 * 2.0 * PI + spin) * p;
  vec2 sq = rot(-PI * 0.5) * (sp - vec2(0.24, 0.0));
  float sa = atan(sq.y, sq.x), sr = length(sq);
  float star = sr - 0.035 * (0.6 + 0.4 * cos(5.0 * sa));
  col = mix(col, vec3(1.0, 0.97, 0.85), fill(star, PX) * mod(seg, 2.0) * step(r, 0.34));
  // The gold rim and its bulbs, chasing while it spins.
  float rim = abs(r - 0.36) - 0.025;
  col = mix(col, vec3(0.9, 0.7, 0.25) * (0.6 + 0.6 * smoothstep(-0.3, 0.3, p.y - p.x)), fill(rim, PX));
  for (int i = 0; i < 12; i++) {
    float aa = (float(i) + 0.5) / 12.0 * 2.0 * PI - spin;
    vec2 bp = p - vec2(cos(aa), sin(aa)) * 0.36;
    float on = mix(step(0.5, fract(t * 2.0 + float(i) * 0.5)), 1.0, step(5.0, cyc));
    col = mix(col, mix(vec3(0.5, 0.35, 0.2), vec3(1.0, 0.97, 0.75), on), fill(length(bp) - 0.018, PX));
  }
  // The hub cap.
  col = mix(col, vec3(0.85, 0.65, 0.25) * (0.6 + 0.5 * smoothstep(0.05, -0.05, p.x + p.y)), fill(r - 0.055, PX));
  // The flapper bends against the pegs while the wheel turns.
  float pegPh = fract((PI * 0.5 + spin) / (2.0 * PI) * 12.0);
  float speed = cyc < 5.0 ? 1.0 - cyc / 5.0 : 0.0;
  float bend = -0.5 * smoothstep(0.0, 0.3, pegPh) * (1.0 - smoothstep(0.3, 0.4, pegPh)) * min(speed * 3.0, 1.0);
  vec2 q = rot(bend) * (p - vec2(0.0, 0.44));
  float flap = max(abs(q.x) - (0.035 + q.y * 0.4), abs(q.y + 0.03) - 0.05);
  return mix(col, vec3(0.95, 0.15, 0.2) * (0.7 + 0.4 * step(0.0, q.x)), fill(flap, PX));
}
// A chrome pinball ricochets round a lit table.
// Pop bumpers flash when hit; flippers snap up.
vec3 chPinball(vec2 uv, float t) {
  vec2 p = uv * ASP;
  vec3 col = mix(vec3(0.05, 0.08, 0.3), vec3(0.12, 0.05, 0.4), uv.y);
  // The playfield art: big painted rays and lane arrows.
  vec2 cp = p - vec2(0.667, 0.25);
  col = mix(col, col * 1.6 + vec3(0.05, 0.0, 0.1), step(0.5, fract(atan(cp.y, cp.x) * 3.0 / PI)) * step(0.0, cp.y) * 0.5);
  for (int i = 0; i < 3; i++) {
    vec2 ap = p - vec2(0.42 + float(i) * 0.25, 0.32);
    float arrow = max(abs(ap.x) + ap.y * 0.8 - 0.035, abs(ap.y) - 0.035);
    col = mix(col, mix(vec3(0.5, 0.2, 0.1), vec3(1.0, 0.7, 0.2), step(0.5, fract(t * 1.5 - float(i) * 0.33))), fill(arrow, PX));
  }
  // Wood side rails with a chrome strip.
  float rail = min(p.x - 0.07, 1.263 - p.x);
  col = mix(col, vec3(0.45, 0.25, 0.12) * (0.8 + 0.2 * sin(p.y * 30.0 + p.x * 4.0)), step(rail, 0.0));
  col = mix(col, vec3(0.8, 0.85, 0.9), step(abs(rail), 0.008));
  // The ball: a triangle-wave path over the table.
  vec2 tri = abs(fract(vec2(t * 0.37, t * 0.53)) * 2.0 - 1.0), ball = vec2(0.17 + tri.x * 0.99, 0.18 + tri.y * 0.7);
  // Three pop bumpers: a cap, a skirt and a ring that lights on a hit.
  for (int i = 0; i < 3; i++) {
    vec2 c = vec2(0.45 + float(i) * 0.22, 0.68 - abs(float(i) - 1.0) * 0.12);
    float near = smoothstep(0.2, 0.1, length(ball - c));
    float hit = max(step(0.85, fract(t * 1.3 + float(i) * 0.33)), near);
    vec2 d = p - c;
    col *= 1.0 - 0.4 * smoothstep(0.1, 0.07, length(d - vec2(0.015, -0.015)));
    col = mix(col, vec3(0.9, 0.9, 0.95) * (0.5 + 0.6 * smoothstep(0.08, -0.08, d.x - d.y)), fill(length(d) - 0.075, PX));
    vec3 cap = mix(vec3(0.85, 0.15, 0.45), vec3(1.0, 0.95, 0.6), hit);
    col = mix(col, cap * (0.6 + 0.5 * smoothstep(0.05, -0.05, d.x - d.y)), fill(length(d) - 0.055, PX));
    col = mix(col, vec3(1.0), fill(length(d - vec2(-0.018, 0.018)) - 0.014, PX) * 0.6);
    col += vec3(1.0, 0.8, 0.5) * smoothstep(0.03, 0.0, abs(length(d) - 0.1)) * hit * 0.7;
  }
  // Slingshots above each flipper.
  for (int i = 0; i < 2; i++) {
    float sx = i == 0 ? 1.0 : -1.0;
    vec2 sp = vec2((p.x - 0.667) * sx + 0.667, p.y);
    float sl = max(max(-(sp.x - 0.22), sp.y - 0.32 + (sp.x - 0.22) * 0.9), 0.16 - sp.y);
    col = mix(col, vec3(0.95, 0.95, 1.0), fill(sl, PX));
    col = mix(col, vec3(0.2, 0.75, 0.95), fill(sl + 0.012, PX));
  }
  // The ball: chrome with a sky highlight and a shadow.
  col *= 1.0 - 0.45 * smoothstep(0.04, 0.02, length(p - ball - vec2(0.012, -0.012)));
  vec2 bn = (p - ball) / 0.035;
  float bl = dot(bn, bn);
  vec3 chrome = mix(vec3(0.25, 0.25, 0.3), vec3(0.95, 0.95, 1.0), smoothstep(-0.6, 0.8, bn.y)) * (1.0 - 0.4 * bl);
  col = mix(col, chrome, fill(length(p - ball) - 0.035, PX));
  col = mix(col, vec3(1.0), fill(length(p - ball - vec2(-0.012, 0.014)) - 0.01, PX));
  // The flippers: thick tapered bats with a red rubber edge.
  float fa = -0.45 + 0.65 * smoothstep(0.6, 0.9, abs(sin(t * 1.5)));
  for (int i = 0; i < 2; i++) {
    float sx = i == 0 ? 1.0 : -1.0;
    vec2 piv = vec2(0.667 - 0.25 * sx, 0.12);
    vec2 dir = vec2(cos(fa) * sx, sin(fa));
    vec2 rp = p - piv;
    float h = clamp(dot(rp, dir) / 0.19, 0.0, 1.0);
    float fl = length(rp - dir * 0.19 * h) - mix(0.03, 0.014, h);
    col = mix(col, vec3(0.95, 0.25, 0.15), fill(fl, PX));
    col = mix(col, vec3(1.0, 0.95, 0.9), fill(fl + 0.01, PX));
  }
  return col;
}
// A claw machine: the claw drops, grips a plush, lifts it to the chute.
// Sometimes the plush slips out of the claw on the way.
vec3 chClaw(vec2 uv, float t) {
  vec2 a = uv * ASP;
  // The cabinet: candy pink frame with chasing bulbs.
  vec3 col = mix(vec3(0.95, 0.45, 0.65), vec3(0.75, 0.3, 0.6), uv.y);
  vec2 g = vec2(abs(uv.x - 0.5), abs(uv.y - 0.51));
  float inside = step(g.x, 0.42) * step(g.y, 0.4);
  float bulbs = step(abs(g.x - 0.455), 0.03) + step(abs(g.y - 0.445), 0.03);
  vec2 bc = fract(a * 12.0) - 0.5;
  float bon = step(0.5, fract(t * 2.0 + dot(floor(a * 12.0), vec2(0.5))));
  col = mix(col, mix(vec3(0.6, 0.35, 0.4), vec3(1.0, 0.95, 0.7), bon), fill(length(bc) - 0.25, 0.05) * min(bulbs, 1.0) * (1.0 - inside));
  // The glass box: a dim blue back with a glass glare stripe.
  vec3 box = mix(vec3(0.15, 0.2, 0.35), vec3(0.3, 0.4, 0.55), uv.y);
  // The prize chute at the left, with a black mouth.
  box = mix(box, vec3(0.85, 0.85, 0.9) * (0.7 + 0.3 * uv.y), step(uv.x, 0.27) * step(uv.y, 0.4));
  box = mix(box, vec3(0.05), step(abs(uv.x - 0.18), 0.06) * step(abs(uv.y - 0.32), 0.06));
  // A heap of plush toys, round and bright.
  for (int i = 0; i < 9; i++) {
    float fi = float(i);
    vec2 c = vec2(0.4 + mod(fi, 5.0) * 0.11 + 0.05 * step(5.0, fi), 0.17 + 0.1 * step(5.0, fi)) * ASP;
    vec3 pc = hue(fi * 0.17 + 0.05) * 0.85 + 0.15;
    vec2 d = a - c;
    float body = min(length(d) - 0.06, min(length(d - vec2(-0.045, 0.045)), length(d - vec2(0.045, 0.045))) - 0.022);
    box = mix(box, pc * (0.6 + 0.5 * smoothstep(0.06, -0.06, d.x - d.y)), fill(body, PX));
    box = mix(box, vec3(0.1), fill(min(length(d - vec2(-0.02, 0.01)), length(d - vec2(0.02, 0.01))) - 0.009, PX));
  }
  // The claw's run: drop, grip, lift, carry, drop into the chute.
  float ph = mod(t + 1.5, 9.0) / 9.0;
  float tx = 0.4 + mod(floor((t + 1.5) / 9.0) * 3.0, 5.0) * 0.11;
  float cx = ph < 0.5 ? tx : mix(tx, 0.18, smoothstep(0.5, 0.75, ph));
  float cy = ph < 0.25 ? 0.82 - smoothstep(0.0, 0.25, ph) * 0.48 : ph < 0.45 ? 0.34 + smoothstep(0.3, 0.45, ph) * 0.46 : 0.8;
  float grip = smoothstep(0.24, 0.3, ph) * (1.0 - smoothstep(0.75, 0.8, ph));
  float slip = step(0.5, h21(vec2(floor((t + 1.5) / 9.0), 4.0)));
  float hold = ph > 0.3 && ph < (slip > 0.5 ? 0.42 : 0.78) ? 1.0 : 0.0;
  // The gantry rail and cable.
  box = mix(box, vec3(0.6, 0.62, 0.7), step(abs(uv.y - 0.86), 0.015));
  box = mix(box, vec3(0.75), step(abs(uv.x - cx), 0.006) * step(cy + 0.08, uv.y) * step(uv.y, 0.86));
  vec2 p = (uv - vec2(cx, cy)) * ASP / 1.35;
  // The held plush rides under the claw.
  if (hold > 0.5) {
    vec2 d = p - vec2(0.0, -0.08);
    float body = min(length(d) - 0.06, min(length(d - vec2(-0.045, 0.045)), length(d - vec2(0.045, 0.045))) - 0.022);
    box = mix(box, vec3(1.0, 0.85, 0.2) * (0.6 + 0.5 * smoothstep(0.06, -0.06, d.x - d.y)), fill(body, PX));
    box = mix(box, vec3(0.1), fill(min(length(d - vec2(-0.02, 0.01)), length(d - vec2(0.02, 0.01))) - 0.009, PX));
  }
  // The claw head and three chrome prongs.
  float claw = sdBox(p - vec2(0.0, 0.03), vec2(0.04, 0.025), 0.01);
  for (int i = 0; i < 3; i++) {
    float s = float(i) - 1.0;
    float spread = (1.0 - grip) * 0.6 + 0.12;
    vec2 j = vec2(s * 0.03, 0.01);
    vec2 k = j + vec2(s * spread * 0.09 + s * 0.01, -0.06);
    vec2 e = k + vec2(-s * 0.03 * (0.4 + grip), -0.04);
    claw = min(claw, min(sdSeg(p, j, k), sdSeg(p, k, e)) - 0.011);
  }
  box = mix(box, vec3(0.8, 0.82, 0.9) * (0.5 + 0.6 * smoothstep(0.03, -0.03, p.x)), fill(claw, PX));
  // A soft glare across the glass.
  box += vec3(0.25) * smoothstep(0.04, 0.0, abs(uv.x + uv.y * 0.4 - 0.95)) * 0.25;
  return mix(col, box, inside);
}
// A top-down racer on a winding track through the trees.
// The blue car chases the yellow one and draws level now and then.
vec3 chRacer(vec2 uv, float t) {
  float y = uv.y + t * 0.8;
  float cl = 0.5 + 0.2 * sin(y * 2.0) + 0.1 * sin(y * 5.3);
  float d = abs(uv.x - cl);
  // Mown grass in stripes, darker under the trees.
  vec3 col = mix(vec3(0.2, 0.5, 0.18), vec3(0.26, 0.58, 0.22), step(0.5, fract(y * 5.0)));
  // Run-off sand on the outer edge of each bend.
  col = mix(col, vec3(0.85, 0.75, 0.5), step(d, 0.27) * step(0.0, (uv.x - cl) * cos(y * 2.0)));
  // Asphalt with a dark racing line.
  col = mix(col, vec3(0.32, 0.32, 0.34) * (0.9 + 0.1 * vn(vec2(uv.x * 40.0, y * 40.0))), step(d, 0.18));
  col = mix(col, col * 0.75, smoothstep(0.08, 0.0, abs(uv.x - cl - 0.06 * sin(y * 2.0 + 0.8))) * step(d, 0.18));
  // Red and white kerbs.
  col = mix(col, mix(vec3(0.9, 0.1, 0.1), vec3(0.95), step(0.5, fract(y * 8.0))), step(abs(d - 0.195), 0.02));
  // Trees: bold round crowns that throw shadows on the grass.
  for (int i = 0; i < 3; i++) {
    float sx = float(i);
    float row = floor(y * 1.5) / 1.5;
    float yy = row + 0.2 + 0.25 * h21(vec2(row, sx));
    float cly = 0.5 + 0.2 * sin(yy * 2.0) + 0.1 * sin(yy * 5.3);
    float xx = cly + (sx < 1.0 ? -1.0 : 1.0) * (0.33 + 0.12 * h21(vec2(row, sx + 3.0)));
    vec2 tp = (vec2(uv.x, y) - vec2(xx, yy)) * ASP;
    col *= 1.0 - 0.4 * fill(length(tp - vec2(0.03, -0.03)) - 0.07, 0.02);
    col = mix(col, vec3(0.1, 0.35, 0.12) * (0.6 + 0.6 * smoothstep(0.07, -0.07, tp.x - tp.y)), fill(length(tp) - 0.07, PX));
  }
  // Two cars, each with a shadow, a roof, a spoiler and front wheels.
  for (int i = 0; i < 2; i++) {
    float base = i == 0 ? 0.28 : 0.58 - 0.12 * smoothstep(0.6, 1.0, sin(t * 0.4));
    float cy = base + t * 0.8;
    float off = i == 0 ? 0.0 : 0.05 * sin(t);
    float cx = 0.5 + 0.2 * sin(cy * 2.0) + 0.1 * sin(cy * 5.3) + off;
    float slope = 0.4 * cos(cy * 2.0) + 0.53 * cos(cy * 5.3);
    vec2 p = rot(slope * 0.5) * ((uv - vec2(cx, base)) * ASP);
    vec3 body = i == 0 ? vec3(0.1, 0.4, 0.95) : vec3(0.95, 0.8, 0.1);
    col *= 1.0 - 0.5 * fill(sdBox(p - vec2(0.012, -0.012), vec2(0.04, 0.07), 0.015), 0.01);
    float wh = min(sdBox(vec2(abs(p.x) - 0.042, p.y - 0.04), vec2(0.01, 0.016), 0.003), sdBox(vec2(abs(p.x) - 0.042, p.y + 0.04), vec2(0.01, 0.016), 0.003));
    col = mix(col, vec3(0.05), fill(wh, PX));
    col = mix(col, body * (0.7 + 0.4 * smoothstep(0.03, -0.03, p.x)), fill(sdBox(p, vec2(0.034, 0.068), 0.016), PX));
    col = mix(col, vec3(0.1, 0.12, 0.15), fill(sdBox(p - vec2(0.0, -0.005), vec2(0.022, 0.024), 0.006), PX));
    col = mix(col, vec3(0.95), fill(sdBox(p - vec2(0.0, 0.03), vec2(0.007, 0.034), 0.0), PX) * 0.8);
    col = mix(col, body * 0.5, fill(sdBox(p - vec2(0.0, -0.068), vec2(0.04, 0.01), 0.003), PX));
  }
  return col;
}
// Darts thunk into the board in a pub cabinet.
// Each dart flies in, hits, and shivers.
vec3 chDarts(vec2 uv, float t) {
  vec2 a = uv * ASP;
  vec2 p = a - vec2(0.667, 0.5);
  // Dark green wall, lit from above.
  vec3 col = vec3(0.08, 0.2, 0.14) * (0.6 + 0.6 * smoothstep(0.0, 1.0, uv.y)) * (0.9 + 0.1 * step(0.5, fract(a.x * 8.0)));
  // The wooden cabinet behind the board.
  float cab = sdBox(p, vec2(0.5, 0.48), 0.02);
  col = mix(col, vec3(0.35, 0.18, 0.08) * (0.8 + 0.2 * sin(p.y * 60.0 + sin(p.x * 9.0) * 3.0)), fill(cab, PX));
  col = mix(col, vec3(0.2, 0.1, 0.05), fill(sdBox(p, vec2(0.44, 0.44), 0.01), PX));
  float r = length(p);
  col *= 1.0 - 0.55 * smoothstep(0.44, 0.38, length(p - vec2(0.025, -0.025)));
  // The board: black rubber rim, then the sisal face.
  col = mix(col, vec3(0.06) * (0.6 + 0.6 * smoothstep(0.4, -0.4, p.x - p.y)), fill(r - 0.42, PX));
  float s = floor(fract(atan(p.y, p.x) / (2.0 * PI) + 0.025) * 20.0), odd = mod(s, 2.0);
  vec3 face = odd < 1.0 ? vec3(0.08) : vec3(0.92, 0.85, 0.68);
  face = mix(face, odd < 1.0 ? vec3(0.8, 0.1, 0.1) : vec3(0.1, 0.55, 0.25), step(abs(r - 0.21), 0.025) + step(abs(r - 0.335), 0.025));
  face = mix(face, vec3(0.1, 0.55, 0.25), step(r, 0.06));
  face = mix(face, vec3(0.8, 0.1, 0.1), step(r, 0.03));
  face *= 0.85 + 0.15 * vn(a * 90.0);
  face *= 0.8 + 0.3 * smoothstep(0.4, -0.4, p.x - p.y);
  col = mix(col, face, fill(r - 0.36, PX));
  // A lamp pool on the board.
  col *= 0.85 + 0.35 * smoothstep(0.6, 0.0, length(p - vec2(-0.1, 0.15)));
  // Three darts: barrel, shaft and a bold flight.
  for (int i = 0; i < 3; i++) {
    float fi = float(i), k = floor(t / 1.6 - fi * 0.33), f = fract(t / 1.6 - fi * 0.33);
    vec2 hit = vec2(h21(vec2(k, fi)) - 0.5, h21(vec2(k, fi + 3.0)) - 0.5) * 0.5;
    float fly = smoothstep(0.0, 0.12, f);
    vec2 pos = mix(hit + vec2(0.8, -0.2), hit, fly);
    float shiver = sin(f * 80.0) * 0.12 * exp(-f * 12.0) * step(0.12, f);
    vec2 dir = rot(0.35 + shiver) * vec2(1.0, 0.0);
    vec2 nrm = vec2(-dir.y, dir.x);
    vec2 q = p - pos;
    vec2 l = vec2(dot(q, dir), dot(q, nrm));
    // The shadow falls down and right of the dart.
    vec2 qs = q - vec2(0.02, -0.03) * fly;
    vec2 ls = vec2(dot(qs, dir), dot(qs, nrm));
    col *= 1.0 - 0.35 * fill(max(abs(ls.x - 0.09) - 0.09, abs(ls.y) - 0.012), 0.01);
    col = mix(col, vec3(0.75, 0.75, 0.8) * (0.6 + 0.5 * step(0.0, l.y)), fill(max(abs(l.x - 0.05) - 0.04, abs(l.y) - 0.01), PX));
    col = mix(col, vec3(0.15), fill(max(abs(l.x - 0.12) - 0.035, abs(l.y) - 0.006), PX));
    float flight = max(abs(l.x - 0.165) - 0.035, abs(l.y) - 0.012 - (l.x - 0.13) * 0.9);
    vec3 fc = i == 0 ? vec3(0.95, 0.75, 0.1) : i == 1 ? vec3(0.2, 0.5, 1.0) : vec3(0.95, 0.95, 0.95);
    col = mix(col, fc * (0.7 + 0.4 * step(0.0, l.y)), fill(flight, PX));
  }
  return col;
}
// Two silhouettes spar in a ring under one hard spotlight.
// Jabs land; the ropes sway; haze hangs in the beam.
vec3 chBoxing(vec2 uv, float t) {
  vec2 a = uv * ASP;
  vec3 col = mix(vec3(0.02, 0.02, 0.04), vec3(0.08, 0.06, 0.1), uv.y);
  // The crowd: dark heads against a dim glow.
  float crowd = 0.42 + 0.03 * sin(a.x * 40.0) * sin(a.x * 13.0 + 1.0);
  col = mix(col, vec3(0.12, 0.08, 0.12), step(uv.y, 0.58));
  col = mix(col, vec3(0.03), step(uv.y, crowd + 0.12) * step(0.4, uv.y) * step(0.3, fract(a.x * 9.0 + sin(a.x * 3.0))) * step(length(vec2(fract(a.x * 9.0 + sin(a.x * 3.0)) - 0.65, (uv.y - crowd - 0.08) * 4.0)), 0.36));
  // The canvas floor in perspective, with its apron.
  float fl = step(uv.y, 0.3);
  col = mix(col, vec3(0.75, 0.75, 0.8) * (0.4 + 0.6 * uv.y / 0.3), fl);
  col = mix(col, vec3(0.6, 0.1, 0.1), step(uv.y, 0.07));
  // The spotlight cone and its pool on the canvas.
  vec2 sp = a - vec2(0.667, 1.05);
  float cone = smoothstep(0.32, 0.2, abs(sp.x) / max(-sp.y, 0.01) * 1.0);
  col += vec3(0.9, 0.85, 0.7) * cone * 0.2 * (0.7 + 0.3 * fbm(a * 3.0 + vec2(t * 0.1, 0.0))) * step(0.3, uv.y);
  col += vec3(1.0, 0.95, 0.8) * smoothstep(0.42, 0.1, length((a - vec2(0.667, 0.17)) * vec2(1.0, 3.0))) * 0.5 * fl;
  // Two corner posts.
  for (int i = 0; i < 2; i++) {
    float px = i == 0 ? 0.12 : 1.213;
    col = mix(col, vec3(0.75) * (0.6 + 0.6 * step(px, a.x)), fill(sdBox(a - vec2(px, 0.32), vec2(0.022, 0.24), 0.005), PX));
  }
  // The fighters: silhouettes with a rim of light and red or blue gloves.
  float clash = 0.0;
  for (int i = 0; i < 2; i++) {
    float sx = i == 0 ? -1.0 : 1.0;
    float jab = pow(max(0.0, sin(t * 4.0 + float(i) * PI)), 3.0);
    float duck = 0.02 * max(0.0, sin(t * 4.0 + float(i) * PI + PI));
    clash = max(clash, jab);
    vec2 p = a - vec2(0.667 + sx * 0.18, 0.14 + 0.008 * sin(t * 8.0 + float(i) * 2.0) - duck);
    p.x *= sx;
    float d = min(length(p - vec2(0.02, 0.56)) - 0.055, sdBox(rot(0.15) * (p - vec2(0.0, 0.4)), vec2(0.065, 0.12), 0.05));
    d = min(d, min(sdSeg(p, vec2(-0.03, 0.28), vec2(-0.08, 0.0)), sdSeg(p, vec2(0.03, 0.28), vec2(0.07, 0.0))) - 0.03);
    vec2 g1 = vec2(0.1 + 0.15 * jab, 0.48), g2 = vec2(0.08, 0.55);
    d = min(d, min(sdSeg(p, vec2(0.04, 0.47), g1), sdSeg(p, vec2(0.02, 0.48), g2)) - 0.022);
    float gl = min(length(p - g1), length(p - g2)) - 0.042;
    float rim = smoothstep(0.0, -0.025, d) - smoothstep(-0.012, -0.03, d);
    col = mix(col, vec3(0.03), fill(d, PX));
    col += vec3(1.0, 0.9, 0.7) * rim * smoothstep(0.3, 0.6, p.y) * 0.6;
    vec3 gc = i == 0 ? vec3(0.85, 0.1, 0.1) : vec3(0.15, 0.3, 0.9);
    col = mix(col, gc * (0.6 + 0.6 * smoothstep(-0.04, 0.04, p.y - 0.48 - (p.x - g1.x) * 0.0)), fill(gl, PX));
  }
  // The ropes: three thick bands that sway a little.
  for (int i = 0; i < 3; i++) {
    float ry = 0.3 + float(i) * 0.09 + 0.006 * sin(a.x * 6.0 + t * 2.0 + float(i));
    vec3 rc = i == 0 ? vec3(0.85, 0.1, 0.1) : i == 1 ? vec3(0.95) : vec3(0.15, 0.3, 0.9);
    col = mix(col, rc * (0.6 + 0.5 * smoothstep(-0.012, 0.012, uv.y - ry)), step(abs(uv.y - ry), 0.012) * step(0.12, a.x) * step(a.x, 1.213));
  }
  return col;
}
// Swimmers race their lanes, seen from above.
// Caustics shimmer on the tiles; each swimmer leaves a white wake.
vec3 chSwim(vec2 uv, float t) {
  vec2 a = uv * ASP;
  // Pool tiles under moving caustics.
  vec2 tg = abs(fract(a * 10.0) - 0.5);
  vec3 col = mix(vec3(0.15, 0.6, 0.85), vec3(0.2, 0.68, 0.9), step(max(tg.x, tg.y), 0.46));
  float c1 = fbm(a * 5.0 + vec2(t * 0.3, t * 0.2));
  float c2 = fbm(a * 5.0 - vec2(t * 0.25, -t * 0.15) + 3.0);
  col += vec3(0.6, 0.9, 1.0) * pow(max(1.0 - abs(c1 - c2) * 3.0, 0.0), 6.0) * 0.18 * step(abs(c1 - c2), 0.33);
  // The dark lane line at the bottom of each lane.
  col = mix(col, vec3(0.05, 0.2, 0.45), step(abs(fract(uv.y * 5.0) - 0.5), 0.035) * step(abs(uv.x - 0.5), 0.42) * 0.6);
  // Swimmers: a cap, two arms in a crawl stroke, a kick of foam.
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float sp = 0.05 + 0.015 * h21(vec2(fi, 1.0));
    float ph = fract(t * sp + h21(vec2(fi, 2.0)) * 0.12 + fi * 0.03);
    float dirn = ph < 0.5 ? 1.0 : -1.0;
    float x = (abs(ph * 2.0 - 1.0) * -1.0 + 1.0) * 0.84 + 0.08;
    vec2 p = a - vec2(x * ASP.x, (fi + 0.5) / 5.0);
    p.x *= dirn;
    p /= 1.35;
    // The wake: foam that trails and spreads.
    float wk = smoothstep(-0.3, -0.02, p.x) * step(p.x, 0.0) * smoothstep(0.03 + 0.12 * -p.x, 0.0, abs(p.y));
    col = mix(col, vec3(0.92, 0.97, 1.0), wk * (0.5 + 0.5 * vn(vec2(p.x * 40.0 - t * 8.0, p.y * 30.0))) * 0.9);
    // The body under the water, then the arms.
    col = mix(col, vec3(0.75, 0.55, 0.45) * 0.8, fill(sdBox(p - vec2(-0.05, 0.0), vec2(0.05, 0.02), 0.02), PX) * 0.6);
    float st = t * 6.0 + fi;
    vec2 arm1 = vec2(0.03 + 0.05 * cos(st), 0.03 * sign(sin(st)) + 0.015);
    vec2 arm2 = vec2(0.03 - 0.05 * cos(st), -0.03 * sign(sin(st)) - 0.015);
    col = mix(col, vec3(0.85, 0.62, 0.5), fill(min(sdSeg(p, vec2(0.0, 0.018), arm1), sdSeg(p, vec2(0.0, -0.018), arm2)) - 0.011, PX));
    col = mix(col, vec3(1.0), fill(min(length(p - arm1), length(p - arm2)) - 0.02, PX) * 0.5);
    col = mix(col, hue(fi / 5.0) * (0.7 + 0.4 * smoothstep(0.02, -0.02, p.y - p.x)), fill(length(p - vec2(0.03, 0.0)) - 0.026, PX));
  }
  // Lane ropes: thick floats in red and white.
  for (int i = 1; i < 5; i++) {
    float ry = float(i) / 5.0;
    float bead = step(0.5, fract(a.x * 9.0));
    vec3 rc = mix(vec3(0.95, 0.2, 0.15), vec3(0.95), bead);
    rc *= 0.6 + 0.5 * smoothstep(-0.014, 0.014, uv.y - ry + 0.004);
    col = mix(col, rc, step(abs(uv.y - ry), 0.016));
  }
  return col;
}
// A putt curls across the green and drops into the cup.
// The flag waves; the ball rattles in, then a new putt starts.
vec3 chGolf(vec2 uv, float t) {
  vec2 a = uv * ASP;
  vec2 p = a - vec2(0.667, 0.5);
  vec2 hole = vec2(0.32, 0.12);
  // The fairway at the edges, then the green with mown stripes.
  vec3 col = vec3(0.18, 0.45, 0.15) * (0.85 + 0.15 * fbm(a * 6.0));
  float green = length((p - vec2(0.0, -0.02)) / vec2(1.2, 0.85)) - 0.48 + 0.04 * sin(atan(p.y, p.x) * 3.0);
  vec3 gc = mix(vec3(0.3, 0.65, 0.28), vec3(0.36, 0.72, 0.32), step(0.5, fract((p.x * 0.8 + p.y) * 5.0)));
  col = mix(col, vec3(0.25, 0.55, 0.22), fill(green - 0.04, PX));
  col = mix(col, gc, fill(green, PX));
  // A sand bunker at the top left.
  float bunker = length((p - vec2(-0.55, 0.38)) / vec2(1.6, 1.0)) - 0.13 + 0.02 * sin(p.x * 20.0);
  col = mix(col, vec3(0.92, 0.85, 0.62) * (0.85 + 0.15 * smoothstep(-0.1, 0.1, p.y - 0.38)), fill(bunker, PX));
  // The cup: a dark hole with a white liner lip.
  col = mix(col, vec3(0.9), fill(length((p - hole) / vec2(1.0, 0.75)) - 0.042, PX));
  col = mix(col, vec3(0.02), fill(length((p - hole) / vec2(1.0, 0.75)) - 0.034, PX));
  // The pin's shadow on the green, then the pin and the waving flag.
  col *= 1.0 - 0.3 * fill(sdSeg(p, hole, hole + vec2(0.25, -0.1)) - 0.008, 0.01);
  col = mix(col, vec3(0.95), fill(sdSeg(p, hole, hole + vec2(0.0, 0.3)) - 0.007, PX));
  vec2 fq = p - hole - vec2(0.0, 0.3);
  float wave = 0.015 * sin(fq.x * 30.0 - t * 5.0) * smoothstep(0.0, 0.1, fq.x);
  float flag = max(max(-fq.x, fq.x - 0.14), abs(fq.y + 0.04 - wave) - 0.04 + fq.x * 0.15);
  col = mix(col, vec3(0.95, 0.15, 0.15) * (0.75 + 0.3 * sin(fq.x * 30.0 - t * 5.0)), fill(flag, PX));
  // The putt: a curl to the cup, a dip and gone.
  float T = mod(t, 6.0);
  float f = clamp(T / 4.0, 0.0, 1.0), e = 1.0 - (1.0 - f) * (1.0 - f);
  vec2 ball = mix(vec2(-0.45, -0.25), hole, e) + vec2(-0.12, 0.18) * sin(e * PI);
  float gone = step(0.999, f);
  col *= 1.0 - 0.4 * fill(length(p - ball - vec2(0.012, -0.012)) - 0.022, 0.01) * (1.0 - gone);
  col = mix(col, vec3(0.98) * (0.7 + 0.35 * smoothstep(0.02, -0.02, p.x - ball.x - p.y + ball.y)), fill(length(p - ball) - 0.022, PX) * (1.0 - gone));
  // The putter follows through at the start.
  float sw = smoothstep(0.0, 0.3, T) * (1.0 - smoothstep(0.8, 1.2, T));
  vec2 hp = rot(-0.6 + 0.8 * sw) * (p - vec2(-0.55, -0.36));
  col = mix(col, vec3(0.3, 0.3, 0.32), fill(sdBox(hp - vec2(0.0, 0.08), vec2(0.016, 0.045), 0.006), PX) * (1.0 - smoothstep(1.2, 1.5, T)));
  return col;
}
// Two ring screens on clear film drift over a light box.
// Where they cross, slow moiré flowers open and close.
vec3 chMoire(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP;
  vec2 c1 = vec2(0.22 * sin(t * 0.3), 0.06 * sin(t * 0.21));
  vec2 c2 = vec2(-0.2 * sin(t * 0.3 + 0.6), 0.1 * cos(t * 0.2));
  // Soft rings: a smooth sine edge, about four tile pixels wide.
  float f = 15.0 * 2.0 * PI;
  float r1 = smoothstep(-0.25, 0.25, sin(length(p - c1) * f));
  float r2 = smoothstep(-0.25, 0.25, sin(length(p - c2) * f + t * 0.5));
  // A third film of straight lines that turns slowly.
  vec2 lp = rot(0.3 * sin(t * 0.15)) * p;
  float r3 = smoothstep(-0.25, 0.25, sin(lp.x * f * 0.9));
  // The light box: warm white, brightest in the middle.
  vec3 col = vec3(1.0, 0.97, 0.9) * (0.75 + 0.3 * smoothstep(0.9, 0.0, length(p)));
  col *= mix(vec3(1.0), vec3(0.1, 0.75, 0.9), r1 * 0.85);
  col *= mix(vec3(1.0), vec3(0.95, 0.2, 0.55), r2 * 0.85);
  col *= mix(vec3(1.0), vec3(0.95, 0.85, 0.2), r3 * 0.6 * smoothstep(0.6, 0.3, length(p)));
  return col;
}
// Primary colour blocks slide and regroup between thick black lines.
// Oil paint on canvas, under a gallery light.
vec3 chPrimary(vec2 uv, float t) {
  float k = floor(t * 0.4), f = fract(t * 0.4);
  // Eased slide with a small overshoot.
  float e = smoothstep(0.0, 0.3, f);
  e += 0.06 * sin(clamp((f - 0.3) / 0.25, 0.0, 1.0) * PI) * step(0.3, f);
  float x1 = mix(0.25 + 0.3 * h21(vec2(k, 1.0)), 0.25 + 0.3 * h21(vec2(k + 1.0, 1.0)), e);
  float y1 = mix(0.35 + 0.35 * h21(vec2(k, 2.0)), 0.35 + 0.35 * h21(vec2(k + 1.0, 2.0)), e);
  float x2 = mix(0.65 + 0.2 * h21(vec2(k, 3.0)), 0.65 + 0.2 * h21(vec2(k + 1.0, 3.0)), e);
  float y2 = mix(0.12 + 0.1 * h21(vec2(k, 4.0)), 0.12 + 0.1 * h21(vec2(k + 1.0, 4.0)), e);
  vec2 a = uv * ASP;
  // Canvas weave and brush strokes in each field.
  float weave = 0.95 + 0.05 * vn(a * 60.0);
  float brush = 0.92 + 0.08 * vn(vec2(a.x * 4.0, a.y * 40.0));
  vec3 col = vec3(0.95, 0.93, 0.87);
  if (uv.x < x1 && uv.y > y1) col = vec3(0.85, 0.1, 0.1);
  if (uv.x > x2 && uv.y < y1) col = vec3(0.1, 0.22, 0.7);
  if (uv.x > x1 && uv.x < x2 && uv.y < y2) col = vec3(0.98, 0.8, 0.1);
  if (uv.x > x2 && uv.y > 0.85) col = vec3(0.12);
  col *= weave * brush;
  // Thick black lines: they meet and stop as on the painting.
  float lw = 0.018;
  float lines = step(abs(uv.x - x1), lw) + step(abs(uv.x - x2), lw) + step(abs(uv.y - y1), lw * 1.2);
  lines += step(abs(uv.y - y2), lw * 1.2) * step(x1, uv.x) * step(uv.x, x2);
  lines += step(abs(uv.y - 0.85), lw * 1.2) * step(x2, uv.x);
  col = mix(col, vec3(0.06), min(lines, 1.0));
  // Gallery light: a warm pool, a soft falloff to the corners.
  vec2 g = (uv - vec2(0.5, 0.65)) * ASP;
  return col * (0.7 + 0.4 * smoothstep(0.9, 0.0, length(g))) * vec3(1.0, 0.97, 0.9);
}
// A drop of ink falls into a glass tank and blooms down through the water.
// Curling tendrils spread; a second colour follows.
vec3 chInk(vec2 uv, float t) {
  vec2 a = uv * ASP;
  float age = fract(t / 12.0 + 0.25) * 12.0;
  // The water: pale, a little blue, brighter at the top.
  vec3 col = mix(vec3(0.72, 0.8, 0.86), vec3(0.95, 0.97, 0.98), uv.y);
  col += vec3(0.08) * smoothstep(0.1, 0.0, abs(uv.x - 0.2 - uv.y * 0.1)) * 0.6;
  // The drop falls, then the cloud grows and sinks.
  float hit = 0.4;
  vec2 dp = a - vec2(0.667, 1.05 - min(age / hit, 1.0) * 0.3);
  col = mix(col, vec3(0.1, 0.1, 0.4), fill(length(dp / vec2(1.0, 1.4)) - 0.025, PX) * step(age, hit));
  float g = max(age - hit, 0.0);
  vec3 ink = vec3(0.0);
  float dens = 0.0;
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    float gi = max(g - fi * 2.5, 0.0);
    vec2 q = a - vec2(0.667 + 0.1 * fi * sin(fi + t * 0.2), 0.75 - gi * 0.05);
    // Curl the cloud: a warp that grows with age.
    vec2 w = vec2(fbm(q * 3.0 + vec2(t * 0.05, fi * 5.0)), fbm(q * 3.0 + vec2(4.0 + fi, -t * 0.05))) - 0.5;
    q += w * (0.08 + gi * 0.03);
    float rad = 0.05 + gi * 0.04;
    // A mushroom shape: a round cap over a thin trailing stem.
    float cap = length(q * vec2(0.8, 1.2)) - rad;
    float stem = length(vec2(q.x * 3.0, max(q.y, 0.0) * 0.5)) - rad * 0.4;
    float d = min(cap, stem);
    float n = fbm(q * 6.0 - vec2(0.0, t * 0.2) + fi * 3.0);
    float dd = smoothstep(0.06, -0.06, d + (n - 0.5) * 0.15) * smoothstep(0.0, 0.3, gi) * (1.0 - smoothstep(8.0, 11.5, gi + hit + fi * 2.5));
    vec3 ic = i == 0 ? vec3(0.12, 0.15, 0.55) : vec3(0.7, 0.1, 0.45);
    ink = mix(ink, ic * (0.6 + 0.6 * n), dd * (1.0 - dens * 0.4));
    dens = max(dens, dd);
  }
  col = mix(col, ink, dens * 0.92);
  // The glass edges and the water line.
  col = mix(col, vec3(0.5, 0.65, 0.7), step(abs(uv.y - 0.94), 0.012));
  col = mix(col, vec3(0.98), step(0.94, uv.y) * 0.5);
  return col * (0.8 + 0.2 * smoothstep(0.0, 0.1, min(uv.x, 1.0 - uv.x)));
}
// Oil-wheel colours swirl on the wall, a sixties light show.
// Big dye blobs merge and part inside the projector's circle.
vec3 chLiquid(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * ASP, q = p;
  for (int i = 0; i < 3; i++) q += 0.15 * vec2(sin(q.y * 3.0 + t * 0.5 + float(i)), cos(q.x * 3.0 - t * 0.4 + float(i)));
  // Two dye layers in different oils.
  float v1 = fbm(q * 2.2 + t * 0.08);
  float v2 = fbm(rot(t * 0.1) * q * 1.8 - t * 0.06 + 5.0);
  vec3 c1 = hue(fract(0.85 + t * 0.02));
  vec3 c2 = hue(fract(0.15 + t * 0.02));
  vec3 col = vec3(0.1, 0.02, 0.12);
  col = mix(col, c1, smoothstep(0.45, 0.55, v1));
  col = mix(col, c2, smoothstep(0.5, 0.6, v2) * 0.85);
  col = mix(col, c1 * c2 * 2.0, smoothstep(0.5, 0.6, v2) * smoothstep(0.45, 0.55, v1) * 0.6);
  float v3 = fbm(q * 2.6 + vec2(-t * 0.07, 2.0));
  col = mix(col, hue(fract(0.55 + t * 0.02)), smoothstep(0.56, 0.64, v3) * 0.9);
  // Hot white edges where the oils meet.
  col += vec3(1.0, 0.95, 0.8) * smoothstep(0.03, 0.0, abs(v1 - 0.5)) * 0.4;
  // Big air bubbles drifting in the oil.
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    vec2 bc = 0.3 * vec2(sin(t * 0.13 + fi * 1.7), cos(t * 0.11 + fi * 2.3));
    float bd = length(p - bc) - 0.04 - 0.02 * h21(vec2(fi, 1.0));
    col = mix(col, col * 0.4 + vec3(0.3), fill(abs(bd) - 0.008, PX));
    col = mix(col, col * 1.3 + 0.1, fill(bd, PX) * 0.4);
  }
  // The projector circle with a warm edge and a dark wall.
  float r = length(p);
  col *= smoothstep(0.5, 0.46, r);
  col += vec3(1.0, 0.6, 0.2) * smoothstep(0.03, 0.0, abs(r - 0.47)) * 0.35;
  return col + vec3(0.05, 0.02, 0.06) * smoothstep(0.46, 0.7, r);
}
// A modem screeches through its handshake on an old beige computer.
// The scope wave jumps; the front lights blink; the bar creeps on.
vec3 chDialup(vec2 uv, float t) {
  vec2 a = uv * ASP;
  // A desk at night under a lamp.
  vec3 col = mix(vec3(0.12, 0.1, 0.12), vec3(0.25, 0.2, 0.22), uv.y);
  col += vec3(0.3, 0.22, 0.12) * smoothstep(0.9, 0.0, length(a - vec2(0.3, 0.9))) * 0.5;
  col = mix(col, vec3(0.35, 0.22, 0.12) * (0.8 + 0.2 * uv.y / 0.22), step(uv.y, 0.22));
  // The monitor: a beige case, a dark bezel and a green screen.
  vec2 m = a - vec2(0.62, 0.6);
  col *= 1.0 - 0.4 * fill(sdBox(m - vec2(0.03, -0.03), vec2(0.42, 0.36), 0.05), 0.03);
  col = mix(col, vec3(0.82, 0.78, 0.66) * (0.75 + 0.3 * smoothstep(-0.3, 0.3, m.y - m.x * 0.3)), fill(sdBox(m, vec2(0.42, 0.36), 0.05), PX));
  col = mix(col, vec3(0.15, 0.15, 0.14), fill(sdBox(m - vec2(0.0, 0.03), vec2(0.34, 0.27), 0.04), PX));
  vec2 g = (m - vec2(0.0, 0.03)) / vec2(0.31, 0.24);
  float inside = step(max(abs(g.x), abs(g.y)), 1.0);
  vec3 scr = vec3(0.0, 0.08, 0.03) * (1.0 - 0.3 * dot(g, g));
  // The scope: a fat wave that jumps between tones.
  float tone = floor(t * 3.0);
  float fq = 8.0 + 25.0 * h21(vec2(tone, 1.0));
  float amp = 0.25 + 0.3 * h21(vec2(tone, 2.0));
  float wave = sin(g.x * fq + t * 25.0) * amp * (0.5 + 0.5 * vn(vec2(g.x * 4.0 + t * 6.0, 2.0)));
  float trace = smoothstep(0.12, 0.0, abs(g.y - 0.25 - wave * 0.6));
  scr += vec3(0.2, 1.0, 0.35) * trace;
  scr += vec3(0.1, 0.5, 0.2) * smoothstep(0.4, 0.0, abs(g.y - 0.25 - wave * 0.6)) * 0.3;
  // The progress bar below the wave.
  float prog = fract(t * 0.08);
  scr = mix(scr, vec3(0.1, 0.4, 0.15), step(abs(g.y + 0.55), 0.12) * step(abs(g.x), 0.8));
  scr = mix(scr, vec3(0.3, 1.0, 0.4), step(abs(g.y + 0.55), 0.08) * step(-0.76, g.x) * step(g.x, -0.76 + 1.52 * prog));
  scr += vec3(0.15) * smoothstep(0.3, 0.0, length(g - vec2(-0.5, 0.6)));
  col = mix(col, scr, inside);
  // The modem box on the desk with big front lights.
  vec2 b = a - vec2(0.62, 0.12);
  col = mix(col, vec3(0.2, 0.2, 0.22) * (0.7 + 0.4 * smoothstep(-0.05, 0.05, b.y)), fill(sdBox(b, vec2(0.38, 0.065), 0.02), PX));
  for (int i = 0; i < 6; i++) {
    float on = step(0.45, h21(vec2(float(i), floor(t * 6.0))));
    vec3 lc = i < 2 ? vec3(1.0, 0.2, 0.15) : vec3(0.25, 1.0, 0.3);
    vec2 lp = b - vec2(-0.25 + float(i) * 0.1, 0.0);
    col = mix(col, mix(lc * 0.2, lc, on), fill(length(lp) - 0.022, PX));
    col += lc * on * smoothstep(0.06, 0.0, length(lp)) * 0.3;
  }
  return col;
}
// A crash screen on an office monitor: a big frown, blocks of text,
// and a counter that climbs to a hundred and starts over.
vec3 chCrashScreen(vec2 uv, float t) {
  vec2 a = uv * ASP;
  vec3 col = vec3(0.05, 0.36, 0.78);
  // A soft glow and a darker edge, like an old panel.
  vec2 c = (uv - 0.5) * 2.0;
  col *= 1.0 - 0.25 * dot(c * c, c * c);
  col += vec3(0.08, 0.1, 0.15) * smoothstep(1.0, 0.0, length(c - vec2(-0.3, 0.4)));
  // The frown: two bold eyes and a down-turned mouth.
  vec2 f = a - vec2(0.3, 0.68);
  col = mix(col, vec3(1.0), fill(min(length(f - vec2(-0.07, 0.07)), length(f - vec2(0.07, 0.07))) - 0.03, PX));
  float mouth = abs(length(f - vec2(0.0, -0.17)) - 0.13) - 0.022;
  col = mix(col, vec3(1.0), fill(max(mouth, -(f.y + 0.06)), PX));
  // Blocks of text, each a row of bold word bars.
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float y = 0.42 - fi * 0.1;
    vec2 q = vec2(a.x - 0.15, uv.y - y);
    float wlen = fract(q.x * 6.0 + h21(vec2(fi, 2.0)));
    float bar = step(abs(q.y), 0.022) * step(0.0, q.x) * step(q.x, 0.6 + 0.4 * h21(vec2(fi, 1.0))) * step(0.18, wlen);
    col = mix(col, vec3(0.85, 0.9, 1.0), bar);
  }
  // The percent counter: two big digits and a bold percent sign.
  float pc = min(floor(mod(t * 4.0 + 10.0, 120.0)), 99.0);
  vec2 dp = a - vec2(0.15, 0.06);
  float dig = max(seg7(dp / 0.07, int(pc / 10.0)), seg7((dp - vec2(0.09, 0.0)) / 0.07, int(mod(pc, 10.0))));
  col = mix(col, vec3(1.0), dig);
  vec2 pp = dp - vec2(0.24, 0.07);
  float pct = min(min(length(pp - vec2(-0.025, 0.035)), length(pp - vec2(0.025, -0.035))) - 0.016, sdSeg(pp, vec2(-0.03, -0.05), vec2(0.03, 0.05)) - 0.009);
  col = mix(col, vec3(1.0), fill(pct, PX));
  return col;
}
vec3 channel(int ch, vec2 uv, float t, float s, vec2 look) {
  if (ch == 125) return chLightning(uv, t);
  if (ch == 126) return chReef(uv, t);
  if (ch == 127) return chPenguins(uv, t);
  if (ch == 128) return chBees(uv, t);
  if (ch == 129) return chMushrooms(uv, t);
  if (ch == 130) return chStarlings(uv, t);
  if (ch == 131) return chDice(uv, t);
  if (ch == 132) return chPuppets(uv, t);
  if (ch == 133) return chPaint(uv, t);
  if (ch == 134) return chBalloon(uv, t);
  if (ch == 135) return chRobot(uv, t);
  if (ch == 136) return chWheel(uv, t);
  if (ch == 137) return chPinball(uv, t);
  if (ch == 138) return chClaw(uv, t);
  if (ch == 139) return chRacer(uv, t);
  if (ch == 140) return chDarts(uv, t);
  if (ch == 141) return chBoxing(uv, t);
  if (ch == 142) return chSwim(uv, t);
  if (ch == 143) return chGolf(uv, t);
  if (ch == 144) return chMoire(uv, t);
  if (ch == 145) return chPrimary(uv, t);
  if (ch == 146) return chInk(uv, t);
  if (ch == 147) return chLiquid(uv, t);
  if (ch == 148) return chDialup(uv, t);
  if (ch == 149) return chCrashScreen(uv, t);
  return chSnow(uv, t);
}
`,
`const vec2 ASP = vec2(4.0 / 3.0, 1.0);
const float PX = 1.0 / 120.0;
// Static: grain at tile pixels, a rolling bright band, a tearing sync line.
vec3 chSnow(vec2 uv, float t) {
  float f = mod(floor(t * 30.0), 97.0);
  // The sync tears: one line band slips sideways for a moment.
  float tear = step(0.92, h21(vec2(floor(t * 2.0), 5.0))) * smoothstep(0.06, 0.0, abs(uv.y - h21(vec2(floor(t * 2.0), 6.0))));
  vec2 px = floor((uv + vec2(tear * 0.08, 0.0)) * vec2(160.0, 120.0));
  float n = h21(px + f * vec2(17.0, 23.0));
  float l = h21(vec2(px.y, f));
  n = mix(n, l, 0.22);
  // A soft bright band rolls up the screen.
  float roll = 0.8 + 0.2 * sin((uv.y + t * 0.4) * 6.283) + 0.15 * smoothstep(0.1, 0.0, abs(fract(uv.y - t * 0.15) - 0.5));
  // A faint colour fringe, as on an old set.
  float c = h21(px + f * vec2(29.0, 7.0));
  vec3 col = vec3(n) + (vec3(c, 0.5, 1.0 - c) - 0.5) * 0.08;
  // The tube is darker at its edges.
  vec2 e = uv - 0.5;
  return col * roll * (1.0 - 0.6 * dot(e, e));
}
float sdHeart(vec2 p) {
  p.x = abs(p.x);
  if (p.y + p.x > 1.0) return sqrt(dot(p - vec2(0.25, 0.75), p - vec2(0.25, 0.75))) - sqrt(2.0) / 4.0;
  vec2 a = p - vec2(0.0, 1.0), b = p - 0.5 * max(p.x + p.y, 0.0);
  return sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y);
}
// A seven-segment digit in a box one wide and two tall.
float seg7(vec2 p, int d) {
  int m = d == 0 ? 63 : d == 1 ? 6 : d == 2 ? 91 : d == 3 ? 79 : d == 4 ? 102 : d == 5 ? 109 : d == 6 ? 125 : d == 7 ? 7 : d == 8 ? 127 : 111;
  float c = 0.0;
  if ((m & 1) != 0) c = max(c, fill(sdBox(p - vec2(0.5, 1.9), vec2(0.36, 0.08), 0.04), 0.03));
  if ((m & 2) != 0) c = max(c, fill(sdBox(p - vec2(0.9, 1.45), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 4) != 0) c = max(c, fill(sdBox(p - vec2(0.9, 0.55), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 8) != 0) c = max(c, fill(sdBox(p - vec2(0.5, 0.1), vec2(0.36, 0.08), 0.04), 0.03));
  if ((m & 16) != 0) c = max(c, fill(sdBox(p - vec2(0.1, 0.55), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 32) != 0) c = max(c, fill(sdBox(p - vec2(0.1, 1.45), vec2(0.08, 0.36), 0.04), 0.03));
  if ((m & 64) != 0) c = max(c, fill(sdBox(p - vec2(0.5, 1.0), vec2(0.36, 0.08), 0.04), 0.03));
  return c;
}
float stars2(vec2 uv, float k) { return step(k, h21(floor(uv * vec2(160.0, 120.0)))); }
// Film grain for the old-footage channels.
float grain(vec2 uv, float t, float k) { return 1.0 - k + 2.0 * k * h21(floor(uv * vec2(160.0, 120.0)) + floor(t * 20.0)); }
// Lights out: the night side of the Earth goes dark, region by region.
// A thin blue rim of air; a green aurora that fades with the lights.
vec3 chLightsOut(vec2 uv, float t) {
  vec2 p = (uv - vec2(0.5, -0.75)) * ASP;
  float r = length(p), R = 1.2, ph = fract(t / 40.0 + 0.1);
  vec2 sg = uv * vec2(40.0, 30.0);
  float st = step(0.9, h21(floor(sg))) * fill(length(fract(sg) - 0.5) - 0.12, 0.08);
  vec3 col = vec3(0.0, 0.0, 0.02) + st * 0.5;
  if (r < R) {
    vec2 s = p * 3.0 + vec2(t * 0.01, 0.0);
    float land = smoothstep(0.45, 0.52, fbm(s * 0.8 + 2.0));
    // The globe curves away at the limb.
    float lim = sqrt(max(1.0 - (r / R) * (r / R), 0.0));
    col = mix(vec3(0.0, 0.015, 0.04), vec3(0.025, 0.03, 0.035), land) * (0.5 + 0.5 * lim);
    // City clusters: glowing blobs that go out region by region.
    float cities = smoothstep(0.55, 0.75, fbm(s * 2.5 + 7.0)) * land;
    float region = h21(floor(s * 1.2));
    float lit = step(ph, region * 0.9);
    float glow = cities * lit * (0.75 + 0.25 * vn(s * 12.0));
    col += vec3(1.0, 0.72, 0.32) * glow * (0.4 + 0.6 * lim);
    col += vec3(1.0, 0.6, 0.25) * smoothstep(0.3, 0.7, fbm(s * 2.5 + 7.0)) * land * lit * 0.15;
  }
  // The air rim, dimming as the lights go.
  col += vec3(0.15, 0.35, 0.8) * smoothstep(0.05, 0.0, abs(r - R - 0.01)) * (1.0 - ph * 0.7);
  // An aurora curtain above the limb.
  float au = smoothstep(0.25, 0.0, r - R - 0.05) * step(R, r) * (0.5 + 0.5 * sin(atan(p.y, p.x) * 18.0 + t * 0.6 + fbm(p * 4.0) * 4.0));
  return col + vec3(0.1, 0.9, 0.5) * au * 0.35 * (1.0 - ph);
}
// A hospital ward under fluorescent tubes; one tube stutters.
// Beds line both walls; the counter in the corner never stops.
vec3 chWard(vec2 uv, float t) {
  float hz = 0.5;
  // One tube stutters, slower than three times a second.
  float stut = 0.7 + 0.3 * step(0.25, h21(vec2(floor(t * 2.5), 3.0)));
  vec2 c = (uv - vec2(0.5, hz)) * ASP;
  // Walls, ceiling and a glossy floor in one-point perspective.
  vec3 col = vec3(0.68, 0.74, 0.7) * (0.75 + 0.25 * (1.0 - abs(c.x)));
  float ceil0 = step(hz, uv.y) * step(abs(c.x) * 1.0, (uv.y - hz) * 1.6);
  col = mix(col, vec3(0.8, 0.83, 0.8), ceil0);
  float flr = step(uv.y, hz) * step(abs(c.x), (hz - uv.y) * 1.6);
  col = mix(col, vec3(0.45, 0.52, 0.5) * (0.7 + 0.5 * (hz - uv.y)), flr);
  col = mix(col, vec3(0.3, 0.42, 0.4), step(abs(uv.y - hz + abs(c.x) / 1.6 * 1.0), 0.008) * step(uv.y, hz));
  // The far door: a dark green rectangle.
  col = mix(col, vec3(0.12, 0.25, 0.2), step(abs(c.x), 0.07) * step(abs(uv.y - hz - 0.04), 0.1));
  // Ceiling tubes, nearest first; the second one stutters.
  for (int i = 0; i < 4; i++) {
    float z = 1.0 + float(i) * 0.9;
    float y = hz + 0.45 / z;
    float w = 0.16 / z;
    float lamp = step(abs(c.x), w) * step(abs(uv.y - y), 0.03 / z);
    float s = i == 1 ? stut : 1.0;
    col = mix(col, vec3(1.0, 1.0, 0.95) * s, lamp);
    col += vec3(0.2, 0.25, 0.2) * smoothstep(0.15 / z, 0.0, length(vec2(c.x / w * 0.08, uv.y - y))) * s * 0.4;
  }
  col = mix(col, col * (0.85 + 0.15 * stut), smoothstep(0.6, 0.0, abs(uv.y - hz - 0.25)) * 0.5);
  // Beds on both sides, far ones first.
  for (int i = 3; i >= 0; i--) {
    float z = 1.0 + float(i) * 0.8;
    float sc = 1.0 / z;
    for (int side = 0; side < 2; side++) {
      float sx = side == 0 ? -1.0 : 1.0;
      vec2 q = (uv - vec2(0.5 + sx * 0.33 * sc, hz - 0.3 * sc)) / sc;
      q.x *= sx;
      // The frame, the blanket, the pillow and a shape under the sheet.
      col = mix(col, vec3(0.25, 0.27, 0.28), step(abs(q.x), 0.13) * step(abs(q.y - 0.02), 0.05));
      col = mix(col, vec3(0.6, 0.75, 0.8) * (0.8 + 0.2 * step(0.0, q.y - 0.07)), step(abs(q.x), 0.125) * step(abs(q.y - 0.07), 0.025));
      col = mix(col, vec3(0.92, 0.94, 0.95), step(abs(q.x + 0.09), 0.04) * step(abs(q.y - 0.1), 0.02));
      float body = step(length((q - vec2(0.02, 0.1)) / vec2(3.5, 1.0)), 0.028) * step(0.4, h21(vec2(float(i), float(side))));
      col = mix(col, vec3(0.7, 0.82, 0.86), body);
      // A drip stand by the head of the bed.
      col = mix(col, vec3(0.6), step(abs(q.x + 0.17), 0.006) * step(abs(q.y - 0.12), 0.12));
      col = mix(col, vec3(0.85, 0.9, 0.95), step(length((q - vec2(-0.17, 0.23)) / vec2(1.0, 1.5)), 0.025));
    }
  }
  // The counter: big red digits on a black panel.
  float n = floor(t * 3.0 + 1000.0);
  vec2 cp = uv * ASP - vec2(0.88, 0.8);
  col = mix(col, vec3(0.04), step(abs(cp.x - 0.17), 0.21) * step(abs(cp.y - 0.06), 0.1));
  for (int i = 0; i < 4; i++) col = mix(col, vec3(0.95, 0.12, 0.08), seg7((cp - vec2(float(i) * 0.09, 0.0)) / 0.058, int(mod(floor(n / pow(10.0, float(3 - i))), 10.0))));
  return col;
}
// Ash: a broken skyline at dusk, distant flashes, ash falling on one figure.
// Fires glow in the ruins; the figure stands still and watches.
vec3 chAsh(vec2 uv, float t) {
  vec2 a = uv * ASP;
  // A far flash about every three seconds, lighting the sky only.
  float k = floor(t * 0.35), flash = step(0.55, h21(vec2(k, 1.0))) * exp(-fract(t * 0.35) * 8.0);
  float fx = 0.2 + 0.6 * h21(vec2(k, 2.0));
  vec3 col = mix(vec3(0.45, 0.25, 0.18), vec3(0.12, 0.1, 0.13), uv.y);
  col += vec3(0.7, 0.55, 0.4) * flash * smoothstep(0.7, 0.0, length((uv - vec2(fx, 0.3)) * vec2(1.0, 1.6))) * 0.8;
  // A low red sun behind the smoke.
  col = mix(col, vec3(0.85, 0.35, 0.15), fill(length(a - vec2(1.0, 0.45)) - 0.09, 0.02) * 0.7);
  // The far ruins: broken towers, hazy.
  float bx = floor(a.x * 7.0);
  float bf = fract(a.x * 7.0);
  float h = 0.25 + 0.25 * h21(vec2(bx, 2.0));
  h -= 0.12 * step(0.5, h21(vec2(bx, 9.0))) * smoothstep(0.2, 0.8, abs(bf - h21(vec2(bx, 4.0))));
  h -= 0.04 * step(0.5, fract(bf * 3.0 + h21(vec2(bx, 6.0))));
  col = mix(col, vec3(0.2, 0.14, 0.13), step(uv.y, h) * step(0.08, bf) * step(bf, 0.92));
  // Window holes: some dark, a few lit by fires inside.
  vec2 wg = vec2(bf * 4.0, uv.y * 14.0);
  vec2 wf = abs(fract(wg) - 0.5);
  float win = step(wf.x, 0.22) * step(wf.y, 0.25) * step(uv.y, h - 0.04) * step(0.14, bf) * step(bf, 0.86) * step(0.12, uv.y);
  float fire = step(0.86, h21(floor(wg) + bx * 7.0));
  col = mix(col, mix(vec3(0.08, 0.06, 0.06), vec3(1.0, 0.45, 0.1) * (0.7 + 0.3 * sin(t * 6.0 + bx * 3.0 + wg.y)), fire), win);
  // A smoke column rises from one fire and leans in the wind.
  vec2 sp = a - vec2(0.45, 0.35);
  float smoke = smoothstep(0.5, 0.75, fbm(vec2(sp.x * 4.0 - sp.y * 1.5, sp.y * 3.0 - t * 0.25))) * smoothstep(0.25, 0.0, abs(sp.x - sp.y * 0.4)) * step(0.0, sp.y);
  col = mix(col, vec3(0.12, 0.1, 0.1), smoke * 0.8);
  // The near rubble ground.
  float gr = 0.12 + 0.03 * sin(a.x * 9.0) + 0.02 * sin(a.x * 23.0);
  col = mix(col, vec3(0.08, 0.065, 0.06), step(uv.y, gr));
  // The figure in a long coat, lit on one edge by the fires.
  vec2 p = (a - vec2(0.36, gr - 0.01)) / 1.6;
  float fig = min(length(p - vec2(0.0, 0.17)) - 0.02, sdBox(p - vec2(0.0, 0.08), vec2(0.022 + (0.08 - p.y) * 0.08, 0.07), 0.012));
  col = mix(col, vec3(0.02), fill(fig, PX));
  col += vec3(0.6, 0.25, 0.08) * (smoothstep(0.0, -0.006, fig) - smoothstep(-0.006, -0.014, fig)) * step(0.0, p.x) * 0.8;
  // Ash flakes: soft grey specks that drift and turn.
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    vec2 q = a * vec2(16.0, 12.0) + vec2(sin(t * 0.3 + fi + a.y * 3.0) * 1.5, t * (1.0 + fi * 0.8));
    vec2 c = floor(q);
    vec2 o = fract(q) - 0.5 - (vec2(h21(c + 3.0), h21(c + 5.0)) - 0.5) * 0.4;
    float on = step(0.8, h21(c + fi * 17.0));
    col = mix(col, vec3(0.7, 0.68, 0.64), on * fill(length(o * vec2(1.0, 1.8 + sin(t * 2.0 + c.x))) - 0.13, 0.08) * (0.6 + 0.3 * fi));
  }
  return col * grain(uv, t, 0.04);
}
// Watcher: rows of people; a red eye opens and they turn grey, one by one.
// Each grey one lifts its face to the eye.
vec3 chWatcher(vec2 uv, float t) {
  vec2 a = uv * ASP;
  float ph = fract(t / 30.0 + 0.2);
  vec3 col = mix(vec3(0.03, 0.03, 0.04), vec3(0.1, 0.05, 0.06), uv.y);
  // The eye: a lid that opens wide, a red iris that looks about.
  vec2 e = a - vec2(0.667, 0.84);
  float open = smoothstep(0.0, 0.08, ph) * (1.0 - step(0.97, fract(t * 0.23)));
  col += vec3(0.4, 0.02, 0.02) * smoothstep(0.4, 0.0, length(e * vec2(0.6, 1.0))) * open;
  float lid = length(e / vec2(1.0, max(open, 0.02) * 0.42)) - 0.14;
  col = mix(col, vec3(0.92, 0.88, 0.85) * (0.75 + 0.25 * smoothstep(0.06, -0.06, e.y)), fill(lid, PX) * step(0.02, open));
  vec2 pupil = e - vec2(0.05 * sin(t * 0.4), 0.0);
  col = mix(col, vec3(0.85, 0.05, 0.08), fill(length(pupil) - 0.05, PX) * step(lid, 0.0));
  col = mix(col, vec3(0.0), fill(length(pupil) - 0.022, PX) * step(lid, 0.0));
  col = mix(col, vec3(1.0), fill(length(pupil - vec2(-0.015, 0.015)) - 0.009, PX) * step(lid, 0.0));
  // Three rows of busts, the back row smaller and darker.
  for (int r = 2; r >= 0; r--) {
    float fr = float(r);
    float sc = 1.0 - fr * 0.18;
    float n = 7.0 + fr;
    float y0 = 0.05 + fr * 0.17;
    vec2 q = vec2(a.x / ASP.x * n, (uv.y - y0) / sc);
    float cx = floor(q.x);
    vec2 f = vec2((fract(q.x) - 0.5) / n * ASP.x / sc, q.y);
    float grey = step(h21(vec2(cx, fr)), ph * 1.15);
    float up = grey * 0.02;
    float head = length(f - vec2(0.0, 0.17 + up)) - 0.055;
    float body = max(length((f - vec2(0.0, 0.0)) / vec2(1.5, 1.0)) - 0.1, f.y - 0.1);
    float d = min(head, body);
    vec3 skin = vec3(0.75, 0.58, 0.48) * (0.75 + 0.25 * h21(vec2(cx, fr + 3.0)));
    vec3 coat = hue(h21(vec2(cx, fr + 7.0))) * 0.4 + 0.1;
    vec3 pc = mix(coat, skin, step(head, 0.0));
    pc = mix(pc, vec3(0.35) * (0.8 + 0.2 * step(head, 0.0)), grey);
    pc *= (0.6 + 0.5 * smoothstep(-0.05, 0.05, f.x + 0.02)) * (1.0 - fr * 0.2);
    col = mix(col, pc, fill(d, PX));
    // Grey faces turn up and show the eye's red in theirs.
    col = mix(col, vec3(0.8, 0.05, 0.05), grey * fill(min(length(f - vec2(-0.02, 0.19 + up)), length(f - vec2(0.02, 0.19 + up))) - 0.011, PX) * step(0.02, open));
  }
  return col;
}
// Wilt: a flower in a glass by the window; the day passes, it bows, the light goes.
// A petal falls near the end; the window turns to night.
vec3 chWilt(vec2 uv, float t) {
  vec2 a = uv * ASP;
  float ph = fract(t / 40.0 + 0.1), dusk = smoothstep(0.3, 1.0, ph);
  // A plain wall; a warm patch of sun slides across it as the day goes.
  vec3 col = mix(vec3(0.78, 0.72, 0.6), vec3(0.06, 0.06, 0.08), dusk);
  vec2 sp = a - vec2(0.3 - ph * 0.4, 0.55);
  col += vec3(0.22, 0.16, 0.06) * smoothstep(0.24, 0.12, abs(sp.x)) * smoothstep(0.3, 0.16, abs(sp.y)) * (1.0 - dusk);
  // The window: sky from day to night, a moving sun, a bold frame.
  vec2 w = a - vec2(0.95, 0.62);
  vec3 sky = mix(mix(vec3(0.6, 0.78, 0.95), vec3(0.95, 0.55, 0.3), smoothstep(0.2, 0.6, ph)), vec3(0.06, 0.05, 0.15), smoothstep(0.55, 0.9, ph));
  sky = mix(sky, vec3(1.0, 0.85, 0.5), fill(length(w - vec2(0.1 - ph * 0.3, 0.15 - ph * 0.4)) - 0.05, PX) * (1.0 - smoothstep(0.6, 0.8, ph)));
  float inWin = step(abs(w.x), 0.22) * step(abs(w.y), 0.28);
  col = mix(col, sky, inWin);
  float bars = step(abs(w.x), 0.014) * step(abs(w.y), 0.28) + step(abs(w.y), 0.014) * step(abs(w.x), 0.22);
  float frame = step(abs(w.x), 0.24) * step(abs(w.y), 0.3) * (1.0 - inWin);
  col = mix(col, mix(vec3(0.9, 0.88, 0.82), vec3(0.12), dusk), min(bars * inWin + frame, 1.0));
  // The table top and its front edge.
  col = mix(col, mix(vec3(0.5, 0.36, 0.25), vec3(0.08, 0.06, 0.05), dusk), step(uv.y, 0.25));
  col = mix(col, mix(vec3(0.35, 0.24, 0.16), vec3(0.05), dusk), step(uv.y, 0.2));
  // The glass: clear, with water and a bright edge.
  vec2 p = (a - vec2(0.4, 0.22)) / 1.5;
  float gl = sdBox(p - vec2(0.0, 0.06), vec2(0.04, 0.06), 0.008);
  vec3 gc = mix(vec3(0.85, 0.9, 0.95), vec3(0.15), dusk);
  col = mix(col, mix(col, gc, 0.35), fill(gl, PX));
  col = mix(col, mix(col, vec3(0.5, 0.7, 0.8) * (1.0 - dusk * 0.8), 0.35), fill(max(gl, p.y - 0.08), PX));
  col = mix(col, gc, fill(abs(gl) - 0.004, PX) * 0.6);
  // The stem bows as the hours pass.
  float bow = smoothstep(0.1, 0.8, ph) * 1.6, stem = 1e9;
  vec2 prev = vec2(0.0, 0.02);
  for (int i = 1; i <= 8; i++) {
    float u = float(i) / 8.0, an = bow * u * u;
    vec2 q = prev + vec2(sin(an), cos(an)) * 0.045;
    stem = min(stem, sdSeg(p, prev, q));
    prev = q;
  }
  col = mix(col, mix(vec3(0.25, 0.55, 0.2), vec3(0.35, 0.28, 0.1), ph) * (1.0 - dusk * 0.7), fill(stem - 0.008, PX));
  // A leaf halfway up.
  vec2 lq = rot(-0.6 - bow * 0.3) * (p - vec2(0.012 + bow * 0.03, 0.18));
  col = mix(col, mix(vec3(0.3, 0.6, 0.25), vec3(0.4, 0.33, 0.12), ph) * (1.0 - dusk * 0.7), fill(length(lq / vec2(1.0, 0.4) - vec2(0.03, 0.0)) - 0.03, PX));
  // The bloom: five round petals and a gold heart, fading as it wilts.
  vec3 petal = mix(vec3(0.9, 0.15, 0.25), vec3(0.4, 0.15, 0.12), ph) * (1.0 - dusk * 0.7);
  for (int i = 0; i < 5; i++) {
    float an = float(i) / 5.0 * 2.0 * PI + bow;
    vec2 pp = p - prev - vec2(cos(an), sin(an)) * 0.032;
    col = mix(col, petal * (0.8 + 0.3 * smoothstep(0.03, -0.03, pp.x - pp.y)), fill(length(pp / vec2(1.0, 0.75)) - 0.026 * (1.0 - ph * 0.4), PX));
  }
  col = mix(col, mix(vec3(1.0, 0.8, 0.2), vec3(0.4, 0.3, 0.1), ph) * (1.0 - dusk * 0.7), fill(length(p - prev) - 0.016, PX));
  // One petal falls and lies on the table.
  float fall = smoothstep(0.55, 0.7, ph);
  vec2 fp = mix(prev + vec2(0.03, 0.0), vec2(0.16, -0.01), fall);
  fp.x += 0.02 * sin(fall * 12.0) * (1.0 - fall);
  col = mix(col, petal * 0.85, fill(length((p - fp) / vec2(1.0, mix(0.75, 0.4, fall))) - 0.024, PX) * step(0.55, ph));
  return col * grain(uv, t, 0.03);
}
vec3 channel(int ch, vec2 uv, float t, float s, vec2 look) {
  if (ch == 150) return chLightsOut(uv, t);
  if (ch == 151) return chWard(uv, t);
  if (ch == 152) return chAsh(uv, t);
  if (ch == 153) return chWatcher(uv, t);
  if (ch == 154) return chWilt(uv, t);
  return chSnow(uv, t);
}
`
];

// Programme names, in channel order; the last is static.
export const NAMES = [
  "Colour bars", "Bounce", "Ocean", "Heart", "Cube", "Test card",
  "Fish", "Eye", "Radar", "Lava", "Tree", "Weather",
  "Clock", "Countdown", "Warp", "Paddles", "Equaliser", "Scope",
  "Kaleidoscope", "Plasma", "Rain", "Fireplace", "Jellyfish", "Moon",
  "Planet", "Tunnel", "Snake", "Blocks", "Snowy hills", "Skyline",
  "Highway", "Lighthouse", "Fireworks", "Mandala", "Cat", "Record",
  "Metronome", "Waves", "Checkers", "Spiral", "Sunrise", "Bubbles",
  "Globe", "Traffic light", "Heart monitor", "News", "Lottery", "Volcano",
  "Butterfly", "Saucer", "Night raid", "Bombers", "Barrage", "Searchlights",
  "Battleship", "Late film", "Steamy window", "Smooth jazz", "Teleshop", "Hallway",
  "Woods", "Tornado", "Earthquake", "Tsunami", "Crash", "Shades",
  "Buffering", "Adverts", "Claude", "Submarine", "Fruit bowl", "Do not disturb",
  "Lovers' lane", "Banana", "Bubbly", "Burlesque", "Under the covers", "Lips",
  "Art house", "Washing line", "Keyhole", "Test blast", "Virus", "Malware",
  "Cooking", "Football", "Tennis", "Bowling", "Rubber duck", "Whale",
  "Lift-off", "Aurora", "Disco", "Slots", "Terminal", "Aerobics",
  "Octopus", "Caravan", "Ski jump", "Candle", "Hot tub", "Call now",
  "Waterbed", "Strawberry", "Motel", "Hourglass", "Statue", "Lipstick",
  "Snow face", "Doll", "Rocking chair", "Graveyard", "3 a.m.", "Wildfire",
  "Oil spill", "Melting ice", "Inflation", "Election night", "Gridlock", "Black hole",
  "Asteroids", "Alien news", "Station", "Rover", "Wormhole", "Lightning",
  "Coral reef", "Penguins", "Bees", "Mushrooms", "Starlings", "Dice",
  "Sock puppets", "Paint drips", "Lost balloon", "Robot dance", "Prize wheel", "Pinball",
  "Claw machine", "Pixel racer", "Darts", "Shadow boxing", "Swimming", "Golf",
  "Moiré", "Primary blocks", "Ink", "Light show", "Dial-up", "Crash screen",
  "Lights out", "Ward", "Ash", "Watcher", "Wilt", "Static",
];
export const NCH = NAMES.length;
export const SNOW = NCH - 1;
// Static lives in every group; it uses the first.
export const groupOf = ch => (ch >= SNOW ? 0 : Math.floor(ch / GROUP));

// Each channel's average colour tints the light on the tree.
export const CH_LIGHT = [
  [0.4,  0.35,  0.37], [0.33,  0.21,  0.52], [0.95,  0.48,  0.41], [0.49,  0.1,  0.25], [0.41,  0.16,  0.56], [0.51,  0.5,  0.56],
  [0.15,  0.47,  0.61], [0.83,  0.64,  0.58], [0.07, 0.25, 0.13], [0.82, 0.38, 0.15], [0.27, 0.14, 0.36], [0.35, 0.51, 0.4],
  [0.51, 0.5, 0.46], [0.47, 0.41, 0.36], [0.11, 0.14, 0.26], [0.15, 0.43, 0.22], [0.2, 0.35, 0.11], [0.06, 0.24, 0.14],
  [0.11, 0.23, 0.59], [0.43, 0.44, 0.43], [0.15, 0.15, 0.27], [0.41, 0.13, 0.03], [0.36, 0.16, 0.4], [0.2, 0.21, 0.21],
  [0.25, 0.18, 0.12], [0.2, 0.21, 0.51], [0.29, 0.57, 0.16], [0.28, 0.34, 0.35], [0.6, 0.58, 0.7], [0.3, 0.19, 0.32],
  [0.32, 0.14, 0.26], [0.17, 0.17, 0.27], [0.42, 0.49, 0.42], [0.45, 0.3, 0.29], [0.61, 0.46, 0.33], [0.21, 0.13, 0.11],
  [0.33, 0.25, 0.19], [0.36, 0.28, 0.43], [0.61, 0.23, 0.44], [0.41, 0.41, 0.4], [0.74, 0.53, 0.4], [0.13, 0.32, 0.48],
  [0.09, 0.35, 0.29], [0.16, 0.18, 0.14], [0.15, 0.24, 0.16], [0.25, 0.33, 0.52], [0.29, 0.18, 0.39], [0.56, 0.2, 0.07],
  [0.62, 0.78, 0.68], [0.13, 0.22, 0.19], [0.21, 0.6, 0.19], [0.71, 0.45, 0.32], [0.42, 0.39, 0.34], [0.17, 0.18, 0.25],
  [0.45, 0.48, 0.51], [0.64, 0.55, 0.42], [0.8, 0.45, 0.3], [0.44, 0.2, 0.49], [0.85, 0.67, 0.83], [0.27, 0.27, 0.23],
  [0.11, 0.13, 0.18], [0.31, 0.39, 0.26], [0.66, 0.6, 0.53], [0.62, 0.7, 0.72], [0.6, 0.12, 0.1], [0.62, 0.51, 0.31],
  [0.2, 0.3, 0.35], [0.4, 0.55, 0.55], [0.89, 0.74, 0.63], [0.06, 0.2, 0.26], [0.89, 0.6, 0.6], [0.47, 0.3, 0.25],
  [0.11, 0.11, 0.22], [0.44, 0.15, 0.21], [0.29, 0.12, 0.19], [0.65, 0.39, 0.25], [0.39, 0.22, 0.22], [0.52, 0.07, 0.16],
  [0.42, 0.26, 0.23], [0.69, 0.7, 0.69], [0.36, 0.21, 0.12], [0.69, 0.69, 0.69], [0.12, 0.2, 0.16], [0.23, 0.5, 0.51],
  [0.78, 0.78, 0.75], [0.24, 0.49, 0.25], [0.3, 0.5, 0.42], [0.33, 0.24, 0.24], [0.72, 0.81, 0.86], [0.54, 0.62, 0.75],
  [0.66, 0.59, 0.65], [0.08, 0.45, 0.3], [0.36, 0.15, 0.37], [0.7, 0.39, 0.37], [0.09, 0.35, 0.11], [0.69, 0.49, 0.78],
  [0.1, 0.27, 0.36], [0.77, 0.43, 0.35], [0.68, 0.75, 0.88], [0.35, 0.25, 0.22], [0.38, 0.25, 0.3], [0.66, 0.21, 0.43],
  [0.35, 0.19, 0.15], [0.83, 0.62, 0.63], [0.16, 0.11, 0.18], [0.32, 0.22, 0.14], [0.46, 0.35, 0.28], [0.77, 0.51, 0.53],
  [0.37, 0.38, 0.4], [0.26, 0.2, 0.18], [0.09, 0.1, 0.12], [0.36, 0.06, 0.05], [0.1, 0.07, 0.09], [0.54, 0.15, 0.03],
  [0.35, 0.36, 0.38], [0.79, 0.77, 0.81], [0.41, 0.31, 0.27], [0.17, 0.19, 0.36], [0.11, 0.04, 0.04], [0.37, 0.17, 0.26],
  [0.19, 0.16, 0.16], [0.28, 0.24, 0.25], [0.09, 0.12, 0.23], [0.86, 0.58, 0.41], [0.18, 0.17, 0.37], [0.09, 0.09, 0.13],
  [0.12, 0.36, 0.5], [0.55, 0.69, 0.84], [0.69, 0.48, 0.19], [0.18, 0.22, 0.16], [0.81, 0.59, 0.49], [0.15, 0.31, 0.15],
  [0.53, 0.56, 0.52], [0.86, 0.55, 0.57], [0.56, 0.72, 0.87], [0.19, 0.11, 0.26], [0.4, 0.22, 0.36], [0.28, 0.23, 0.47],
  [0.5, 0.37, 0.51], [0.33, 0.42, 0.3], [0.25, 0.21, 0.15], [0.32, 0.26, 0.31], [0.28, 0.64, 0.86], [0.32, 0.6, 0.28],
  [0.55, 0.53, 0.56], [0.53, 0.45, 0.38], [0.57, 0.63, 0.72], [0.45, 0.29, 0.49], [0.43, 0.43, 0.29], [0.13, 0.36, 0.74],
  [0.09, 0.11, 0.08], [0.59, 0.64, 0.61], [0.33, 0.18, 0.14], [0.31, 0.21, 0.22], [0.4, 0.35, 0.3], [0.43, 0.43, 0.43],
];

// Each channel calls up the big picture closest to it.
// 0 eye, 1 sun, 2 spiral, 3 bars, 4 night raid, 5 heart, 6 flatline.
export const BIG_OF = [3,  1,  1,  2,  2,  3,  2,  0,  2,  2,  2,  2,  3,  3,  2,  3,  3,  2,  2,  2,  2,  1,  2,  1,  1,  2,  3,  3,  1,  2,  2,  1,  2,  2,  0,  2,  3,  2,  2,  2,  1,  2,  2,  3,  3,  3,  2,  1,  1,  2,  4,  4,  4,  4,  4,  1,  1,  2,  3,  0,  0,  2,  3,  2,  3,  1,  3,  2,  1,  2,  5,  5,  5,  5,  5,  5,  5,  5,  5,  5,  5,  4,  2,  3,  1,  3,  3,  3,  1,  2,  2,  2,  2,  3,  3,  1,  2,  1,  2,  1,  5,  5,  5,  5,  5,  5,  5,  5,  0,  0,  0,  0,  0,  4,  2,  2,  3,  3,  2,  2,  2,  2,  2,  2,  2,  2,  2,  1,  1,  2,  2,  3,  1,  2,  1,  3,  2,  3,  1,  3,  3,  3,  1,  1,  2,  3,  2,  2,  3,  3,  6,  6,  6,  6,  6];
