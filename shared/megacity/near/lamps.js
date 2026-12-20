// @ts-check
// Megacity near kit: light fixtures, as data.
// Each is a few outlines spun round an upright axis, and round sticks.
// One loop in the room shader draws them all, so a new fixture costs no shader code.
// Fixture 19 and up in a room's record is a row of this list.

/** The first fixture number of this list. The numbers below it have code of their own. */
export const LAMP_FROM = 19;
/** The rows one fixture takes in the table, and the most parts they hold after its own six texels. */
export const LAMP_ROWS = 2, LAMP_PARTS = 42;

// What a part is made of. `rmLampSkin` holds the looks.
const BRASS = 1, BLACK = 2, CHROME = 3, COPPER = 4, WHITE = 5, ENAMEL = 6, WOOD = 7, STONE = 8, CORD = 9,
  OPAL = 10, LINEN = 11, PAPER = 12, FLUTED = 13, BULB = 14, STRIP = 15, ALABASTER = 16, STAINED = 17, CRYSTAL = 18, SHELL = 19, PLEATS = 20, AMBER = 21, FLAME = 22, PETAL = 36,
  RATTAN = 30, CAGE = 31, HOOPS = 32, RIBS = 33, PIERCED = 34, BLADES = 35, CLEAR = 40, SMOKE = 41, NEON = 50;
// The neon colours: pink, blue, green, amber, red, white.
const PINK = 0, BLUE = 1, GREEN = 2, GOLD = 3, RED = 4, ICE = 5;

/**
 * A part: an outline piece from [r0, y0] to [r1, y1] with a normal angle at each end, or a stick from a to b.
 * `axis` is where an outline's axis stands: x and z.
 * @typedef {{ paint: number, line?: number[], turn?: number[], axis?: number[], a?: number[], b?: number[], r?: number }} Part
 */
/**
 * One fixture. Its parts are in metres from its mount: the ceiling, the floor, or a point on the wall.
 * `at` is where its light comes from. `share` is how much goes up, sideways and down.
 * @typedef {{ name: string, on: 'ceiling' | 'wall' | 'floor', at: number[], reach: number, share: number[], fall?: number, len?: number, air?: number, hue?: number, parts: Part[] }} Lamp
 */

/** An outline from the foot up, spun round an axis. Corners under 50 degrees shade smooth. @param {number} paint @param {number[][]} pts @param {number[]} [axis] @returns {Part[]} */
function spin(paint, pts, axis = [0, 0]) {
  const an = pts.slice(1).map((p, i) => Math.atan2(pts[i][0] - p[0], p[1] - pts[i][1]));
  const mid = (/** @type {number} */ i, /** @type {number} */ j) => an[j] === undefined || Math.abs(an[i] - an[j]) > 0.87 ? an[i] : (an[i] + an[j]) / 2;
  return an.map((_, i) => ({ paint, axis, line: [...pts[i], ...pts[i + 1]], turn: [mid(i, i - 1), mid(i, i + 1)] }));
}
/** The same outline with a smooth curve through its points. @param {number[][]} p @param {number} [n] The pieces between two points. */
const soft = (p, n = 2) => p.flatMap((b, i) => i === p.length - 1 ? [b] : Array.from({ length: n }, (_, j) => {
  const a = p[i - 1] ?? b, c = p[i + 1], d = p[i + 2] ?? c, t = j / n, at = (/** @type {number} */ k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
  return [Math.max(0, at(0)), Math.min(c[1], Math.max(b[1], at(1)))];
}));
/** A round stick; a ball when both ends meet. @param {number} paint @param {number} r @param {number[]} a @param {number[]} [b] @returns {Part} */
const stick = (paint, r, a, b = a) => ({ paint, a, b, r });
/** Sticks end to end through some points. @param {number} paint @param {number} r @param {number[][]} pts */
const path = (paint, r, pts) => pts.slice(1).map((p, i) => stick(paint, r, pts[i], p));
/** Parts round the axis. @param {number} n @param {(c: number, s: number, i: number) => Part | Part[]} f @param {number} [from] */
const round = (n, f, from = 0.4) => Array.from({ length: n }, (_, i) => f(Math.cos(from + i * 6.2832 / n), Math.sin(from + i * 6.2832 / n), i)).flat();
/** Points on part of an ellipse in the wall's plane, angles in turns from the right. @param {number} x @param {number} y @param {number} rx @param {number} ry @param {number} a @param {number} b @param {number} n @param {number} [z] */
const bow = (x, y, rx, ry, a, b, n, z = 0.03) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * 6.2832; return [x + Math.cos(t) * rx, y + Math.sin(t) * ry, z]; });
/** A plate on the ceiling. @param {number} p @param {number} [r] @param {number} [h] @param {number[]} [axis] */
const rose = (p, r = 0.06, h = 0.028, axis = [0, 0]) => [...spin(p, [[0, -h], [r, -h], [r, 0]], axis)];
/** A cord from height y up through the ceiling, which hides its end. @param {number} y @param {number} [p] @param {number} [r] @param {number} [x] @param {number} [z] */
const cord = (y, p = CORD, r = 0.004, x = 0, z = 0) => stick(p, r, [x, y, z], [x, 0.2, z]);
/** A plate and a stem on the floor. @param {number} p @param {number} top @param {number} [r] */
const stand = (p, top, r = 0.14) => [...spin(p, [[r, 0], [r, 0.016], [0.012, 0.024]]), stick(p, 0.0105, [0, 0.02, 0], [0, top, 0])];
/** A small plate on the wall. @param {number} p @param {number} [r] @param {number} [y] */
const plate = (p, r = 0.045, y = 0) => [stick(p, r, [0, y, -r * 0.62])];

const DOWN = [0.12, 0.25, 1.5], ALL = [0.85, 1, 1], SOFT = [0.5, 0.7, 1];

/** @type {Lamp[]} */
const CEILING = [
  { name: 'Enamel dome pendant', on: 'ceiling', at: [0, -0.66, 0], reach: 3.4, share: DOWN, parts: [...rose(BRASS), cord(-0.48), ...spin(BRASS, [[0.032, -0.52], [0.028, -0.46], [0.008, -0.44]]),
    ...spin(ENAMEL, soft([[0.23, -0.72], [0.222, -0.655], [0.185, -0.585], [0.12, -0.535], [0.03, -0.515]])), stick(BULB, 0.042, [0, -0.64, 0])] },
  { name: 'Copper bell pendant', on: 'ceiling', at: [0, -0.74, 0], reach: 3.2, share: DOWN, parts: [...rose(COPPER), cord(-0.45), ...spin(COPPER, soft([[0.17, -0.8], [0.15, -0.775], [0.125, -0.69], [0.085, -0.59], [0.045, -0.53], [0.02, -0.46]])), stick(BULB, 0.04, [0, -0.73, 0])] },
  { name: 'Layered shade pendant', on: 'ceiling', at: [0, -0.7, 0], reach: 3.2, share: [0.25, 0.6, 1.4], parts: [...rose(WHITE), cord(-0.5), ...spin(COPPER, [[0.035, -0.6], [0.035, -0.51], [0.01, -0.49]]),
    ...spin(WHITE, soft([[0.27, -0.705], [0.235, -0.65], [0.15, -0.6], [0.035, -0.58]])), ...spin(WHITE, [[0.17, -0.775], [0.145, -0.725], [0.07, -0.685]]), ...spin(WHITE, [[0.095, -0.825], [0.075, -0.785], [0.03, -0.765]]), stick(BULB, 0.04, [0, -0.7, 0]), stick(CHROME, 0.006, [0, -0.83, 0], [0, -0.6, 0])] },
  { name: 'Three smoked glasses', on: 'ceiling', at: [0, -0.72, 0], reach: 2.6, share: ALL, parts: [...rose(BLACK, 0.15), ...[[-0.15, -0.66, 0.05], [0.14, -0.56, 0.07], [0.02, -0.84, -0.12]].flatMap(([x, y, z]) => [cord(y, CORD, 0.0035, x, z), ...spin(BLACK, [[0.026, y - 0.05], [0.026, y]], [x, z]), ...spin(SMOKE, [[0.07, y - 0.24], [0.085, y - 0.12], [0.055, y - 0.04], [0.026, y - 0.02]], [x, z]), stick(BULB, 0.024, [x, y - 0.11, z], [x, y - 0.08, z])])] },
  { name: 'Rattan basket pendant', on: 'ceiling', at: [0, -0.68, 0], reach: 2.6, share: [0.5, 0.55, 1.1], air: 0.02, parts: [...rose(WOOD), cord(-0.5), ...spin(RATTAN, soft([[0.15, -0.88], [0.25, -0.8], [0.29, -0.69], [0.24, -0.58], [0.12, -0.51], [0.02, -0.49]])), stick(WOOD, 0.008, [-0.15, -0.88, 0], [-0.15, -0.88, 0]), stick(OPAL, 0.055, [0, -0.69, 0])] },
  { name: 'Fish-trap pendant', on: 'ceiling', at: [0, -0.8, 0], reach: 2.4, share: [0.45, 0.5, 1.2], air: 0.02, parts: [...rose(WOOD), cord(-0.45), ...spin(HOOPS, soft([[0.15, -1.02], [0.19, -0.93], [0.17, -0.8], [0.1, -0.64], [0.05, -0.5], [0.02, -0.46]])), stick(OPAL, 0.045, [0, -0.82, 0], [0, -0.78, 0])] },
  { name: 'Wooden rib pendant', on: 'ceiling', at: [0, -0.7, 0], reach: 2.6, share: [0.45, 0.6, 1.1], air: 0.02, parts: [...rose(WOOD), cord(-0.5), ...spin(RIBS, soft([[0.06, -0.92], [0.19, -0.83], [0.26, -0.7], [0.2, -0.57], [0.06, -0.48]])), ...spin(WOOD, [[0, -0.925], [0.065, -0.925], [0.065, -0.91]]), ...spin(WOOD, [[0.065, -0.49], [0.065, -0.475], [0, -0.475]]), stick(OPAL, 0.07, [0, -0.7, 0])] },
  { name: 'Wire cage pendant', on: 'ceiling', at: [0, -0.72, 0], reach: 2.3, share: ALL, parts: [...rose(BLACK), cord(-0.5), ...spin(BLACK, [[0.035, -0.6], [0.035, -0.52], [0.008, -0.49]]), ...spin(CAGE, soft([[0.045, -0.87], [0.1, -0.82], [0.12, -0.72], [0.09, -0.62], [0.035, -0.57]])), stick(AMBER, 0.036, [0, -0.72, 0], [0, -0.69, 0]), stick(BULB, 0.005, [0, -0.745, 0], [0, -0.68, 0])] },
  { name: 'Copper leaf pendant', on: 'ceiling', at: [0, -0.68, 0], reach: 2.6, share: [0.3, 0.6, 1.2], air: 0.02, parts: [...rose(COPPER), cord(-0.42, COPPER, 0.006), stick(AMBER, 0.11, [0, -0.72, 0], [0, -0.62, 0]),
    ...[[0.07, -0.5, 0.11], [0.13, -0.56, 0.11], [0.17, -0.62, 0.11], [0.18, -0.68, 0.1], [0.16, -0.75, 0.08], [0.12, -0.81, 0.06], [0.06, -0.86, 0.05]].flatMap(([r, y, k]) => spin(PETAL, [[r + k * 0.62, y - k * 0.6], [r, y + k * 0.28]]))] },
  { name: 'Pleated cone pendant', on: 'ceiling', at: [0, -0.68, 0], reach: 2.8, share: [0.5, 0.6, 1.2], parts: [...rose(BRASS), cord(-0.5), ...spin(BRASS, [[0.075, -0.54], [0.03, -0.515], [0.008, -0.49]]), ...spin(PLEATS, [[0.29, -0.79], [0.07, -0.54]]), stick(BULB, 0.045, [0, -0.68, 0])] },
  { name: 'Long paper lantern', on: 'ceiling', at: [0, -0.82, 0], reach: 2.4, share: ALL, air: 0.025, parts: [...rose(BLACK), cord(-0.5), ...spin(PAPER, [[0.09, -1.14], [0.15, -1.09], [0.165, -0.98], [0.165, -0.68], [0.15, -0.57], [0.09, -0.52]]), ...spin(BLACK, [[0.085, -1.155], [0.092, -1.135]]), ...spin(BLACK, [[0.092, -0.525], [0.085, -0.505]]), stick(BULB, 0.05, [0, -0.9, 0], [0, -0.76, 0])] },
  { name: 'Paper cloud', on: 'ceiling', at: [0, -0.66, 0], reach: 2.7, share: ALL, air: 0.035, parts: [...rose(WHITE), cord(-0.5), stick(PAPER, 0.19, [0, -0.65, 0]), stick(PAPER, 0.14, [-0.22, -0.69, 0.03]), stick(PAPER, 0.15, [0.21, -0.67, -0.02]), stick(PAPER, 0.12, [0.1, -0.76, 0.1]), stick(PAPER, 0.11, [-0.1, -0.77, 0.07]), stick(PAPER, 0.1, [-0.35, -0.71, 0]), stick(PAPER, 0.09, [0.35, -0.71, 0.02]), stick(PAPER, 0.12, [0.09, -0.55, 0.05])] },
  { name: 'Stained glass pendant', on: 'ceiling', at: [0, -0.7, 0], reach: 2.6, share: [0.15, 0.45, 1.4], parts: [...rose(BRASS), cord(-0.5, BRASS, 0.005), ...spin(BRASS, [[0.06, -0.56], [0.04, -0.53], [0.012, -0.5]]), ...spin(STAINED, soft([[0.28, -0.8], [0.27, -0.745], [0.21, -0.65], [0.12, -0.585], [0.055, -0.56]])), ...spin(BRASS, [[0.283, -0.81], [0.281, -0.798]]), stick(BULB, 0.04, [0, -0.7, 0])] },
  { name: 'Pierced brass lantern', on: 'ceiling', at: [0, -0.76, 0], reach: 2.1, share: ALL, parts: [...rose(BRASS), cord(-0.5, BRASS, 0.005), ...spin(PIERCED, soft([[0.02, -1.0], [0.09, -0.93], [0.155, -0.83], [0.165, -0.75], [0.12, -0.65], [0.05, -0.58]])), ...spin(BRASS, [[0.055, -0.585], [0.05, -0.56], [0.02, -0.53], [0.008, -0.5]]), stick(BRASS, 0.016, [0, -1.02, 0]), stick(BRASS, 0.007, [0, -1.06, 0], [0, -1.0, 0]), stick(AMBER, 0.07, [0, -0.77, 0])] },
  { name: 'Shell tier pendant', on: 'ceiling', at: [0, -0.7, 0], reach: 2.5, share: ALL, air: 0.025, parts: [...rose(CHROME), cord(-0.5, CHROME, 0.004), ...spin(CHROME, [[0.23, -0.51], [0.23, -0.5], [0, -0.5]]), ...spin(SHELL, [[0.06, -0.98], [0.06, -0.8]]), ...spin(SHELL, [[0.145, -0.88], [0.145, -0.66]]), ...spin(SHELL, [[0.225, -0.76], [0.225, -0.51]]), stick(BULB, 0.04, [0, -0.64, 0])] },
  { name: 'Concrete cone pendant', on: 'ceiling', at: [0, -0.76, 0], reach: 2.8, share: [0.05, 0.15, 1.7], parts: [...rose(STONE, 0.05), cord(-0.5), ...spin(STONE, soft([[0.1, -0.83], [0.095, -0.76], [0.06, -0.64], [0.03, -0.55], [0.028, -0.5]])), ...spin(COPPER, [[0.096, -0.826], [0.088, -0.76], [0.056, -0.66]]), stick(BULB, 0.04, [0, -0.77, 0])] },
  { name: 'Bubble cluster', on: 'ceiling', at: [0, -0.72, 0], reach: 2.9, share: ALL, parts: [...rose(BRASS, 0.17), ...[[-0.16, -0.6, 0.06, 0.09], [0.15, -0.54, 0.08, 0.075], [0.02, -0.78, -0.1, 0.1], [-0.07, -0.92, 0.07, 0.07], [0.17, -0.82, -0.03, 0.085], [-0.2, -0.78, -0.05, 0.065], [0.06, -0.62, 0.02, 0.06]].flatMap(([x, y, z, r]) => [stick(BRASS, 0.0028, [x, y + r, z], [x, 0, z]), stick(BRASS, 0.016, [x, y + r - 0.004, z]), stick(OPAL, r, [x, y, z])])] },
  { name: 'Sunburst chandelier', on: 'ceiling', at: [0, -0.62, 0], reach: 3.1, share: ALL, parts: [...rose(BRASS), cord(-0.5, BRASS, 0.006), stick(BRASS, 0.055, [0, -0.62, 0]),
    ...Array.from({ length: 16 }, (_, i) => { const y = 1 - (i + 0.5) / 8, a = i * 2.39996, q = Math.sqrt(1 - y * y), L = 0.27 + 0.06 * (i % 3), e = (/** @type {number} */ k) => [Math.cos(a) * q * k, -0.62 + y * k * 0.92, Math.sin(a) * q * k]; return [stick(BRASS, 0.005, [0, -0.62, 0], e(L)), stick(BULB, 0.018, e(L + 0.014))]; }).flat()] },
  { name: 'Branching globe chandelier', on: 'ceiling', at: [0, -0.6, 0], reach: 3.2, share: ALL, parts: [...rose(BLACK), cord(-0.5, BLACK, 0.007), stick(BLACK, 0.022, [0, -0.55, 0], [0, -0.6, 0]),
    ...[[-0.42, -0.64, 0.05, 0.075], [0.4, -0.58, -0.08, 0.08], [-0.2, -0.5, -0.2, 0.065], [0.22, -0.72, 0.16, 0.07], [0.12, -0.46, 0.2, 0.055], [-0.16, -0.76, -0.04, 0.06]].flatMap(([x, y, z, r]) => [stick(BLACK, 0.006, [0, -0.57, 0], [x * 0.55, y * 0.4 - 0.36, z * 0.6]), stick(BLACK, 0.006, [x * 0.55, y * 0.4 - 0.36, z * 0.6], [x, y, z]), stick(OPAL, r, [x, y, z])])] },
  { name: 'Candle-arm chandelier', on: 'ceiling', at: [0, -0.62, 0], reach: 3.2, share: ALL, parts: [...rose(BRASS), cord(-0.45, BRASS, 0.005), ...spin(BRASS, [[0.006, -0.86], [0.03, -0.82], [0.016, -0.77], [0.045, -0.7], [0.014, -0.6], [0.026, -0.52], [0.008, -0.45]]),
    ...round(5, (c, s) => [stick(BRASS, 0.0065, [c * 0.03, -0.7, s * 0.03], [c * 0.17, -0.77, s * 0.17]), stick(BRASS, 0.0065, [c * 0.17, -0.77, s * 0.17], [c * 0.3, -0.69, s * 0.3]), ...spin(BRASS, [[0.012, -0.695], [0.03, -0.67]], [c * 0.3, s * 0.3]), stick(WHITE, 0.01, [c * 0.3, -0.67, s * 0.3], [c * 0.3, -0.6, s * 0.3]), stick(FLAME, 0.013, [c * 0.3, -0.578, s * 0.3], [c * 0.3, -0.568, s * 0.3])])] },
  { name: 'Crystal chandelier', on: 'ceiling', at: [0, -0.66, 0], reach: 3.2, share: ALL, air: 0.03, parts: [...rose(CHROME, 0.08), cord(-0.4, CHROME, 0.005), stick(BULB, 0.05, [0, -0.66, 0]), ...spin(CRYSTAL, soft([[0.27, -0.6], [0.2, -0.53], [0.1, -0.46], [0.05, -0.38]])), ...spin(CHROME, [[0.275, -0.615], [0.275, -0.597]]), ...spin(CRYSTAL, soft([[0.01, -0.92], [0.09, -0.885], [0.18, -0.8], [0.245, -0.71], [0.272, -0.615]])), ...spin(CHROME, [[0.055, -0.385], [0.055, -0.37], [0.006, -0.36]]), stick(CRYSTAL, 0.022, [0, -0.95, 0])] },
  { name: 'Wagon wheel', on: 'ceiling', at: [0, -0.62, 0], reach: 3.3, share: ALL, parts: [...rose(BLACK), cord(-0.35, BLACK, 0.007), ...spin(WOOD, [[0.4, -0.71], [0.4, -0.665]]), ...spin(WOOD, [[0.36, -0.71], [0.4, -0.71]]), ...spin(WOOD, [[0.36, -0.71], [0.36, -0.665]]), ...spin(WOOD, [[0.4, -0.664], [0.36, -0.664]]),
    stick(WOOD, 0.04, [0, -0.7, 0], [0, -0.67, 0]), ...round(3, (c, s) => [stick(WOOD, 0.016, [c * -0.37, -0.688, s * -0.37], [c * 0.37, -0.688, s * 0.37]), stick(BLACK, 0.004, [c * 0.37, -0.66, s * 0.37], [0, -0.34, 0])]), ...round(6, (c, s) => [stick(WHITE, 0.012, [c * 0.38, -0.66, s * 0.38], [c * 0.38, -0.605, s * 0.38]), stick(BULB, 0.018, [c * 0.38, -0.58, s * 0.38], [c * 0.38, -0.57, s * 0.38])], 0.9)] },
  { name: 'Light ring', on: 'ceiling', at: [0, -0.68, 0], reach: 3.1, share: [0.6, 0.7, 1.3], parts: [...rose(BLACK), ...round(3, (c, s) => stick(CHROME, 0.0018, [c * 0.34, -0.66, s * 0.34], [0, 0, 0])), ...spin(BLACK, [[0.355, -0.7], [0.355, -0.66]]), ...spin(STRIP, [[0.335, -0.7], [0.335, -0.66]]), ...spin(STRIP, [[0.336, -0.7], [0.352, -0.7]])] },
  { name: 'Stacked light rings', on: 'ceiling', at: [0, -0.72, 0], reach: 3.2, share: [0.7, 0.8, 1.2], parts: [...rose(BRASS, 0.08), ...[[0.32, -0.55, 0], [0.22, -0.74, 0.04], [0.13, -0.9, -0.02]].flatMap(([r, y, x], i) => [...round(i ? 1 : 2, (c, s) => stick(CHROME, 0.0018, [x + c * r, y, s * r], [0, 0, 0]), 0.5 + i * 2.2), ...spin(BRASS, [[r, y - 0.016], [r, y + 0.016]], [x, 0]), ...spin(STRIP, [[r - 0.014, y - 0.016], [r - 0.014, y + 0.016]], [x, 0]), ...spin(STRIP, [[r - 0.013, y - 0.016], [r - 0.002, y - 0.016]], [x, 0])])] },
  { name: 'Long light bar', on: 'ceiling', at: [0, -0.74, 0], reach: 3, share: [0.15, 0.5, 1.4], len: 0.6, parts: [...rose(BLACK, 0.05, 0.028, [-0.45, 0]), ...rose(BLACK, 0.05, 0.028, [0.45, 0]), cord(-0.7, CORD, 0.002, -0.45), cord(-0.7, CORD, 0.002, 0.45), stick(BLACK, 0.02, [-0.62, -0.705, 0], [0.62, -0.705, 0]), stick(STRIP, 0.0135, [-0.61, -0.718, 0], [0.61, -0.718, 0])] },
  { name: 'Five globes on a bar', on: 'ceiling', at: [0, -0.72, 0], reach: 3.2, share: ALL, len: 0.45, parts: [...rose(BRASS, 0.045, 0.028, [-0.2, 0]), ...rose(BRASS, 0.045, 0.028, [0.2, 0]), stick(BRASS, 0.005, [-0.2, -0.6, 0], [-0.2, 0, 0]), stick(BRASS, 0.005, [0.2, -0.6, 0], [0.2, 0, 0]), stick(BRASS, 0.011, [-0.56, -0.6, 0], [0.56, -0.6, 0]), ...[-2, -1, 0, 1, 2].flatMap(i => [stick(BRASS, 0.018, [i * 0.25, -0.615, 0], [i * 0.25, -0.64, 0]), stick(OPAL, 0.08, [i * 0.25, -0.725, 0])])] },
  { name: 'Three shades on a bar', on: 'ceiling', at: [0, -0.78, 0], reach: 3.2, share: DOWN, len: 0.42, parts: [...rose(BRASS, 0.07), stick(BRASS, 0.006, [-0.3, -0.58, 0], [0, 0, 0]), stick(BRASS, 0.006, [0.3, -0.58, 0], [0, 0, 0]), stick(BRASS, 0.012, [-0.5, -0.58, 0], [0.5, -0.58, 0]),
    ...[-1, 0, 1].flatMap(i => [stick(BRASS, 0.02, [i * 0.42, -0.6, 0], [i * 0.42, -0.65, 0]), ...spin(ENAMEL, soft([[0.145, -0.8], [0.125, -0.73], [0.06, -0.665], [0.02, -0.65]]), [i * 0.42, 0]), stick(BULB, 0.034, [i * 0.42, -0.76, 0])])] },
  { name: 'Alabaster bowl', on: 'ceiling', at: [0, -0.62, 0], reach: 2.8, share: [1.5, 0.6, 0.6], air: 0.02, parts: [...rose(BRASS), ...round(3, (c, s) => stick(BRASS, 0.0045, [c * 0.25, -0.6, s * 0.25], [0, -0.02, 0])), ...spin(ALABASTER, soft([[0, -0.75], [0.11, -0.735], [0.2, -0.685], [0.25, -0.61]], 3)), ...spin(BRASS, [[0.254, -0.615], [0.254, -0.6]]), stick(BRASS, 0.014, [0, -0.765, 0])] },
  { name: 'Cloth drum on the ceiling', on: 'ceiling', at: [0, -0.16, 0], reach: 2.7, share: [0.5, 0.8, 1], parts: [...rose(BRASS, 0.07, 0.04), ...spin(LINEN, [[0.26, -0.22], [0.26, -0.06]]), ...spin(OPAL, [[0, -0.212], [0.25, -0.212]]), ...spin(BRASS, [[0.263, -0.225], [0.263, -0.215]]), ...spin(BRASS, [[0.263, -0.065], [0.263, -0.055]]), stick(BRASS, 0.012, [0, -0.225, 0]), stick(BRASS, 0.008, [0, -0.2, 0], [0, 0, 0])] },
  { name: 'Fluted glass bowl', on: 'ceiling', at: [0, -0.2, 0], reach: 2.5, share: ALL, parts: [...rose(BRASS, 0.08, 0.035), stick(BRASS, 0.016, [0, -0.1, 0], [0, 0, 0]), ...spin(BRASS, [[0.1, -0.115], [0.1, -0.1], [0.02, -0.09]]), ...spin(FLUTED, soft([[0.02, -0.29], [0.1, -0.275], [0.165, -0.225], [0.175, -0.175], [0.145, -0.13], [0.1, -0.11]])), stick(BRASS, 0.016, [0, -0.295, 0])] },
  { name: 'Four globes on the ceiling', on: 'ceiling', at: [0, -0.2, 0], reach: 2.9, share: ALL, parts: [...rose(BRASS, 0.07, 0.03), stick(BRASS, 0.014, [0, -0.12, 0], [0, 0, 0]), ...round(4, (c, s) => [stick(BRASS, 0.009, [0, -0.11, 0], [c * 0.28, -0.11, s * 0.28]), stick(BRASS, 0.02, [c * 0.28, -0.11, s * 0.28], [c * 0.28, -0.135, s * 0.28]), stick(OPAL, 0.075, [c * 0.28, -0.21, s * 0.28])], 0.5)] },
  { name: 'Flat ceiling disc', on: 'ceiling', at: [0, -0.08, 0], reach: 2.9, share: [0.2, 0.8, 1.2], parts: [...spin(BLACK, [[0.25, -0.06], [0.25, 0]]), ...spin(BLACK, [[0.238, -0.06], [0.25, -0.06]]), ...spin(STRIP, [[0, -0.056], [0.239, -0.056]])] },
  { name: 'Star on the ceiling', on: 'ceiling', at: [0, -0.14, 0], reach: 2.5, share: ALL, parts: [...rose(BRASS, 0.09, 0.03), stick(OPAL, 0.085, [0, -0.1, 0]), ...round(12, (c, s, i) => { const l = i % 2 ? 0.2 : 0.3; return [stick(BRASS, 0.0055, [c * 0.07, -0.025, s * 0.07], [c * l, -0.045, s * l]), stick(BRASS, 0.011, [c * l, -0.045, s * l])]; })] },
  { name: 'Ceiling fan with a light', on: 'ceiling', at: [0, -0.42, 0], reach: 2.6, share: [0.25, 0.8, 1.1], parts: [...rose(BLACK, 0.07, 0.05), stick(BLACK, 0.014, [0, -0.24, 0], [0, 0, 0]), ...spin(BLACK, [[0.09, -0.33], [0.11, -0.3], [0.1, -0.25], [0.03, -0.22]]), ...spin(BLADES, [[0.09, -0.3], [0.66, -0.3]]), ...spin(BLADES, [[0.09, -0.288], [0.66, -0.288]]), ...spin(OPAL, [[0, -0.42], [0.06, -0.41], [0.1, -0.375], [0.105, -0.33]])] },
];

/** @type {Lamp[]} */
const WALL = [
  { name: 'Up and down wall light', on: 'wall', at: [0, 0, 0.08], reach: 2.6, share: [1.7, 0.1, 1.7], fall: 0.9, parts: [...spin(BLACK, [[0.048, -0.11], [0.048, 0.11]], [0, 0.085]), ...spin(STRIP, [[0, -0.1], [0.044, -0.1]], [0, 0.085]), ...spin(STRIP, [[0, 0.1], [0.044, 0.1]], [0, 0.085]), stick(BLACK, 0.025, [0, 0, 0], [0, 0, 0.06])] },
  { name: 'Cloth shade on an arm', on: 'wall', at: [0, 0.06, 0.15], reach: 1.9, share: [1.2, 0.6, 1.2], fall: 0.8, parts: [...plate(BRASS, 0.05, -0.1), ...path(BRASS, 0.006, [[0, -0.1, 0], [0, -0.12, 0.08], [0, -0.1, 0.14], [0, 0, 0.15]]), ...spin(LINEN, [[0.1, -0.02], [0.065, 0.14]], [0, 0.15]), ...spin(BRASS, [[0.102, -0.025], [0.1, -0.018]], [0, 0.15]), stick(BULB, 0.028, [0, 0.05, 0.15])] },
  { name: 'Globe on an arm', on: 'wall', at: [0, 0.08, 0.13], reach: 2, share: [1, 1, 1], fall: 0.9, parts: [...plate(BRASS), stick(BRASS, 0.008, [0, 0, 0], [0, 0, 0.13]), stick(BRASS, 0.008, [0, 0, 0.13], [0, 0.03, 0.13]), ...spin(BRASS, [[0.02, 0.02], [0.04, 0.035]], [0, 0.13]), stick(OPAL, 0.08, [0, 0.105, 0.13])] },
  { name: 'Alabaster tube', on: 'wall', at: [0, 0, 0.1], reach: 1.9, share: [1, 0.9, 1], fall: 0.9, parts: [...plate(BRASS, 0.05), stick(BRASS, 0.012, [0, 0, 0], [0, 0, 0.08]), ...spin(BRASS, [[0.044, -0.02], [0.044, 0.02]], [0, 0.09]), ...spin(ALABASTER, [[0, -0.2], [0.04, -0.2], [0.04, 0.2], [0, 0.2]], [0, 0.09])] },
  { name: 'Teardrop loop', on: 'wall', at: [0, -0.2, 0.07], reach: 1.9, share: [0.9, 1, 1], fall: 0.9, parts: [...plate(BRASS, 0.04), stick(BRASS, 0.007, [0, 0, 0], [0, 0, 0.06]), ...path(BRASS, 0.0055, [[0, 0.01, 0.06], [-0.045, -0.12, 0.06], ...bow(0, -0.2, 0.085, 0.085, 0.45, 1.05, 8, 0.06), [0.045, -0.12, 0.06], [0, 0.01, 0.06]]), stick(OPAL, 0.058, [0, -0.215, 0.065])] },
  { name: 'Picture light', on: 'wall', at: [0, -0.02, 0.16], reach: 2.4, share: [0.1, 0.2, 1.6], fall: 0.9, len: 0.16, parts: [...plate(BRASS, 0.04, -0.06), ...path(BRASS, 0.006, [[0, -0.06, 0], [0, 0, 0.05], [0, 0.03, 0.12], [0, 0.01, 0.16]]), stick(BRASS, 0.021, [-0.19, 0, 0.16], [0.19, 0, 0.16]), stick(STRIP, 0.012, [-0.175, -0.013, 0.155], [0.175, -0.013, 0.155])] },
  { name: 'Swing-arm reading light', on: 'wall', at: [0.2, -0.04, 0.2], reach: 2.2, share: [0.1, 0.2, 1.6], fall: 0.8, parts: [stick(BLACK, 0.012, [-0.08, -0.1, 0.02], [-0.08, 0.1, 0.02]), stick(BLACK, 0.006, [-0.08, 0.06, 0.02], [0.07, 0.07, 0.16]), stick(BLACK, 0.01, [0.07, 0.07, 0.16]), stick(BLACK, 0.006, [0.07, 0.07, 0.16], [0.2, 0.075, 0.2]), ...spin(BLACK, [[0.085, -0.06], [0.07, 0], [0.03, 0.045], [0.018, 0.08], [0, 0.085]], [0.2, 0.2]), stick(BULB, 0.028, [0.2, -0.025, 0.2])] },
  { name: 'Candles on a mirror plate', on: 'wall', at: [0, 0.06, 0.1], reach: 1.8, share: ALL, fall: 0.9, parts: [stick(CHROME, 0.1, [0, 0.06, -0.085], [0, 0.18, -0.085]), ...[-1, 1].flatMap(k => [...path(BRASS, 0.0055, [[0, -0.04, 0.01], [k * 0.025, -0.075, 0.04], [k * 0.06, -0.085, 0.07], [k * 0.085, -0.06, 0.095], [k * 0.09, -0.02, 0.1]]), ...spin(BRASS, [[0.01, -0.02], [0.028, 0]], [k * 0.09, 0.1]), stick(WHITE, 0.01, [k * 0.09, 0, 0.1], [k * 0.09, 0.07, 0.1]), stick(FLAME, 0.0125, [k * 0.09, 0.094, 0.1], [k * 0.09, 0.103, 0.1])])] },
  { name: 'Crystal wall light', on: 'wall', at: [0, 0, 0.09], reach: 1.9, share: ALL, fall: 0.9, parts: [...spin(CHROME, [[0.075, 0.15], [0.075, 0.165], [0, 0.165]], [0, 0.04]), ...spin(CRYSTAL, [[0.07, 0.02], [0.07, 0.15]], [0, 0.04]), ...spin(CRYSTAL, [[0.05, -0.1], [0.052, 0.04]], [0, 0.04]), ...spin(CRYSTAL, [[0.004, -0.23], [0.032, -0.08]], [0, 0.04])] },
  { name: 'Rattan wall shade', on: 'wall', at: [0, 0, 0.09], reach: 1.9, share: [1.1, 0.6, 1.1], fall: 0.9, parts: [...plate(WOOD, 0.04, 0.08), stick(BRASS, 0.006, [0, 0.08, 0], [0, 0.08, 0.1]), ...spin(RATTAN, [[0.12, -0.09], [0.105, 0], [0.055, 0.09]], [0, 0.125]), stick(OPAL, 0.032, [0, 0, 0.125])] },
  { name: 'Fluted half shade', on: 'wall', at: [0, 0.03, 0.08], reach: 2.1, share: [1.5, 0.5, 0.7], fall: 0.9, parts: [...spin(FLUTED, soft([[0.015, -0.1], [0.06, -0.06], [0.1, 0.01], [0.125, 0.09]])), stick(BRASS, 0.014, [0, -0.11, 0.01]), ...spin(BRASS, [[0.127, 0.085], [0.127, 0.093]])] },
  { name: 'Ring on the wall', on: 'wall', at: [0, 0, 0.1], reach: 2, share: ALL, fall: 0.9, parts: [...path(BRASS, 0.012, bow(0, 0, 0.17, 0.17, 0, 1, 20, 0.05)), ...path(STRIP, 0.0085, bow(0, 0, 0.17, 0.17, 0, 1, 20, 0.04)), stick(BRASS, 0.01, [0, 0.17, 0], [0, 0.17, 0.045])] },
];

/** @type {Lamp[]} */
const FLOOR = [
  { name: 'Uplighter', on: 'floor', at: [0, 1.84, 0], reach: 2.9, share: [1.8, 0.45, 0.25], parts: [...stand(BRASS, 1.74), ...spin(BRASS, [[0.012, 1.72], [0.05, 1.745], [0.13, 1.79], [0.17, 1.83]]), stick(BULB, 0.035, [0, 1.8, 0])] },
  { name: 'Globe on a stand', on: 'floor', at: [0, 1.46, 0], reach: 2.3, share: ALL, parts: [...stand(BRASS, 1.34, 0.12), ...spin(BRASS, [[0.02, 1.33], [0.06, 1.36]]), stick(OPAL, 0.13, [0, 1.47, 0])] },
  { name: 'Pleated shade floor lamp', on: 'floor', at: [0, 1.42, 0], reach: 2.4, share: [1.1, 0.6, 1.2], parts: [...stand(WOOD, 1.3, 0.13), ...spin(WOOD, [[0.014, 0.1], [0.03, 0.3], [0.016, 0.5], [0.024, 0.75], [0.012, 1.05]]), ...spin(PLEATS, [[0.24, 1.26], [0.13, 1.56]]), stick(BULB, 0.04, [0, 1.42, 0])] },
  { name: 'Stained glass floor lamp', on: 'floor', at: [0, 1.42, 0], reach: 2.3, share: [0.2, 0.5, 1.4], parts: [...stand(BRASS, 1.56, 0.15), ...spin(STAINED, soft([[0.25, 1.34], [0.235, 1.4], [0.17, 1.48], [0.08, 1.535], [0.03, 1.55]])), ...spin(BRASS, [[0.253, 1.33], [0.251, 1.342]]), stick(BRASS, 0.018, [0, 1.57, 0]), stick(BULB, 0.035, [0.05, 1.42, 0]), stick(BULB, 0.035, [-0.05, 1.42, 0])] },
  { name: 'Paper column', on: 'floor', at: [0, 0.8, 0], reach: 2.2, share: ALL, air: 0.025, parts: [...spin(BLACK, [[0.1, 0], [0.1, 0.03], [0, 0.03]]), ...spin(PAPER, [[0.12, 0.05], [0.15, 0.1], [0.15, 1.4], [0.11, 1.46]]), ...round(3, (c, s) => stick(BLACK, 0.006, [c * 0.09, 0.02, s * 0.09], [c * 0.13, 0.08, s * 0.13])), stick(BULB, 0.05, [0, 0.6, 0], [0, 1, 0])] },
  { name: 'Five-headed lamp', on: 'floor', at: [0, 1.55, 0], reach: 2.6, share: [1.4, 0.6, 0.8], parts: [...stand(BLACK, 1.2, 0.13), ...round(5, (c, s, i) => { const r = 0.24, y = 1.5 + 0.1 * (i % 3) / 2; return [stick(CHROME, 0.006, [0, 1.18, 0], [c * r * 0.7, y - 0.12, s * r * 0.7]), stick(CHROME, 0.006, [c * r * 0.7, y - 0.12, s * r * 0.7], [c * r, y, s * r]), ...spin(OPAL, [[0.02, y - 0.01], [0.062, y + 0.1]], [c * r, s * r])]; })] },
  { name: 'Three shades on a pole', on: 'floor', at: [0, 1.4, 0], reach: 2.5, share: [0.15, 0.4, 1.4], parts: [...stand(BRASS, 1.8, 0.14), ...[[1, 1.62, 0.4], [-1, 1.36, 0.3], [0.6, 1.08, -0.6]].flatMap(([x, y, z]) => { const px = x * 0.2, pz = z * 0.2; return [stick(BRASS, 0.006, [0, y + 0.08, 0], [px, y + 0.08, pz]), ...spin(ENAMEL, [[0.095, y - 0.08], [0.08, y - 0.02], [0.035, y + 0.06], [0.01, y + 0.085]], [px, pz]), stick(BULB, 0.028, [px, y - 0.045, pz])]; })] },
  { name: 'Reading lamp', on: 'floor', at: [0.26, 1.24, 0], reach: 2.2, share: [0.1, 0.25, 1.6], parts: [...stand(BRASS, 1.28, 0.13), ...path(BRASS, 0.0085, [[0, 1.28, 0], [0.04, 1.38, 0], [0.12, 1.43, 0], [0.21, 1.41, 0], [0.26, 1.35, 0]]), ...spin(BRASS, [[0.1, 1.22], [0.085, 1.28], [0.04, 1.33], [0.015, 1.355]], [0.26, 0]), stick(BULB, 0.03, [0.26, 1.26, 0])] },
  { name: 'Studio light on a tripod', on: 'floor', at: [0, 1.42, 0.08], reach: 2.6, share: [0.5, 0.7, 1.3], parts: [...round(3, (c, s) => stick(WOOD, 0.013, [c * 0.34, 0.013, s * 0.34], [c * 0.03, 1.2, s * 0.03]), 0.5), stick(BLACK, 0.03, [0, 1.2, 0], [0, 1.27, 0]), stick(CHROME, 0.008, [-0.17, 1.28, 0], [0.17, 1.28, 0]), stick(CHROME, 0.008, [-0.17, 1.28, 0], [-0.17, 1.45, 0]), stick(CHROME, 0.008, [0.17, 1.28, 0], [0.17, 1.45, 0]), ...spin(BLACK, [[0.05, 1.28], [0.15, 1.33], [0.155, 1.55], [0.05, 1.62]]), stick(STRIP, 0.115, [0, 1.44, 0.06])] },
  { name: 'Three paper globes on a pole', on: 'floor', at: [0, 1.2, 0], reach: 2.4, share: ALL, air: 0.02, parts: [...stand(WOOD, 1.7, 0.14), stick(PAPER, 0.15, [0.1, 1.55, 0.02]), stick(PAPER, 0.12, [-0.1, 1.22, 0.05]), stick(PAPER, 0.1, [0.1, 0.92, 0.03])] },
  { name: 'Rattan floor lantern', on: 'floor', at: [0, 0.4, 0], reach: 1.8, share: ALL, air: 0.02, parts: [...spin(RATTAN, soft([[0.15, 0.02], [0.21, 0.15], [0.22, 0.35], [0.17, 0.55], [0.12, 0.64]])), ...spin(WOOD, [[0.152, 0], [0.155, 0.025]]), ...spin(WOOD, [[0.122, 0.635], [0.12, 0.655]]), stick(WOOD, 0.007, [-0.12, 0.65, 0], [-0.06, 0.8, 0]), stick(WOOD, 0.007, [-0.06, 0.8, 0], [0.06, 0.8, 0]), stick(WOOD, 0.007, [0.06, 0.8, 0], [0.12, 0.65, 0]), stick(AMBER, 0.075, [0, 0.2, 0], [0, 0.38, 0])] },
  { name: 'Corner light bar', on: 'floor', at: [0, 0.9, 0.04], reach: 0.9, share: ALL, hue: 1 + PINK, parts: [stick(BLACK, 0.012, [-0.14, 0.012, 0.1], [0, 0.012, 0]), stick(BLACK, 0.012, [0.14, 0.012, 0.1], [0, 0.012, 0]), stick(BLACK, 0.014, [0, 0.01, 0], [0, 1.5, 0]), stick(NEON + PINK, 0.011, [0, 0.05, 0.012], [0, 0.75, 0.012]), stick(NEON + BLUE, 0.011, [0, 0.75, 0.012], [0, 1.49, 0.012])] },
  { name: 'Stack of glowing stones', on: 'floor', at: [0, 0.5, 0], reach: 1.9, share: ALL, air: 0.02, parts: [...spin(OPAL, soft([[0.12, 0.01], [0.2, 0.06], [0.22, 0.14], [0.18, 0.23], [0.08, 0.27]], 3)), ...spin(OPAL, soft([[0.08, 0.27], [0.16, 0.31], [0.18, 0.39], [0.14, 0.48], [0.06, 0.52]], 3)), ...spin(OPAL, soft([[0.06, 0.52], [0.12, 0.55], [0.14, 0.63], [0.11, 0.71], [0, 0.76]], 3))] },
];

/** A neon sign: tubes a little off the wall, with a cable. @param {string} name @param {number} hue @param {Part[]} tubes @param {number} [low] @returns {Lamp} */
const sign = (name, hue, tubes, low = -0.2) => ({ name, on: 'wall', at: [0, 0, 0.3], reach: 0.62, share: ALL, fall: 0.9, hue: 1 + hue, parts: [...tubes, stick(CORD, 0.0025, [0, low, 0.012], [0.02, low - 0.5, 0.008])] });
const tube = (/** @type {number} */ hue, /** @type {number[][]} */ pts) => path(NEON + hue, 0.0085, pts.map(p => [p[0], p[1], p[2] ?? 0.03]));
/** @type {Lamp[]} */
const SIGNS = [
  sign('Neon heart', RED, tube(RED, [[0, -0.2], [-0.17, 0], ...bow(-0.1, 0.07, 0.1, 0.1, 0.56, 0.03, 8), ...bow(0.1, 0.07, 0.1, 0.1, 0.47, -0.06, 8), [0.17, 0], [0, -0.2]])),
  sign('Neon bolt', GOLD, tube(GOLD, [[0.06, 0.26], [-0.11, -0.02], [0, -0.02], [-0.06, -0.26], [0.13, 0.06], [0.02, 0.06], [0.06, 0.26]]), -0.24),
  sign('Neon moon and star', BLUE, [...tube(BLUE, [...bow(0, 0, 0.2, 0.2, 0.17, 0.83, 11), ...bow(0.1, 0, 0.175, 0.18, 0.76, 0.24, 8)]), ...tube(GOLD, Array.from({ length: 11 }, (_, i) => { const a = i * Math.PI / 5 + 1.5708, r = i % 2 ? 0.026 : 0.06; return [0.14 + Math.cos(a) * r, 0.04 + Math.sin(a) * r]; }))]),
  sign('Neon cactus', GREEN, [...tube(GREEN, [[-0.06, -0.2], [-0.06, 0.16], ...bow(0, 0.17, 0.06, 0.06, 0.45, 0.05, 4), [0.06, 0.16], [0.06, -0.2]]), ...tube(GREEN, [[-0.06, -0.06], [-0.13, -0.05], [-0.16, -0.01], [-0.16, 0.09]]), ...tube(GREEN, [[0.06, 0], [0.13, 0.01], [0.16, 0.05], [0.16, 0.14]]), ...tube(GOLD, [[-0.11, -0.2], [0.11, -0.2], [0.08, -0.28], [-0.08, -0.28], [-0.11, -0.2]]), ...tube(PINK, bow(0, 0.265, 0.03, 0.03, 0, 1, 6))], -0.28),
  sign('Neon cocktail', PINK, [...tube(PINK, [[0, -0.02], [-0.16, 0.16], [0.16, 0.16], [0, -0.02], [0, -0.22]]), ...tube(PINK, [[-0.09, -0.22], [0.09, -0.22]]), ...tube(GREEN, bow(0.04, 0.085, 0.032, 0.032, 0, 1, 8)), ...tube(GOLD, [[-0.02, 0.05], [0.14, 0.26]])], -0.22),
  sign('Neon wave', BLUE, [...tube(BLUE, [[-0.3, -0.1], [-0.18, -0.06], [-0.08, 0.04], ...bow(0.04, 0.03, 0.12, 0.12, 0.42, -0.02, 6), ...bow(0.07, 0.03, 0.05, 0.05, 0, -0.45, 4)]), ...tube(ICE, [[-0.3, -0.16], [-0.15, -0.13], [0, -0.16], [0.15, -0.13], [0.3, -0.16]]), ...tube(GOLD, bow(0.2, 0.17, 0.06, 0.06, 0, 1, 10))], -0.16),
  sign('Neon palm', GREEN, [...tube(GOLD, [[0.03, -0.24], [0.005, -0.1], [0.01, 0.06]]), ...[[-0.2, 0.02], [-0.16, 0.15], [0, 0.21], [0.18, 0.15], [0.2, 0.01]].flatMap(([x, y]) => tube(GREEN, [[0.01, 0.06], [x * 0.5, 0.085 + y * 0.45], [x * 0.9, y * 0.8 + 0.02], [x, y - 0.03]])), ...tube(PINK, [[-0.12, -0.24], [0.16, -0.24]])], -0.24),
  sign('Neon hello', ICE, [...tube(ICE, [[-0.3, 0.12], [-0.3, -0.1]]), ...tube(ICE, [[-0.3, -0.02], [-0.25, 0.02], [-0.21, 0], [-0.21, -0.1]]), ...tube(ICE, [[-0.16, -0.03], [-0.07, -0.02], [-0.08, 0.02], [-0.13, 0.02], [-0.16, -0.03], [-0.14, -0.09], [-0.07, -0.085]]), ...tube(ICE, [[-0.01, 0.12], [-0.01, -0.08], [0.02, -0.1]]), ...tube(ICE, [[0.07, 0.12], [0.07, -0.08], [0.1, -0.1]]), ...tube(ICE, bow(0.2, -0.04, 0.055, 0.06, 0, 1, 10))], -0.1),
];

/** Every fixture of this list, in the order of its numbers. @type {Lamp[]} */
export const LAMPS = [...CEILING, ...WALL, ...FLOOR, ...SIGNS];

/** The box that holds a fixture, from its mount. @param {Lamp} l @returns {number[][]} */
export function lampBox(l) {
  const lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const p of l.parts) {
    const [ax, az] = p.axis ?? [0, 0], ends = p.line ? [[ax, p.line[1], az, p.line[0]], [ax, p.line[3], az, p.line[2]]] : [[.../** @type {number[]} */ (p.a), p.r], [.../** @type {number[]} */ (p.b), p.r]];
    for (const [x, y, z, r] of /** @type {number[][]} */ (ends)) [[x, r], [y, p.line ? 0 : r], [z, r]].forEach(([v, k], i) => { lo[i] = Math.min(lo[i], v - k); hi[i] = Math.max(hi[i], v + k); });
  }
  return [lo, hi];
}

/** Packs one fixture: six texels of its own, then three a part. @param {Float32Array} data @param {number} at @param {Lamp} l */
export function packLamp(data, at, l) {
  const [lo, hi] = lampBox(l);
  data.set([l.reach, ...l.share, ...l.at, l.len ?? 0, ...lo, 0, ...hi, l.parts.length, ['ceiling', 'floor', 'wall'].indexOf(l.on), l.fall ?? 0.35, l.air ?? 0, l.hue ?? 0], at);
  l.parts.forEach((p, i) => {
    const o = at + (i * 3 + 6) * 4;
    if (p.line) data.set([...p.line, p.paint, 0, .../** @type {number[]} */ (p.turn), .../** @type {number[]} */ (p.axis), 0, 0], o);
    else data.set([.../** @type {number[]} */ (p.a), /** @type {number} */ (p.r), p.paint, 1, 0, 0, .../** @type {number[]} */ (p.b), 0], o);
  });
}

/** GLSL for the light: goes before `rmFixLight`. */
export const LAMP_LIGHT_GLSL = /* glsl */`
// The room's fixture from \`lamps.js\`: reach and shares; its light's place and length; its mount, falloff, haze and neon.
vec4 rmLk0 = vec4(0.0), rmLk1 = vec4(0.0), rmLk2 = vec4(0.0);
// One share goes up, one sideways and one down; a long lamp lights from its nearest point.
float rmLampLit(vec3 q, vec3 n, vec3 L) {
  vec3 l = L - q;
  l.x += clamp(-l.x, -rmLk1.w, rmLk1.w);
  float r2 = dot(l, l) + 1e-4, up = -l.y * inversesqrt(r2);
  float share = up > 0.0 ? mix(rmLk0.z, rmLk0.y, smoothstep(0.05, 0.85, up)) : mix(rmLk0.z, rmLk0.w, smoothstep(0.2, 0.8, -up));
  return max(dot(n, l * inversesqrt(r2)), 0.0) * 0.78 * rmLk0.x * share / (1.0 + r2 * rmLk2.y);
}
vec3 rmNeonHue(float i) {
  return i < 0.5 ? vec3(1.0, 0.22, 0.6) : i < 1.5 ? vec3(0.2, 0.45, 1.0) : i < 2.5 ? vec3(0.2, 1.0, 0.35) : i < 3.5 ? vec3(1.0, 0.55, 0.1) : i < 4.5 ? vec3(1.0, 0.12, 0.12) : vec3(0.8, 0.88, 1.0);
}`;

/** GLSL for the shapes: goes after `rmPendant`. @param {number} first The first fixture's row in `tSets`. @param {number} wide The table's width in texels. */
export const lampGlsl = (first, wide) => /* glsl */`
vec4 rmLampAt(int row, int k) { return texelFetch(tSets, ivec2(k % ${wide}, row + k / ${wide}), 0); }
// Reads the fixture's own numbers.
void rmLampRead(float fx) {
  int row = ${first} + int(fx - ${LAMP_FROM - 0.5}) * ${LAMP_ROWS};
  rmLk0 = rmLampAt(row, 0);
  rmLk1 = rmLampAt(row, 1);
  rmLk2 = rmLampAt(row, 4);
}
// True where an open weave has no strand. part is the share of the piece's height.
bool rmLampGap(float m, vec3 h, float px, float part) {
  float an = atan(h.z, h.x), r = max(length(h.xz), 0.02);
  if (m > ${PETAL - 0.5}) return part < 0.5 * pow(abs(fract(an * 1.5915 + floor(h.y * 18.0) * 0.5) - 0.5) * 2.0, 2.5);
  if (m > ${BLADES - 0.5}) return abs(fract(an * 0.79577 + uRoomT * 0.35) - 0.5) > min(0.3, 0.056 / r);
  // A weave finer than a pixel closes; its shade dims instead.
  if (px > 0.006) return false;
  if (m < ${RATTAN + 0.5}) { vec2 g = vec2(an * 4.4563, h.y * 26.0); return min(abs(fract(g.x + g.y * 0.5) - 0.5), abs(fract(g.x - g.y * 0.5) - 0.5)) > 0.13 && abs(fract(g.y * 0.5) - 0.5) > 0.07; }
  if (m < ${CAGE + 0.5}) return abs(fract(an * 1.2732) - 0.5) * r * 4.9 > 0.004 && abs(fract(h.y * 11.0) - 0.5) > 0.035;
  if (m < ${HOOPS + 0.5}) return abs(fract(h.y * 46.0) - 0.5) > 0.24 && abs(fract(an * 1.5915) - 0.5) > 0.04;
  if (m < ${RIBS + 0.5}) return abs(fract(an * 4.4563) - 0.5) > 0.2;
  // Pierced brass: round holes between small ones, in rows.
  vec2 g = vec2(an * 2.2282, h.y * 22.0);
  g.x += 0.5 * mod(floor(g.y), 2.0);
  vec2 f = fract(g) - 0.5;
  return length(f * vec2(1.0, 0.9)) < 0.27 || length(abs(f) - 0.5) < 0.13;
}
// The look of one part. h is the hit from the mount, n its normal, back 1 on an outline's inside.
vec3 rmLampSkin(float m, vec3 h, vec3 n, vec3 d, float part, float back, vec3 bulb, vec3 lit, float seed) {
  float face = abs(dot(n, d)), an = atan(h.z, h.x), fine = 1.0 - smoothstep(0.0015, 0.005, rmPx);
  vec3 to = bulb - h;
  float near = exp(-dot(to, to) * 14.0);
  if (m < 9.5) {
    vec3 col = m < 1.5 ? RM_BRASS : m < 2.5 ? vec3(0.03) : m < 3.5 ? vec3(0.6, 0.61, 0.63) : m < 4.5 ? vec3(0.8, 0.36, 0.18) : m < 5.5 ? vec3(0.72, 0.7, 0.66) : vec3(0.05);
    float shine = m < 5.5 ? 1.0 : 0.5;
    if (m > 5.5 && m < 6.5) {
      // One enamel colour a room.
      float k = rmHash(vec2(seed, 61.7));
      col = k < 0.17 ? vec3(0.06, 0.2, 0.14) : k < 0.34 ? vec3(0.5, 0.08, 0.05) : k < 0.5 ? vec3(0.08, 0.16, 0.34) : k < 0.67 ? vec3(0.62, 0.4, 0.06) : k < 0.84 ? vec3(0.55, 0.26, 0.2) : vec3(0.26, 0.36, 0.36);
    }
    if (m > 6.5 && m < 7.5) { col = vec3(0.42, 0.25, 0.12) * (0.75 + 0.5 * rmNoise(vec2(h.x * 50.0 + h.z * 40.0, h.y * 9.0 + h.x * 12.0))); shine = 0.3; }
    if (m > 7.5 && m < 8.5) { col = vec3(0.36, 0.35, 0.33) * (0.8 + 0.35 * rmNoise(vec2(an * 9.0, h.y * 60.0))); shine = 0.1; }
    if (back > 0.5 && m < 8.5) {
      // Inside a shade the bulb is close: brass and copper glow in their own colour.
      vec3 in0 = m < 1.5 || m > 3.5 && m < 4.5 ? col * 1.3 : vec3(0.95, 0.92, 0.86);
      return in0 * lit * (0.5 + 2.0 * near) + 0.02;
    }
    return col * (lit * (0.2 + 0.35 * max(-n.y, 0.0) * near + 0.12 * face) + 0.03) + (col * 0.7 + 0.1) * lit * shine * 0.75 * exp(-(n.x + 0.35) * (n.x + 0.35) * 12.0);
  }
  if (m > ${NEON - 0.5}) {
    // Neon: a white-hot middle in a coloured tube.
    vec3 hue = rmNeonHue(m - ${NEON}.0) * max(max(lit.r, lit.g), lit.b) * 1.25;
    return mix(hue * 1.7, hue * 1.9 + dot(hue, vec3(0.333)) * 1.1, pow(face, 5.0));
  }
  vec3 unlit = vec3(0.045, 0.045, 0.047) * (0.4 + 0.6 * face);
  if (m < 10.5) return lit * (0.45 + 0.85 * face + 1.6 * pow(face, 6.0)) + unlit;
  if (m < 11.5) return lit * vec3(1.0, 0.9, 0.78) * (0.3 + 0.35 * face + 1.1 * near * face + 1.1 * back) * (1.0 + 0.08 * fine * sin(an * 300.0) * sin(h.y * 900.0)) + unlit;
  if (m < 12.5) {
    // Paper on thin hoops, with a crease here and there.
    float row = h.y * 24.0 + 0.1 * sin(an * 3.0), hoop = smoothstep(0.1, 0.03, abs(fract(row) - 0.5)) * fine;
    return lit * vec3(1.0, 0.93, 0.82) * (0.5 + 0.55 * face + 0.9 * near) * (1.0 - 0.28 * hoop) * (0.96 + 0.08 * rmNoise(vec2(an * 8.0, h.y * 40.0))) + unlit;
  }
  if (m < 13.5) {
    float rib = abs(sin(an * 12.0));
    return lit * (0.35 + 0.6 * face + 1.2 * near) * (0.55 + 0.6 * mix(0.6, rib * rib, fine)) + (lit * 0.4 + 0.02) * pow(rib, 24.0) * fine + unlit;
  }
  if (m < 14.5) return lit * (3.2 + 2.4 * face) + 0.05;
  if (m < 15.5) return (lit + dot(lit, vec3(0.12))) * 3.0 + 0.04;
  if (m < 16.5) {
    // Alabaster: soft stone, with darker veins through it.
    float v = rmNoise(vec2(an * 2.0 + h.y * 9.0, h.y * 16.0)), vein = smoothstep(0.1, 0.0, abs(v + 0.4 * rmNoise(vec2(an * 5.0, h.y * 38.0)) - 0.75));
    return lit * vec3(1.0, 0.86, 0.68) * (0.5 + 0.75 * face + 0.5 * near) * (1.0 - 0.45 * vein) * (0.8 + 0.3 * v) + unlit;
  }
  if (m < 17.5) {
    // Stained glass: leaves at the rim, gold panes above, black lead between.
    vec2 g = vec2(an * 2.5465, h.y * 24.0);
    g.x += 0.5 * mod(floor(g.y), 2.0);
    vec2 f = abs(fract(g) - 0.5);
    float k = rmHash(floor(g) + floor(seed * 7.0)), lead = smoothstep(0.43, 0.47, max(f.x, f.y));
    vec3 pane = k < 0.3 ? vec3(1.0, 0.5, 0.1) : k < 0.5 ? vec3(1.0, 0.78, 0.32) : k < 0.68 ? vec3(0.25, 0.65, 0.2) : k < 0.84 ? vec3(0.85, 0.12, 0.08) : vec3(0.15, 0.4, 0.75);
    if (back > 0.5) pane = vec3(1.0, 0.9, 0.7);
    return mix(pane * lit * (0.5 + 0.5 * face + 0.9 * near) * (0.8 + 0.4 * rmNoise(g * 4.0)), vec3(0.02) + lit * 0.02, lead * fine) + unlit * 0.5;
  }
  if (m < 18.5) {
    // Cut crystal in strings: each drop has a facet that flashes.
    vec2 g = vec2(an * 5.0929, h.y * 34.0);
    g.x += 0.5 * mod(floor(g.y), 2.0);
    vec2 f = fract(g) - 0.5;
    float k = rmHash(floor(g) + 5.0), drop = smoothstep(0.52, 0.3, abs(f.x) + abs(f.y)), flash = pow(k, 6.0) * (0.7 + 0.3 * sin(uRoomT * (0.4 + k) + k * 40.0 + d.x * 60.0));
    vec3 s = lit * (0.16 + 0.5 * near + 0.6 * k * drop + 3.4 * flash * smoothstep(0.34, 0.05, length(f + vec2(0.08, -0.08))));
    return mix(lit * (0.45 + 0.5 * near), s, fine) * mix(vec3(1.0), vec3(0.85, 0.95, 1.15), k) + unlit;
  }
  if (m < 19.5) {
    // Shell discs overlap in strings.
    vec2 g = vec2(an * max(length(h.xz), 0.05) * 22.0, h.y * 24.0);
    g.x += 0.5 * mod(floor(g.y), 2.0);
    vec2 f = fract(g) - 0.5;
    float k = rmHash(floor(g) + 9.0), disc = smoothstep(0.52, 0.46, length(f));
    return lit * vec3(1.0, 0.92, 0.8) * mix(0.7, (0.45 + 0.6 * k) * (0.35 + 0.65 * disc), fine) * (0.7 + 0.8 * near + 0.5 * face) + unlit;
  }
  if (m < 20.5) {
    float fold = abs(fract(an * 7.0028) - 0.5) * 2.0;
    return lit * vec3(1.0, 0.91, 0.79) * (0.3 + 0.35 * face + 1.2 * near + 0.7 * back) * mix(0.85, 0.6 + 0.5 * fold, fine) + unlit;
  }
  if (m < 21.5) return lit * vec3(1.0, 0.72, 0.4) * (0.5 + 0.8 * face + 1.2 * pow(face, 4.0)) + unlit;
  if (m < 22.5) return lit * mix(vec3(2.6, 1.5, 0.7), vec3(4.4, 3.8, 2.8), face) * (0.92 + 0.08 * sin(uRoomT * 7.0 + h.x * 30.0)) + 0.04;
  if (m > ${PETAL - 0.5}) {
    // Copper petals: bright at the lip, dark under the row above.
    vec3 leaf = vec3(0.8, 0.36, 0.18) * (0.75 + 0.5 * rmHash(vec2(floor(an * 1.5915 + floor(h.y * 18.0) * 0.5), floor(h.y * 18.0))));
    return leaf * lit * (back > 0.5 ? 1.6 + near : (0.1 + 0.75 * pow(1.0 - part, 1.5)) * (0.4 + 1.1 * exp(-(n.x + 0.35) * (n.x + 0.35) * 5.0))) + leaf * 0.02;
  }
  // Open weaves: cane, black wire, bamboo, wood, brass, blades.
  vec3 col = m < ${RATTAN + 0.5} || m > ${HOOPS - 0.5} && m < ${HOOPS + 0.5} ? vec3(0.62, 0.42, 0.22) : m < ${CAGE + 0.5} ? vec3(0.03) : m < ${RIBS + 0.5} ? vec3(0.5, 0.31, 0.16) : m < ${PIERCED + 0.5} ? RM_BRASS : vec3(0.2, 0.12, 0.06);
  float far = smoothstep(0.004, 0.007, rmPx) * step(m, ${PIERCED + 0.5});
  // The bulb lights the far side's inside; the near side is darker against it.
  return col * lit * (back > 0.5 ? 0.6 + 2.2 * near : 0.16 + 0.35 * near + 0.1 * face) + col * 0.03 + lit * far * 0.35 * face;
}
// Draws the room's fixture and gives the distance to it, or t. o is the ray's start from the mount.
float rmLampSet(inout vec3 c, vec3 o, vec3 d, float fx, vec3 lit, float seed, float t) {
  int row = ${first} + int(fx - ${LAMP_FROM - 0.5}) * ${LAMP_ROWS};
  vec4 lo = rmLampAt(row, 2), hi = rmLampAt(row, 3);
  // The box is a little wide: light hangs in the air round the lamp.
  vec3 ma = (lo.xyz - 0.22 - o) / d, mb = (hi.xyz + 0.22 - o) / d, m0 = min(ma, mb), m1 = max(ma, mb);
  if (min(min(m1.x, m1.y), min(m1.z, t)) <= max(max(m0.x, m0.y), max(m0.z, 0.0))) return t;
  float best = t, part = 1.0, paint = 0.0, back = 0.0, cover = 1.0, hazeAt = t, gx = 1e9, ge = 0.0, gk = 0.0;
  vec3 nn = vec3(0.0, 1.0, 0.0), haze = vec3(0.0);
  // Now and then a sign buzzes off for a moment.
  if (rmLk2.w > 0.5) lit *= step(0.02, rmHash(vec2(floor(uRoomT * 9.0), seed)));
  for (int i = 0; i < ${LAMP_ROWS} * uRmLSet; i++) {
    if (float(i) > hi.w - 0.5) break;
    vec4 A = rmLampAt(row, i * 3 + 6), M = rmLampAt(row, i * 3 + 7), B = rmLampAt(row, i * 3 + 8);
    if (M.y > 0.5) {
      // A round stick: the near side of its nearest point to the ray.
      vec3 u = B.xyz - A.xyz, w = o - A.xyz;
      float r = max(A.w, 0.5 * rmPx), bb = dot(d, u), dd = dot(d, w), s = clamp((dot(u, w) - bb * dd) / max(dot(u, u) - bb * bb, 1e-7), 0.0, 1.0), m = bb * s - dd;
      vec3 q = w + d * m - u * s;
      float q2 = dot(q, q);
      if (m > 0.0 && m < t + r) {
        // Glowing parts light the air: a wide glow round a globe, a tight one round a tube.
        float g = M.x > ${NEON - 0.5} ? 0.0007 / max(q2, 0.0007) : M.x > 9.5 && M.x < 22.5 ? (M.x > 13.5 && M.x < 15.5 || M.x > 21.5 ? 0.0009 / max(q2, 0.0007) : 0.3 * A.w * A.w / max(q2, A.w * A.w)) : 0.0;
        // It dies out smoothly, so it has no edge.
        g = max(g - 0.02, 0.0); g *= g / (g + 0.05);
        if (g > 0.0 && m < best + r) { haze = max(haze, g * (M.x > ${NEON - 0.5} ? rmNeonHue(M.x - ${NEON}.0) * max(max(lit.r, lit.g), lit.b) : lit)); hazeAt = min(hazeAt, m - r); }
      }
      float b = sqrt(q2), k = clamp((r - b) / rmPx + 0.5, 0.0, 1.0);
      if (k <= 0.0) continue;
      float gap = sqrt(max(r * r - q2, 0.0)), tt = m - gap;
      if (tt <= 0.0 || tt >= best) continue;
      best = tt; paint = M.x; back = 0.0; cover = k * min(1.0, A.w * 2.0 / rmPx + 0.25);
      nn = normalize(q - d * gap);
      continue;
    }
    // An outline piece: the near crossing first, then the far one through a gap.
    vec3 v = vec3(o.x - B.x, o.y, o.z - B.y);
    float r0 = A.x, y0 = A.y, r1 = A.z, y1 = A.w;
    for (int side = 0; side < 2; side++) {
      float tt = -1.0, f = 0.0;
      if (abs(y1 - y0) < 1e-4) {
        if (side > 0) break;
        tt = (y0 - v.y) / d.y;
        float r = length(v.xz + d.xz * tt);
        if (r > max(r0, r1) || r < min(r0, r1)) break;
      } else {
        float sl = (r1 - r0) / (y1 - y0), rr = r0 + sl * (v.y - y0), a = dot(d.xz, d.xz) - sl * sl * d.y * d.y, h = dot(v.xz, d.xz) - rr * sl * d.y, K = h * h - a * (dot(v.xz, v.xz) - rr * rr);
        if (K <= 0.0) break;
        float w = sqrt(K) / abs(a);
        tt = -h / a + (side == 0 ? -w : w);
        f = (v.y + d.y * tt - y0) / (y1 - y0);
        if (f < 0.0 || f > 1.0) continue;
      }
      if (tt <= 0.0 || tt >= best) continue;
      vec3 h = v + d * tt;
      float an = mix(M.z, M.w, f), in0 = 0.0;
      vec3 n = vec3(h.x, 0.0, h.z) / max(length(h.xz), 1e-5) * cos(an) + vec3(0.0, sin(an), 0.0);
      if (dot(n, d) > 0.0) { n = -n; in0 = 1.0; }
      if (M.x > 39.5 && M.x < 41.5) {
        // Clear glass lets the ray go on.
        ge = max(ge, 1.0 - abs(dot(n, d)));
        if (tt < gx) { gx = tt; gk = M.x - 40.0; }
        continue;
      }
      if (M.x > 29.5 && rmLampGap(M.x, h, rmPx, f)) continue;
      best = tt; paint = M.x; back = in0; cover = 1.0; nn = n; part = f;
      break;
    }
  }
  vec3 bulb = rmLk1.xyz;
  // The haze round the light, then the glow of each lit part.
  float m = dot(bulb - o, d), fade = smoothstep(0.0, 0.2, min(min(m1.x, m1.y), m1.z) - max(max(m0.x, m0.y), m0.z));
  vec3 off = o + d * m - bulb;
  float near = max(1.0 / max(dot(off, off), 0.05) - 8.0, 0.0);
  if (m < t) c += lit * rmLk2.z * near * near / (near + 6.0);
  bool over = best >= t || hazeAt < best && (paint < 9.5 || paint > 29.5 && paint < 36.5);
  // The soft rim of a lit part shows the glow behind it.
  if (!over) c += haze * fade;
  if (best < t) {
    vec3 s = rmLampSkin(paint, o + d * best, nn, d, part, back, bulb, lit, seed);
    c = mix(c, s, cover);
  }
  // A glow lies over what does not glow itself.
  if (over) c += haze * fade * (best < t ? 0.35 : 1.0);
  if (gx < best) {
    // Smoked glass takes light away and warms it; both kinds show at their edge.
    float e = ge * ge * ge;
    c = c * mix(vec3(0.9 - 0.4 * e), vec3(0.62, 0.5, 0.4) * (1.0 - 0.55 * e), gk) + lit * (0.03 + 0.3 * e);
  }
  return cover > 0.5 ? best : t;
}`;
