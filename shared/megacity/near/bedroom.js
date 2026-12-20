// @ts-check
// Bedrooms and rugs: beds, bedside tables, wardrobes, and pieces for the walls.
// Each piece is its own set, so `layout.js` deals and places them one by one.
// Used by: `sets.js` (the boxes), `rooms.js` (the paint).

import { eggBox, turnedBox as T } from './turned.js';

const U = 90, BED = 91, WOOD = 92, FRONT = 93, BOOKS = 94, THROW = 95, STEEL = 20, BLACK = 3, SHEET = 4, BOOK_PILE = 48, ROUND_MIRROR = 37, TALL_MIRROR = 38;
// Material 98 gives its tenths 6 to 9 to this file.
const CLOTHES = 98.6, GLASS_DOOR = 98.7, SLATS = 98.8, TOYS = 98.9;
/** A mattress, its cover and its pillows. @param {number} x @param {number} y @param {number} w Half the width. @param {number} [fold] Where the cover starts. */
const bedding = (x, y, w, fold = 0.5) => [[x, x + 1.95, y, y + 0.2, -w, w, SHEET], [x + fold, x + 1.96, y + 0.2, y + 0.27, -w - 0.03, w + 0.03, BED],
  ...(w > 0.6 ? [[x + 0.04, x + 0.42, y + 0.2, y + 0.34, -w + 0.06, -0.05, BED], [x + 0.04, x + 0.42, y + 0.2, y + 0.34, 0.05, w - 0.06, BED]] : [[x + 0.04, x + 0.4, y + 0.2, y + 0.33, -w + 0.1, w - 0.1, BED]])];

// A bed stands with its head to x = 0, the same on both sides.
/** Double beds: padded head; platform; black metal; four posts; drawers and a shelf head; low slats; padded all round. */
export const DOUBLE_BEDS = [
  [[0, 2.05, 0, 0.3, -0.8, 0.8, WOOD], ...bedding(0.08, 0.3, 0.78), [0, 0.08, 0, 1.15, -0.82, 0.82, U]],
  [[0, 2.12, 0, 0.22, -0.86, 0.86, WOOD], ...bedding(0.1, 0.22, 0.78), [0, 0.06, 0, 0.95, -0.86, 0.86, WOOD]],
  [[0.02, 2.06, 0.26, 0.32, -0.78, 0.78, BLACK], [0, 0.04, 0, 1.1, -0.8, -0.76, BLACK], [0, 0.04, 0, 1.1, 0.76, 0.8, BLACK], [0, 0.03, 1.07, 1.1, -0.76, 0.76, BLACK], [0, 0.03, 0.8, 0.82, -0.76, 0.76, BLACK],
    [2.04, 2.08, 0, 0.62, -0.8, -0.76, BLACK], [2.04, 2.08, 0, 0.62, 0.76, 0.8, BLACK], [2.05, 2.08, 0.59, 0.62, -0.76, 0.76, BLACK], ...bedding(0.06, 0.32, 0.75)],
  [[0, 2.1, 0.2, 0.32, -0.8, 0.8, WOOD], [0, 0.05, 0.32, 1.15, -0.76, 0.76, WOOD], ...[[0, -0.82], [0, 0.76], [2.06, -0.82], [2.06, 0.76]].map(([x, z]) => [x, x + 0.06, 0, 2.1, z, z + 0.06, WOOD]),
    [0.06, 2.06, 2.04, 2.1, -0.82, -0.77, WOOD], [0.06, 2.06, 2.04, 2.1, 0.77, 0.82, WOOD], [0, 0.05, 2.04, 2.1, -0.76, 0.76, WOOD], [2.07, 2.12, 2.04, 2.1, -0.76, 0.76, WOOD], ...bedding(0.08, 0.32, 0.74)],
  [[0.24, 2.24, 0, 0.36, -0.8, 0.8, FRONT], [0, 0.24, 0, 1.12, -0.82, 0.82, BOOKS], ...bedding(0.26, 0.36, 0.78)],
  [[0, 2.1, 0.02, 0.06, -0.86, 0.86, WOOD], [0, 2.1, 0.1, 0.14, -0.86, 0.86, WOOD], [0.1, 2, 0.06, 0.1, -0.7, 0.7, BLACK], ...bedding(0.04, 0.14, 0.78, 0.6), [1.45, 1.98, 0.41, 0.425, -0.83, 0.83, THROW]],
  [[0.1, 2.12, 0.06, 0.36, -0.86, 0.86, U], [0, 0.12, 0, 1.25, -0.95, 0.95, U], ...bedding(0.14, 0.36, 0.77), [1.4, 1.9, 0.63, 0.645, -0.81, 0.81, THROW]],
];
/** Single beds: wood with a throw; a daybed with its side to the wall; white steel over a spare bed. */
export const SINGLE_BEDS = [
  [[0, 2.04, 0.12, 0.3, -0.48, 0.48, WOOD], [0, 0.05, 0, 0.9, -0.49, 0.49, WOOD], [1.99, 2.04, 0, 0.5, -0.49, 0.49, WOOD], ...bedding(0.05, 0.3, 0.45), [1.35, 1.8, 0.57, 0.585, -0.49, 0.49, THROW]],
  [[0.05, 0.95, 0.1, 0.34, -1, 1, U], [0, 0.1, 0.1, 0.85, -1, 1, U], [0.1, 0.95, 0.34, 0.66, -1.03, -0.94, U], [0.1, 0.95, 0.34, 0.66, 0.94, 1.03, U], [0.12, 0.94, 0.34, 0.5, -0.93, 0.93, SHEET], [0.11, 0.96, 0.5, 0.56, -0.4, 0.92, BED],
    [0.12, 0.28, 0.5, 0.82, -0.9, -0.5, BED], [0.12, 0.26, 0.56, 0.84, -0.3, 0.1, BED], [0.12, 0.26, 0.56, 0.84, 0.35, 0.75, BED]],
  [[0.03, 2.03, 0.3, 0.35, -0.47, 0.47, SHEET], [0, 0.04, 0, 1, -0.48, -0.44, SHEET], [0, 0.04, 0, 1, 0.44, 0.48, SHEET], [0, 0.04, 0.96, 1, -0.44, 0.44, SHEET], [2.01, 2.05, 0, 0.7, -0.48, -0.44, SHEET], [2.01, 2.05, 0, 0.7, 0.44, 0.48, SHEET],
    [2.01, 2.05, 0.66, 0.7, -0.44, 0.44, SHEET], [0.1, 1.96, 0.04, 0.26, -0.45, 0.45, FRONT], ...bedding(0.05, 0.35, 0.44)],
];
/** Children's beds: two bunks; a high bed over a desk. */
export const KIDS_BEDS = [
  [...[[0, -0.5], [0, 0.45], [2.02, -0.5], [2.02, 0.45]].map(([x, z]) => [x, x + 0.05, 0, 1.75, z, z + 0.05, WOOD]), [0.05, 2.02, 0.2, 0.3, -0.48, 0.48, WOOD], [0.05, 2.02, 1.2, 1.3, -0.48, 0.48, WOOD],
    [0.05, 2.02, 1.55, 1.62, 0.46, 0.5, WOOD], [0.05, 1.55, 1.55, 1.62, -0.5, -0.46, WOOD], [0, 0.04, 1.3, 1.7, -0.45, 0.45, WOOD], ...bedding(0.06, 0.3, 0.44), ...bedding(0.06, 1.3, 0.44)],
  [...[[0, -0.5], [0, 0.45], [2.02, -0.5], [2.02, 0.45]].map(([x, z]) => [x, x + 0.05, 0, 1.95, z, z + 0.05, BLACK]), [0.05, 2.02, 1.45, 1.52, -0.48, 0.48, BLACK], [0.05, 2.02, 1.86, 1.9, 0.46, 0.49, BLACK], ...bedding(0.06, 1.52, 0.44),
    [0.05, 1.5, 0.7, 0.74, -0.44, 0.2, WOOD], [0.4, 0.95, 0.86, 1.2, -0.36, -0.33, 97.1], [1.55, 2, 0, 0.7, -0.44, 0.2, FRONT], T('stool', 0.7, 0, 0.1)],
];
// A bedside table stands with its back to x = 0, 0.46 m wide at most.
/** Bedside tables: drawers and a lamp; a round table; a wall shelf; a stool with books; a pile of books; a tall one with a photograph. */
export const BEDSIDE_SETS = [
  [[0, 0.4, 0.04, 0.5, -0.22, 0.22, FRONT], T('table lamp', 0.18, 0.5, -0.02, 0.8)],
  [T('side table', 0.23, 0, 0), T('night light', 0.2, 0.5, -0.04), T('cup', 0.31, 0.5, 0.1, 0.9)],
  [[0, 0.3, 0.42, 0.46, -0.22, 0.22, WOOD], T('table lamp', 0.15, 0.46, 0.04, 0.7), [0.04, 0.24, 0.46, 0.5, -0.2, -0.1, 19]],
  [T('stool', 0.22, 0, 0), [0.1, 0.32, 0.46, 0.58, -0.09, 0.09, BOOK_PILE], T('candle', 0.22, 0.58, 0, 0.8)],
  [[0.04, 0.28, 0, 0.42, -0.1, 0.1, BOOK_PILE], T('night light', 0.16, 0.42, 0, 0.8)],
  [[0, 0.38, 0, 0.62, -0.2, 0.2, FRONT], [0.06, 0.08, 0.62, 0.84, -0.17, -0.01, 46], T('succulent', 0.22, 0.62, 0.1, 0.8)],
];
/** At the foot of a double bed: a padded bench; a blanket chest with a throw. */
export const FOOT_SETS = [
  [[0, 0.42, 0.3, 0.46, -0.6, 0.6, U], [0.04, 0.38, 0, 0.3, -0.56, -0.51, WOOD], [0.04, 0.38, 0, 0.3, 0.51, 0.56, WOOD]],
  [[0, 0.44, 0, 0.42, -0.5, 0.5, WOOD], [0, 0.46, 0.42, 0.44, -0.25, 0.3, THROW]],
];
/** Wardrobes: two doors; three with a mirror; a rail of clothes; an open one over drawers; sliding mirror doors. */
export const WARDROBE_SETS = [
  [[0, 0.58, 0.05, 2.05, -0.5, 0.5, FRONT], [0, 0.6, 2.05, 2.09, -0.52, 0.52, WOOD], [0.06, 0.5, 2.09, 2.33, -0.36, 0.1, 13]],
  [[0, 0.58, 0.04, 2.15, -0.78, 0.78, FRONT], [0.58, 0.6, 0.12, 2.07, -0.24, 0.24, GLASS_DOOR]],
  [[0.04, 0.44, 0.02, 0.05, -0.62, -0.58, BLACK], [0.04, 0.44, 0.02, 0.05, 0.58, 0.62, BLACK], [0.22, 0.26, 0.05, 1.62, -0.62, -0.58, BLACK], [0.22, 0.26, 0.05, 1.62, 0.58, 0.62, BLACK], [0.225, 0.255, 1.6, 1.63, -0.58, 0.58, BLACK],
    [0.04, 0.44, 0.6, 1.58, -0.5, 0.34, CLOTHES], [0.04, 0.44, 0.16, 0.19, -0.58, 0.58, WOOD], [0.1, 0.4, 0.19, 0.32, -0.4, -0.16, 13], [0.1, 0.4, 0.19, 0.3, 0.1, 0.42, 19]],
  [[0, 0.56, 0, 2.05, -0.62, -0.58, WOOD], [0, 0.56, 0, 2.05, 0.58, 0.62, WOOD], [0, 0.56, 2.05, 2.09, -0.62, 0.62, WOOD], [0, 0.03, 0, 2.05, -0.58, 0.58, WOOD], [0.03, 0.54, 0.04, 0.62, -0.58, 0.58, FRONT],
    [0.06, 0.48, 0.95, 1.93, -0.56, 0.12, CLOTHES], [0.03, 0.54, 1.3, 1.33, 0.18, 0.58, WOOD], [0.08, 0.46, 0.62, 0.86, 0.22, 0.54, BOOK_PILE], [0.08, 0.46, 1.33, 1.56, 0.22, 0.54, 13], [0.03, 0.54, 0.62, 2.05, 0.14, 0.18, WOOD]],
  [[0, 0.58, 0, 2.3, -0.9, 0.9, WOOD], [0.58, 0.6, 0.05, 2.25, -0.88, 0, GLASS_DOOR], [0.6, 0.62, 0.05, 2.25, -0.02, 0.88, GLASS_DOOR]],
];
/** More for the walls: a dressing table; a tall mirror and a basket; a reading chair; a toy chest; a tent; a beanbag and books; a rocking horse; a child's desk. */
export const BEDROOM_SETS = [
  [[0, 0.42, 0.72, 0.76, -0.5, 0.5, WOOD], [0.02, 0.4, 0.56, 0.72, -0.48, 0.48, FRONT], ...[[0.02, -0.48], [0.02, 0.44], [0.36, -0.48], [0.36, 0.44]].map(([x, z]) => [x, x + 0.04, 0, 0.56, z, z + 0.04, WOOD]), [0.02, 0.05, 0.8, 1.4, -0.3, 0.3, ROUND_MIRROR],
    T('bottle', 0.2, 0.76, 0.38, 0.5), T('flowers', 0.2, 0.76, -0.36, 0.6), T('stool', 0.6, 0, 0)],
  [[0.06, 0.1, 0.03, 1.75, -0.5, 0.04, TALL_MIRROR], eggBox('bedroom', 2, 0.3, 0, 0.36)],
  [[0.06, 0.78, 0.2, 0.42, -0.36, 0.36, U], [0.04, 0.22, 0.42, 0.95, -0.36, 0.36, U], [0.12, 0.72, 0, 0.2, -0.3, 0.3, WOOD], [0.22, 0.74, 0.42, 0.44, 0.02, 0.38, THROW], T('side table', 0.4, 0, 0.64), T('cup', 0.42, 0.5, 0.64)],
  [[0.02, 0.44, 0, 0.44, -0.42, 0.42, TOYS], T('toy', 0.22, 0.44, -0.2, 1.1), T('toy', 0.5, 0, 0.62, 1.3)],
  [eggBox('bedroom', 0, 0.52, 0, 0)],
  [eggBox('bedroom', 1, 0.5, 0, 0), [0.1, 0.36, 0, 0.3, 0.56, 0.78, BOOK_PILE]],
  [eggBox('bedroom', 3, 0.5, 0, 0)],
  [[0, 0.5, 0.56, 0.6, -0.5, 0.5, WOOD], [0.02, 0.48, 0, 0.56, 0.1, 0.48, FRONT], [0.02, 0.48, 0, 0.56, -0.5, -0.46, WOOD], T('night light', 0.14, 0.6, 0.34), [0.18, 0.42, 0.6, 0.61, -0.3, 0.02, 16], T('stool', 0.66, 0, -0.18, 0.9, 0.8)],
];
/** A cot for a small child. */
export const COT_SET = [[0, 0.7, 0.28, 0.44, -0.62, 0.62, SHEET], [0, 0.03, 0.12, 0.98, -0.64, 0.64, SLATS], [0.67, 0.7, 0.12, 0.98, -0.64, 0.64, SLATS], [0.03, 0.67, 0.12, 0.98, -0.64, -0.61, SLATS], [0.03, 0.67, 0.12, 0.98, 0.61, 0.64, SLATS],
  [0.04, 0.66, 0.44, 0.5, -0.2, 0.6, BED], T('toy', 0.34, 0.44, -0.42, 0.9), [0.02, 0.68, 0.02, 0.1, -0.6, 0.6, 13]];

/** GLSL: goes after `TECH_GLSL`. */
export const BEDROOM_GLSL = /* glsl */`
// Paints clothes on a rail, mirror doors, cot slats and a toy chest. The gloss is in a.
vec4 rmBedKit(vec3 q, vec3 n, vec3 c, vec3 e, float m, float s) {
  float k = floor(fract(m) * 10.0 + 0.5), soft = max(rmPx, 0.001), fine = 1.0 - smoothstep(0.004, 0.012, rmPx);
  vec3 f = q - c;
  bool onX = e.z > e.x;
  float u = onX ? f.z : f.x, w = onX ? e.z : e.x, d0 = onX ? f.x : f.z, dep = onX ? e.x : e.z;
  bool front = (onX ? abs(n.x) : abs(n.z)) > 0.5;
  if (k < 6.5) {
    // Clothes hang edge-on: each has its own colour, width and length.
    float g = (u + w) / 0.055 + 0.35 * rmNoise(vec2((u + w) * 9.0, s)), i = floor(g), hg = rmHash(vec2(i, s)), x = fract(g) - 0.5;
    if (!front && abs(n.y) < 0.5) i = u < 0.0 ? 0.0 : 99.0;
    vec3 col = hg < 0.3 ? vec3(0.03, 0.03, 0.045) : hg < 0.45 ? vec3(0.62, 0.61, 0.58) : rmCloth(fract(hg * 13.0), false);
    if (n.y > 0.5) return vec4(col * 0.8, 0.0);
    col *= 0.8 + 0.25 * rmNoise(vec2(g * 2.0, f.y * 5.0 + i));
    if (front) {
      float hem = -e.y + e.y * 1.1 * fract(hg * 7.0) * step(0.35, fract(hg * 3.0));
      col *= 1.0 - 0.75 * smoothstep(0.25, 0.5, abs(x));
      col = mix(vec3(0.012), col, smoothstep(hem - soft, hem + soft, f.y));
    } else col = mix(vec3(0.02), col, smoothstep(-soft, soft, e.y - abs(d0) * 0.45 - f.y));
    return vec4(col, 0.0);
  }
  if (k < 7.5) {
    // A mirror door: a soft picture of a dim room, in a thin frame.
    if (!front) return vec4(vec3(0.05), 0.4);
    float edge = min(w - abs(u), e.y - abs(f.y));
    vec3 col = mix(vec3(0.13, 0.13, 0.14), vec3(0.42, 0.41, 0.39), smoothstep(-1.2, 1.1, f.y + 0.7 * u)) * (1.0 + 0.16 * step(abs(u + f.y * 0.5 - 0.1), 0.07));
    return vec4(mix(rmPick(s, 110.0) < 0.5 ? vec3(0.4, 0.3, 0.15) : vec3(0.03), col, smoothstep(0.02 - soft, 0.02 + soft, edge)), 0.7);
  }
  if (k < 8.5) {
    // Slats: white or wood; the dark gaps show a little of the sheet.
    float hc = rmPick(s, 108.0), top = e.y - abs(f.y);
    vec3 wood = hc < 0.5 ? vec3(0.66, 0.64, 0.6) : rmTimber(0.6, vec2(f.y, u), s);
    float bar = max(smoothstep(0.13 - 0.5 * rmPx / 0.07, 0.13, 0.5 - abs(fract((u + w) / 0.07) - 0.5) - 0.2), step(top, 0.05));
    if (!front) bar = 1.0;
    return vec4(mix(vec3(0.12, 0.12, 0.13) * (f.y < -0.1 ? 2.0 : 1.0), wood, mix(0.45, bar, fine)), 0.2);
  }
  // A toy chest: boards in three paints, a star on the front, a dark gap under the lid.
  vec3 body = rmCloth(fract(rmPick(s, 103.0) + 0.21 * floor((u + w) / (w * 0.667))), false) * 1.15;
  if (abs(n.y) > 0.5) return vec4(rmTimber(0.6, vec2(u, d0), s), 0.2);
  if (front) {
    float a = atan(u, f.y), r = length(vec2(u, f.y)), star = 0.115 * (0.72 + 0.28 * cos(a * 5.0));
    body = mix(body, vec3(0.72, 0.68, 0.55), smoothstep(soft, -soft, r - star));
  }
  return vec4(body * mix(0.25, 1.0, smoothstep(0.0, 0.004 + soft, abs(f.y - e.y + 0.07))), 0.15);
}
// The rug at the floor point q. code holds its middle and half its size; 0 is no rug.
// Gives the colour, and 1 on the rug in a.
vec4 rmRug(vec2 q, float code, float s) {
  if (code < 0.5) return vec4(0.0);
  code -= 1.0;
  vec2 mid = vec2(mod(code, 128.0), -mod(floor(code / 128.0), 128.0)) * 0.1, h = vec2(mod(floor(code / 16384.0), 16.0), floor(code / 262144.0)) * 0.1 + 0.5, p = q - mid;
  float kind = floor(rmPick(s, 141.0) * 8.0), hc = rmPick(s, 142.0), soft = max(rmPx, 0.003), fine = 1.0 - smoothstep(0.004, 0.02, rmPx), edge = min(h.x - abs(p.x), h.y - abs(p.y));
  // One rug in four is round.
  if (rmPick(s, 143.0) < 0.25) edge = (1.0 - length(p / h)) * min(h.x, h.y);
  if (edge < 0.0) return vec4(0.0);
  vec3 a = rmCloth(hc, false), b = rmCloth(fract(hc * 5.0 + 0.37), false), pale = vec3(0.6, 0.56, 0.48), col = a;
  // The pattern runs along the long side.
  if (h.y > h.x) p = p.yx;
  if (kind < 1.0) col = mix(a, pale, smoothstep(soft, -soft, abs(edge - 0.12) - 0.02));
  else if (kind < 2.0) col = mix(pale, a, step(0.5, fract(p.x / 0.24)));
  else if (kind < 3.0) { vec2 g = abs(fract(p / vec2(0.4, 0.5)) - 0.5); float d = g.x + g.y; col = d < 0.18 ? pale : d < 0.36 ? b : a; }
  else if (kind < 4.0) {
    // A woven border, a field of small flowers, and a medallion.
    vec2 g = fract(p / 0.17) - 0.5;
    float r = length(p * vec2(0.7, 1.0)), petal = length(g) - 0.2 - 0.1 * cos(atan(g.y, g.x) * 4.0);
    col = mix(a, pale, 0.7 * step(petal, 0.0) * fine);
    if (r < 0.36) col = mix(b, pale, step(0.5, fract(r / 0.1 + 0.08 * cos(atan(p.y, p.x) * 8.0))));
    if (edge < 0.2) col = mix(b, pale, step(0.55, fract((p.x + p.y) / 0.09)) * step(abs(edge - 0.1), 0.06));
  }
  else if (kind < 5.0) col = mix(pale, a, step(0.5, fract(floor(p.x / 0.3) * 0.5 + floor(p.y / 0.3) * 0.5)));
  else if (kind < 6.0) { vec2 g = fract(p / 0.36) - 0.5; col = mix(pale, vec3(0.05), smoothstep(soft * 3.0, 0.0, min(abs(g.x + g.y), abs(g.x - g.y)) * 0.25 - 0.008)); }
  else if (kind < 7.0) { float r = rmNoise(p * 1.6 + s) + 0.3 * sin(p.x * 2.6 + s); col = r < 0.35 ? a : r < 0.62 ? pale : b; }
  else col = pale * (0.75 + 0.35 * rmNoise(p * 60.0));
  col *= 0.82 + 0.25 * fine * rmNoise(q * 320.0);
  return vec4(col * (0.75 + 0.25 * smoothstep(0.0, 0.03, edge)), 1.0);
}`;
