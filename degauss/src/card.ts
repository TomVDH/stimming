// Copy of TV tree's Test card programme (tvtree/channels.js: LIB, cardTV, chCard).
// Keep it in step by hand; nothing imports across toys.
export const CARD = `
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

const vec2 ASP = vec2(4.0 / 3.0, 1.0);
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
`;
