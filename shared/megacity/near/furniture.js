// @ts-check
// Megacity near kit: the main furniture.
// Each piece is a few boxes; one function paints cloth, bedding, wood, cabinet fronts and bookshelves on them.
// The room's number picks the cloth, its colour, the wood, the bedding and the fronts.
// Materials: 80 upholstery, 81 bedding, 82 wood, 83 cabinet fronts, 84 bookcase, 85 throw.
// Chairs are turned shapes that face a set way: `turned.js`.
import { turnedBox as T } from './turned.js';

/** A turned piece that faces a set way: 0 to +z, 1 to +x, 2 to -z, 3 to -x. @param {number[]} box @param {number} q */
const face = (box, q) => { box[6] += (q + 1) * 0.1; return box; };
const U = 80, BED = 81, WOOD = 82, FRONT = 83, BOOKS = 84, THROW = 85;

// A room holds 40 boxes, so each piece stays small.
// A sofa stands with its back to x = 0; it is 2 m long and 0.9 m deep.
/** Sofas: three seats with arms; a low one without arms; one with a high back and arms as high. */
export const SOFA_SETS = [
  [[0.05, 0.85, 0, 0.1, -0.94, 0.94, 3], [0, 0.9, 0.1, 0.45, -1, 1, U], [0, 0.2, 0.45, 0.85, -1, 1, U], [0.2, 0.36, 0.45, 0.8, -0.82, 0.82, U],
    [0, 0.9, 0.45, 0.62, -1, -0.82, U], [0, 0.9, 0.45, 0.62, 0.82, 1, U], [0.36, 0.48, 0.45, 0.75, -0.8, -0.48, BED]],
  [[0, 0.9, 0, 0.42, -1, 1, U], [0, 0.16, 0.42, 0.7, -1, 1, U], [0.16, 0.34, 0.42, 0.72, -0.98, 0.98, U], [0.34, 0.46, 0.42, 0.7, 0.5, 0.82, BED], [0.34, 0.44, 0.42, 0.64, 0.2, 0.46, BED],
    [0.3, 0.92, 0.42, 0.44, -1.02, -0.7, THROW]],
  [[0.05, 0.85, 0, 0.14, -0.94, 0.94, WOOD], [0, 0.9, 0.14, 0.46, -1, 1, U], [0, 0.22, 0.46, 0.78, -1, 1, U], [0.22, 0.9, 0.46, 0.78, -1, -0.8, U], [0.22, 0.9, 0.46, 0.78, 0.8, 1, U],
    [0.22, 0.34, 0.46, 0.72, -0.4, -0.05, BED], [0.22, 0.34, 0.46, 0.7, 0.3, 0.62, BED]],
];
/** Armchairs: a club chair; a light one in a wood frame. */
export const ARMCHAIR_SETS = [
  [[0.05, 0.75, 0, 0.1, -0.36, 0.36, 3], [0, 0.8, 0.1, 0.44, -0.4, 0.4, U], [0, 0.2, 0.44, 0.92, -0.4, 0.4, U], [0.2, 0.8, 0.44, 0.6, -0.4, -0.26, U], [0.2, 0.8, 0.44, 0.6, 0.26, 0.4, U], [0.2, 0.3, 0.44, 0.7, -0.2, 0.2, BED]],
  [[0.04, 0.76, 0, 0.56, -0.4, -0.35, WOOD], [0.04, 0.76, 0, 0.56, 0.35, 0.4, WOOD], [0.06, 0.78, 0.26, 0.4, -0.35, 0.35, U], [0.04, 0.2, 0.4, 0.86, -0.35, 0.35, U], [0.2, 0.3, 0.4, 0.66, -0.22, 0.14, BED]],
];
// A bed stands with its head to x = 0; a bedside table stands at +z.
/** Beds: a frame with a tall padded headboard; a low platform with a wide board. */
export const BED_SETS = [
  [[0, 2.05, 0, 0.3, -0.8, 0.8, WOOD], [0.08, 2.03, 0.3, 0.5, -0.78, 0.78, 4], [0.55, 2.04, 0.5, 0.57, -0.81, 0.81, BED], [0, 0.08, 0, 1.15, -0.82, 0.82, U],
    [0.1, 0.5, 0.5, 0.64, -0.72, -0.05, BED], [0.1, 0.5, 0.5, 0.64, 0.05, 0.72, BED], [0, 0.4, 0, 0.5, 0.85, 1.25, FRONT], T('table lamp', 0.2, 0.5, 1.05, 0.8)],
  [[0, 2.12, 0, 0.22, -0.86, 0.86, WOOD], [0.1, 2.05, 0.22, 0.42, -0.78, 0.78, 4], [0.6, 2.06, 0.42, 0.49, -0.81, 0.81, BED], [0, 0.06, 0, 0.95, -0.86, 1.25, WOOD],
    [0.12, 0.5, 0.42, 0.56, -0.72, -0.05, BED], [0.12, 0.5, 0.42, 0.56, 0.05, 0.72, BED], [0.06, 0.4, 0.3, 0.34, 0.86, 1.25, WOOD], T('table lamp', 0.22, 0.34, 1.06, 0.7)],
];
/** Low tables: a top on two ends over a shelf; a round one with a smaller beside it. */
export const LOW_TABLE_SETS = [
  [[-0.3, 0.3, 0.36, 0.4, -0.45, 0.45, WOOD], [-0.28, 0.28, 0, 0.36, -0.43, -0.39, WOOD], [-0.28, 0.28, 0, 0.36, 0.39, 0.43, WOOD], [-0.27, 0.27, 0.1, 0.12, -0.39, 0.39, WOOD], [-0.16, 0.12, 0.12, 0.2, -0.3, 0, 48]],
  [T('low table', 0, 0, -0.12, 0.66), T('low table', 0.05, 0, 0.3, 0.34, 0.55)],
];
// The dining chairs stand at the same four places for both tables.
const chairs = () => [face(T('chair', -0.35, 0, -0.74), 0), face(T('chair', 0.35, 0, -0.74), 0), face(T('chair', -0.35, 0, 0.74), 2), face(T('chair', 0.35, 0, 0.74), 2)];
/** Dining tables: a long top on two trestles; a round one on a foot. */
export const DINING_SETS = [
  [[-0.7, 0.7, 0.72, 0.76, -0.5, 0.5, WOOD], [-0.6, -0.54, 0, 0.72, -0.4, 0.4, WOOD], [0.54, 0.6, 0, 0.72, -0.4, 0.4, WOOD], ...chairs()],
  [T('round table', 0, 0, 0), ...chairs()],
];
/** A TV unit: a long low cabinet. The screen above it is the room's own. */
export const TV_SET = [[0, 0.42, 0.06, 0.43, -0.9, 0.9, FRONT], [0, 0.43, 0.43, 0.45, -0.91, 0.91, WOOD], [0.06, 0.1, 0.75, 1.45, -0.62, 0.62, 5]];
/** The same on the back wall of a narrow room, with its sofa. */
export const TV_SOFA_SET = [[-0.9, 0.9, 0.06, 0.43, 0, 0.42, FRONT, 1], [-0.91, 0.91, 0.43, 0.45, 0, 0.43, WOOD, 1], [-0.62, 0.62, 0.75, 1.45, 0.06, 0.1, 5, 1],
  [-0.9, 0.9, 0.1, 0.45, 2.2, 3.1, U, 1], [-0.9, 0.9, 0.45, 0.85, 2.9, 3.1, U, 1], [-0.9, -0.74, 0.45, 0.62, 2.2, 2.9, U, 1], [0.74, 0.9, 0.45, 0.62, 2.2, 2.9, U, 1]];
/** A bookcase on the back wall. */
export const BOOKCASE_SET = [[0.2, 1.2, 0, 1.9, 0, 0.32, BOOKS, 1]];
/** A study desk with drawers, and a computer desk; each has its chair. */
export const DESK_SETS = [
  [[0, 0.65, 0.72, 0.76, -0.7, 0.7, WOOD], [0.02, 0.62, 0.1, 0.72, 0.3, 0.68, FRONT], [0.02, 0.62, 0, 0.72, -0.68, -0.64, WOOD],
    [0.1, 0.14, 0.95, 1.35, -0.3, 0.3, 6], [0.11, 0.13, 0.76, 0.95, -0.03, 0.03, 3], T('cup', 0.36, 0.76, -0.48), face(T('desk chair', 1.02, 0, 0), 3)],
  [[0, 0.75, 0.72, 0.76, -0.8, 0.8, 3], [0, 0.75, 0, 0.72, -0.8, -0.76, 3], [0, 0.75, 0, 0.72, 0.76, 0.8, 3], [0.12, 0.15, 0.9, 1.3, -0.62, -0.02, 6], [0.12, 0.15, 0.9, 1.3, 0.02, 0.62, 6],
    [0.05, 0.5, 0, 0.48, 0.5, 0.72, 3], [0.5, 0.52, 0.04, 0.44, 0.52, 0.7, 10], [0, 0.02, 0.7, 0.72, -0.8, 0.8, 10], T('cup', 0.4, 0.76, -0.5), face(T('desk chair', 1.04, 0, 0), 3)],
];

/** GLSL: goes after `GADGET_GLSL`. */
export const FURNITURE_GLSL = /* glsl */`
// Twelve cloths; four leathers when the pick is leather.
vec3 rmCloth(float h, bool leather) {
  if (leather) return h < 0.4 ? vec3(0.34, 0.15, 0.06) : h < 0.65 ? vec3(0.035, 0.03, 0.03) : h < 0.85 ? vec3(0.2, 0.035, 0.03) : vec3(0.5, 0.42, 0.32);
  return h < 0.1 ? vec3(0.1, 0.1, 0.11) : h < 0.2 ? vec3(0.5, 0.45, 0.37) : h < 0.28 ? vec3(0.06, 0.09, 0.19) : h < 0.36 ? vec3(0.07, 0.16, 0.1) : h < 0.44 ? vec3(0.52, 0.36, 0.07)
    : h < 0.52 ? vec3(0.5, 0.28, 0.27) : h < 0.6 ? vec3(0.05, 0.22, 0.24) : h < 0.68 ? vec3(0.42, 0.16, 0.07) : h < 0.78 ? vec3(0.28, 0.28, 0.29) : h < 0.88 ? vec3(0.6, 0.57, 0.5) : h < 0.94 ? vec3(0.25, 0.26, 0.12) : vec3(0.3, 0.12, 0.2);
}
// Oak, walnut, pale ash, black stain, white.
vec3 rmTimber(float h, vec2 p, float s) {
  vec3 base = h < 0.3 ? vec3(0.44, 0.28, 0.14) : h < 0.52 ? vec3(0.17, 0.085, 0.045) : h < 0.7 ? vec3(0.58, 0.46, 0.3) : h < 0.86 ? vec3(0.035, 0.03, 0.03) : vec3(0.66, 0.64, 0.6);
  return h < 0.86 ? base * (0.84 + 0.3 * rmNoise(vec2(p.x * 4.0 + s, p.y * 80.0)) * (1.0 - smoothstep(0.004, 0.012, rmPx))) : base;
}
// Paints a piece of main furniture. v: the ray; q: the place; n: the face; c, e: the box.
// Gives the colour, and the gloss in a.
vec4 rmFurnPaint(vec3 v, vec3 q, vec3 n, vec3 c, vec3 e, float m, float s) {
  vec3 f = q - c;
  // A mirrored piece says so in its material.
  float flip = fract(m) > 0.2 ? -1.0 : 1.0;
  m = floor(m + 0.05);
  float soft = max(rmPx, 0.0012), fine = 1.0 - smoothstep(0.003, 0.009, rmPx);
  bool onX = e.z > e.x;
  // u runs along the piece's long side; w is its width on this face.
  float len = onX ? e.z : e.x, dep = onX ? e.x : e.z, u = onX ? f.z : f.x, d0 = onX ? f.x : f.z;
  // On each face: a point, and half the face's size.
  vec2 fp = abs(n.y) > 0.5 ? vec2(u, d0) : (onX ? abs(n.x) : abs(n.z)) > 0.5 ? vec2(u, f.y) : vec2(d0, f.y);
  vec2 fh = abs(n.y) > 0.5 ? vec2(len, dep) : (onX ? abs(n.x) : abs(n.z)) > 0.5 ? vec2(len, e.y) : vec2(dep, e.y);
  float edge = min(fh.x - abs(fp.x), fh.y - abs(fp.y));
  if (m < 80.5 || m > 84.5) {
    // Upholstery: weave, velvet, leather, boucle or cord. A throw is always a weave.
    float tp = m > 84.5 ? 0.0 : floor(rmPick(s, 101.0) * 5.0), hc = rmPick(s, m > 84.5 ? 103.0 : 102.0);
    vec3 col = rmCloth(hc, tp > 1.5 && tp < 2.5);
    if (m > 84.5) {
      // A throw: bands of a second colour across it.
      vec2 t = vec2(u, abs(n.y) > 0.5 ? d0 : f.y);
      col = mix(col, rmCloth(fract(hc * 7.0 + 0.3), false), rmPick(s, 104.0) < 0.5 ? step(0.5, fract(t.x / 0.09)) : step(0.5, fract(t.x / 0.07)) * step(0.5, fract(t.y / 0.07)) * 0.8 + 0.2 * step(0.5, fract(t.x / 0.07)));
      return vec4(col * (0.85 + 0.2 * fine * rmNoise(t * 600.0)), 0.0);
    }
    // Cushions: one to about 70 cm along the piece; each is plump in its middle.
    float nc = max(1.0, floor(len * 2.0 / 0.72 + 0.5)), cw = len * 2.0 / nc, cu = (fract((u + len) / cw) - 0.5) * cw;
    bool lay = abs(n.y) > 0.5, across = (onX ? abs(n.x) : abs(n.z)) > 0.5;
    float seam = lay || across ? min(cw * 0.5 - abs(cu), fh.y - abs(fp.y)) : edge;
    if (len < 0.3) seam = edge;
    col *= 0.72 + 0.28 * smoothstep(0.0, 0.09, seam);
    col *= mix(0.45, 1.0, smoothstep(0.0, 0.004 + soft, seam));
    if (tp < 0.5) col *= 0.88 + 0.2 * fine * rmNoise(fp * 700.0);
    else if (tp < 1.5) col = col * 0.8 + col * 1.6 * pow(1.0 - abs(dot(n, v)), 2.0);
    else if (tp < 2.5) {
      // Leather: buttons pull the back into diamonds.
      if (!lay && e.y > 0.2 && len > 0.3) {
        vec2 g = vec2(fp.x / 0.17, fp.y / 0.15), k = fract(vec2(g.x + 0.5 * mod(floor(g.y), 2.0), g.y)) - 0.5;
        col *= 0.74 + 0.26 * smoothstep(0.0, 0.3, length(k));
        col = mix(col, col * 0.3, fine * smoothstep(0.07, 0.04, length(k)));
      }
      col *= 0.9 + 0.15 * rmNoise(fp * 30.0);
    } else if (tp < 3.5) col *= 0.7 + 0.55 * fine * rmNoise(fp * 260.0) + 0.1;
    else col *= 1.0 - 0.17 * fine * smoothstep(0.5, 1.0, abs(fract((lay ? d0 : fp.x) / 0.016) * 2.0 - 1.0));
    return vec4(col, tp > 1.5 && tp < 2.5 ? 0.45 : 0.0);
  }
  if (m < 81.5) {
    // A pillow is small and domed; white, or in the room's second cloth.
    if (max(len, dep) < 0.45) {
      vec3 col = rmHash(vec2(floor(c.z * 13.0 + c.x * 7.0), s)) < 0.45 ? vec3(0.68, 0.67, 0.64) : rmCloth(fract(rmPick(s, 105.0) + c.z * 0.37), false);
      col *= 0.62 + 0.38 * smoothstep(0.0, 0.1, edge);
      return vec4(col * mix(0.5, 1.0, smoothstep(0.0, 0.004 + soft, edge)), 0.0);
    }
    // A duvet: plain white, plain colour, stripes, a check, dots, or two colours; turned back at the head.
    float bk = floor(rmPick(s, 106.0) * 6.0), hb = rmPick(s, 107.0);
    vec3 white = vec3(0.68, 0.67, 0.64), tone = rmCloth(hb, false), col = white;
    u *= flip;
    vec2 t = vec2(u, abs(n.y) > 0.5 ? d0 : f.y - e.y);
    if (bk < 1.0) col = white;
    else if (bk < 2.0) col = tone;
    else if (bk < 3.0) col = mix(white, tone, step(0.6, fract(t.y / 0.11)));
    else if (bk < 4.0) col = mix(white, tone, 0.5 * step(0.5, fract(t.x / 0.12)) + 0.5 * step(0.5, fract(t.y / 0.12)));
    else if (bk < 5.0) col = mix(white, tone, smoothstep(soft * 2.0, 0.0, length(fract(t / 0.13) - 0.5) * 0.13 - 0.022));
    else col = u > 0.25 * len ? tone : mix(tone, white, 0.75);
    // The sheet shows where the cover folds back.
    if (u < -len + 0.22) col = mix(white, tone, 0.12);
    col *= mix(0.6, 1.0, smoothstep(0.0, 0.006 + soft, abs(u + len - 0.22)));
    // Soft creases cross the cover.
    col *= 0.84 + 0.2 * rmNoise(vec2(u * 3.0 + s, d0 * 7.0)) + 0.06 * rmNoise(vec2(u * 17.0, d0 * 23.0));
    return vec4(col * (0.8 + 0.2 * smoothstep(0.0, 0.06, edge)), 0.0);
  }
  if (m < 82.5) {
    vec2 g = len > dep ? vec2(u, abs(n.y) > 0.5 ? d0 : f.y) : vec2(abs(n.y) > 0.5 ? d0 : f.y, u);
    // A leg's grain runs up it.
    if (e.y > max(len, dep)) g = vec2(f.y, u + d0);
    return vec4(rmTimber(rmPick(s, 108.0), g, s) * (0.86 + 0.14 * smoothstep(0.0, 0.012, edge)), 0.3);
  }
  if (m < 83.5) {
    // A cabinet: doors, drawers and open bays along its front.
    float hw = rmPick(s, 109.0);
    vec3 body = hw < 0.6 ? rmTimber(hw / 0.6, vec2(u, f.y), s) : rmKitPaint(fract(hw * 9.0));
    if ((onX ? abs(n.x) : abs(n.z)) < 0.5) return vec4(body, 0.25);
    float nc = max(1.0, floor(len * 2.0 / 0.46 + 0.5)), cw = len * 2.0 / nc, ci = floor((u + len) / cw), hc = rmHash(vec2(ci + 21.0, s));
    vec2 r = vec2((fract((u + len) / cw) - 0.5) * cw, f.y);
    vec3 metal = rmPick(s, 110.0) < 0.5 ? vec3(0.6, 0.42, 0.17) : vec3(0.03);
    vec4 opt = vec4(floor(rmPick(s, 111.0) * 4.0), floor(rmPick(s, 112.0) * 2.0), 0.0, 1.0);
    if (opt.x > 2.5) opt.y = 2.0;
    if (hc < 0.24 && nc > 1.5) {
      // An open bay: dark inside, with a few things on its floor.
      float in1 = rmKi(r, vec2(cw * 0.5 - 0.02, e.y - 0.02), soft), thing = floor((u + len) / 0.07), tall = (0.25 + 0.6 * rmHash(vec2(thing, s))) * e.y * 1.6;
      vec3 in0 = vec3(0.03) + 0.05 * smoothstep(-e.y, e.y, f.y);
      in0 = mix(in0, rmMat(5.0 + rmHash(vec2(s, thing)) * 0.9, 0.0) * 0.8, fine * step(f.y + e.y - 0.02, tall) * step(0.3, rmHash(vec2(thing + 3.0, s))));
      return vec4(mix(body, in0, in1), 0.1);
    }
    if (hc < 0.55 && e.y > 0.12) {
      // Drawers, about 16 cm each.
      float rows = max(1.0, floor(e.y * 2.0 / 0.17 + 0.5)), rh = e.y * 2.0 / rows;
      return vec4(rmKitDoor(body, vec2(r.x, (fract((f.y + e.y) / rh) - 0.5) * rh), vec2(cw, rh), vec4(opt.xy, 1.0, 1.0), metal), 0.25);
    }
    return vec4(rmKitDoor(body, vec2(r.x * (hc < 0.8 ? 1.0 : -1.0), r.y), vec2(cw, e.y * 2.0), opt, metal), 0.25);
  }
  // A bookcase: a frame, shelves, and books that differ in width, height and lean.
  float hw = rmPick(s, 113.0);
  vec3 frame = hw < 0.6 ? rmTimber(hw / 0.6, vec2(f.y, u), s) : hw < 0.8 ? vec3(0.66, 0.64, 0.6) : vec3(0.035);
  if ((onX ? abs(n.x) : abs(n.z)) < 0.5) return vec4(frame, 0.2);
  float bays = max(1.0, floor(len * 2.0 / 0.52 + 0.5)), bw = len * 2.0 / bays, bi = floor((u + len) / bw), bx = (fract((u + len) / bw) - 0.5) * bw;
  float sh = 0.36, row = floor((f.y + e.y - 0.06) / sh), y = f.y + e.y - 0.06 - row * sh, clear = sh - 0.025;
  if (abs(bx) > bw * 0.5 - 0.016 || y > clear || f.y + e.y < 0.06 || f.y > e.y - 0.02) return vec4(frame * (y > clear ? 0.8 : 1.0), 0.2);
  float cell = rmHash(vec2(bi * 7.0 + row, s));
  vec3 back = frame * 0.32;
  vec3 col = back * (0.6 + 0.4 * y / clear);
  float x = bx + bw * 0.5 - 0.016, span = bw - 0.032;
  if (cell < 0.14) {
    // A bay with one thing in it: a pot, a box, or a small frame.
    float wd = 0.05 + 0.05 * fract(cell * 31.0), tall = 0.1 + 0.12 * fract(cell * 17.0);
    float d = max(abs(x - span * 0.5) - wd, y - tall);
    col = mix(col, rmKitPaint(fract(cell * 53.0)) * 0.9, smoothstep(soft, -soft, d));
  } else if (cell < 0.3) {
    // Books lying flat, with a gap beside them.
    float bk = floor(y / 0.034), on = step(x, span * (0.5 + 0.3 * fract(cell * 9.0))) * step(bk, 2.0 + floor(fract(cell * 23.0) * 4.0));
    col = mix(col, rmMat(5.0 + rmHash(vec2(bk + bi, s + row)) * 0.9, 0.0) * mix(0.55, 1.0, smoothstep(0.0, 0.006, min(fract(y / 0.034), 1.0 - fract(y / 0.034)) * 0.034)), on);
  } else {
    // Books on end: thin and thick, tall and short; the row stops short of the end.
    float pitch = 0.03, k = floor(x / pitch), hb = rmHash(vec2(k + bi * 31.0, row + s)), hb2 = fract(hb * 13.0);
    float fill = span * (0.62 + 0.38 * fract(cell * 11.0)), tall = clear * (0.6 + 0.36 * hb2);
    float xin = (fract(x / pitch) - 0.5) * pitch, gap = pitch * 0.5 - abs(xin);
    if (x < fill && y < tall && hb > 0.06) {
      vec3 bc = mix(rmMat(5.0 + hb * 0.9, 0.0), rmCloth(hb2, false), step(0.5, fract(hb * 5.0))) * 1.05;
      // A band and a title mark on the spine.
      bc = mix(bc, vec3(0.62, 0.55, 0.36), fine * step(abs(y - tall * 0.74), 0.012) * step(0.4, hb2));
      bc = mix(bc, vec3(0.05), 0.5 * fine * step(abs(y - tall * 0.3), tall * 0.12) * step(abs(xin), 0.004) * step(hb2, 0.6));
      col = bc * mix(0.45, 1.0, smoothstep(0.0, 0.003 + soft, gap)) * (0.8 + 0.2 * smoothstep(0.0, 0.01, gap));
    }
  }
  return vec4(col, 0.1);
}`;
