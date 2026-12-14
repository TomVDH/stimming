// Wing scales: one fragment shader for the whole dive.
// World units are micrometres; the eye looks straight down.
// One scale has its tip torn off; the torn edge shows the ridges in cross-section.

export const SCENE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 frag;
uniform vec2 uRes;
// View centre in µm, and the view's width in µm.
uniform vec2 uCentre;
uniform float uWidth;
// Light tilt, as a cos offset; and the gap index of a dry wing.
uniform float uTilt;
uniform float uGap;
uniform sampler2D uLut;

// Scale field, in µm.
const float PITCH_Y = 70.0;
const float PITCH_X = 76.0;
const float LEN = 210.0;
const float HALF_W = 41.0;
// Ridge spacing across a scale.
const float RIDGE = 0.8;
// Height of the torn face: ridge top above the lower lamina.
const float FACE_H = 2.1;
// The torn scale's tip: row 0, column 0, tip at y = -30.
const float TIP0 = -30.0;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

vec3 film(float c, float n) {
  float u = clamp((c - 0.2) / 0.8, 0.0, 1.0);
  float v = clamp((n - 1.0) / 0.4, 0.0, 1.0);
  return texture(uLut, vec2(u * 63.0 + 0.5, v * 31.0 + 0.5) / vec2(64.0, 32.0)).rgb;
}

// A scale's outline in its own frame: x across, s from tip to base.
// It returns a signed distance, negative inside.
float scaleSd(vec2 q, float seed) {
  float hw = HALF_W * (0.92 + 0.08 * seed);
  // The base narrows to a short stalk.
  float base = smoothstep(LEN - 40.0, LEN, q.y);
  hw *= mix(1.0, 0.18, base);
  // The tip carries four shallow rounded teeth.
  float teeth = 2.5 * abs(sin((q.x / hw) * 6.2832 + seed * 3.0));
  float tip = teeth - 4.0 * (q.x / hw) * (q.x / hw);
  float dx = abs(q.x) - hw;
  float dy = max(tip - q.y, q.y - LEN);
  return max(dx, dy);
}

// The wing, in mm. The torn scale sits at WPT; the body runs along x = 0.
// Shapes follow a pinned male Morpho didius, upper side, right half mirrored.
const vec2 WPT = vec2(38.0, 18.0);
const int NF = 15;
const vec2 FORE[NF] = vec2[NF](
  vec2(3.0, 4.0), vec2(10.0, 12.0), vec2(22.0, 24.0), vec2(38.0, 35.0), vec2(55.0, 42.0),
  vec2(68.0, 46.0), vec2(76.0, 46.5), vec2(79.5, 43.0), vec2(76.0, 36.0), vec2(70.0, 26.0),
  vec2(64.0, 14.0), vec2(59.0, 2.0), vec2(55.0, -7.0), vec2(36.0, -3.0), vec2(6.0, 0.5));
const int NH = 16;
const vec2 HIND[NH] = vec2[NH](
  vec2(3.0, 0.0), vec2(22.0, -1.0), vec2(42.0, -3.0), vec2(56.0, -6.0), vec2(61.0, -12.0),
  vec2(61.5, -21.0), vec2(59.0, -31.0), vec2(54.0, -41.0), vec2(46.0, -51.0), vec2(37.0, -59.0),
  vec2(29.0, -63.5), vec2(22.0, -62.0), vec2(15.0, -52.0), vec2(8.0, -38.0), vec2(4.0, -24.0), vec2(2.0, -10.0));
// Vein ends on each margin; veins start near the root.
const int NV = 16;
const vec4 VEIN[NV] = vec4[NV](
  vec4(8.0, 5.0, 60.0, 43.0), vec4(10.0, 5.0, 72.0, 45.0), vec4(14.0, 6.0, 78.0, 41.0),
  vec4(26.0, 12.0, 74.0, 33.0), vec4(26.0, 12.0, 69.0, 24.0), vec4(26.0, 10.0, 64.0, 13.0),
  vec4(24.0, 7.0, 59.0, 2.0), vec4(12.0, 3.0, 55.0, -6.0), vec4(26.0, 12.0, 24.0, 6.0),
  vec4(8.0, -2.0, 60.0, -16.0), vec4(10.0, -3.0, 59.0, -30.0), vec4(22.0, -12.0, 52.0, -43.0),
  vec4(22.0, -12.0, 44.0, -53.0), vec4(18.0, -14.0, 34.0, -61.0), vec4(8.0, -6.0, 22.0, -61.0),
  vec4(8.0, -2.0, 22.0, -12.0));

float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
// Signed distance to a closed outline, negative inside (Quilez).
#define SD_POLY(NAME, PTS, N) float NAME(vec2 p) { \
  float d = dot(p - PTS[0], p - PTS[0]); float sg = 1.0; \
  for (int i = 0, j = N - 1; i < N; j = i, i++) { \
    vec2 e = PTS[j] - PTS[i], w = p - PTS[i]; \
    vec2 b = w - e * clamp(dot(w, e) / dot(e, e), 0.0, 1.0); \
    d = min(d, dot(b, b)); \
    bvec3 c = bvec3(p.y >= PTS[i].y, p.y < PTS[j].y, e.x * w.y > e.y * w.x); \
    if (all(c) || all(not(c))) sg = -sg; } \
  return sg * sqrt(d); }
SD_POLY(sdFore, FORE, NF)
SD_POLY(sdHind, HIND, NH)

struct Wing { float sd; float blue; vec3 pig; float c; };

// What covers a point of the wing: blue scales, or pigment.
Wing wingAt(vec2 m) {
  Wing w;
  float f = sdFore(m), hd = sdHind(m);
  // The hind wing's outer edge is scalloped between the veins.
  float a = atan(m.y, m.x);
  float rim = smoothstep(14.0, 30.0, length(m)) * step(m.y, -6.0);
  hd += rim * 2.2 * pow(1.0 - abs(sin(a * 9.0 + 0.6)), 2.0);
  // Fore wing lies on top of the hind wing.
  w.sd = min(f, hd);
  float edge = -(f < 0.0 ? f : hd);
  // A thin black rim, wider at the fore wing's tip.
  float tip = smoothstep(14.0, 4.0, length(m - vec2(78.0, 44.0)));
  float black = smoothstep(1.4 + 4.5 * tip, 0.6 + 3.5 * tip, edge);
  // The body side of the wing carries no rim.
  black *= smoothstep(4.0, 9.0, m.x);
  // The hind wing's inner fold is brown.
  float brown = f < 0.0 ? 0.0 : smoothstep(15.0, 9.0, m.x + 0.12 * m.y);
  float vein = 1e9;
  for (int i = 0; i < NV; i++) vein = min(vein, sdSeg(m, VEIN[i].xy, VEIN[i].zw));
  float vw = 0.6 * smoothstep(0.26, 0.1, vein) * smoothstep(3.0, 10.0, m.x);
  w.blue = clamp(1.0 - black - brown - 0.85 * vw, 0.0, 1.0);
  w.pig = mix(vec3(0.003, 0.0025, 0.0025), vec3(0.13, 0.085, 0.045), brown * (1.0 - black));
  // Deep blue near the rim and root, paler in the middle of each wing.
  float mid = f < 0.0 ? length(m - vec2(40.0, 20.0)) : length(m - vec2(36.0, -30.0));
  w.c = 1.0 - 0.0009 * mid - 0.03 * smoothstep(14.0, 4.0, m.x);
  return w;
}
vec2 toWing(vec2 p) { vec2 q = p * 0.001 + WPT; return vec2(abs(q.x), q.y); }

struct Hit { vec2 q; vec2 o; float seed; float row; float col; float sd; };

// Finds the top scale over p. Rows nearer the body lie on top.
Hit topScale(vec2 p) {
  Hit h; h.sd = 1e9; h.seed = 0.0; h.q = vec2(0.0); h.row = -99.0; h.col = 0.0; h.o = vec2(0.0);
  float rTop = floor((p.y - TIP0) / PITCH_Y);
  for (int k = 0; k < 4; k++) {
    float r = rTop - float(k);
    float off = mod(r, 2.0) * 0.5 * PITCH_X;
    float c0 = floor((p.x - off) / PITCH_X + 0.5);
    for (int j = -1; j <= 1; j++) {
      float c = c0 + float(j);
      float seed = hash(vec2(r, c));
      // The torn scale sits square, so its torn edge lies on y = 0.
      float j0 = (r == 0.0 && c == 0.0) ? 0.0 : 1.0;
      float ang = (seed - 0.5) * 0.06 * j0;
      vec2 o = vec2(c * PITCH_X + off + (seed - 0.5) * 6.0 * j0, TIP0 + r * PITCH_Y + (hash(vec2(c, r)) - 0.5) * 8.0 * j0);
      vec2 d = p - o;
      vec2 q = vec2(cos(ang) * d.x + sin(ang) * d.y, -sin(ang) * d.x + cos(ang) * d.y);
      float sd = scaleSd(q, seed);
      // The torn scale lost its first 30 µm.
      if (r == 0.0 && c == 0.0) sd = max(sd, 30.0 - q.y);
      if (sd < 0.0) { h.o = o; h.q = q; h.seed = seed; h.row = r; h.col = c; h.sd = sd; return h; }
    }
  }
  return h;
}

// Fades a pattern out once its period is under about two pixels.
float detail(float period, float fw) { return 1.0 - smoothstep(0.35, 0.9, fw / period); }

// A scale seen from above: blue ridges, dark troughs, cross-ribs.
vec3 scaleTop(Hit h, Wing w, float fw) {
  // Each scale curves a little, so its colour slides along its length.
  float c = clamp(w.c + uTilt - 0.05 * (h.q.y / LEN - 0.5) + 0.06 * (h.seed - 0.5), 0.2, 1.0);
  vec3 blue = film(c, uGap);
  // A pigment scale is a plain colour with faint ridges.
  float pig = 1.0 - w.blue;
  // The scale is darker near its stalk and at its rim.
  float rim = smoothstep(0.0, -6.0, h.sd);
  float stalk = 1.0 - 0.5 * smoothstep(LEN - 60.0, LEN, h.q.y);
  vec3 avg = blue * 0.62;
  // Ridge profile across the scale.
  float u = (fract(h.q.x / RIDGE) - 0.5) * RIDGE;
  float body = 1.0 - smoothstep(0.26, 0.34, abs(u));
  // Shelf edges show as a fine hatch along each ridge.
  float hatch = 0.75 + 0.25 * sin((h.q.y + sign(u) * 0.1) * 31.4159);
  hatch = mix(0.88, hatch, detail(0.2, fw));
  float rib = smoothstep(0.06, 0.0, abs(fract(h.q.y / 0.6) - 0.5) - 0.44);
  vec3 trough = vec3(0.02, 0.015, 0.03) + rib * vec3(0.05, 0.045, 0.05);
  vec3 near = mix(trough, blue * hatch, body);
  vec3 col = mix(avg, near, detail(RIDGE, fw));
  col = mix(col, w.pig * (0.85 + 0.15 * body), pig);
  return col * rim * stalk;
}

// The torn face: each ridge in cross-section, a fir tree of shelves.
// h is the height above the lower lamina in µm; u the offset from the ridge axis.
vec3 face(float u, float hgt, float fw) {
  vec3 chitin = vec3(0.62, 0.58, 0.52);
  vec3 ink = vec3(0.0);
  float aa = max(fw, 0.004);
  // The lower lamina: a thin sheet along the floor.
  float lam = smoothstep(aa, 0.0, abs(hgt - 0.06) - 0.06);
  // The trunk climbs the ridge axis.
  float trunk = smoothstep(aa, 0.0, abs(u) - 0.045) * step(0.0, hgt) * step(hgt, 1.95);
  // Eight shelves, alternating sides, tilted up and shorter near the top.
  float shelves = 0.0, gap = 0.0;
  float side = sign(u);
  float au = abs(u);
  for (int k = 0; k < 8; k++) {
    float fk = float(k);
    float h0 = 0.42 + fk * 0.2 + (side > 0.0 ? 0.1 : 0.0);
    float len = 0.34 - fk * 0.026;
    float y = hgt - h0 - 0.18 * au;
    float inShelf = smoothstep(aa, 0.0, abs(y) - 0.035) * smoothstep(aa, 0.0, au - len);
    shelves = max(shelves, inShelf);
    // The gap just above a shelf, as far out as the shelf.
    float inGap = step(0.035, y) * step(y, 0.165) * step(au, len);
    gap = max(gap, inGap);
  }
  // The blue is made in the gaps: brighter near the top of the tree.
  vec3 blue = film(clamp(0.95 + uTilt, 0.2, 1.0), uGap);
  float glow = 0.55 + 0.45 * smoothstep(0.4, 1.9, hgt);
  vec3 col = mix(ink, blue * 1.35 * glow, gap * (1.0 - shelves));
  col = mix(col, chitin, max(shelves, max(trunk, lam)));
  return col;
}

vec3 wingFloor(vec2 p) {
  // Bare membrane: dark brown with faint folds.
  return vec3(0.03, 0.02, 0.015) * (0.8 + 0.2 * sin(p.x * 0.05 + sin(p.y * 0.03)));
}

// The wing far out: scales smaller than a pixel blend to one colour.
vec3 wingAvg(Wing w) {
  vec3 blue = film(clamp(w.c + uTilt, 0.2, 1.0), uGap) * 0.62;
  return mix(w.pig, blue, w.blue);
}

// The body: a dark furred thorax and abdomen, with two antennae.
float bodyMask(vec2 m) {
  vec2 t = (m - vec2(0.0, -1.0)) / vec2(4.2, 9.0);
  vec2 ab = (m - vec2(0.0, -21.0)) / vec2(3.0, 13.0);
  vec2 hd = (m - vec2(0.0, 9.5)) / vec2(3.0, 2.6);
  float d = min(min(length(t), length(ab)), length(hd)) - 1.0;
  float ant = sdSeg(m, vec2(1.0, 11.0), vec2(14.0, 46.0)) - 0.25;
  return min(d * 3.0, ant);
}

// A grey ground, so the black rim reads against it.
const vec3 STAGE = vec3(0.02, 0.02, 0.024);

vec3 shade(vec2 p, float fw) {
  vec2 m = toWing(p);
  float fmm = fw * 0.001;
  float bm = bodyMask(m);
  vec3 bodyCol = vec3(0.006, 0.0055, 0.006) * (0.7 + 0.3 * sin(m.y * 3.0));
  // Far out: no scale lookup at all.
  if (fw > 60.0) {
    Wing w = wingAt(m);
    float cover = smoothstep(fmm, -fmm, w.sd);
    vec3 col = mix(STAGE, wingAvg(w), cover);
    return mix(col, bodyCol, smoothstep(fmm, -fmm, bm));
  }
  Hit h = topScale(p);
  // Each scale takes the colour of the wing at its own middle.
  Wing w = wingAt(toWing(h.o + vec2(0.0, 0.5 * LEN)));
  Wing here = wingAt(m);
  bool scaled = h.sd < 0.0 && w.sd < 0.0;
  vec3 floorCol = here.sd < 0.0 ? wingFloor(p) : STAGE;
  vec3 top = scaled ? scaleTop(h, w, fw) : floorCol;
  // Between 60 and 20 µm a pixel, the scales fade in over the average.
  vec3 avg = here.sd < 0.0 ? wingAvg(here) : STAGE;
  float sharp = 1.0 - smoothstep(20.0, 60.0, fw);
  // The torn face hangs below the torn edge of scale (0, 0).
  vec2 q0 = p - vec2(0.0, TIP0);
  float hw0 = HALF_W * (0.92 + 0.08 * hash(vec2(0.0)));
  float below = 30.0 - q0.y;
  if (below > 0.0 && below < FACE_H && abs(q0.x) < hw0 - 0.4) {
    float hgt = FACE_H - below;
    float u = (fract(q0.x / RIDGE) - 0.5) * RIDGE;
    vec3 f = face(u, hgt, fw);
    // Far out, the face is under a pixel: it fades into the scale beneath.
    float vis = 1.0 - smoothstep(0.4, 1.2, fw / FACE_H);
    top = mix(top, f, vis);
  } else if (below > FACE_H && abs(q0.x) < hw0) {
    // A soft shadow under the torn edge.
    top *= mix(0.45, 1.0, smoothstep(FACE_H, FACE_H + 3.0, below));
  }
  return mix(avg, top, sharp);
}

void main() {
  vec2 px = vUv * uRes;
  float fw = uWidth / uRes.x;
  vec2 p = uCentre + (px - 0.5 * uRes) * fw;
  // Two samples on the diagonal: cheap edge smoothing.
  vec3 col = 0.5 * (shade(p + vec2(0.25, 0.25) * fw, fw) + shade(p - vec2(0.25, 0.25) * fw, fw));
  // A soft microscope vignette.
  vec2 v = vUv - 0.5;
  col *= 1.0 - 0.45 * dot(v, v) * 2.0;
  // Tone: soft shoulder, then sRGB.
  col = col / (1.0 + 0.35 * col);
  // Dither breaks the 8-bit steps in the dark blues.
  float n = hash(px) - 0.5;
  frag = vec4(pow(max(col, 0.0), vec3(1.0 / 2.2)) + n / 255.0, 1.0);
}`;
