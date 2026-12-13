// Copy of TV tree's first 25 programmes and Static (tvtree/channels.js: LIB, BIG, GROUPS[0]).
// Keep it in step by hand; nothing imports across toys.
export const CHANNELS = `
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
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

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

const vec2 ASP = vec2(4.0 / 3.0, 1.0);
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
`;

// The names, in channel order; Static is the last.
export const NAMES = ["Colour bars","Bounce","Ocean","Heart","Cube","Test card","Fish","Eye","Radar","Lava","Tree","Weather","Clock","Countdown","Warp","Paddles","Equaliser","Scope","Kaleidoscope","Plasma","Rain","Fireplace","Jellyfish","Moon","Planet"];
