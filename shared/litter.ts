// Leaf litter on WebGL2: one fallen leaf or twig, from its local point. The maths is litter-tsl.ts's.
// Local space: half the leaf's length is 1.
// x runs from the stalk to the tip, y is up.
// Paste LITTER in a fragment shader. It declares its uniforms: uLtA, uLtB and uLtC.
// The host places the pieces, finds the nearest one, and owns the lights.
//
//   const u = litterUniforms(values);                     // the keys of LITTER_FX, as three vec4
//   vec4 hit = ltTrace(ro, rd, kind, seed, px);           // x: the ray's length or -1, yz: the leaf's point, w: cover
//   Litter m = ltShade(hit.yz, rd, kind, seed, px);
//   col = ltLight(m, view, key) * keyColour + ltFill(m, above, below) + sky * ltGloss(m, view);
//   float d = ltDist(q, kind, seed);                      // the outline alone, for a shadow or a caustics mask
// px is the size of a pixel in local units.
import { LITTER_BEE as BEE, LITTER_COLOURS as C, LITTER_FX, LITTER_LIMB, LITTER_REACH } from './litter-fx.js';
import type { LitterValues } from './litter-fx.js';

const f = (x: number) => (Number.isInteger(x) ? `${x}.0` : String(x));
const v2 = (c: readonly number[]) => `vec2(${c.map(f).join(', ')})`;
/** Along, across, height as x, y up, z. */
const up = (c: readonly number[]) => v3([c[0], c[2], c[1]]);
const v3 = (c: readonly number[]) => `vec3(${c.map(f).join(', ')})`;
const kinds = (name: string, list: readonly (readonly number[])[]) => `vec3 ltC${name}(float kind) { return kind < 0.5 ? ${v3(list[0])} : kind < 1.5 ? ${v3(list[1])} : ${v3(list[2])}; }`;

/** The knobs as the shader takes them. */
export function litterUniforms(values: Partial<LitterValues> = {}) {
  const v = { ...LITTER_FX.defaults, ...values };
  return { uLtA: [v.curl, v.bend, v.ripple, v.veins], uLtB: [v.rough, v.thin, v.wet, v.beads], uLtC: [v.age, v.vary, v.spots, 0] } as const;
}

export const LITTER = /* glsl */`
uniform vec4 uLtA; // curl, bend, ripple, veins
uniform vec4 uLtB; // rough, thin, wet, beads
uniform vec4 uLtC; // age, vary, spots
struct Litter { vec3 color; vec3 normal; vec3 coatNormal; vec2 lens; float coat; float rough; float coatRough; float bead; float thin; float shade; };
${kinds('Green', C.green)}
${kinds('Turning', C.turning)}
${kinds('Autumn', C.autumn)}
${kinds('Brown', C.brown)}
float ltHash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float ltNoise(vec2 p) {
  vec2 i = floor(p), t = fract(p), k = t * t * (3.0 - 2.0 * t);
  return mix(mix(ltHash(i), ltHash(i + vec2(1.0, 0.0)), k.x), mix(ltHash(i + vec2(0.0, 1.0)), ltHash(i + vec2(1.0)), k.x), k.y);
}
float ltFbm(vec2 p) { return ltNoise(p) * 0.55 + ltNoise(p * 2.1 + 7.3) * 0.29 + ltNoise(p * 4.3 + 3.1) * 0.16; }
// 1 below a, 0 above b.
float ltFall(float a, float b, float x) { return 1.0 - smoothstep(a, b, x); }
float ltBow(float seed) { return (fract(seed * 7.13) - 0.5) * 0.22; }
float ltAxis(float x, float seed) { return sin(x * 2.3 + seed * 6.0) * 0.07 + sin(x * 6.1 + seed * 21.0) * 0.018; }
void ltArm(vec2 q, float seed, float side, float from, float dx, float dz, float r, inout vec2 best) {
  vec2 b = vec2(dx, side * dz), p = q - vec2(from, ltAxis(from, seed));
  float k = clamp(dot(p, b) / dot(b, b), 0.0, 1.0);
  // The arm bows, and swells into a bud at its tip.
  float d = length(p - b * k - vec2(0.0, side * dz * 0.25 * k * (1.0 - k))), w = r * (1.0 - 0.45 * k) + smoothstep(0.86, 0.95, k) * 0.008;
  if (d - w < best.x - best.y) best = vec2(d, w);
}
// The twig: x is the distance to its nearest axis, y the radius there.
vec2 ltTwig(vec2 q, float seed) {
  float side = step(0.5, fract(seed * 5.7)) * 2.0 - 1.0, x = clamp(q.x, -1.0, 1.0);
  vec2 best = vec2(length(vec2(q.x - x, q.y - ltAxis(x, seed))), 0.05 - x * 0.017 + exp(abs(x - 0.12) * -22.0) * 0.012 + exp(abs(x + 0.42) * -22.0) * 0.01);
  ltArm(q, seed, side, 0.12, 0.46, 0.36, 0.028, best);
  ltArm(q, seed, side, -0.42, 0.24, -0.26, 0.022, best);
  return best;
}
// One lobe of the maple: x is the distance to its edge, y the place along it, z across it.
void ltLobe(vec2 p, float z, vec2 cs, float len, inout vec3 best) {
  float a = p.x * cs.x + z * cs.y, b = z * cs.x - p.x * cs.y, k = clamp(a / len, 0.0, 1.0), saw = fract(k * 2.6 + 0.15);
  float w = pow(1.0 - k, 0.8) * len * 0.3 * (mix(0.66, 1.25, saw * ltFall(0.86, 1.0, saw) * 1.1) + k * 0.1) * (smoothstep(0.0, 0.32, k) * 0.6 + 0.4);
  best.x = min(best.x, (length(vec2(min(a, 0.0) + max(a - len, 0.0), b)) - w) * 0.72);
  if (a > -0.02 && abs(b) < abs(best.z)) best.yz = vec2(a, b);
}
// The veins follow the nearest axis, not the nearest edge.
vec3 ltMaple(vec2 q) {
  vec2 p = q + vec2(0.55, 0.0);
  vec3 best = vec3(9.0, 0.0, 9.0);
  ltLobe(p, abs(q.y), vec2(1.0, 0.0), 1.5, best);
  ltLobe(p, abs(q.y), vec2(${f(Math.cos(0.8))}, ${f(Math.sin(0.8))}), 1.22, best);
  ltLobe(p, abs(q.y), vec2(${f(Math.cos(1.72))}, ${f(Math.sin(1.72))}), 0.66, best);
  return best;
}
// The petal widens to a notched tip.
float ltPetal(vec2 q) {
  float w = (smoothstep(-1.0, 0.45, q.x) * 0.44 + 0.56) * 0.78;
  return max((length(vec2(q.x, q.y / w)) - 1.0) * 0.72, (q.x - 1.0 + ltFall(0.0, 0.2, abs(q.y)) * 0.17) * 0.6);
}
// A maple key: two seeds on one stalk, each with a wing. x runs along the wing, y across it, to its thick edge.
vec2 ltWing(vec2 q) { float x = q.x + 0.35, z = abs(q.y); return vec2(x * 0.52337 + z * 0.85211, z * 0.52337 - x * 0.85211); }
float ltSeed(vec2 w) { return length(vec2((w.x - 0.2) / 0.21, (w.y + 0.01) / 0.125)); }
float ltKey(vec2 q) {
  vec2 w = ltWing(q), a = q - vec2(-0.3, 0.0), b = vec2(-0.62, 0.0);
  float k = clamp((w.x - 0.16) / 1.09, 0.0, 1.0), deep = pow(k, 0.8) * pow(1.0 - k, 0.42) * 0.6 + 0.02;
  float blade = max(max(w.y - 0.065 + pow(k, 7.0) * 0.2, -w.y - deep), max(w.x - 1.25, 0.16 - w.x)) * 0.8;
  return min(min(blade, (ltSeed(w) - 1.0) * 0.125), length(a - b * clamp(dot(a, b) / dot(b, b), 0.0, 1.0)) - 0.018);
}
// A bark chip: a broken plate with six rough sides, longer along the grain.
float ltChip(vec2 q, float seed) {
  vec2 p = vec2(q.x, q.y * 1.5) + (vec2(ltNoise(q * 5.0 + seed * 61.0), ltNoise(q * 5.0 + seed * 83.0)) - 0.5) * 0.2;
  float d = -9.0;
  for (int i = 0; i < 6; i++) {
    float n = float(i), a = (ltHash(vec2(n + 1.0, seed * 97.0)) - 0.5) * 0.7 + n * 1.0471975512, r = ltHash(vec2(n + 9.0, seed * 53.0)) * 0.34 + 0.58;
    d = max(d, p.x * cos(a) + p.y * sin(a) - r);
  }
  return d * 0.7;
}
// The ridges of the bark run along the grain: 0 in a crack, 1 on a ridge.
float ltRidges(vec2 q, float seed) { return ltNoise(vec2(q.x * 2.4 + seed * 31.0, q.y * 8.0)) * 0.62 + ltNoise(vec2(q.x * 8.0 + seed * 17.0, q.y * 23.0)) * 0.38; }
// A bee: the distances to its body, its legs, its wings and the wings' veins.
vec2 ltBeeAt(vec2 q, float seed) { return q + (vec2(ltNoise(q * 1.7 + seed * 41.0), ltNoise(q * 1.7 + seed * 67.0)) - 0.5) * 0.16; }
float ltRod(vec2 p, vec2 a, vec2 b, float r) { p -= a; return length(p - b * clamp(dot(p, b) / dot(b, b), 0.0, 1.0)) - r; }
void ltWingAt(vec2 d, vec2 cs, vec2 r, inout vec2 best) {
  vec2 k = vec2(d.x * cs.x + d.y * cs.y, d.y * cs.x - d.x * cs.y) / r;
  float w = (length(k) - 1.0) * r.y;
  float v = min(min(abs(w), abs(k.y - 0.25 + k.x * k.x * 0.5) * r.y), min(abs(k.x - 0.1 - k.y * 0.35), abs(k.x + 0.45 + k.y * 0.3)) * r.x);
  if (w < best.x) best = vec2(w, v);
}
vec4 ltBee(vec2 q, float seed) {
  vec2 p = ltBeeAt(q, seed), s = vec2(p.x, abs(p.y)), wing = vec2(9.0);
  float body = 9.0, legs = 9.0;
${BEE.body.map(([x, rx, ry]) => `  body = min(body, (length(vec2((s.x - ${f(x)}) / ${f(rx)}, s.y / ${f(ry)})) - 1.0) * ${f(Math.min(rx, ry))});`).join('\n')}
${BEE.legs.map(([a, b, c]) => `  legs = min(legs, min(ltRod(s, ${v2([a[0], a[1]])}, ${v2([b[0] - a[0], b[1] - a[1]])}, 0.018), ltRod(s, ${v2([b[0], b[1]])}, ${v2([c[0] - b[0], c[1] - b[1]])}, 0.012)));`).join('\n')}
${BEE.wings.map(([x, y, t, rx, ry]) => `  ltWingAt(s - ${v2([x, y])}, ${v2([Math.cos(t), Math.sin(t)])}, ${v2([rx, ry])}, wing);`).join('\n')}
  return vec4(body, legs, wing);
}
float ltBeeTop(vec2 q, float seed) {
  vec2 p = ltBeeAt(q, seed), k;
  float top = 0.012;
${BEE.body.map(([x, rx, ry, h]) => `  k = vec2((p.x - ${f(x)}) / ${f(rx)}, p.y / ${f(ry)}); top = max(top, sqrt(max(1.0 - dot(k, k), 0.0)) * ${f(h)} + 0.012);`).join('\n')}
  return top;
}
float ltRod3(vec3 p, vec3 a, vec3 b, float r) { p -= a; return length(p - b * clamp(dot(p, b) / dot(b, b), 0.0, 1.0)) - r; }
// The legs fold over the belly, as rods in space.
float ltLimbs(vec3 p, float seed) {
  vec2 g = ltBeeAt(p.xz, seed);
  vec3 s = vec3(g.x, p.y, abs(g.y));
  float d = 9.0;
${BEE.legs.map(([a, b, c]) => `  d = min(d, min(ltRod3(s, ${up(a)}, ${up([b[0] - a[0], b[1] - a[1], b[2] - a[2]])}, 0.018), ltRod3(s, ${up(b)}, ${up([c[0] - b[0], c[1] - b[1], c[2] - b[2]])}, 0.012)));`).join('\n')}
  return d;
}
vec2 ltStraight(vec2 p, float seed) { return vec2(p.x, p.y - ltBow(seed) * (1.0 - p.x * p.x)); }
// The distance to the outline, below 0 inside.
float ltDist(vec2 p, float kind, float seed) {
  if (kind > 6.5) { vec4 b = ltBee(p, seed); return min(min(b.x, b.y), b.z); }
  if (kind > 5.5) return ltChip(p, seed);
  if (kind > 4.5) return ltKey(p);
  if (kind > 3.5) return ltPetal(p);
  if (kind > 2.5) { vec2 t = ltTwig(p, seed); return t.x - t.y; }
  vec2 q = ltStraight(p, seed);
  float d, z = abs(q.y), k = clamp(q.x * 0.5 + 0.5, 0.0, 1.0), past = abs(q.x) - 1.0;
  if (kind < 0.5) {
    float saw = fract((q.x - z * 0.75) * 9.0), w = pow(k, 0.62) * pow(1.0 - k, 0.8) * (fract(seed * 3.7) * 0.22 + 1.08) + saw * 0.02 * smoothstep(0.0, 0.1, k * (1.0 - k));
    d = max((z - w) * 0.85, past);
  } else if (kind < 1.5) d = max((z - pow(k, 0.7) * pow(1.0 - k, 0.95) * (fract(seed * 3.7) * 0.12 + 0.44)) * 0.95, past);
  else d = ltMaple(q).x;
  float from = kind > 1.5 ? -0.5 : -0.96;
  vec2 b = vec2(-1.36 - from, ltBow(seed) * 0.5), a = q - vec2(from, 0.0);
  return min(d, length(a - b * clamp(dot(a, b) / dot(b, b), 0.0, 1.0)) - 0.021);
}
// The veins: x is the distance to the nearest one.
// y is the swell of the blade between them, z is 1 on the midrib.
vec3 ltVeins(vec2 p, float kind, float seed) {
  // Fur on the bee's body.
  if (kind > 6.5) return vec3(1.0, ltNoise(p * vec2(26.0, 60.0)) * step(ltBee(p, seed).x, 0.0), 0.0);
  if (kind > 5.5) return vec3(1.0, smoothstep(0.25, 0.7, ltRidges(p, seed)) * 2.4, 0.0);
  if (kind > 4.5) {
    // The veins of a wing leave its thick edge and bend to the thin one.
    vec2 w = ltWing(p);
    float t = abs(fract((w.x - sqrt(max(0.07 - w.y, 0.0)) * 1.7) * 13.0 + ltNoise(p * 4.0 + seed * 37.0) * 0.6) - 0.5), blade = smoothstep(0.3, 0.62, w.x) * smoothstep(0.01, 0.05, 0.07 - w.y);
    return vec3(mix(1.0, (0.5 - t) / 30.0, blade), (1.0 - 4.0 * t * t) * 0.5 * blade, 0.0);
  }
  if (kind > 3.5) {
    // The veins of a petal fan out from its base.
    float x = p.x + 1.35, t = abs(fract(p.y / x * 13.0 + ltNoise(p * 2.2 + seed * 37.0) * 0.7) - 0.5);
    return vec3((0.5 - t) * x / 13.0, (1.0 - 4.0 * t * t) * 0.35, 0.0);
  }
  vec2 q = ltStraight(p, seed);
  float a = q.x, b = q.y, n = 4.2, lean = 0.8, from = 1.0;
  if (kind > 1.5) { vec3 m = ltMaple(q); a = m.y; b = m.z; n = 5.2; lean = 0.95; from = smoothstep(0.05, 0.2, a); }
  else if (kind > 0.5) { n = 7.0; lean = 1.5; }
  float z = abs(b), s = (a - z * lean + z * z * 0.35) * n + step(0.0, b) * step(kind, 1.5) * 0.42 + ltNoise(q * 2.6 + seed * 37.0) * 0.5, t = abs(fract(s) - 0.5);
  // The midrib tapers to the tip.
  float mid = z - max(0.011 - a * 0.007, 0.003), off = (0.5 - t) / (n * sqrt(lean * lean + 1.0));
  return vec3(min(mid, mix(1.0, off, from)), (1.0 - 4.0 * t * t) * smoothstep(0.0, 0.06, z), ltFall(0.0, 0.012, mid));
}
// The blade's height without its veins.
float ltSheet(vec2 q, float kind, float seed) {
  if (kind > 6.5) return ltBeeTop(q, seed);
  // A thick plate, uneven on top, with steep broken sides.
  if (kind > 5.5) return smoothstep(0.0, 0.075, -ltChip(q, seed)) * (ltNoise(q * 2.2 + seed * 29.0) * 0.1 + 0.1) + q.x * (fract(seed * 11.7) - 0.5) * 0.12 + 0.01;
  if (kind > 4.5) {
    // The seed is a bump, the thick edge a ridge, and each wing lifts by its own amount.
    vec2 w = ltWing(q);
    float r = ltSeed(w), k = fract(seed * 11.7), side = q.y >= 0.0 ? 1.0 - k : k, far = max(w.x - 0.25, 0.0), rim = (w.y - 0.03) / 0.04;
    return sqrt(max(1.0 - r * r, 0.0)) * 0.11 + exp(-rim * rim) * 0.022 * smoothstep(0.2, 0.4, w.x) + far * far * uLtA.y * (side * 0.4 + 0.08) + w.y * w.y * uLtA.x * 0.5
      + sin(w.x * 9.0 + seed * 43.0 + side * 5.0) * smoothstep(0.0, 0.3, -w.y) * uLtA.z * 0.09 + 0.02;
  }
  float s = fract(seed * 11.7), wide = kind < 0.5 ? 1.9 : kind < 1.5 ? 7.0 : kind < 3.5 ? 0.85 : 1.15, z2 = q.y * q.y, end = q.x - 0.1;
  float h = z2 * wide * uLtA.x * (s * 0.5 + 0.6) + end * end * uLtA.y * 0.34 * (fract(seed * 17.3) * 0.7 + 0.5);
  // Each leaf twists a little its own way.
  return h + q.x * q.y * (s - 0.5) * uLtA.x * 0.8 + sin(q.x * 8.5 + seed * 43.0 + step(0.0, q.y) * 2.0) * min(z2 * wide, 1.0) * uLtA.z * 0.11 + 0.02;
}
// The ray against one piece: x is its length, or -1; yz the leaf's point; w the cover of the edge.
vec4 ltTrace(vec3 ro, vec3 rd, float kind, float seed, float px) {
  const vec4 MISS = vec4(-1.0, 0.0, 0.0, 0.0);
  vec4 got = MISS;
  bool twig = kind > 2.5 && kind < 3.5;
  // The piece stands in a flat round box.
  float top = twig ? 0.13 : (kind > 6.5 ? 0.6 : kind > 4.5 ? 0.3 : 0.0) + uLtA.x * 0.75 + uLtA.y * 0.85 + uLtA.z * 0.11 + 0.04, low = twig ? -0.02 : uLtA.x * -0.12 - uLtA.z * 0.11;
  float iy = 1.0 / (abs(rd.y) < 1e-4 ? 1e-4 : rd.y), y0 = (low - ro.y) * iy, y1 = (top - ro.y) * iy;
  float A = max(dot(rd.xz, rd.xz), 1e-6), B = dot(ro.xz, rd.xz), q = B * B - A * (dot(ro.xz, ro.xz) - ${f(LITTER_REACH * LITTER_REACH)});
  if (q <= 0.0) return MISS;
  float r = sqrt(q), t0 = max(max(min(y0, y1), (-B - r) / A), 0.0), t1 = min(max(y0, y1), (-B + r) / A);
  if (t1 <= t0) return MISS;
  if (twig) {
    float t = t0;
    for (int i = 0; i < 26; i++) {
      vec3 p = ro + rd * t;
      vec2 w = ltTwig(p.xz, seed);
      float d = length(vec2(w.x, p.y - 0.045)) - w.y;
      if (d < max(px * 0.35, 0.001)) return vec4(t, p.x, p.z, 1.0);
      t += d * 0.85;
      if (t > t1) break;
    }
    return MISS;
  }
  float st = (t1 - t0) / 16.0, tp = t0;
  vec3 p = ro + rd * t0;
  float fp = p.y - ltSheet(p.xz, kind, seed);
  for (int i = 0; i < 16; i++) {
    float t = tp + st;
    p = ro + rd * t;
    float g1 = p.y - ltSheet(p.xz, kind, seed);
    if (g1 * fp <= 0.0) {
      float x = tp + st * (fp / (fp - g1));
      vec3 h = ro + rd * x;
      // One more step on the secant lands the point on the sheet.
      float g = h.y - ltSheet(h.xz, kind, seed);
      x = g * fp > 0.0 ? mix(x, t, g / (g - g1)) : mix(tp, x, fp / (fp - g + 1e-9));
      // A steep side needs halving: the secant steps over it.
      if (kind > 4.5) {
        float lo = tp, hi = t;
        for (int j = 0; j < 7; j++) {
          float m = (lo + hi) * 0.5;
          vec3 y = ro + rd * m;
          if ((y.y - ltSheet(y.xz, kind, seed)) * fp > 0.0) lo = m; else hi = m;
        }
        x = hi;
      }
      h = ro + rd * x;
      float cover = clamp(0.5 - ltDist(h.xz, kind, seed) / max(px, 1e-4), 0.0, 1.0);
      // A bee's wing is clear between its veins.
      if (kind > 6.5) {
        vec4 b = ltBee(h.xz, seed);
        cover = clamp(0.5 - min(b.x, b.z) / max(px, 1e-4), 0.0, 1.0);
        cover *= mix(1.0, mix(0.9, 0.34, smoothstep(0.006, max(px, 0.008) + 0.006, b.w)), clamp(b.x / max(px, 1e-4) + 0.5, 0.0, 1.0));
      }
      if (cover > 0.01) { got = vec4(x, h.x, h.z, cover); break; }
    }
    tp = t;
    fp = g1;
  }
  if (kind > 6.5) {
    float t = t0, end = got.x > 0.0 ? got.x : t1;
    for (int i = 0; i < 28; i++) {
      vec3 p = ro + rd * t;
      float d = ltLimbs(p, seed);
      // A thin leg stays a line from afar.
      if (d < max(px * 0.7, 0.001)) return vec4(t, p.x + ${f(LITTER_LIMB)}, p.z, 1.0);
      t += d * 0.8;
      if (t > end) break;
    }
  }
  return got;
}
// The fine net between the veins: 1 on a thread.
float ltNet(vec2 q) { return max(ltFall(0.0, 0.09, abs(ltNoise(q * 34.0) - 0.5)), ltFall(0.0, 0.07, abs(ltNoise(q * 71.0 + 11.0) - 0.5)) * 0.6); }
float ltRelief(vec2 p, float kind, float seed, float close) {
  vec3 w = ltVeins(p, kind, seed);
  return w.y * 0.02 - ltFall(0.0, 0.016, w.x) * 0.012 + ltFbm(p * vec2(26.0, 30.0)) * 0.006 - ltNet(p) * close * 0.0022;
}
// The surface at a point of a piece. rd is the ray that met it.
Litter ltShade(vec2 q, vec3 rd, float kind, float seed, float px) {
  Litter m;
  float limb = step(${f(LITTER_LIMB / 2)}, q.x);
  q.x -= limb * ${f(LITTER_LIMB)};
  float e = max(px, 0.004), d = ltDist(q, kind, seed), fine = ltFbm(q * 24.0 + seed * 17.0), under = 0.0, line = 0.0, hurt = 0.0, kernel = 0.0, wet = uLtB.z;
  float old = clamp(uLtC.x + (fract(seed * 23.9) - 0.5) * uLtC.y * 0.95, 0.0, 1.0);
  float patchy = ltFbm(q * 3.1 + seed * 91.0);
  vec2 X = vec2(e, 0.0), Z = vec2(0.0, e);
  vec3 c, n, calm;
  bool twig = kind > 2.5 && kind < 3.5, petal = kind > 3.5 && kind < 4.5, key = kind > 4.5 && kind < 5.5, chip = kind > 5.5 && kind < 6.5, bee = kind > 6.5;
  float clear = 0.0;
  if (twig) {
    // The twig is round; its bark has long cracks and rings.
    vec2 w0 = ltTwig(q, seed), slope = (vec2(ltTwig(q + X, seed).x, ltTwig(q + Z, seed).x) - w0.x) / e;
    float rise = clamp(w0.x / w0.y, 0.0, 1.0);
    float crack = ltNoise(vec2(q.x * 14.0, q.y * 95.0 + seed * 30.0)) * 0.6 + ltNoise(vec2(q.x * 45.0, q.y * 260.0 + seed * 70.0)) * 0.4;
    float ring = ltFall(0.05, 0.35, abs(fract(q.x * 5.0 + ltNoise(q * 9.0) * 0.5) - 0.5));
    n = calm = normalize(vec3(slope.x * rise, sqrt(max(1.0 - rise * rise, 0.02)), slope.y * rise) + vec3(ring * 0.12, 0.0, (crack - 0.5) * 0.7) * uLtA.w);
    vec3 bark = mix(mix(${v3(C.bark)}, ${v3(C.moss)}, smoothstep(0.5, 0.75, patchy) * 0.6), ${v3(C.spot)}, (1.0 - crack) * (1.0 - crack) * 0.55 + ring * 0.3);
    // The broken ends show pale wood.
    c = mix(bark * (fine * 0.7 + 0.7), ${v3(C.wood)}, smoothstep(0.965, 0.99, abs(q.x)));
    m.shade = crack * 0.35 + 0.65;
  } else {
    vec3 v = ltVeins(q, kind, seed);
    // The veins blur into the blade before they are thinner than a pixel. The net shows close up only.
    float near = ltFall(0.012, 0.05, px), close = ltFall(0.004, 0.012, px), k = uLtA.w * near * (petal ? 0.25 : key ? 0.28 : 1.0) * 1.6;
    line = ltFall(0.0, e + 0.006, v.x) * near;
    float h0 = ltSheet(q, kind, seed), r0 = ltRelief(q, kind, seed, close);
    vec2 dh = h0 - vec2(ltSheet(q + X, kind, seed), ltSheet(q + Z, kind, seed)), dr = r0 - vec2(ltRelief(q + X, kind, seed, close), ltRelief(q + Z, kind, seed, close));
    calm = normalize(vec3(dh.x, e, dh.y));
    under = step(0.0, dot(rd, calm));
    n = normalize(vec3(dh.x + dr.x * k, e, dh.y + dr.y * k)) * (1.0 - 2.0 * under);
    calm *= 1.0 - 2.0 * under;
    // A leg is round.
    if (limb > 0.5) {
      float g0 = ltBee(q, seed).y, gr = clamp(g0 / 0.015 + 1.0, 0.0, 1.0);
      vec2 gs = (vec2(ltBee(q + X, seed).y, ltBee(q + Z, seed).y) - g0) / e;
      n = calm = normalize(vec3(gs.x * gr, sqrt(max(1.0 - gr * gr, 0.02)), gs.y * gr));
    }
    // Green stays longest along the veins, and leaves the edges first.
    float mixing = old * (1.0 - old) * 4.0, edge = ltFall(0.0, 0.16, -d);
    float t = clamp(old + (patchy - 0.5) * 0.75 * mixing + edge * 0.16 * mixing - ltFall(0.0, 0.07, v.x) * 0.17 * mixing, 0.0, 1.0);
    c = mix(mix(mix(ltCGreen(kind), ltCTurning(kind), smoothstep(0.08, 0.4, t)), ltCAutumn(kind), smoothstep(0.4, 0.68, t)), ltCBrown(kind), smoothstep(0.7, 0.97, t));
    c *= (fine * 0.5 + 0.75) * (fract(seed * 31.1) * 0.3 + 0.85);
    c = mix(c, mix(${v3(C.vein)}, c * 1.7, smoothstep(0.55, 1.0, t)), line * 0.5);
    c *= ltNet(q) * close * 0.16 + 0.94;
    // A petal: deep pink at its base, paler toward the tip, with darker veins.
    if (petal) c = mix(${v3(C.petalBase)}, mix(${v3(C.blush)}, ${v3(C.pale)}, fract(seed * 31.1)), smoothstep(-1.05, 0.1, q.x + (patchy - 0.5) * 0.3)) * (fine * 0.16 + 0.92) * (1.0 - 0.16 * line);
    // A maple key: a papery wing, a blush near the seed, and a darker seed.
    if (key) {
      vec2 w = ltWing(q);
      kernel = ltFall(0.85, 1.05, ltSeed(w));
      vec3 ripe = mix(mix(${v3(C.keyGreen)}, ${v3(C.keyTan)}, smoothstep(0.1, 0.5, t)), ${v3(C.keyBrown)}, smoothstep(0.65, 1.0, t));
      vec3 paper = mix(ripe, ${v3(C.keyBlush)}, ltFall(0.25, 0.95, w.x) * 0.55 * fract(seed * 31.1)) * (fine * 0.35 + 0.82) * (1.0 - 0.24 * line);
      c = mix(paper, ripe * (fine * 0.5 + 0.4), kernel * 0.75) * (1.0 - ltFall(0.0, 0.05, abs(w.y - 0.035)) * 0.32 * (1.0 - kernel));
    }
    // Bark: grey plates with dark cracks and moss; red cork shows on the broken sides.
    if (chip) {
      float ridge = ltRidges(q, seed);
      vec3 plate = mix(mix(${v3(C.spot)} * 0.7, ${v3(C.bark)}, smoothstep(0.28, 0.5, ridge)), ${v3(C.moss)}, smoothstep(0.55, 0.8, ridge) * smoothstep(0.42, 0.62, patchy) * 0.8);
      c = mix(plate * (ltNoise(q * vec2(19.0, 60.0)) * 0.7 + 0.62), ${v3(C.cork)} * (ltNoise(vec2(d * 110.0, (q.x + q.y) * 4.0)) * 1.1 + 0.4), ltFall(0.03, 0.075, -d) * 0.9) * (fine * 0.7 + 0.68) * (fract(seed * 31.1) * 0.5 + 0.8);
    }
    // The bee: banded abdomen, golden fur on the thorax, black head and legs, smoky wings.
    if (bee) {
      vec2 at = ltBeeAt(q, seed);
      vec4 b = ltBee(q, seed);
      clear = step(0.0, b.x) * (1.0 - limb);
      float bands = smoothstep(0.32, 0.55, abs(fract(at.x * 5.2 + 0.2) - 0.5) * 2.0), fur = mix(mix(bands, 0.85, smoothstep(-0.02, 0.06, at.x)), 0.05, smoothstep(0.42, 0.5, at.x));
      vec3 body = mix(mix(${v3(C.jet)}, ${v3(C.gold)}, fur) * (ltNoise(q * vec2(24.0, 70.0)) * 0.6 + 0.65), ${v3(C.jet)}, limb);
      c = mix(body, mix(${v3(C.jet)}, ${v3(C.smoke)}, smoothstep(0.004, 0.014, b.w)), clear);
    }
    // Spots sit in cells; dry edges eat inward.
    vec2 g = q * 5.5 + seed * 57.0, id = floor(g), o = fract(g) - 0.5 - (vec2(ltHash(id + 3.1), ltHash(id + 8.7)) - 0.5) * 0.5;
    float sr = ltHash(id + 17.3) * 0.2 + 0.04, spot = ltFall(sr * 0.45, sr, length(o) + (fine - 0.5) * 0.12) * step(ltHash(id + 41.9), uLtC.z * 0.55);
    float dry = ltFall(0.0, 0.1, -d + (patchy - 0.42) * 0.3) * uLtC.z * smoothstep(0.1, 0.4, t);
    hurt = clamp(max(spot, dry * 0.85), 0.0, 1.0) * (petal ? 0.3 : key ? 0.4 : chip || bee ? 0.0 : 1.0);
    c = mix(c, ${v3(C.spot)} * (fine + 0.8), hurt * 0.85);
    // The underside is paler and matt.
    c = mix(c, mix(vec3(dot(c, vec3(0.3, 0.6, 0.1))), c, 0.55) * 1.25 + 0.02, under);
    m.shade = 1.0 - line * 0.25 * uLtA.w;
  }
  // Water: a film, and round beads that stand on it.
  vec2 bg = q * 5.5 + seed * 13.0, bi = floor(bg), bo = fract(bg) - 0.5 - (vec2(ltHash(bi + 5.3), ltHash(bi + 2.9)) - 0.5) * 0.45;
  float bh = ltHash(bi + 12.1), br = max((bh * bh * 0.24 + 0.09) * smoothstep(0.0, 0.35, wet), 1e-3), bd = length(bo) / br;
  m.bead = twig || chip || bee ? 0.0 : ltFall(0.86, 1.0, bd) * step(ltHash(bi + 33.7), uLtB.w * 0.85) * step(0.01, wet) * (1.0 - under) * ltFall(0.02, 0.06, px) * step(d, br * -0.2);
  m.lens = bo / br;
  c *= mix(vec3(1.0), mix(vec3(0.62), pow(max(c, 1e-4), vec3(0.22)), 0.45), wet * 0.85);
  // The rim of a bead is darker than its middle.
  c *= mix(1.0, ltFall(0.3, 1.05, bd) * 0.35 + 0.8, m.bead);
  m.color = c;
  m.normal = n;
  m.coat = clamp(max(wet * 0.85 * (fine * 0.5 + 0.75), m.bead), 0.0, 1.0);
  m.coatNormal = normalize(mix(mix(n, calm, wet * 0.75), normalize(calm + vec3(m.lens.x, 0.0, m.lens.y) * m.bead * 0.95), m.bead));
  m.rough = clamp(uLtB.x * (fine * 0.35 + 0.82) + hurt * 0.25 + under * 0.25 + (twig || chip ? 0.3 : bee ? mix(0.15, -0.2, max(clear, limb)) : 0.0) - line * 0.1, 0.12, 1.0);
  m.coatRough = mix(0.2, 0.13, m.bead);
  m.thin = twig || chip || (bee && clear < 0.5) ? 0.0 : uLtB.y * (petal ? 1.4 : key ? 1.5 - 1.35 * kernel : 1.0) * (1.0 - line * 0.55) * (1.0 - hurt * 0.75) * (1.0 - old * 0.35);
  return m;
}
// GGX, times pi: a white surface under a light of 1 gives 1.
float ltGgx(vec3 n, vec3 h, float nl, float nv, float r) {
  float a = r * r, a2 = a * a, nh = max(dot(n, h), 0.0), d = nh * nh * (a2 - 1.0) + 1.0, k = a * 0.5 + 1e-3;
  return a2 / (d * d) * 0.25 / (nl * (1.0 - k) + k) / (nv * (1.0 - k) + k);
}
float ltFresnel(float c) { return pow(1.0 - clamp(c, 0.0, 1.0), 5.0) * 0.96 + 0.04; }
// One light, from l toward the piece. view points to the eye. Multiply it by the light's colour.
vec3 ltLight(Litter m, vec3 view, vec3 l) {
  float nl = dot(m.normal, l), on = max(nl, 0.0), nv = max(dot(m.normal, view), 0.05), cl = max(dot(m.coatNormal, l), 0.0);
  vec3 h = normalize(view + l);
  float fr = ltFresnel(dot(view, h));
  // Light from behind goes through the blade and takes its colour twice.
  vec3 through = m.color * sqrt(max(m.color, 1e-4)) * 2.6 * (max(-nl, 0.0) * 0.8 + max(nl + 0.35, 0.0) * step(nl, 0.0) * 0.3) * m.thin;
  // A bead throws its light on the side away from the lamp.
  float gather = clamp(dot(m.lens, l.xz) * -1.5 + 0.95, 0.35, 2.4);
  return m.color * on * mix(1.0, gather, m.bead) * (1.0 - m.thin * 0.25) + through
    + ltGgx(m.normal, h, max(on, 0.02), nv, m.rough) * fr * on * (1.0 - m.coat) * 0.55
    + ltGgx(m.coatNormal, h, max(cl, 0.02), max(dot(m.coatNormal, view), 0.05), m.coatRough) * fr * cl * m.coat * step(0.0, nl + 0.1);
}
// The light from all round: above is the sky's fill, below the ground's.
vec3 ltFill(Litter m, vec3 above, vec3 below) {
  float k = m.normal.y * 0.5 + 0.5;
  return m.color * (mix(below, above, k) + mix(above, below, k) * m.thin * 0.45) * m.shade;
}
// The share of the mirrored sky, along reflect(rd, m.coatNormal).
float ltGloss(Litter m, vec3 view) { return mix(ltFresnel(dot(m.normal, view)) * (1.0 - m.rough) * 0.6, ltFresnel(dot(m.coatNormal, view)), m.coat) * m.shade; }
`;
