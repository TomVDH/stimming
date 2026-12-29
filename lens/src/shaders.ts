// The scene tracer, the light lines and the last pass.
// World axes, in millimetres: x along the lens, y up, z toward the viewer.
// The saw cut is the plane z = 0; the lens keeps its far half.
import { SURFACES, ELEMENTS, GLASSES, STOP_X, FILM_X, indexOf } from './optics.ts';
import { HELIX, IRIS } from './barrel.ts';
import type { Sheet } from './barrel.ts';
import { BIRD } from './bird.ts';
import { GRADE } from '../../shared/grade.js';
import { OUTPUT } from '../../shared/output.js';

export const TABLE_Y = -31;
const f = (n: number) => { const s = String(Math.round(n * 1e5) / 1e5); return /[.e]/.test(s) ? s : `${s}.0`; };
const arr = (t: string, v: string[]) => `${t}[${v.length}](${v.join(', ')})`;

// The lens data as constants, so the glass and the light lines share one source.
const LENS = `
const int NS = ${SURFACES.length}, NE = ${ELEMENTS.length};
// x: vertex. y: radius of curvature. z: polished radius.
const vec3 SURF[NS] = ${arr('vec3', SURFACES.map(s => `vec3(${f(s.x)}, ${f(s.R)}, ${f(s.a)})`))};
// Front surface, back surface.
const ivec2 ELS[NE] = ${arr('ivec2', ELEMENTS.map(e => `ivec2(${e.front}, ${e.back})`))};
// The element behind each surface that meets air; -1 is a cemented face.
const int AIR[NS] = ${arr('int', SURFACES.map((_, i) => { const e = ELEMENTS.filter(q => q.front === i || q.back === i); return String(e.length === 1 ? ELEMENTS.indexOf(e[0]) : -1); }))};
const float EDGE[NE] = ${arr('float', ELEMENTS.map(e => f(e.edge)))};
const float IOR[NE] = ${arr('float', ELEMENTS.map(e => f(GLASSES[e.glass].nd)))};
const vec3 TINT[NE] = ${arr('vec3', ELEMENTS.map(e => `vec3(${GLASSES[e.glass].tint.map(f).join(', ')})`))};
const float STOPX = ${f(STOP_X)}, IROUT = ${f(IRIS.out)}, FILMX = ${f(FILM_X)}, TY = ${f(TABLE_Y)};`;

const sheetFn = (name: string, tex: string, s: Sheet) => `
// Past the sheet's edge, the distance to the sheet adds on.
vec3 ${name}(vec2 q) {
  vec2 c = clamp(q, vec2(${f(s.x + 0.05)}, ${f(s.r + 0.05)}), vec2(${f(s.x + s.w - 0.05)}, ${f(s.r + s.h - 0.05)}));
  return textureLod(${tex}, (c - vec2(${f(s.x)}, ${f(s.r)})) / vec2(${f(s.w)}, ${f(s.h)}), 0.0).rgb + length(q - c);
}
float ${name}Tone(vec2 q) { return textureLod(${tex}, (q - vec2(${f(s.x)}, ${f(s.r)})) / vec2(${f(s.w)}, ${f(s.h)}), 0.0).a; }`;

export const sceneFS = (moving: Sheet, fixed: Sheet) => `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 vUv;
out vec4 o;
uniform sampler2D uMoving, uFixed, uPicture;
uniform float uShow;
uniform vec3 uEye, uRight, uUp, uFwd;
// Half the view, as tangents.
uniform vec2 uTan;
// Jitter is one offset per frame: the pixel, the lamp, the satin.
uniform vec2 uPix, uLampJ, uSatinJ;
uniform float uShift, uTurn, uStop, uIrisTurn, uSatin, uFrost, uKey, uFill, uRim;
uniform vec2 uHot;
// Loop ends are uniforms, so the compiler leaves the loops rolled.
uniform int uBounce, uSteps, uShadow, uElements, uSurfaces, uFour;
${LENS}
${BIRD}
const float PI = 3.14159265, BIG = 1e6;
${sheetFn('moving', 'uMoving', moving)}
${sheetFn('fixedPart', 'uFixed', fixed)}

/* ---------- barrel ---------- */
// Distances to metal, brass and black, at x and radius r. th is the angle round the axis.
vec3 parts(float x, float r, float th) {
  float xm = x - uShift;
  // The aperture ring's grip.
  float ga = step(2.0, xm) * step(xm, 4.6) * step(22.0, r);
  float rm = r + ga * 0.16 * (1.0 + cos(th * 84.0 + uIrisTurn * 84.0));
  vec3 m = moving(vec2(xm, rm));
  // The focus ring turns, so its thread walks with the helicoid.
  float walk = uShift - ${f(HELIX.pitch)} * floor(uShift / ${f(HELIX.pitch)} + 0.5);
  float band = step(${f(HELIX.r0)}, r) * step(r, ${f(HELIX.r1)}) * step(${f(HELIX.x0)}, x) * step(x, ${f(HELIX.x1)});
  float gf = step(13.9, x) * step(x, 24.2) * step(26.3, r);
  float rf = r + gf * 0.42 * smoothstep(-0.2, 0.7, cos(th * 46.0 + uTurn * 46.0));
  vec3 s = fixedPart(vec2(x - walk * band, rf));
  return min(m, s);
}
// The tone of the part at a point of the cut face.
float toneAt(float x, float r) {
  vec2 a = vec2(x - uShift, r), b = vec2(x, r);
  vec3 m = moving(a);
  return min(m.x, min(m.y, m.z)) < 0.0 ? movingTone(a) : fixedPartTone(b);
}
float barrel(vec3 p) {
  vec3 d = parts(p.x, length(p.yz), atan(p.z, p.y));
  return min(d.x, min(d.y, d.z));
}
vec3 barrelN(vec3 p) {
  vec3 n = vec3(0.0);
  for (int i = 0; i < uFour; i++) {
    vec3 e = vec3(ivec3((i + 3) & 2, (i << 1) & 2, i & 2) - 1);
    n += e * barrel(p + e * 0.035);
  }
  return normalize(n);
}

/* ---------- lamps ---------- */
// A soft box: its centre, its half sides and its face.
float box(vec3 p, vec3 d, vec3 c, vec3 u, vec3 v, float hu, float hv, float rough) {
  vec3 n = cross(u, v);
  float dn = dot(d, n);
  if (abs(dn) < 1e-4) return 0.0;
  float t = dot(c - p, n) / dn;
  if (t <= 0.0) return 0.0;
  vec3 h = p + d * t - c;
  float s = max(rough * t, 2.0);
  float a = abs(dot(h, u)), b = abs(dot(h, v));
  float m = (1.0 - smoothstep(hu - s, hu + s, a)) * (1.0 - smoothstep(hv - s, hv + s, b));
  // A blurred lamp spreads the same light over a wider patch.
  return m * min(1.0, hu / s) * min(1.0, hv / s);
}
// The fill stands low in front, so the sawn face mirrors its upper edge.
const vec3 KEYP = vec3(6.0, 175.0, 70.0), RIMP = vec3(-190.0, 62.0, 40.0), FILLP = vec3(95.0, -34.0, 300.0);
const vec3 KEYC = vec3(1.0, 0.965, 0.91), RIMC = vec3(1.0, 0.80, 0.58), FILLC = vec3(0.80, 0.89, 1.0);
vec3 env(vec3 p, vec3 d, float rough) {
  vec3 c = vec3(0.010, 0.011, 0.014) * (0.65 + 0.5 * d.y);
  c += uKey * KEYC * box(p, d, KEYP, vec3(1.0, 0.0, 0.0), vec3(0.0, 0.0, 1.0), 95.0, 42.0, rough);
  c += uRim * RIMC * box(p, d, RIMP, vec3(0.0, 1.0, 0.0), vec3(0.0, 0.0, 1.0), 70.0, 16.0, rough);
  c += uFill * FILLC * box(p, d, FILLP, vec3(1.0, 0.0, 0.0), vec3(0.0, 1.0, 0.0), 120.0, 26.0, rough);
  return c;
}
float facing(vec3 p, vec3 n, vec3 c, vec3 ln, float area) {
  vec3 l = c - p;
  float r2 = dot(l, l);
  l *= inversesqrt(r2);
  return area * max(dot(n, l), 0.0) * max(dot(-l, ln), 0.0) / (PI * r2);
}
// Light on a matte face. key carries the key lamp's shadow.
vec3 matte(vec3 p, vec3 n, float key) {
  return uKey * KEYC * key * facing(p, n, KEYP, vec3(0.0, -1.0, 0.0), 15960.0)
    + uRim * RIMC * facing(p, n, RIMP, vec3(1.0, 0.0, 0.0), 4480.0)
    + uFill * FILLC * facing(p, n, FILLP, vec3(0.0, 0.0, -1.0), 12480.0)
    + vec3(0.010, 0.011, 0.014);
}
// The front half is gone, so a shadow ray is free once it passes the cut.
float shadow(vec3 p, vec3 n) {
  vec3 l = normalize(KEYP + vec3(uLampJ.x * 95.0, 0.0, uLampJ.y * 42.0) - p);
  if (dot(n, l) <= 0.0) return 0.0;
  float t = 0.15, k = 1.0;
  p += n * 0.06;
  for (int i = 0; i < uShadow; i++) {
    vec3 q = p + l * t;
    if (q.z > 0.0 || dot(q.yz, q.yz) > 900.0) break;
    float d = barrel(q);
    if (d < 0.015) { k = 0.0; break; }
    t += max(d, 0.08);
  }
  return k;
}

/* ---------- glass ---------- */
// A quarter wave of magnesium fluoride: the reflection goes violet.
vec3 coated(float c, float n) {
  float s2 = 1.0 - c * c, c1 = sqrt(1.0 - s2 / (1.38 * 1.38)), c2 = sqrt(1.0 - s2 / (n * n));
  vec3 ph = vec3(PI) * 540.0 / vec3(615.0, 540.0, 455.0) * c1;
  float a = (c - 1.38 * c1) / (c + 1.38 * c1), b = (1.38 * c1 - n * c2) / (1.38 * c1 + n * c2);
  float e = (1.38 * c - c1) / (1.38 * c + c1), g = (n * c1 - 1.38 * c2) / (n * c1 + 1.38 * c2);
  vec3 k = cos(ph);
  vec3 rs = (a * a + b * b + 2.0 * a * b * k) / (1.0 + a * a * b * b + 2.0 * a * b * k);
  vec3 rp = (e * e + g * g + 2.0 * e * g * k) / (1.0 + e * e * g * g + 2.0 * e * g * k);
  return 0.5 * (rs + rp);
}
float fres(float c, float n1, float n2) {
  float s2 = (n1 / n2) * (n1 / n2) * (1.0 - c * c);
  if (s2 >= 1.0) return 1.0;
  float ct = sqrt(1.0 - s2);
  float rs = (n1 * c - n2 * ct) / (n1 * c + n2 * ct), rp = (n2 * c - n1 * ct) / (n2 * c + n1 * ct);
  return 0.5 * (rs * rs + rp * rp);
}
float sag(int i, float r) {
  vec3 s = SURF[i];
  r = min(r, s.z);
  return s.y - sign(s.y) * sqrt(s.y * s.y - r * r);
}
// Which element holds a point of the cut face; -1 is none.
int glassAt(float x, float r) {
  for (int k = 0; k < uElements; k++) {
    if (r < EDGE[k] && x > SURF[ELS[k].x].x + sag(ELS[k].x, r) && x < SURF[ELS[k].y].x + sag(ELS[k].y, r)) return k;
  }
  return -1;
}
// The polished chamfer round a cut face: its outward lean, and its strength.
vec3 chamfer(int k, float x, float y) {
  vec3 a = SURF[ELS[k].x], b = SURF[ELS[k].y];
  float r = abs(y), da = x - a.x - sag(ELS[k].x, r), db = b.x + sag(ELS[k].y, r) - x, dr = EDGE[k] - r;
  // Cemented faces meet flush, with no chamfer.
  if (k > 0 && ELS[k - 1].y == ELS[k].x) da = BIG;
  if (k < NE - 1 && ELS[k + 1].x == ELS[k].y) db = BIG;
  float m = min(da, min(db, dr));
  vec2 n = m == da ? vec2(x - a.x - a.y, y) / a.y : m == db ? -vec2(x - b.x - b.y, y) / b.y : vec2(0.0, sign(y));
  return vec3(n, 1.0 - smoothstep(0.16, 0.24, m));
}
// The far half of one lens surface: the polished cap, then its flat ring.
bool cap(int i, float edge, vec3 p, vec3 d, inout float t, out vec3 n, out bool flatRing) {
  vec3 s = SURF[i];
  vec3 q = p - vec3(s.x + s.y, 0.0, 0.0);
  float b = dot(q, d), h = b * b - dot(q, q) + s.y * s.y;
  bool hit = false;
  flatRing = false;
  n = vec3(0.0);
  if (h > 0.0) {
    h = sqrt(h);
    for (int j = 0; j < uFour / 2; j++) {
      float u = j == 0 ? -b - h : -b + h;
      vec3 w = q + d * u;
      if (u > 2e-3 && u < t && w.x * s.y < 0.0 && dot(w.yz, w.yz) <= s.z * s.z && w.z <= 1e-3) { t = u; n = w / abs(s.y); hit = true; }
    }
  }
  if (edge > s.z + 0.1 && abs(d.x) > 1e-5) {
    float u = (s.x + sag(i, s.z) - p.x) / d.x;
    vec3 w = p + d * u;
    float r2 = dot(w.yz, w.yz);
    if (u > 2e-3 && u < t && r2 > s.z * s.z && r2 < edge * edge && w.z <= 1e-3) { t = u; n = vec3(1.0, 0.0, 0.0); hit = true; flatRing = true; }
  }
  return hit;
}

/* ---------- opaque faces ---------- */
vec3 baseOf(int m) { return m == 0 ? vec3(0.90, 0.905, 0.91) : m == 1 ? vec3(0.88, 0.66, 0.33) : vec3(0.20, 0.205, 0.215); }
float hash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p) {
  vec2 i = floor(p), w = fract(p);
  w = w * w * (3.0 - 2.0 * w);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), w.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), w.x), w.y);
}
// What a surface gives back: matte colour, mirror colour, mirror blur, and its share of the key lamp.
struct Face { vec3 n, base, spec; float rough, key; };
// The sawn face of a part: bright metal, fine mill marks and a thin bevel.
Face sawn(vec3 p, vec3 ds, float tone) {
  float r = abs(p.y), th = p.y > 0.0 ? 0.0 : PI;
  int m = ds.z < 0.0 ? 2 : ds.y < 0.0 ? 1 : 0;
  vec3 gx = parts(p.x + 0.04, r, th) - ds, gy = parts(p.x, r + 0.04, th) - ds;
  float dd = ds[m];
  vec2 g = vec2(gx[m], gy[m] * sign(p.y)) * 1.5;
  float bevel = smoothstep(-0.16, -0.03, dd);
  float mill = vnoise(vec2(p.x * 9.0 + p.y * 0.6, p.y * 0.35)) + 0.5 * vnoise(vec2(p.x * 31.0 + p.y * 2.0, p.y * 0.8)) - 0.75;
  // Each part was milled on its own, so each leans a little.
  vec2 lean = vec2(sin(tone * 43.0), cos(tone * 71.0)) * 0.05;
  // The black coat shows as a hairline at each edge.
  vec3 base = baseOf(m) * (0.82 + 0.26 * tone) * mix(1.0, 0.45, smoothstep(-0.05, 0.0, dd));
  return Face(normalize(vec3(g * bevel * 11.0 + lean + vec2(mill * 0.13, mill * 0.02), 1.0)),
    base * (m == 2 ? 0.45 : 0.42), base * (m == 2 ? 0.10 : 0.72), m == 2 ? 0.35 : 0.16 + 0.12 * tone, 1.0);
}
// A turned face of the far half: black anodise, or bare brass.
Face turned(vec3 p, vec3 d) {
  float r = length(p.yz);
  vec3 ds = parts(p.x, r, atan(p.z, p.y)), n = barrelN(p);
  float k = shadow(p, n);
  // Deep places see less of the room.
  float ao = clamp(0.25 + barrel(p + n * 1.6) / 2.1, 0.0, 1.0);
  if (ds.y < ds.x && ds.y < ds.z) return Face(n, vec3(0.44, 0.31, 0.14) * ao, vec3(0.53, 0.37, 0.17) * k * ao, 0.3, k);
  float fr = 0.04 + 0.5 * pow(1.0 - max(dot(-d, n), 0.0), 5.0);
  float hot = step(uHot.x, p.x) * step(p.x, uHot.y) * step(21.0, r);
  return Face(n, vec3(0.046, 0.047, 0.051) * (1.0 + 2.0 * hot) * ao, vec3(fr * mix(0.25, 1.0, k) * ao), 0.22, k);
}
Face blade(vec3 p, float side) {
  float th = atan(p.z, p.y) + uIrisTurn, w = 2.0 * PI / 9.0, r = length(p.yz);
  // Each blade overlaps the next along a curved line.
  float s = fract((th + 0.9 * log(max(r / uStop, 1.0)) + 0.25 * r / IROUT) / w);
  float line = 0.45 + 0.55 * smoothstep(0.0, 0.05, s);
  return Face(normalize(vec3(side, (s - 0.5) * 0.10 * cos(th), (s - 0.5) * 0.10 * sin(th))), vec3(0.05, 0.05, 0.054) * line, vec3(0.16 * line), 0.25, 0.4);
}
// The opening: round when wide open, nine-sided when it closes.
float opening(float th) {
  float w = 2.0 * PI / 9.0, a = mod(th + uIrisTurn, w) - 0.5 * w;
  return uStop * mix(1.0, cos(0.5 * w) / cos(a) * 1.035, smoothstep(8.4, 7.2, uStop));
}

/* ---------- plain boxes: the ground glass, its frame, the stand ---------- */
// The low and high corner of each.
const vec3 BOXES[14] = vec3[14](
  vec3(FILMX, -12.6, -18.6), vec3(FILMX + 1.1, 12.6, 18.6),
  vec3(FILMX - 0.6, -14.6, -20.2), vec3(FILMX + 1.7, -12.6, 20.2),
  vec3(FILMX - 0.6, 12.6, -20.2), vec3(FILMX + 1.7, 13.8, 20.2),
  vec3(FILMX, TY + 1.4, -2.0), vec3(FILMX + 1.2, -14.6, 2.0),
  vec3(FILMX - 4.0, TY, -8.0), vec3(FILMX + 6.0, TY + 1.4, 8.0),
  vec3(29.5, TY + 1.4, -14.0), vec3(35.0, -22.5, -5.0),
  vec3(25.0, TY, -19.0), vec3(39.5, TY + 1.4, -1.5));
bool slab(vec3 p, vec3 d, vec3 lo, vec3 hi, inout float t, out vec3 n) {
  vec3 a = (lo - p) / d, b = (hi - p) / d, mn = min(a, b), mx = max(a, b);
  float near = max(mn.x, max(mn.y, mn.z)), far = min(mx.x, min(mx.y, mx.z));
  n = vec3(0.0);
  if (near > far || near < 2e-3 || near >= t) return false;
  t = near;
  n = near == mn.x ? vec3(-sign(d.x), 0.0, 0.0) : near == mn.y ? vec3(0.0, -sign(d.y), 0.0) : vec3(0.0, 0.0, -sign(d.z));
  return true;
}

void main() {
  vec2 q = (vUv * 2.0 - 1.0 + uPix) * uTan;
  vec3 d = normalize(uFwd + q.x * uRight + q.y * uUp), p = uEye;
  vec3 col = vec3(0.0), thr = vec3(1.0);
  float mask = 0.0;
  int med = -1;
  bool mirrored = false;
  vec3 sh = vec3(uShift, 0.0, 0.0);
  // The face that ends the path: 0 is the room, -1 is nothing.
  int last = -1;
  vec3 n = vec3(0.0), cutParts = vec3(BIG);

  for (int b = 0; b < uBounce; b++) {
    if (max(thr.r, max(thr.g, thr.b)) < 0.004) break;
    vec3 nn;
    // One lamp look-up and one matte look-up serve every case of a bounce.
    vec3 ew = vec3(0.0), ep = p, ed = d, mw = vec3(0.0);
    float er = 0.02;
    if (med >= 0) {
      // Inside one element: two caps, the black edge and the cut.
      int el = med;
      ivec2 S = ELS[el];
      float edge = EDGE[el], t = BIG, n1 = IOR[el];
      vec3 pl = p - sh;
      int hit = 0;
      bool fl, flat1 = false;
      for (int j = 0; j < uFour / 2; j++) {
        if (cap(j == 0 ? S.x : S.y, edge, pl, d, t, nn, fl)) { hit = j + 1; n = nn; flat1 = fl; }
      }
      float A = dot(d.yz, d.yz), B = dot(p.yz, d.yz), H = B * B - A * (dot(p.yz, p.yz) - edge * edge);
      if (A > 1e-6 && H > 0.0) { float u = (-B + sqrt(H)) / A; if (u > 2e-3 && u < t) { t = u; hit = 3; } }
      if (d.z > 1e-5) { float u = -p.z / d.z; if (u > 2e-3 && u < t) { t = u; hit = 4; n = vec3(0.0, 0.0, 1.0); } }
      if (hit == 0) break;
      thr *= exp(-TINT[el] * t);
      p += d * t;
      if (hit == 3 || (flat1 && hit != 4)) { last = 8; n = hit == 3 ? vec3(0.0, -p.yz / edge) : vec3(-sign(d.x), 0.0, 0.0); break; }
      if (dot(d, n) > 0.0) n = -n;
      float c = -dot(d, n);
      int next = -1;
      if (hit == 1 && el > 0 && ELS[el - 1].y == S.x) next = el - 1;
      if (hit == 2 && el < NE - 1 && ELS[el + 1].x == S.y) next = el + 1;
      float n2 = next < 0 ? 1.0 : IOR[next], F = fres(c, n1, n2);
      vec3 rd = refract(d, n, n1 / n2), back = reflect(d, n);
      if (F > 0.999 || dot(rd, rd) < 0.5) d = back;
      else {
        // The weaker branch leaves through the cut and sees the lamps.
        if (next < 0 && hit != 4 && back.z > 0.05) {
          ep = p;
          ed = refract(back, vec3(0.0, 0.0, -1.0), n1);
          if (dot(ed, ed) > 0.5) ew = thr * F * 0.9;
        }
        thr *= 1.0 - F;
        d = normalize(rd);
        med = next;
      }
    } else {
      // In air: the nearest of the cut, the glass, the iris, the boxes, the table.
      float t = BIG, tz = 0.0;
      int hit = 0, el = -1;
      if (p.z > 1e-4) {
        tz = d.z < -1e-5 ? -p.z / d.z : BIG;
        if (tz < BIG) {
          vec3 c = p + d * tz;
          float r = abs(c.y);
          if (c.x > -14.0 && c.x < 47.0 && r < 29.0) {
            cutParts = parts(c.x, r, c.y > 0.0 ? 0.0 : PI);
            int g = glassAt(c.x - uShift, r);
            if (min(cutParts.x, min(cutParts.y, cutParts.z)) < 0.0) { t = tz; hit = 1; }
            else if (g >= 0) { t = tz; hit = 2; el = g; }
            else if (abs(c.x - uShift - STOPX) < 0.10 && r > opening(c.y > 0.0 ? 0.0 : PI) && r < IROUT) { t = tz; hit = 3; }
          }
        }
      }
      // Boxes: the ground glass, its frame, the post, two feet, the stand.
      for (int j = 0; j < uFour + 3; j++) {
        if (slab(p, d, BOXES[j * 2], BOXES[j * 2 + 1], t, nn)) { hit = j == 0 ? 10 : 12; n = nn; }
      }
      if (d.y < -1e-5) { float u = (TY - p.y) / d.y; if (u > 2e-3 && u < t) { t = u; hit = 20; n = vec3(0.0, 1.0, 0.0); } }

      float bt = birdHit(p, d, t);
      if (bt > 0.0) { t = bt; hit = 30; }

      // Behind the cut, inside the cylinder round the barrel.
      if (tz < t) {
        float A = dot(d.yz, d.yz), B = dot(p.yz, d.yz), H = B * B - A * (dot(p.yz, p.yz) - 841.0);
        if (A > 1e-6 && H > 0.0) {
          H = sqrt(H);
          float t0 = max(tz, (-B - H) / A), t1 = min(t, (-B + H) / A);
          // A ray that turns back leaves through the cut.
          if (d.z > 1e-5) t1 = min(t1, -p.z / d.z);
          if (t1 > t0 && t1 > 0.0) {
            t0 = max(t0, 0.0);
            vec3 pl = p - sh;
            bool fl;
            for (int i = 0; i < uSurfaces; i++) {
              int k = AIR[i];
              float tt = t1;
              if (k >= 0 && cap(i, EDGE[k], pl, d, tt, nn, fl) && tt > t0) { t1 = tt; t = tt; hit = fl ? 5 : 4; el = k; n = nn; }
            }
            if (abs(d.x) > 1e-5) {
              float u = (STOPX + uShift - p.x) / d.x;
              vec3 w = p + d * u;
              float r = length(w.yz);
              if (u > t0 + 2e-3 && u < t1 && w.z < 0.0 && r < IROUT && r > opening(atan(w.z, w.y))) { t1 = u; t = u; hit = 6; }
            }
            float u = t0 + 1e-3;
            for (int i = 0; i < uSteps; i++) {
              if (u > t1) break;
              float s = barrel(p + d * u);
              if (s < 0.012) { t = u; hit = 7; break; }
              u += max(s * 0.95, 0.02);
            }
          }
        }
      }

      if (hit == 0) { last = 0; break; }
      p += d * t;
      ep = p;
      if (hit == 2) {
        // The satin cut: a thin matte veil over clear glass.
        if (!mirrored && b == 0) mask = 1.0;
        // Each cut was ground on its own, so each leans a little.
        vec3 ch = chamfer(el, p.x - uShift, p.y);
        vec2 lean = vec2(sin(float(el) * 2.4 + 0.6), cos(float(el) * 1.7)) * 0.045;
        vec3 nf = normalize(vec3(uSatinJ * uSatin + lean, 1.0));
        float F = fres(-dot(d, nf), 1.0, IOR[el]);
        n = normalize(mix(nf, normalize(vec3(ch.xy, 0.85)), ch.z));
        mw = thr * mix((vec3(1.0) - TINT[el] * 26.0) * uFrost, vec3(0.07), ch.z);
        ed = reflect(d, n);
        er = mix(0.22, 0.10, ch.z);
        ew = thr * mix(F, 0.26, ch.z);
        thr *= (1.0 - F) * (1.0 - uFrost * 0.8);
        d = normalize(refract(d, nf, 1.0 / IOR[el]));
        med = el;
      } else if (hit == 4) {
        if (dot(d, n) > 0.0) n = -n;
        vec3 F = coated(min(-dot(d, n), 1.0), IOR[el]);
        ed = reflect(d, n);
        if (ed.z > 0.02) {
          // The mirrored lamp shows only where the cut is open.
          ep = p + ed * (-p.z / ed.z);
          ew = thr * F * smoothstep(-0.05, 0.05, barrel(vec3(ep.xy, 0.0))) * 0.9;
        }
        er = 0.01;
        thr *= 1.0 - F;
        d = normalize(refract(d, n, 1.0 / IOR[el]));
        med = el;
      } else if (hit == 20 && !mirrored) {
        // The table is black glass: it mirrors once.
        float c = max(-d.y, 0.0), F = 0.045 + 0.955 * pow(1.0 - c, 5.0);
        mw = thr * vec3(0.0035, 0.0037, 0.0044);
        mirrored = true;
        // Far off, the table melts into the wall.
        thr *= mix(F * 0.8, 1.0, smoothstep(900.0, 2600.0, length(p.xz)));
        d = reflect(d, n);
      } else { last = hit; break; }
    }
    if (ew.r + ew.b > 0.0) col += ew * env(ep, ed, er);
    if (mw.r > 0.0) col += mw * matte(p, n, 1.0);
  }

  // The face that ends the path.
  if (last >= 0) {
    if (last == 30) n = vec3(0.0, 1.0, 0.0);
    Face fc = Face(n, vec3(0.0), vec3(0.0), 0.02, 1.0);
    float fr = 0.04 + 0.4 * pow(1.0 - max(-dot(d, n), 0.0), 5.0);
    vec3 rd = d;
    if (last == 0) {
      col += thr * backdrop(d);
      // The bench mirrors the lamps near the lens only.
      if (d.z > -0.02 && mirrored && p.x > -60.0) { fc.spec = vec3(1.0 - smoothstep(70.0, 120.0, length(p.xz))); fc.rough = 0.06; }
    } else {
      if (last == 1) fc = sawn(p, cutParts, toneAt(p.x, abs(p.y)));
      else if (last == 3) fc = Face(vec3(0.0, 0.0, 1.0), vec3(0.35), vec3(0.0), 0.2, 1.0);
      else if (last == 5) fc.base = vec3(0.016);
      else if (last == 6) fc = blade(p, d.x > 0.0 ? -1.0 : 1.0);
      else if (last == 7) fc = turned(p, d);
      // Black paint on the ground edge, seen from inside the glass.
      else if (last == 8) { fc.base = vec3(0.045, 0.047, 0.053); fc.spec = vec3(0.05); fc.rough = 0.16; }
      else if (last == 10 && abs(n.x) > 0.5) {
        // Ground glass holds the picture; it glows through to the back.
        col += thr * uShow * (n.x > 0.0 ? 1.0 : 0.45) * texture(uPicture, vec2(p.z / 37.2, p.y / 25.2) + 0.5).rgb;
        fc.base = vec3(0.016, 0.018, 0.020);
        fc.spec = vec3(fr * 0.6);
        fc.rough = 0.2;
      } else if (last == 10) { fc.base = vec3(0.20, 0.30, 0.27); fc.spec = vec3(0.05); }
      else if (last == 30) col += thr * birdLight(p, d);
      else if (last < 20) { fc.base = vec3(0.028, 0.029, 0.032); fc.spec = vec3(fr); fc.rough = 0.18; }
      rd = reflect(d, fc.n);
    }
    col += thr * (fc.base * matte(p, fc.n, fc.key) + fc.spec * env(p, rd, fc.rough));
  }
  o = vec4(min(col, vec3(40.0)), mask);
}`;

/* ---------- the picture ---------- */
// The bird as the lens sees it, on a flat card at the bird's distance.
export const CARD_FS = `#version 300 es
precision highp float;
precision highp int;
in vec2 vUv;
out vec4 o;
// Half the card, in millimetres: across, up.
uniform vec2 uField;
uniform float uFrom;
uniform int uFour;
const float TY = ${f(TABLE_Y)};
${BIRD}
void main() {
  vec2 q = (vUv * 2.0 - 1.0) * uField;
  vec3 p = vec3(uFrom, 0.0, 0.0), d = normalize(vec3(uBird.x, q.y, q.x) - p), c = vec3(0.0);
  float w = 1.0;
  // The second turn is the reflection in the bench.
  for (int b = 0; b < uFour / 2; b++) {
    float t = birdHit(p, d, 1e5);
    if (t > 0.0) { c += w * birdLight(p + d * t, d); break; }
    if (d.y >= 0.0) { c += w * backdrop(d); break; }
    p += d * ((TY - p.y) / d.y);
    d.y = -d.y;
    w *= 0.04 + 0.9 * pow(1.0 - d.y, 5.0);
  }
  o = vec4(min(c, vec3(20.0)), 1.0);
}`;
// Each point of the ground glass gathers rays traced back through every surface.
export const PICTURE_FS = `#version 300 es
precision highp float;
precision highp int;
in vec2 vUv;
out vec4 o;
uniform sampler2D uCard;
uniform vec2 uField, uPupil;
uniform float uShift, uStop, uBirdX, uLod;
uniform int uTaps, uSurfaces, uThree;
const int NS = ${SURFACES.length};
// x: vertex. y: radius of curvature. z: clear radius.
const vec3 SURF[NS] = ${arr('vec3', SURFACES.map(s => `vec3(${f(s.x)}, ${f(s.R)}, ${f(s.clear)})`))};
// The index in front of each surface, for red, green and blue.
const vec3 MED[NS + 1] = ${arr('vec3', [-1, ...SURFACES.map(s => s.after)].map(g => `vec3(${[0.63, 0.54, 0.46].map(l => f(indexOf(g, l))).join(', ')})`))};
void main() {
  vec3 from = vec3(${f(FILM_X)} - uShift, (vUv.y - 0.5) * 25.2, (vUv.x - 0.5) * 37.2), sum = vec3(0.0);
  for (int c = 0; c < uThree; c++) {
    vec3 pick = c == 0 ? vec3(1.0, 0.0, 0.0) : c == 1 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0);
    for (int i = 0; i < uTaps; i++) {
      float r = uPupil.y * sqrt((float(i) + 0.5) / float(uTaps)), a = float(i) * 2.3999632;
      vec3 p = from, d = normalize(vec3(uPupil.x, r * cos(a), r * sin(a)) - from);
      float k = d.x * d.x, live = k * k;
      for (int s = uSurfaces - 1; s >= 0; s--) {
        vec3 S = SURF[s];
        if (s == 4) { vec3 w = p + d * ((${f(STOP_X)} - p.x) / d.x); if (dot(w.yz, w.yz) > uStop * uStop) live = 0.0; }
        vec3 q = p - vec3(S.x + S.y, 0.0, 0.0);
        float b = dot(q, d), h = b * b - dot(q, q) + S.y * S.y;
        if (h <= 0.0) { live = 0.0; break; }
        q += d * (-b + sign(S.y) * sqrt(h));
        if (dot(q.yz, q.yz) > S.z * S.z) { live = 0.0; break; }
        p = q + vec3(S.x + S.y, 0.0, 0.0);
        vec3 n = q / abs(S.y);
        if (dot(n, d) > 0.0) n = -n;
        d = refract(d, n, dot(MED[s + 1], pick) / dot(MED[s], pick));
        if (dot(d, d) < 0.5) { live = 0.0; break; }
      }
      if (live > 0.0 && d.x < 0.0) {
        vec3 w = p + d * ((uBirdX - uShift - p.x) / d.x);
        sum += live * pick * textureLod(uCard, w.zy / uField * 0.5 + 0.5, uLod).rgb;
      }
    }
  }
  o = vec4(sum / float(uTaps), 1.0);
}`;

/* ---------- light lines ---------- */
// One quad per leg of a ray, drawn in the cut plane.
export const LINE_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aSeg;
layout(location = 1) in vec4 aCol;
uniform vec3 uEye, uRight, uUp, uFwd;
uniform vec2 uTan, uRes;
uniform float uWidth, uMirror, uGain;
out float vSide;
flat out float vHalf;
out vec3 vCol;
float depth(vec2 q) { return dot(vec3(q.x, mix(q.y, 2.0 * (${f(TABLE_Y)}) - q.y, uMirror), 0.0) - uEye, uFwd); }
vec3 proj(vec2 q) {
  vec3 v = vec3(q.x, mix(q.y, 2.0 * (${f(TABLE_Y)}) - q.y, uMirror), 0.0) - uEye;
  float w = dot(v, uFwd);
  return vec3(dot(v, uRight) / (w * uTan.x), dot(v, uUp) / (w * uTan.y), w);
}
void main() {
  vec2 sa = aSeg.xy, sb = aSeg.zw;
  float wa = depth(sa), wb = depth(sb);
  // A leg that starts behind the eye is cut at the eye.
  if (wa < 8.0 && wb > 8.0) sa = mix(sa, sb, (8.0 - wa) / (wb - wa));
  else if (wb < 8.0 && wa > 8.0) sb = mix(sb, sa, (8.0 - wb) / (wa - wb));
  vec3 a = proj(sa), b = proj(sb);
  vec2 pa = a.xy * uRes * 0.5, pb = b.xy * uRes * 0.5, dir = pb - pa;
  float len = max(length(dir), 1e-4);
  dir /= len;
  vec2 nor = vec2(-dir.y, dir.x);
  float s = gl_VertexID < 2 ? 0.0 : 1.0, e = (gl_VertexID & 1) == 0 ? -1.0 : 1.0;
  // A line keeps its width in millimetres, but never drops under a pixel.
  float w = uWidth * uRes.y * 0.5 / (uTan.y * a.z), hw = max(w, 0.65);
  vHalf = hw;
  vSide = e * (hw * 2.2 + 1.0);
  vCol = aCol.rgb * (w / hw) * uGain;
  gl_Position = vec4((mix(pa, pb, s) + nor * vSide) / (uRes * 0.5), 0.0, 1.0);
}`;
export const LINE_FS = `#version 300 es
precision highp float;
in float vSide;
flat in float vHalf;
in vec3 vCol;
out vec4 o;
void main() {
  float x = vSide / vHalf;
  o = vec4(vCol * exp(-x * x), 0.0);
}`;

/* ---------- the last pass ---------- */
// Scene and light lines as one linear frame, for the bloom.
export const MERGE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uScene, uLight;
uniform vec2 uPart;
void main() {
  vec4 s = texture(uScene, vUv * uPart);
  o = vec4(s.rgb + texture(uLight, vUv).rgb, s.a);
}`;
export const FINAL_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uFrame, uBloom;
uniform vec2 uRes;
uniform vec3 uTint;
uniform float uStrength, uScatter, uVig, uVigIn, uGrain, uExposure;
${GRADE}
${OUTPUT}
void main() {
  vec4 s = texture(uFrame, vUv);
  vec3 b = texture(uBloom, vUv).rgb;
  // Satin glass scatters the light that runs through it.
  vec3 c = s.rgb + b * (uStrength + uScatter * s.a);
  c = gdGrade(c, vUv, uRes.x / uRes.y, gl_FragCoord.xy, uTint, uVig, uVigIn, uGrain);
  o = vec4(ouFilmAces(c, uExposure, gl_FragCoord.xy), 1.0);
}`;
