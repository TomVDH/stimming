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

struct Hit { vec2 q; float seed; float row; float col; float sd; };

// Finds the top scale over p. Rows nearer the body lie on top.
Hit topScale(vec2 p) {
  Hit h; h.sd = 1e9; h.seed = 0.0; h.q = vec2(0.0); h.row = -99.0; h.col = 0.0;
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
      if (sd < 0.0) { h.q = q; h.seed = seed; h.row = r; h.col = c; h.sd = sd; return h; }
    }
  }
  return h;
}

// Fades a pattern out once its period is under about two pixels.
float detail(float period, float fw) { return 1.0 - smoothstep(0.35, 0.9, fw / period); }

// A scale seen from above: blue ridges, dark troughs, cross-ribs.
vec3 scaleTop(Hit h, float fw) {
  // Each scale curves a little, so its colour slides along its length.
  float c = clamp(0.92 + uTilt - 0.05 * (h.q.y / LEN - 0.5) + 0.06 * (h.seed - 0.5), 0.2, 1.0);
  vec3 blue = film(c, uGap);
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

vec3 shade(vec2 p, float fw) {
  Hit h = topScale(p);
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
    vec3 under = h.sd < 0.0 ? scaleTop(h, fw) : wingFloor(p);
    return mix(under, f, vis);
  }
  vec3 col = h.sd < 0.0 ? scaleTop(h, fw) : wingFloor(p);
  // A soft shadow under the torn edge.
  if (below > FACE_H && abs(q0.x) < hw0) col *= mix(0.45, 1.0, smoothstep(FACE_H, FACE_H + 3.0, below));
  return col;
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
  frag = vec4(pow(max(col, 0.0), vec3(1.0 / 2.2)), 1.0);
}`;
