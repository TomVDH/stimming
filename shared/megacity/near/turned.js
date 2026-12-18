// @ts-check
// Megacity near kit: turned shapes, as data.
// An outline spun round makes a lamp, a bottle, a bowl or a vase.
// Round sticks add what no lathe makes: a spout, a handle, legs, stems, fruit.
// One loop in the room shader draws them all, so a new shape costs no shader code.
// Material 50 + group asks for a shape; the room's number picks one of its four.

/** The most parts in one shape. */
export const MAX_PARTS = 22;
/** The shapes in a group. */
export const KINDS = 4;

// What a part is made of. `rmTurned` holds the colours.
const GLAZE = 1, RIBBED = 2, CLAY = 3, BRASS = 4, IRON = 5, SHADE = 6, BOTTLE = 7, LABEL = 8, FOIL = 9, GLASS = 10, CORE = 10.4, WINE = 11, GOLD = 12, WAX = 13, FLAME = 14, WOOD = 15,
  ORANGE = 16, LEMON = 17, APPLE = 18, GREEN = 19, STEM = 20, PETAL = 21, BUTTON = 22, PAMPAS = 23, LAVA = 24, STEEL = 25, PAPER = 26, FUR = 27, MOON = 28, SALT = 29, GLOBE = 30, SAND = 31, MEAT = 32, CHICKEN = 33;

/**
 * A part: an outline piece from [r0, y0] to [r1, y1] with a normal angle at each end, or a stick from a to b.
 * @typedef {{ paint: number, line?: number[], turn?: number[], a?: number[], b?: number[], r?: number }} Part
 */

/** An outline from the foot up, spun round. Corners under 50 degrees shade smooth. @param {number} paint @param {number[][]} pts @returns {Part[]} */
function spin(paint, pts) {
  const an = pts.slice(1).map((p, i) => Math.atan2(pts[i][0] - p[0], p[1] - pts[i][1]));
  const mid = (/** @type {number} */ i, /** @type {number} */ j) => an[j] === undefined || Math.abs(an[i] - an[j]) > 0.87 ? an[i] : (an[i] + an[j]) / 2;
  return an.map((_, i) => ({ paint, line: [...pts[i], ...pts[i + 1]], turn: [mid(i, i - 1), mid(i, i + 1)] }));
}
/** A round stick; a ball when both ends meet. @param {number} paint @param {number} r @param {number[]} a @param {number[]} [b] @returns {Part} */
const stick = (paint, r, a, b = a) => ({ paint, a, b, r });
/** Parts round the axis. @param {number} n @param {(c: number, s: number, i: number) => Part | Part[]} f @param {number} [from] */
const round = (n, f, from = 0.4) => Array.from({ length: n }, (_, i) => f(Math.cos(from + i * 6.2832 / n), Math.sin(from + i * 6.2832 / n), i)).flat();
/** A bunch: stems from the neck, a head on each. @param {number} n @param {number} neck @param {number} top @param {number} wide @param {number} paint @param {number} r @param {number} [long] */
const bunch = (n, neck, top, wide, paint, r, long = 0) => Array.from({ length: n }, (_, i) => {
  const k = Math.sqrt(i / n), a = i * 2.4, x = Math.cos(a) * wide * k, z = Math.sin(a) * wide * k, y = top - 0.3 * (top - neck) * k * k, u = 1 - long / (y - neck);
  return [stick(STEM, 0.0022, [x * 0.12, neck - 0.01, z * 0.12], [x * u, neck + (y - neck) * u, z * u]), stick(paint, r, [x * u, neck + (y - neck) * u, z * u], [x, y, z])];
}).flat();
/** Long leaves round a neck. @param {number} n @param {number} y @param {number} out @param {number} up @param {number} r */
const leaves = (n, y, out, up, r) => round(n, (c, s, i) => stick(STEM, r, [c * 0.01, y, s * 0.01], [c * out, y + up * (1 - 0.2 * (i % 2)), s * out]), 1.1);
/** Sticks end to end through some points. @param {number} paint @param {number} r @param {number[][]} pts */
const arc = (paint, r, pts) => pts.slice(1).map((p, i) => stick(paint, r, pts[i], p));
/** A small pot with its soil. @param {number} r @param {number} h */
const pot = (r, h) => [...spin(GLAZE, [[r * 0.72, 0], [r, h], [r * 1.06, h + 0.005]]), ...spin(IRON, [[r * 0.94, h - 0.008], [0, h - 0.006]])];
/** A sitting soft toy without its ears: body, head, snout, eyes, arms, legs. @param {number} b @param {number} hd Body and head radius. */
const plush = (b, hd) => [stick(FUR, b, [0, b + 0.012, 0]), stick(FUR, hd, [0, 2 * b + hd * 0.9, 0.004]), stick(PAPER, hd * 0.42, [0, 2 * b + hd * 0.72, hd * 0.82]),
  ...[-1, 1].flatMap(k => [stick(IRON, 0.006, [k * hd * 0.36, 2 * b + hd * 1.12, hd * 0.86]), stick(FUR, b * 0.3, [k * b * 0.92, b * 1.7, 0.01], [k * b * 1.1, b * 1.05, 0.04]), stick(FUR, b * 0.36, [k * b * 0.62, b * 0.4, b * 0.5], [k * b * 0.76, b * 0.38, b * 1.15])])];
/** Gravel is the caller's; this adds weed and two fish at height y, within r. @param {number} y @param {number} r */
const fish = (y, r) => [stick(ORANGE, 0.013, [-r * 0.5, y, 0.01], [-r * 0.1, y + 0.006, 0.02]), stick(ORANGE, 0.009, [-r * 0.62, y - 0.002, 0.008], [-r * 0.74, y + 0.008, 0.004]), stick(LEMON, 0.01, [r * 0.2, y - 0.03, -0.02], [r * 0.52, y - 0.026, -0.01]),
  stick(STEM, 0.008, [r * 0.5, y - 0.06, 0.02], [r * 0.58, y + 0.03, 0.01]), stick(STEM, 0.008, [-r * 0.2, y - 0.06, -0.03], [-r * 0.3, y + 0.01, -0.03])];
/** A fan leaf at height y that points the way an: five leaflets, the middle one longest. @param {number} y @param {number} an @param {number} L */
const fan = (y, an, L) => [-2, -1, 0, 1, 2].map(i => {
  // The fan tilts up, so it shows its face from the side.
  const a = i * 0.64, l = L * (1 - 0.17 * Math.abs(i)), ox = Math.cos(an), oz = Math.sin(an), out = Math.cos(a) * l, side = Math.sin(a) * l;
  return stick(STEM, 0.0115, [ox * 0.02, y, oz * 0.02], [ox * (0.02 + out) - oz * side * 0.6, y - 0.012 + side * 0.75, oz * (0.02 + out) + ox * side * 0.6]);
});
/** Four splayed chair legs. @param {number} p */
const legs = p => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => stick(p, 0.013, [a * 0.15, 0.013, b * 0.15], [a * 0.12, 0.44, b * 0.12]));
/** A round chair seat. @param {number} p */
const seat = p => spin(p, [[0.2, 0.43], [0.205, 0.455], [0, 0.465]]);
/** A round table top at 0.76 m. @param {number} p */
const top = p => spin(p, [[0.14, 0.72], [0.58, 0.725], [0.6, 0.745], [0, 0.76]]);
/** A swivel chair on five castors. @param {number} p Its cloth. @param {boolean} arms @param {number} pads How many back pads. */
const swivel = (p, arms, pads) => [...round(5, (c, s) => [stick(IRON, 0.014, [0, 0.07, 0], [c * 0.26, 0.045, s * 0.26]), stick(IRON, 0.022, [c * 0.26, 0.024, s * 0.26])]), stick(STEEL, 0.018, [0, 0.07, 0], [0, 0.42, 0]),
  ...spin(p, [[0.2, 0.42], [0.23, 0.47], [0, 0.5]]), stick(IRON, 0.014, [0, 0.44, -0.2], [0, 0.7, -0.24]),
  ...Array.from({ length: pads }, (_, i) => stick(p, 0.065, [-0.13, 0.68 + i * 0.14, -0.2], [0.13, 0.68 + i * 0.14, -0.2])),
  ...(arms ? [-1, 1].flatMap(k => [stick(IRON, 0.012, [k * 0.22, 0.47, -0.05], [k * 0.22, 0.62, -0.05]), stick(IRON, 0.018, [k * 0.22, 0.63, -0.1], [k * 0.22, 0.63, 0.08])]) : [])];
/** A döner spit on its tray, with three glowing bars behind. @param {number} p The meat. @param {number} k Its width. @param {number} top Its height. */
const doner = (p, k, top) => [...spin(STEEL, [[0.42, 0], [0.44, 0.04], [0.44, 0.1], [0.4, 0.12], [0, 0.12]]), stick(STEEL, 0.015, [0, 0.12, 0], [0, 1.84, 0]),
  ...spin(p, [[0.1 * k, 0.3], [0.2 * k, 0.42], [0.32 * k, top - 0.2], [0.26 * k, top - 0.04], [0.06, top]]), stick(ORANGE, 0.07, [0, top + 0.07, 0]), stick(PAPER, 0.055, [0, top + 0.17, 0]),
  ...[-0.12, 0, 0.12].map(x => stick(FLAME, 0.03, [x, 0.35, -0.4], [x, 1.5, -0.4])), ...[-0.2, 0.2].map(x => stick(IRON, 0.02, [x, 0.12, -0.4], [x, 1.6, -0.4])),
  stick(p, 0.04, [0.25, 0.15, 0.2]), stick(p, 0.035, [0.3, 0.14, 0.1]), stick(p, 0.03, [0.2, 0.14, 0.28])];
/** A taper candle with its wick and flame, from y up to the top. @param {number} r @param {number} y @param {number} top */
const candle = (r, y, top) => [...spin(WAX, [[r, y], [r * 0.9, top - 0.036], [0, top - 0.038]]), stick(FLAME, 0.0052, [0, top - 0.024, 0], [0, top - 0.012, 0])];

/**
 * The groups: the box each shape is drawn in (half width, height) in metres, and its four shapes.
 * @type {{ name: string, R: number, H: number, kinds: Part[][] }[]}
 */
export const TURNED = [
  // 50: table lamp.
  { name: 'table lamp', R: 0.13, H: 0.43, kinds: [
    // A glazed gourd under a drum.
    [...spin(GLAZE, [[0.045, 0], [0.05, 0.012], [0.075, 0.05], [0.083, 0.09], [0.074, 0.13], [0.045, 0.17], [0.026, 0.2], [0.022, 0.225]]), ...spin(BRASS, [[0.01, 0.225], [0.01, 0.27]]), ...spin(SHADE, [[0.125, 0.24], [0.11, 0.42]])],
    // A ribbed urn under a wide cone.
    [...spin(CLAY, [[0.05, 0], [0.05, 0.015], [0.028, 0.03]]), ...spin(RIBBED, [[0.028, 0.03], [0.06, 0.07], [0.076, 0.12], [0.07, 0.165], [0.036, 0.2]]), ...spin(BRASS, [[0.012, 0.2], [0.012, 0.26]]), ...spin(SHADE, [[0.13, 0.235], [0.1, 0.32], [0.065, 0.42]])],
    // A turned brass stick under a pleated cone.
    [...spin(BRASS, [[0.065, 0], [0.065, 0.01], [0.03, 0.024], [0.012, 0.04], [0.012, 0.08], [0.024, 0.1], [0.012, 0.12], [0.009, 0.2], [0.02, 0.22], [0.009, 0.24], [0.009, 0.28]]), ...spin(SHADE, [[0.12, 0.25], [0.06, 0.42]])],
    // Three stacked stones under a low drum.
    [...spin(CLAY, [[0.04, 0], [0.072, 0.025], [0.078, 0.045], [0.06, 0.075], [0.03, 0.086]]), ...spin(GLAZE, [[0.03, 0.086], [0.056, 0.104], [0.058, 0.125], [0.044, 0.148], [0.022, 0.156]]), ...spin(CLAY, [[0.022, 0.156], [0.04, 0.172], [0.038, 0.194], [0.014, 0.208]]), ...spin(BRASS, [[0.008, 0.208], [0.008, 0.27]]), ...spin(SHADE, [[0.12, 0.245], [0.12, 0.39]])],
  ] },
  // 51: bottle. Its glass is group 52, and both take the same pick.
  { name: 'bottle', R: 0.046, H: 0.32, kinds: [
    [...spin(BOTTLE, [[0.037, 0], [0.038, 0.07]]), ...spin(LABEL, [[0.0385, 0.07], [0.0385, 0.16]]), ...spin(BOTTLE, [[0.038, 0.16], [0.038, 0.195], [0.032, 0.215], [0.016, 0.235], [0.014, 0.25]]), ...spin(FOIL, [[0.0148, 0.25], [0.0145, 0.3], [0, 0.3]])],
    [...spin(BOTTLE, [[0.041, 0], [0.042, 0.06]]), ...spin(LABEL, [[0.0425, 0.06], [0.0425, 0.135]]), ...spin(BOTTLE, [[0.042, 0.135], [0.041, 0.155], [0.032, 0.195], [0.019, 0.23], [0.015, 0.25]]), ...spin(FOIL, [[0.0155, 0.25], [0.015, 0.3], [0, 0.3]])],
    [...spin(BOTTLE, [[0.044, 0], [0.045, 0.07]]), ...spin(LABEL, [[0.0453, 0.07], [0.0453, 0.13]]), ...spin(BOTTLE, [[0.045, 0.13], [0.043, 0.16], [0.03, 0.2]]), ...spin(FOIL, [[0.031, 0.2], [0.018, 0.245], [0.018, 0.27], [0.021, 0.28], [0.019, 0.315], [0, 0.32]])],
    // A decanter with a glass stopper.
    [...spin(GOLD, [[0.036, 0.006], [0.04, 0.02], [0.039, 0.095], [0, 0.095]]), ...spin(GLASS, [[0.042, 0], [0.044, 0.02], [0.043, 0.13], [0.018, 0.16], [0.016, 0.19], [0.023, 0.196]]), stick(GLASS, 0.02, [0, 0.215, 0])],
  ] },
  { name: 'drinking glass', R: 0.046, H: 0.22, kinds: [
    [...spin(CORE, [[0.034, 0], [0.03, 0.003], [0.004, 0.008], [0.0035, 0.09]]), ...spin(GLASS, [[0.0035, 0.09], [0.02, 0.1], [0.038, 0.125], [0.04, 0.15], [0.034, 0.2]]), ...spin(WINE, [[0.002, 0.096], [0.02, 0.102], [0.036, 0.126], [0.037, 0.134], [0, 0.134]])],
    [...spin(CORE, [[0.036, 0], [0.03, 0.003], [0.004, 0.008], [0.0035, 0.08]]), ...spin(GLASS, [[0.0035, 0.08], [0.026, 0.09], [0.045, 0.118], [0.046, 0.14], [0.034, 0.185]]), ...spin(WINE, [[0.002, 0.087], [0.026, 0.093], [0.042, 0.117], [0, 0.117]])],
    [...spin(CORE, [[0.03, 0], [0.026, 0.003], [0.004, 0.008], [0.0035, 0.07]]), ...spin(GLASS, [[0.0035, 0.07], [0.016, 0.09], [0.024, 0.13], [0.022, 0.22]]), ...spin(GOLD, [[0.002, 0.076], [0.014, 0.092], [0.022, 0.13], [0.0215, 0.18], [0, 0.18]])],
    [...spin(GLASS, [[0.036, 0], [0.038, 0.006], [0.042, 0.085]]), ...spin(GOLD, [[0.033, 0.01], [0.036, 0.036], [0, 0.036]])],
  ] },
  // 53: candle. The box's height stretches it, so one kind gives three sizes.
  { name: 'candle', R: 0.045, H: 0.26, kinds: [
    // A trumpet stick; a turned stick; a pillar on a dish; a jar.
    [...spin(BRASS, [[0.04, 0], [0.038, 0.006], [0.012, 0.014], [0.005, 0.03], [0.0045, 0.1], [0.014, 0.135], [0.016, 0.14], [0, 0.139]]), ...candle(0.0105, 0.135, 0.26)],
    [...spin(IRON, [[0.036, 0], [0.036, 0.012], [0.014, 0.022], [0.009, 0.034], [0.017, 0.05], [0.009, 0.066], [0.007, 0.1], [0.018, 0.112], [0.018, 0.118], [0, 0.117]]), ...candle(0.0105, 0.112, 0.26)],
    [...spin(BRASS, [[0.03, 0], [0.045, 0.012], [0, 0.01]]), ...candle(0.034, 0.01, 0.26)],
    [...spin(GLASS, [[0.04, 0], [0.042, 0.01], [0.042, 0.23]]), ...spin(WAX, [[0.037, 0.006], [0.037, 0.15], [0, 0.15]]), stick(FLAME, 0.006, [0, 0.168, 0], [0, 0.184, 0])],
  ] },
  // 54: fruit bowl.
  { name: 'fruit bowl', R: 0.17, H: 0.17, kinds: [
    [...spin(GLAZE, [[0.06, 0], [0.06, 0.012], [0.12, 0.04], [0.158, 0.085], [0.162, 0.092]]), ...round(5, (c, s, i) => stick(i % 2 ? ORANGE : APPLE, 0.04, [c * 0.085, 0.085, s * 0.085])), stick(ORANGE, 0.041, [0.005, 0.122, 0.01]), stick(LEMON, 0.026, [-0.04, 0.14, -0.04], [-0.015, 0.142, -0.05])],
    [...spin(WOOD, [[0.07, 0], [0.12, 0.018], [0.16, 0.06], [0.166, 0.075]]), ...round(6, (c, s, i) => stick(LEMON, 0.028, [c * 0.09, 0.07, s * 0.09], [c * 0.09 - s * 0.018, 0.074, s * 0.09 + c * 0.018]), 0.2), stick(LEMON, 0.028, [0, 0.1, 0.02], [0.016, 0.104, 0]), stick(GREEN, 0.027, [-0.03, 0.105, -0.025])],
    // A footed bowl of apples.
    [...spin(CLAY, [[0.06, 0], [0.05, 0.01], [0.022, 0.028], [0.03, 0.045], [0.11, 0.062], [0.15, 0.1]]), ...round(5, (c, s, i) => stick(i % 3 ? APPLE : GREEN, 0.037, [c * 0.078, 0.102, s * 0.078])), stick(GREEN, 0.037, [0, 0.132, 0])],
    // Bananas over oranges.
    [...spin(RIBBED, [[0.055, 0], [0.1, 0.02], [0.145, 0.07], [0.15, 0.08]]), ...round(4, (c, s) => stick(ORANGE, 0.04, [c * 0.075, 0.075, s * 0.075])), ...[-1, 0, 1].flatMap(k => [stick(LEMON, 0.0165, [-0.1, 0.118 - Math.abs(k) * 0.006, k * 0.03], [-0.035, 0.145 - Math.abs(k) * 0.006, k * 0.034]), stick(LEMON, 0.0165, [-0.035, 0.145 - Math.abs(k) * 0.006, k * 0.034], [0.045, 0.142 - Math.abs(k) * 0.006, k * 0.03]), stick(LEMON, 0.0145, [0.045, 0.142 - Math.abs(k) * 0.006, k * 0.03], [0.098, 0.112, k * 0.016])])],
  ] },
  // 55: teapot. Its cup is group 56, and both take the same pick.
  { name: 'teapot', R: 0.13, H: 0.2, kinds: [
    [...spin(GLAZE, [[0.04, 0], [0.066, 0.02], [0.078, 0.055], [0.068, 0.095], [0.04, 0.116], [0.036, 0.122], [0.02, 0.134], [0, 0.137]]), stick(GLAZE, 0.0095, [0, 0.145, 0]), stick(GLAZE, 0.013, [0.066, 0.045, 0], [0.098, 0.08, 0]), stick(GLAZE, 0.0085, [0.098, 0.08, 0], [0.118, 0.112, 0]), stick(GLAZE, 0.0065, [-0.058, 0.1, 0], [-0.105, 0.098, 0]), stick(GLAZE, 0.0065, [-0.105, 0.098, 0], [-0.118, 0.066, 0]), stick(GLAZE, 0.0065, [-0.118, 0.066, 0], [-0.07, 0.034, 0])],
    // A tall enamel pot.
    [...spin(GLAZE, [[0.062, 0], [0.064, 0.01], [0.046, 0.13], [0.046, 0.136], [0.026, 0.152], [0, 0.156]]), stick(WOOD, 0.011, [0, 0.168, 0]), stick(GLAZE, 0.011, [0.054, 0.06, 0], [0.084, 0.1, 0]), stick(GLAZE, 0.007, [0.084, 0.1, 0], [0.108, 0.138, 0]), stick(WOOD, 0.007, [-0.048, 0.12, 0], [-0.1, 0.118, 0]), stick(WOOD, 0.007, [-0.1, 0.118, 0], [-0.104, 0.05, 0]), stick(WOOD, 0.007, [-0.104, 0.05, 0], [-0.06, 0.03, 0])],
    // Cast iron, with a bail handle over the top.
    [...spin(IRON, [[0.05, 0], [0.078, 0.022], [0.09, 0.052], [0.078, 0.08], [0.044, 0.094], [0.02, 0.102], [0, 0.104]]), stick(IRON, 0.01, [0, 0.112, 0]), stick(IRON, 0.012, [0.08, 0.05, 0], [0.115, 0.088, 0]), ...[[-0.068, 0.085, -0.052, 0.15], [-0.052, 0.15, 0, 0.182], [0, 0.182, 0.052, 0.15], [0.052, 0.15, 0.068, 0.085]].map(([x, y, u, v]) => stick(IRON, 0.005, [x, y, 0], [u, v, 0]))],
    // Raw clay, with a straight side handle.
    [...spin(CLAY, [[0.05, 0], [0.07, 0.014], [0.074, 0.05], [0.06, 0.082], [0.04, 0.088]]), ...spin(GLAZE, [[0.042, 0.088], [0.03, 0.1], [0, 0.104]]), stick(GLAZE, 0.009, [0, 0.112, 0]), stick(CLAY, 0.012, [0.066, 0.05, 0], [0.106, 0.086, 0]), stick(CLAY, 0.011, [-0.014, 0.058, 0.06], [-0.028, 0.084, 0.113])],
  ] },
  { name: 'cup', R: 0.055, H: 0.09, kinds: [
    [...spin(GLAZE, [[0.018, 0.003], [0.036, 0.005], [0.054, 0.011]]), ...spin(GLAZE, [[0.022, 0.006], [0.034, 0.026], [0.039, 0.062]]), ...spin(GOLD, [[0.036, 0.052], [0, 0.052]]), stick(GLAZE, 0.004, [0.036, 0.05, 0], [0.05, 0.044, 0]), stick(GLAZE, 0.004, [0.05, 0.044, 0], [0.034, 0.024, 0])],
    [...spin(GLAZE, [[0.036, 0], [0.038, 0.006], [0.038, 0.085]]), ...spin(GOLD, [[0.037, 0.072], [0, 0.072]]), stick(GLAZE, 0.005, [0.036, 0.068, 0], [0.05, 0.06, 0]), stick(GLAZE, 0.005, [0.05, 0.06, 0], [0.036, 0.024, 0])],
    [...spin(IRON, [[0.022, 0], [0.024, 0.006], [0.038, 0.026], [0.04, 0.05]]), ...spin(GOLD, [[0.037, 0.04], [0, 0.04]])],
    [...spin(CLAY, [[0.028, 0], [0.035, 0.01]]), ...spin(GLAZE, [[0.035, 0.01], [0.037, 0.072]]), ...spin(GOLD, [[0.036, 0.06], [0, 0.06]])],
  ] },
  // 57: vase of flowers: peonies, tulips, yellow buttons, dried grass.
  { name: 'flowers', R: 0.17, H: 0.46, kinds: [
    [...spin(GLAZE, [[0.035, 0], [0.056, 0.035], [0.062, 0.075], [0.05, 0.12], [0.03, 0.15], [0.034, 0.165]]), ...bunch(7, 0.16, 0.4, 0.12, PETAL, 0.046), ...leaves(3, 0.155, 0.12, 0.1, 0.016)],
    [...spin(GLASS, [[0.04, 0], [0.042, 0.006], [0.042, 0.19]]), ...spin(GLASS, [[0.039, 0.1], [0, 0.1]]), ...bunch(7, 0.1, 0.41, 0.12, PETAL, 0.021, 0.03), ...leaves(4, 0.11, 0.1, 0.2, 0.011)],
    [...spin(RIBBED, [[0.04, 0], [0.046, 0.05], [0.036, 0.12], [0.018, 0.16], [0.02, 0.175]]), ...bunch(8, 0.17, 0.43, 0.1, BUTTON, 0.017)],
    [...spin(CLAY, [[0.04, 0], [0.066, 0.03], [0.07, 0.06], [0.05, 0.1], [0.022, 0.125], [0.024, 0.14]]), ...bunch(7, 0.13, 0.435, 0.12, PAMPAS, 0.021, 0.15)],
  ] },
  // 58: stool.
  { name: 'stool', R: 0.19, H: 0.46, kinds: [
    // Three splayed legs; a steel stool with a ring; a ceramic drum; a turned block.
    [...spin(WOOD, [[0.15, 0.415], [0.165, 0.425], [0.165, 0.452], [0.155, 0.46], [0, 0.457]]), ...round(3, (c, s) => stick(WOOD, 0.014, [c * 0.17, 0.014, s * 0.17], [c * 0.1, 0.43, s * 0.1]))],
    [...spin(STEEL, [[0.16, 0.43], [0.16, 0.455], [0.15, 0.46], [0, 0.46]]), ...round(4, (c, s) => [stick(IRON, 0.009, [c * 0.17, 0.009, s * 0.17], [c * 0.13, 0.44, s * 0.13]), stick(IRON, 0.006, [c * 0.157, 0.15, s * 0.157], [-s * 0.157, 0.15, c * 0.157])])],
    [...spin(GLAZE, [[0.12, 0], [0.13, 0.02], [0.165, 0.12], [0.178, 0.23], [0.165, 0.34], [0.13, 0.44], [0.12, 0.46], [0, 0.46]])],
    [...spin(WOOD, [[0.15, 0], [0.15, 0.06], [0.09, 0.15], [0.07, 0.23], [0.09, 0.31], [0.15, 0.4], [0.15, 0.46], [0, 0.46]])],
  ] },
  // 59: floor lamp.
  { name: 'floor lamp', R: 0.25, H: 1.7, kinds: [
    [...spin(BRASS, [[0.14, 0], [0.14, 0.015], [0.012, 0.03], [0.011, 1.48]]), ...spin(SHADE, [[0.2, 1.4], [0.18, 1.68]])],
    // A wooden tripod.
    [...round(3, (c, s) => stick(WOOD, 0.013, [c * 0.235, 0.013, s * 0.235], [c * 0.02, 1.32, s * 0.02])), ...spin(BRASS, [[0.03, 1.3], [0.03, 1.34], [0.008, 1.35], [0.008, 1.45]]), ...spin(SHADE, [[0.22, 1.38], [0.18, 1.66]])],
    // A turned post under an old-style shade.
    [...spin(WOOD, [[0.15, 0], [0.15, 0.02], [0.06, 0.05], [0.025, 0.08], [0.025, 0.3], [0.04, 0.36], [0.022, 0.42], [0.018, 0.9], [0.034, 0.95], [0.016, 1.0], [0.013, 1.4]]), ...spin(SHADE, [[0.23, 1.34], [0.16, 1.46], [0.1, 1.64]])],
    // A paper column on a black foot.
    [...spin(IRON, [[0.12, 0], [0.12, 0.02], [0, 0.02]]), ...round(3, (c, s) => stick(IRON, 0.006, [c * 0.1, 0.02, s * 0.1], [c * 0.1, 0.22, s * 0.1])), ...spin(SHADE, [[0.12, 0.2], [0.12, 1.3], [0, 1.3]])],
  ] },
  // 60: side table. 61: the lava lamp on it.
  { name: 'side table', R: 0.22, H: 0.5, kinds: [
    [...spin(WOOD, [[0.14, 0], [0.13, 0.02], [0.04, 0.05], [0.022, 0.1], [0.032, 0.2], [0.02, 0.3], [0.03, 0.44], [0.08, 0.47]]), ...spin(WOOD, [[0.2, 0.47], [0.22, 0.482], [0.215, 0.5], [0, 0.5]])],
    [...spin(STEEL, [[0.2, 0.46], [0.2, 0.5], [0.196, 0.49], [0, 0.49]]), ...round(3, (c, s) => stick(IRON, 0.007, [c * 0.17, 0.007, s * 0.17], [c * 0.17, 0.47, s * 0.17]))],
    [...spin(CLAY, [[0.13, 0], [0.13, 0.04], [0.06, 0.2], [0.06, 0.28], [0.2, 0.47], [0.2, 0.5], [0, 0.5]])],
    [...spin(WOOD, [[0.21, 0.47], [0.22, 0.478], [0.22, 0.5], [0, 0.5]]), ...round(4, (c, s) => stick(WOOD, 0.012, [c * 0.18, 0.012, s * 0.18], [c * 0.13, 0.475, s * 0.13]))],
  ] },
  { name: 'lava lamp', R: 0.07, H: 0.46, kinds: [
    [...spin(STEEL, [[0.064, 0], [0.034, 0.1], [0.046, 0.14]]), ...spin(LAVA, [[0.046, 0.14], [0.053, 0.19], [0.026, 0.4]]), ...spin(STEEL, [[0.027, 0.4], [0.02, 0.45], [0, 0.45]])],
    [...spin(BRASS, [[0.066, 0], [0.066, 0.02], [0.048, 0.12]]), ...spin(LAVA, [[0.048, 0.12], [0.05, 0.16], [0.024, 0.41]]), ...spin(BRASS, [[0.025, 0.41], [0, 0.46]])],
    [...spin(IRON, [[0.05, 0], [0.05, 0.07]]), ...spin(LAVA, [[0.045, 0.07], [0.045, 0.39]]), ...spin(IRON, [[0.05, 0.39], [0.05, 0.43], [0, 0.43]])],
    [...spin(GLAZE, [[0.05, 0], [0.04, 0.05], [0.036, 0.08]]), ...spin(LAVA, [[0.036, 0.08], [0.058, 0.14], [0.064, 0.2], [0.05, 0.28], [0.024, 0.34]]), ...spin(GLAZE, [[0.025, 0.34], [0.022, 0.38], [0, 0.385]])],
  ] },
  // 62: floor vase: pampas grass, buttons on long stems, peonies, and a plain tall jar.
  { name: 'floor vase', R: 0.28, H: 1.4, kinds: [
    [...spin(CLAY, [[0.09, 0], [0.14, 0.09], [0.155, 0.2], [0.13, 0.33], [0.07, 0.43], [0.055, 0.48], [0.065, 0.5]]), ...bunch(7, 0.48, 1.355, 0.24, PAMPAS, 0.039, 0.46)],
    [...spin(GLAZE, [[0.08, 0], [0.11, 0.1], [0.12, 0.25], [0.1, 0.42], [0.05, 0.55], [0.055, 0.6]]), ...bunch(7, 0.58, 1.3, 0.24, BUTTON, 0.032)],
    [...spin(RIBBED, [[0.1, 0], [0.13, 0.15], [0.135, 0.35], [0.1, 0.5], [0.08, 0.56], [0.09, 0.6]]), ...bunch(7, 0.58, 1.1, 0.19, PETAL, 0.072), ...leaves(3, 0.58, 0.22, 0.2, 0.03)],
    [...spin(CLAY, [[0.1, 0], [0.16, 0.12], [0.2, 0.3]]), ...spin(GLAZE, [[0.2, 0.3], [0.205, 0.42], [0.18, 0.56], [0.12, 0.66], [0.1, 0.7], [0.115, 0.73]])],
  ] },
  // 63 to 66: kitchen pieces. They face out from their wall: +z here.
  { name: 'tap', R: 0.14, H: 0.37, kinds: [
    // A swan neck; a low brass bridge; a square black one; a tall spring tap.
    [...spin(STEEL, [[0.026, 0], [0.026, 0.03], [0.012, 0.04]]), ...arc(STEEL, 0.009, [[0, 0.04, 0], [0, 0.26, 0], [0, 0.325, 0.035], [0, 0.34, 0.08], [0, 0.315, 0.118], [0, 0.26, 0.125]]), stick(STEEL, 0.006, [0.02, 0.055, 0], [0.07, 0.085, 0])],
    [...[-1, 1].flatMap(k => [stick(BRASS, 0.013, [k * 0.08, 0.013, 0], [k * 0.08, 0.06, 0]), stick(BRASS, 0.005, [k * 0.08 - 0.03, 0.075, 0], [k * 0.08 + 0.03, 0.075, 0])]), stick(BRASS, 0.008, [-0.08, 0.045, 0], [0.08, 0.045, 0]), ...arc(BRASS, 0.009, [[0, 0.045, 0], [0, 0.17, 0], [0, 0.2, 0.04], [0, 0.19, 0.1], [0, 0.15, 0.115]])],
    [...spin(IRON, [[0.022, 0], [0.022, 0.02], [0, 0.02]]), ...arc(IRON, 0.011, [[0, 0.02, 0], [0, 0.3, 0], [0, 0.3, 0.125], [0, 0.265, 0.125]]), stick(IRON, 0.007, [0.014, 0.1, 0], [0.06, 0.1, 0])],
    [...spin(STEEL, [[0.026, 0], [0.026, 0.035], [0.011, 0.045]]), ...arc(STEEL, 0.008, [[0, 0.045, 0], [0, 0.22, 0]]), ...arc(STEEL, 0.013, [[0, 0.22, 0], [0, 0.33, 0.02], [0, 0.35, 0.07], [0, 0.31, 0.115], [0, 0.2, 0.12]]), stick(IRON, 0.016, [0, 0.2, 0.12], [0, 0.16, 0.12]), stick(STEEL, 0.006, [0.02, 0.06, 0], [0.07, 0.085, 0])],
  ] },
  { name: 'pan', R: 0.2, H: 0.22, kinds: [
    // A kettle; a saucepan; a cast iron pot; a moka pot.
    [...spin(STEEL, [[0.07, 0], [0.086, 0.02], [0.08, 0.09], [0.05, 0.12], [0.02, 0.13], [0, 0.131]]), stick(IRON, 0.012, [0, 0.142, 0]), ...arc(IRON, 0.006, [[-0.06, 0.11, 0], [-0.04, 0.19, 0], [0.04, 0.19, 0], [0.06, 0.11, 0]]), stick(STEEL, 0.012, [0, 0.06, 0.07], [0, 0.105, 0.115])],
    [...spin(STEEL, [[0.072, 0], [0.086, 0.006], [0.086, 0.095]]), ...spin(IRON, [[0.083, 0.012], [0, 0.012]]), stick(IRON, 0.008, [0.06, 0.085, 0.06], [0.132, 0.1, 0.132])],
    [...spin(GLAZE, [[0.09, 0], [0.105, 0.01], [0.105, 0.09], [0.11, 0.095], [0.1, 0.105], [0.04, 0.125], [0, 0.127]]), stick(BRASS, 0.012, [0, 0.139, 0]), ...[-1, 1].map(k => stick(GLAZE, 0.009, [k * 0.108, 0.078, -0.03], [k * 0.108, 0.078, 0.03]))],
    [...spin(STEEL, [[0.045, 0], [0.035, 0.07], [0.03, 0.075], [0.04, 0.08], [0.05, 0.15], [0.02, 0.165], [0, 0.166]]), stick(IRON, 0.009, [0, 0.174, 0]), ...arc(IRON, 0.006, [[0.045, 0.14, 0], [0.085, 0.13, 0], [0.08, 0.08, 0]]), stick(STEEL, 0.007, [-0.045, 0.14, 0], [-0.06, 0.15, 0])],
  ] },
  { name: 'worktop jar', R: 0.11, H: 0.36, kinds: [
    // A crock of spoons; a paper roll; salt and pepper mills; a coffee press.
    [...spin(GLAZE, [[0.05, 0], [0.056, 0.01], [0.056, 0.15]]), ...round(4, (c, s, i) => [stick(i === 2 ? STEEL : WOOD, 0.005, [c * 0.01, 0.05, s * 0.01], [c * 0.055, 0.3, s * 0.055]), stick(i === 2 ? STEEL : WOOD, i === 2 ? 0.022 : 0.016, [c * 0.055, 0.3, s * 0.055], [c * 0.062, 0.335, s * 0.062])])],
    [...spin(WOOD, [[0.07, 0], [0.07, 0.014], [0, 0.014]]), ...spin(PAPER, [[0.056, 0.014], [0.056, 0.26], [0.014, 0.26]]), stick(STEEL, 0.006, [0, 0.26, 0], [0, 0.3, 0])],
    [stick(WOOD, 0.027, [-0.045, 0.027, 0], [-0.045, 0.2, 0]), stick(STEEL, 0.014, [-0.045, 0.24, 0]), stick(IRON, 0.025, [0.045, 0.025, 0.02], [0.045, 0.12, 0.02]), stick(STEEL, 0.013, [0.045, 0.155, 0.02])],
    [...spin(STEEL, [[0.05, 0], [0.05, 0.02], [0, 0.02]]), ...spin(BOTTLE, [[0.04, 0.02], [0.04, 0.12], [0, 0.12]]), ...spin(GLASS, [[0.046, 0.02], [0.046, 0.2]]), ...spin(STEEL, [[0.049, 0.2], [0.049, 0.215], [0, 0.215]]), stick(IRON, 0.011, [0, 0.245, 0]), stick(STEEL, 0.003, [0, 0.215, 0], [0, 0.24, 0]), ...arc(IRON, 0.006, [[0.046, 0.18, 0], [0.09, 0.17, 0], [0.09, 0.06, 0], [0.046, 0.05, 0]])],
  ] },
  { name: 'crockery', R: 0.12, H: 0.22, kinds: [
    // Bowls; plates under a mug; two jars; a jug.
    [...spin(GLAZE, [[0.03, 0], [0.06, 0.02], [0.086, 0.06]]), ...spin(GLAZE, [[0.06, 0.045], [0.087, 0.085]]), ...spin(GLAZE, [[0.06, 0.07], [0.088, 0.11]])],
    [...spin(GLAZE, [[0.1, 0], [0.106, 0.008], [0.106, 0.05], [0.06, 0.05], [0, 0.046]]), ...spin(CLAY, [[0.03, 0.05], [0.034, 0.055], [0.034, 0.13]]), stick(CLAY, 0.005, [0.034, 0.115, 0], [0.052, 0.105, 0]), stick(CLAY, 0.005, [0.052, 0.105, 0], [0.034, 0.075, 0])],
    [stick(CLAY, 0.04, [-0.055, 0.04, 0], [-0.055, 0.13, 0]), stick(WOOD, 0.03, [-0.055, 0.175, 0]), stick(GLAZE, 0.036, [0.055, 0.036, 0.02], [0.055, 0.09, 0.02]), stick(WOOD, 0.026, [0.055, 0.128, 0.02])],
    [...spin(GLAZE, [[0.04, 0], [0.06, 0.03], [0.066, 0.1], [0.045, 0.16], [0.052, 0.2]]), ...arc(GLAZE, 0.007, [[0.05, 0.17, 0], [0.095, 0.16, 0], [0.095, 0.08, 0], [0.062, 0.06, 0]])],
  ] },
  // 67: bar stool: three wooden legs, four steel legs, a chrome pedestal, a saddle seat.
  { name: 'bar stool', R: 0.2, H: 0.68, kinds: [
    [...spin(WOOD, [[0.14, 0.64], [0.155, 0.65], [0.155, 0.672], [0.14, 0.68], [0, 0.677]]), ...round(3, (c, s) => [stick(WOOD, 0.013, [c * 0.18, 0.013, s * 0.18], [c * 0.09, 0.65, s * 0.09]), stick(WOOD, 0.008, [c * 0.153, 0.2, s * 0.153], [c * -0.0765 - s * 0.1325, 0.2, s * -0.0765 + c * 0.1325])])],
    [...spin(IRON, [[0.15, 0.65], [0.15, 0.675], [0.14, 0.68], [0, 0.68]]), ...round(4, (c, s) => [stick(STEEL, 0.009, [c * 0.185, 0.009, s * 0.185], [c * 0.12, 0.66, s * 0.12]), stick(STEEL, 0.006, [c * 0.165, 0.2, s * 0.165], [-s * 0.165, 0.2, c * 0.165])])],
    [...spin(STEEL, [[0.18, 0], [0.18, 0.012], [0.03, 0.03], [0.02, 0.05], [0.02, 0.6]]), ...spin(STEEL, [[0.13, 0.22], [0.13, 0.232], [0.02, 0.232]]), ...spin(IRON, [[0.12, 0.6], [0.16, 0.615], [0.165, 0.655], [0.15, 0.68], [0, 0.68]])],
    [...spin(WOOD, [[0.12, 0.62], [0.17, 0.64], [0.175, 0.668], [0.16, 0.68], [0, 0.672]]), ...round(4, (c, s) => [stick(IRON, 0.011, [c * 0.185, 0.011, s * 0.185], [c * 0.13, 0.64, s * 0.13]), stick(IRON, 0.006, [c * 0.168, 0.22, s * 0.168], [-s * 0.168, 0.22, c * 0.168])], 0.785)],
  ] },
  // 68 to 73: small things for the window.
  // Succulents: a column cactus, a barrel cactus, an aloe, a rosette. Each pot in a row takes its own kind.
  { name: 'succulent', R: 0.07, H: 0.3, kinds: [
    [...pot(0.052, 0.08), stick(GREEN, 0.026, [0, 0.1, 0], [0, 0.25, 0]), ...arc(GREEN, 0.014, [[0.02, 0.15, 0], [0.05, 0.16, 0], [0.05, 0.21, 0]])],
    [...pot(0.056, 0.07), stick(GREEN, 0.05, [0, 0.115, 0]), stick(PETAL, 0.014, [0.01, 0.168, 0.01])],
    [...pot(0.05, 0.075), ...round(7, (c, s, i) => stick(STEM, 0.014, [c * 0.008, 0.07, s * 0.008], [c * 0.05 * (i % 2 ? 1 : 0.5), 0.2 + 0.07 * (i % 2 ? 0 : 1), s * 0.05 * (i % 2 ? 1 : 0.5)]))],
    [...pot(0.056, 0.06), ...round(6, (c, s) => stick(GREEN, 0.024, [c * 0.036, 0.085, s * 0.036])), stick(GREEN, 0.022, [0, 0.105, 0])],
  ] },
  // An orchid, a pot of herbs, a bonsai, a bulb in a glass.
  { name: 'sill plant', R: 0.12, H: 0.4, kinds: [
    [...pot(0.05, 0.09), ...round(3, (c, s) => stick(STEM, 0.018, [c * 0.01, 0.085, s * 0.01], [c * 0.095, 0.115, s * 0.095])), ...arc(STEM, 0.003, [[0, 0.09, 0], [0.01, 0.26, 0], [0.04, 0.34, 0], [0.085, 0.36, 0]]), ...[[0.012, 0.25], [0.035, 0.325], [0.065, 0.36], [0.094, 0.352]].map(([x, y], i) => stick(PETAL, 0.023, [x, y, i % 2 ? 0.014 : -0.014]))],
    [...pot(0.06, 0.1), ...round(6, (c, s, i) => stick(GREEN, 0.04, [c * 0.045, 0.15 + 0.03 * (i % 2), s * 0.045])), stick(GREEN, 0.042, [0, 0.21, 0])],
    [...spin(IRON, [[0.09, 0], [0.1, 0.01], [0.1, 0.04], [0, 0.036]]), ...arc(WOOD, 0.012, [[0.01, 0.03, 0], [-0.02, 0.1, 0], [0.02, 0.16, 0], [0.05, 0.2, 0]]), stick(WOOD, 0.008, [-0.02, 0.1, 0], [-0.06, 0.16, 0]), stick(GREEN, 0.045, [0.055, 0.23, 0], [0.03, 0.235, 0.02]), stick(GREEN, 0.04, [-0.065, 0.185, 0], [-0.05, 0.19, -0.02]), stick(GREEN, 0.032, [0.0, 0.3, 0])],
    [...spin(GLASS, [[0.03, 0], [0.045, 0.02], [0.03, 0.09], [0.04, 0.11], [0.045, 0.13]]), stick(CLAY, 0.036, [0, 0.14, 0]), ...round(4, (c, s) => stick(STEM, 0.012, [c * 0.006, 0.16, s * 0.006], [c * 0.04, 0.3, s * 0.04])), stick(PETAL, 0.028, [0, 0.27, 0], [0, 0.36, 0])],
  ] },
  // A bear, a rabbit, a duck, a penguin.
  { name: 'toy', R: 0.12, H: 0.31, kinds: [
    [...plush(0.065, 0.05), ...[-1, 1].map(k => stick(FUR, 0.019, [k * 0.04, 0.225, 0]))],
    [...plush(0.06, 0.047), ...[-1, 1].map(k => stick(FUR, 0.014, [k * 0.024, 0.21, 0], [k * 0.032, 0.292, 0]))],
    [stick(LEMON, 0.062, [0, 0.062, -0.01], [0, 0.062, 0.015]), stick(LEMON, 0.042, [0, 0.14, 0.03]), stick(ORANGE, 0.013, [0, 0.135, 0.066], [0, 0.132, 0.09]), stick(LEMON, 0.02, [0, 0.085, -0.07], [0, 0.11, -0.085]), ...[-1, 1].map(k => stick(IRON, 0.006, [k * 0.018, 0.155, 0.064]))],
    [stick(IRON, 0.058, [0, 0.06, 0], [0, 0.13, 0]), stick(PAPER, 0.046, [0, 0.07, 0.02], [0, 0.115, 0.022]), stick(IRON, 0.044, [0, 0.2, 0]), stick(ORANGE, 0.011, [0, 0.195, 0.04], [0, 0.19, 0.06]), ...[-1, 1].flatMap(k => [stick(ORANGE, 0.016, [k * 0.03, 0.016, 0.03], [k * 0.035, 0.016, 0.07]), stick(IRON, 0.014, [k * 0.062, 0.14, 0], [k * 0.075, 0.07, 0.01]), stick(PAPER, 0.007, [k * 0.017, 0.21, 0.038])])],
  ] },
  // A globe, a snow globe, an hourglass, a cup won at something.
  { name: 'curio', R: 0.1, H: 0.34, kinds: [
    [...spin(WOOD, [[0.05, 0], [0.05, 0.012], [0.012, 0.022], [0.01, 0.045]]), stick(GLOBE, 0.076, [0, 0.13, 0]), ...arc(BRASS, 0.004, [[0, 0.046, 0], [0.058, 0.07, 0], [0.084, 0.13, 0], [0.058, 0.19, 0], [0, 0.214, 0]])],
    [...spin(WOOD, [[0.07, 0], [0.074, 0.03], [0.06, 0.05], [0, 0.05]]), ...spin(PAPER, [[0.05, 0.05], [0.03, 0.066], [0, 0.07]]), ...spin(GREEN, [[0.03, 0.062], [0.004, 0.15]]), stick(GLASS, 0.07, [0, 0.11, 0])],
    [...spin(WOOD, [[0.05, 0], [0.05, 0.015], [0, 0.015]]), ...spin(WOOD, [[0.05, 0.215], [0.05, 0.23], [0, 0.23]]), ...round(3, (c, s) => stick(WOOD, 0.005, [c * 0.042, 0.015, s * 0.042], [c * 0.042, 0.215, s * 0.042])), ...spin(SAND, [[0.036, 0.017], [0.026, 0.05], [0, 0.07]]), ...spin(GLASS, [[0.04, 0.015], [0.04, 0.05], [0.005, 0.115], [0.04, 0.18], [0.04, 0.215]])],
    [...spin(IRON, [[0.045, 0], [0.045, 0.035], [0.02, 0.04]]), ...spin(BRASS, [[0.014, 0.04], [0.01, 0.09], [0.028, 0.115], [0.052, 0.17], [0.056, 0.24]]), ...[-1, 1].flatMap(k => arc(BRASS, 0.005, [[k * 0.054, 0.22, 0], [k * 0.088, 0.2, 0], [k * 0.08, 0.15, 0], [k * 0.042, 0.135, 0]]))],
  ] },
  // A watering can, a desk fan, a money pig, a pile of smooth stones.
  { name: 'curio two', R: 0.12, H: 0.3, kinds: [
    [...spin(STEEL, [[0.058, 0], [0.06, 0.006], [0.06, 0.12]]), ...spin(IRON, [[0.057, 0.02], [0, 0.02]]), stick(STEEL, 0.009, [0, 0.03, 0.055], [0, 0.135, 0.105]), stick(STEEL, 0.014, [0, 0.135, 0.105]), ...arc(STEEL, 0.006, [[0, 0.11, -0.058], [0, 0.15, -0.105], [0, 0.07, -0.108], [0, 0.03, -0.06]])],
    [...spin(IRON, [[0.06, 0], [0.06, 0.012], [0.012, 0.022], [0.01, 0.08]]), ...round(8, (c, s) => stick(STEEL, 0.004, [c * 0.085, 0.17 + s * 0.085, 0.02], [c * 0.085 * 0.707 - s * 0.085 * 0.707, 0.17 + s * 0.085 * 0.707 + c * 0.085 * 0.707, 0.02]), 0), stick(IRON, 0.02, [0, 0.17, -0.02], [0, 0.17, 0.02]), ...round(3, (c, s) => stick(STEEL, 0.016, [c * 0.02, 0.17 + s * 0.02, 0.015], [c * 0.062, 0.17 + s * 0.062, 0.015]), 0.5)],
    [stick(FUR, 0.056, [0, 0.085, -0.03], [0, 0.085, 0.03]), stick(FUR, 0.024, [0, 0.085, 0.07], [0, 0.085, 0.092]), ...[-1, 1].flatMap(k => [stick(FUR, 0.015, [k * 0.03, 0.015, -0.035], [k * 0.03, 0.05, -0.035]), stick(FUR, 0.015, [k * 0.03, 0.015, 0.035], [k * 0.03, 0.05, 0.035]), stick(FUR, 0.014, [k * 0.03, 0.138, 0.035], [k * 0.038, 0.155, 0.04]), stick(IRON, 0.005, [k * 0.022, 0.108, 0.078])])],
    [stick(CLAY, 0.056, [-0.015, 0.056, 0], [0.015, 0.056, 0]), stick(CLAY, 0.044, [-0.008, 0.135, 0.004], [0.01, 0.135, 0]), stick(CLAY, 0.032, [0.002, 0.198, -0.004], [0.01, 0.198, 0]), stick(CLAY, 0.022, [0.004, 0.244, 0])],
  ] },
  // Fish bowls: a round one, a tall jar, one on a foot, a wide low one.
  { name: 'fish bowl', R: 0.12, H: 0.26, kinds: [
    [...spin(CLAY, [[0.05, 0.004], [0.086, 0.03], [0, 0.036]]), ...fish(0.1, 0.07), ...spin(GLASS, [[0.05, 0], [0.09, 0.03], [0.108, 0.09], [0.094, 0.15], [0.066, 0.186], [0.072, 0.196]])],
    [...spin(CLAY, [[0.074, 0.004], [0.074, 0.03], [0, 0.036]]), ...fish(0.12, 0.05), ...spin(GLASS, [[0.078, 0], [0.08, 0.008], [0.08, 0.25]])],
    [...spin(CLAY, [[0.03, 0.074], [0.07, 0.1], [0, 0.104]]), ...fish(0.15, 0.06), ...spin(GLASS, [[0.05, 0], [0.045, 0.006], [0.008, 0.016], [0.008, 0.06], [0.06, 0.09], [0.1, 0.14], [0.104, 0.19], [0.086, 0.24]])],
    [...spin(CLAY, [[0.07, 0.004], [0.1, 0.022], [0, 0.03]]), ...fish(0.075, 0.075), ...spin(GLASS, [[0.07, 0], [0.108, 0.025], [0.116, 0.07], [0.1, 0.13], [0.105, 0.14]])],
  ] },
  // They stay lit: a moon, a mushroom lamp, a salt lamp, a candle lantern.
  { name: 'night light', R: 0.12, H: 0.34, kinds: [
    [...spin(WOOD, [[0.05, 0], [0.052, 0.014], [0.03, 0.032]]), stick(MOON, 0.088, [0, 0.118, 0])],
    [...spin(GLAZE, [[0.05, 0], [0.032, 0.02], [0.034, 0.15]]), ...spin(SHADE, [[0.112, 0.14], [0.104, 0.19], [0.072, 0.232], [0.03, 0.252], [0, 0.255]])],
    [...spin(WOOD, [[0.07, 0], [0.07, 0.022], [0, 0.022]]), stick(SALT, 0.062, [0, 0.08, 0], [0.008, 0.17, 0]), stick(SALT, 0.045, [-0.02, 0.11, 0.02], [0.012, 0.24, 0])],
    [...spin(IRON, [[0.07, 0], [0.07, 0.014], [0, 0.014]]), ...spin(WAX, [[0.022, 0.014], [0.02, 0.1], [0, 0.102]]), stick(FLAME, 0.0075, [0, 0.118, 0], [0, 0.134, 0]), ...round(4, (c, s) => stick(IRON, 0.004, [c * 0.064, 0.014, s * 0.064], [c * 0.064, 0.22, s * 0.064]), 0.785), ...spin(IRON, [[0.074, 0.22], [0.03, 0.27], [0, 0.272]]), ...arc(IRON, 0.004, [[-0.03, 0.27, 0], [-0.03, 0.31, 0], [0.03, 0.31, 0], [0.03, 0.27, 0]])],
  ] },
  // Under a grow light: herbs, a hemp plant, a chilli, a tomato on a cane.
  { name: 'grow plant', R: 0.13, H: 0.42, kinds: [
    [...pot(0.06, 0.1), ...round(6, (c, s, i) => stick(GREEN, 0.04, [c * 0.045, 0.15 + 0.03 * (i % 2), s * 0.045])), stick(GREEN, 0.042, [0, 0.21, 0])],
    [...pot(0.06, 0.09), stick(STEM, 0.005, [0, 0.085, 0], [0, 0.36, 0]), ...fan(0.19, 0.5, 0.096), ...fan(0.25, 3.3, 0.09), ...fan(0.31, 1.9, 0.075), stick(GREEN, 0.014, [0, 0.36, 0], [0, 0.4, 0]),
      stick(STEM, 0.011, [0, 0.34, 0], [-0.03, 0.39, 0.045]), stick(STEM, 0.011, [0, 0.34, 0], [0.04, 0.385, -0.03])],
    [...pot(0.058, 0.09), stick(STEM, 0.005, [0, 0.085, 0], [0, 0.2, 0]), ...round(5, (c, s, i) => stick(GREEN, 0.036, [c * 0.045, 0.2 + 0.03 * (i % 2), s * 0.045])), stick(GREEN, 0.036, [0, 0.26, 0]),
      ...round(6, (c, s, i) => stick(ORANGE, 0.007, [c * 0.075, 0.2 + 0.02 * (i % 3), s * 0.075], [c * 0.085, 0.15 + 0.02 * (i % 3), s * 0.085]), 0.9)],
    [...pot(0.06, 0.1), stick(WOOD, 0.004, [0.01, 0.09, 0.01], [0.01, 0.41, 0.01]), stick(STEM, 0.005, [0, 0.09, 0], [0, 0.36, 0]), ...round(5, (c, s, i) => stick(GREEN, 0.032, [c * 0.045, 0.16 + 0.045 * i, s * 0.045]), 0.7),
      ...round(4, (c, s, i) => stick(APPLE, 0.017, [c * 0.07, 0.15 + 0.04 * i, s * 0.07]), 2.3)],
  ] },
  // 26 to 29: main furniture. Chairs face +z; a set says which way each one turns.
  { name: 'chair', R: 0.27, H: 0.9, kinds: [
    [...legs(WOOD), ...seat(WOOD), ...arc(WOOD, 0.012, [[-0.16, 0.45, -0.1], [-0.15, 0.78, -0.19], [0, 0.87, -0.22], [0.15, 0.78, -0.19], [0.16, 0.45, -0.1]]), ...arc(WOOD, 0.009, [[-0.08, 0.46, -0.16], [-0.07, 0.7, -0.2], [0.07, 0.7, -0.2], [0.08, 0.46, -0.16]])],
    [...legs(WOOD), ...seat(WOOD), ...[-1, 1].map(k => stick(WOOD, 0.013, [k * 0.15, 0.45, -0.14], [k * 0.14, 0.84, -0.19])), stick(WOOD, 0.02, [-0.15, 0.85, -0.19], [0.15, 0.85, -0.19]), ...[-0.07, 0, 0.07].map(x => stick(WOOD, 0.007, [x, 0.46, -0.15], [x, 0.83, -0.19]))],
    [...spin(GLAZE, [[0.2, 0], [0.04, 0.03], [0.03, 0.38], [0.1, 0.42]]), ...spin(GLAZE, [[0.1, 0.42], [0.2, 0.45], [0.22, 0.52]]), ...spin(FUR, [[0.19, 0.46], [0, 0.47]]), ...arc(GLAZE, 0.035, [[-0.19, 0.52, -0.05], [-0.15, 0.74, -0.16], [0, 0.8, -0.2], [0.15, 0.74, -0.16], [0.19, 0.52, -0.05]])],
    [...legs(IRON), ...seat(FUR), ...[-1, 1].map(k => stick(IRON, 0.011, [k * 0.15, 0.45, -0.14], [k * 0.15, 0.82, -0.19])), stick(WOOD, 0.024, [-0.14, 0.62, -0.165], [0.14, 0.62, -0.165]), stick(WOOD, 0.024, [-0.14, 0.78, -0.185], [0.14, 0.78, -0.185])],
  ] },
  { name: 'desk chair', R: 0.34, H: 1.05, kinds: [swivel(IRON, true, 2), swivel(FUR, false, 2), swivel(IRON, true, 3), swivel(GLAZE, false, 2)] },
  { name: 'round table', R: 0.6, H: 0.76, kinds: [
    [...spin(GLAZE, [[0.3, 0], [0.06, 0.04], [0.045, 0.66], [0.14, 0.72]]), ...top(GLAZE)],
    [...spin(WOOD, [[0.28, 0], [0.28, 0.03], [0.08, 0.06], [0.06, 0.4], [0.09, 0.68], [0.2, 0.72]]), ...top(WOOD)],
    [...round(4, (c, s) => stick(WOOD, 0.022, [c * 0.42, 0.022, s * 0.42], [c * 0.3, 0.72, s * 0.3]), 0.785), ...top(WOOD)],
    [...spin(IRON, [[0.26, 0], [0.26, 0.02], [0.03, 0.04], [0.03, 0.7], [0.2, 0.72]]), ...top(WOOD)],
  ] },
  { name: 'low table', R: 0.45, H: 0.4, kinds: [
    [...spin(WOOD, [[0.4, 0], [0.42, 0.02], [0.42, 0.36], [0.4, 0.38], [0, 0.385]])],
    [...spin(IRON, [[0.22, 0], [0.22, 0.015], [0.025, 0.03], [0.025, 0.34]]), ...spin(WOOD, [[0.03, 0.34], [0.43, 0.345], [0.45, 0.365], [0, 0.38]])],
    [...round(3, (c, s) => stick(WOOD, 0.018, [c * 0.32, 0.018, s * 0.32], [c * 0.24, 0.35, s * 0.24])), ...spin(WOOD, [[0.03, 0.34], [0.43, 0.345], [0.45, 0.365], [0, 0.38]])],
    [...round(4, (c, s) => stick(BRASS, 0.012, [c * 0.36, 0.012, s * 0.36], [c * 0.36, 0.34, s * 0.36])), ...arc(BRASS, 0.01, [[0.255, 0.12, 0.255], [-0.255, 0.12, 0.255], [-0.255, 0.12, -0.255], [0.255, 0.12, -0.255], [0.255, 0.12, 0.255]]), ...spin(STEEL, [[0, 0.345], [0.43, 0.35], [0.44, 0.37], [0, 0.375]])],
  ] },
  // 30: a toy of the site as a rare find. A döner spit before its heater: beef, chicken, half carved, a tall one.
  { name: 'doner', R: 0.48, H: 1.95, kinds: [doner(MEAT, 1, 1.5), doner(CHICKEN, 1.05, 1.42), doner(MEAT, 0.62, 1.5), doner(MEAT, 0.9, 1.68)] },
];

/** A group's material number. @param {string} name */
export const turned = name => 50 + TURNED.findIndex(g => g.name === name);

/** One box of a set for a turned shape that stands at x, y, z. @param {string} name @param {number} x @param {number} y @param {number} z @param {number} [k] Its size. @param {number} [tall] Its height, when that differs. */
export function turnedBox(name, x, y, z, k = 1, tall = k) {
  const g = TURNED[turned(name) - 50];
  return [x - g.R * k, x + g.R * k, y, y + g.H * tall, z - g.R * k, z + g.R * k, turned(name)];
}

/** Packs one shape: three texels a part, lengths as shares of its box. @param {Float32Array} data @param {number} at @param {number} group @param {number} kind */
export function packTurned(data, at, group, kind) {
  const g = TURNED[group], parts = g.kinds[kind];
  parts.forEach((p, i) => {
    const o = at + i * 12;
    if (p.line) data.set([p.line[0] / g.R, p.line[1] / g.H, p.line[2] / g.R, p.line[3] / g.H, p.paint, 0, .../** @type {number[]} */ (p.turn), 0, 0, 0, parts.length], o);
    else {
      const a = /** @type {number[]} */ (p.a), b = /** @type {number[]} */ (p.b);
      data.set([a[0] / g.R, a[1] / g.H, a[2] / g.R, /** @type {number} */ (p.r) / g.R, p.paint, 1, 0, 0, b[0] / g.R, b[1] / g.H, b[2] / g.R, parts.length], o);
    }
  });
}

/** GLSL: goes after `PROPS_GLSL`. Pieces from rmSillFrom on belong to a window. @param {number} first The first shape's row in `tSets`. */
export const turnedGlsl = first => /* glsl */`
uniform int uRmLT;
// The window thing's boxes: the first, one past the last; its own number; 1 when it stays lit.
int rmSillFrom, rmSillTo;
float rmSillSeed, rmSillOwn;
// The turned piece's own light and its gloss.
vec3 rmPrG;
float rmPrS;
// Clear glass before the hit: its distance, how edge-on it is, and its normal.
vec2 rmGlassT;
vec3 rmGlassN;
// Up to six turned pieces in their boxes ta and tb. One flat loop draws every part.
// Gives the distance to the nearest part, or -1 when nothing is nearer than far.
float rmTurned(vec3 p, vec3 d, float far, ivec4 ta, ivec2 tb, float seed) {
  float best = far, R = 1.0, H = 1.0, gs = 0.0, sd = seed, hs = seed;
  // The nearest part: paint, height share, the group's pick, 1 on the inside.
  vec4 own = vec4(0.0);
  vec3 nn = vec3(0.0, 1.0, 0.0), at = vec3(0.0), o = p, hq = vec3(0.0);
  float hR = 1.0, ca = 1.0, sa = 0.0;
  int k = 0, j = 0, row = 0, b = 0;
  for (int i = 0; i < 6 * uRmLT; i++) {
    if (j == 0) {
      b = k == 0 ? ta.x : k == 1 ? ta.y : k == 2 ? ta.z : k == 3 ? ta.w : k == 4 ? tb.x : k == 5 ? tb.y : -1;
      if (b < 0) break;
      vec3 e = (rmB1[b] - rmB0[b]) * 0.5;
      R = min(e.x, e.z);
      H = e.y * 2.0;
      at = vec3(rmB0[b].x + e.x, rmB0[b].y, rmB0[b].z + e.z);
      float g = floor(rmBM[b] - 49.5);
      // A glass follows its bottle, and a cup its teapot.
      gs = g == 2.0 || g == 6.0 ? g - 1.0 : g;
      // A window's things pick by their window; succulents in a row each pick their own.
      sd = b >= rmSillFrom && b < rmSillTo ? rmSillSeed : seed;
      if (g == ${turned('succulent') - 50}.0) sd += floor(at.x * 9.0) * 1.7 + floor(at.y * 5.0);
      row = ${first} + int(g) * ${KINDS} + int(rmPick(sd, 80.0 + gs) * ${KINDS}.0);
      // Each piece stands turned its own way.
      float an = 6.2832 * fract(at.x * 3.7 + at.z * 5.3 + seed * 0.31);
      // A kitchen piece faces out from the nearest wall.
      if (g > 12.5 && g < 16.5) an = at.z - rmZ0 < min(at.x - rmX0, rmX1 - at.x) ? 0.0 : at.x - rmX0 < rmX1 - at.x ? -1.5708 : 1.5708;
      // A piece with a set way keeps it: +z, +x, -z or -x.
      float fc = fract(rmBM[b]);
      if (fc > 0.05) an = fc < 0.15 ? 0.0 : fc < 0.25 ? -1.5708 : fc < 0.35 ? 3.1416 : 1.5708;
      ca = cos(an); sa = sin(an);
      o = p - at;
      o.xz = vec2(ca * o.x + sa * o.z, ca * o.z - sa * o.x);
    }
    vec3 v = vec3(ca * d.x + sa * d.z, d.y, ca * d.z - sa * d.x);
    vec4 A = texelFetch(tSets, ivec2(j * 3, row), 0), M = texelFetch(tSets, ivec2(j * 3 + 1, row), 0), B = texelFetch(tSets, ivec2(j * 3 + 2, row), 0);
    j++;
    if (j >= int(B.w + 0.5)) { j = 0; k++; }
    float t = -1.0, in0 = 0.0;
    vec3 n = vec3(0.0, 1.0, 0.0);
    if (M.y > 0.5) {
      // A round stick: the near side of its nearest point to the ray.
      vec3 a = A.xyz * vec3(R, H, R), u = B.xyz * vec3(R, H, R) - a, w = o - a;
      float r = max(A.w * R, 0.5 * rmPx), bb = dot(v, u), dd = dot(v, w), s = clamp((dot(u, w) - bb * dd) / max(dot(u, u) - bb * bb, 1e-7), 0.0, 1.0), m = bb * s - dd;
      vec3 q = w + v * m - u * s;
      if (M.x > 19.5 && M.x < 23.5) {
        // Living things taper and have ragged edges; a stem keeps its width.
        float rag = rmNoise(vec2(atan(q.z, q.x) * 2.5 + float(j) * 7.0, (s * H + q.y) / max(r, 1e-3) * (M.x > 22.5 ? 3.0 : 1.1)));
        if (M.x > 22.5) r *= (0.3 + 2.2 * s * exp(-2.6 * s)) * (0.65 + 0.7 * rag);
        else if (M.x < 20.5) r *= A.w * R > 0.007 ? 0.12 + 0.88 * sin(3.1416 * pow(s, 0.8)) : 1.0;
        else if (M.x < 21.5) r *= (1.0 - 0.42 * s * s * step(1e-6, dot(u, u))) * (0.84 + 0.2 * rag);
      }
      float gap = r * r - dot(q, q);
      if (gap > 0.0) { gap = sqrt(gap); t = m - gap; n = normalize(q - v * gap); }
    } else {
      float r0 = A.x * R, y0 = A.y * H, r1 = A.z * R, y1 = A.w * H, f = 0.0;
      if (y1 - y0 < 1e-4) {
        float tt = (y0 - o.y) / v.y;
        vec2 q = o.xz + v.xz * tt;
        float r = length(q);
        if (r < max(r0, r1) && r >= min(r0, r1)) { t = tt; f = (r - r0) / (r1 - r0); }
      } else {
        // A cone piece: the nearer crossing inside its height, else the farther.
        float sl = (r1 - r0) / (y1 - y0), rr = r0 + sl * (o.y - y0), a = dot(v.xz, v.xz) - sl * sl * v.y * v.y, h = dot(o.xz, v.xz) - rr * sl * v.y, c = dot(o.xz, o.xz) - rr * rr, K = h * h - a * c;
        if (K > 0.0) {
          K = sqrt(K);
          float t0 = (-h - K) / a, t1 = (-h + K) / a, lo = min(t0, t1), hi = max(t0, t1);
          vec2 y = o.y + v.y * vec2(lo, hi), ylo = vec2(min(y0, y1)), yhi = vec2(max(y0, y1));
          if (lo > 0.0 && y.x >= ylo.x && y.x <= yhi.x) { t = lo; f = (y.x - y0) / (y1 - y0); }
          else if (hi > 0.0 && y.y >= ylo.y && y.y <= yhi.y) { t = hi; f = (y.y - y0) / (y1 - y0); }
        }
      }
      if (t > 0.0) {
        float an = mix(M.z, M.w, f);
        vec2 q = o.xz + v.xz * t;
        n = vec3(q.x, 0.0, q.y) / max(length(q), 1e-5) * cos(an) + vec3(0.0, sin(an), 0.0);
        if (dot(n, v) > 0.0) { n = -n; in0 = 1.0; }
      }
    }
    if (!(t > 0.0 && t < best)) continue;
    vec3 nw = vec3(ca * n.x - sa * n.z, n.y, ca * n.z + sa * n.x);
    if (M.x > 9.5 && M.x < 10.5) {
      // Clear glass lets the ray go on.
      // A stem or a foot is solid, so it shows more.
      float edge = M.x > 10.2 ? 0.86 : 1.0 - abs(dot(n, v));
      rmGlassT.y = max(rmGlassT.y, edge);
      if (t < rmGlassT.x) { rmGlassT.x = t; rmGlassN = nw; }
      continue;
    }
    best = t;
    hq = o + v * t;
    own = vec4(M.x, hq.y / H, gs, in0);
    nn = nw;
    hR = R;
    hs = sd;
    rmPrHit = b;
  }
  if (best >= far) return -1.0;
  float m = own.x, an = atan(hq.z, hq.x), y = own.y, fine = 1.0 - smoothstep(0.002, 0.008, rmPx), h = rmPick(hs, own.z * 3.0 + 120.0);
  vec3 col = vec3(0.5), glow = vec3(0.0);
  float gloss = 0.0;
  if (m < 2.5) {
    // Glaze: white, celadon, ochre, navy, terracotta or black; ribs shade by their angle.
    col = h < 0.26 ? vec3(0.68, 0.65, 0.59) : h < 0.44 ? vec3(0.27, 0.4, 0.34) : h < 0.6 ? vec3(0.5, 0.29, 0.09) : h < 0.76 ? vec3(0.045, 0.085, 0.19) : h < 0.9 ? vec3(0.44, 0.17, 0.09) : vec3(0.035);
    if (m > 1.5) col *= 1.0 - 0.4 * fine * smoothstep(0.2, 1.0, abs(sin(an * 13.0)));
    gloss = 0.7;
  } else if (m < 3.5) col = mix(vec3(0.5, 0.41, 0.31), vec3(0.2, 0.18, 0.165), step(0.65, h)) * (1.0 - 0.45 * fine * step(0.9, rmHash(floor(vec2(an * 14.0, hq.y * 320.0)))));
  else if (m < 4.5) { col = vec3(0.5, 0.33, 0.12) * (0.65 + 0.6 * nn.y * nn.y); gloss = 1.4; }
  else if (m < 5.5) { col = vec3(0.028, 0.028, 0.032); gloss = 0.35; }
  else if (m < 6.5) {
    // Linen over a bulb: hottest at its middle, brighter still inside.
    float face = abs(dot(nn, d)), up = fract(y) - 0.78;
    if (H > 1.0 && hR < 0.3) up = (y - 0.9) * 2.0;
    col = vec3(0.7, 0.62, 0.5);
    glow = vec3(1.0, 0.66, 0.36) * (0.3 + 0.55 * exp(-14.0 * up * up)) * (0.55 + 0.45 * face) * (1.0 + 1.1 * own.w);
    glow *= 1.0 + 0.1 * fine * sin(an * 90.0);
  } else if (m < 7.5) { col = vec3(0.008, 0.018, 0.01); gloss = 1.3; }
  else if (m < 8.5) {
    // A label on one side: a band of colour and lines of print.
    float u = an / 1.15, line = step(0.5, fract(hq.y * 130.0)) * step(abs(u), 0.6) * step(hq.y, 0.11);
    col = abs(u) > 1.0 ? vec3(0.008, 0.018, 0.01) : mix(vec3(0.66, 0.62, 0.52), vec3(0.16, 0.14, 0.12), 0.6 * fine * line);
    if (abs(u) < 1.0 && hq.y > 0.118) col = h < 0.5 ? vec3(0.36, 0.05, 0.05) : vec3(0.08, 0.14, 0.1);
    gloss = abs(u) > 1.0 ? 1.3 : 0.0;
  } else if (m < 9.5) { col = h < 0.5 ? vec3(0.24, 0.02, 0.03) : vec3(0.5, 0.36, 0.13); gloss = 1.0; }
  else if (m < 11.5) { col = vec3(0.13, 0.006, 0.018); gloss = 0.6; }
  else if (m < 12.5) { col = vec3(0.5, 0.25, 0.05); gloss = 0.7; }
  else if (m < 13.5) {
    // Wax glows down from its flame.
    col = vec3(0.66, 0.6, 0.48);
    glow = vec3(1.0, 0.5, 0.16) * 0.75 * smoothstep(0.35, 0.95, y);
  } else if (m < 14.5) { col = vec3(0.0); glow = mix(vec3(3.2, 1.5, 0.35), vec3(3.4, 2.7, 1.5), abs(dot(nn, d))); }
  else if (m < 15.5) { col = (h < 0.45 ? vec3(0.4, 0.24, 0.12) : h < 0.75 ? vec3(0.16, 0.08, 0.042) : vec3(0.55, 0.42, 0.27)) * (0.82 + 0.36 * rmNoise(vec2(hq.x * 60.0 + hq.y * 4.0, hq.z * 60.0 + seed))); gloss = 0.2; }
  else if (m < 16.5) { col = vec3(0.72, 0.24, 0.02) * (0.94 + 0.12 * fine * rmHash(floor(hq.xy * 700.0))); gloss = 0.3; }
  else if (m < 17.5) { col = vec3(0.74, 0.52, 0.05); gloss = 0.25; }
  else if (m < 18.5) { col = mix(vec3(0.42, 0.035, 0.025), vec3(0.5, 0.36, 0.06), smoothstep(0.35, 0.8, rmNoise(vec2(an * 9.0, hq.y * 30.0 + hq.x * 20.0)))); gloss = 0.6; }
  else if (m < 19.5) { col = (hR < 0.1 ? vec3(0.1, 0.26, 0.09) * (0.8 + 0.4 * abs(sin(an * 7.0))) : vec3(0.27, 0.42, 0.06)); gloss = hR < 0.1 ? 0.15 : 0.6; }
  else if (m < 20.5) col = vec3(0.07, 0.15, 0.04);
  else if (m < 21.5) {
    // Petals fold over each other; the folds are darker.
    col = h < 0.3 ? vec3(0.68, 0.3, 0.34) : h < 0.55 ? vec3(0.7, 0.66, 0.58) : h < 0.8 ? vec3(0.62, 0.07, 0.06) : vec3(0.7, 0.36, 0.14);
    float scallop = abs(sin(atan(nn.z, nn.x) * 2.5)), ring = acos(clamp(nn.y, -1.0, 1.0)) * 2.3 - 0.55 * scallop;
    col *= mix(0.45, 1.1, smoothstep(0.0, 0.6, fract(ring))) * (0.85 + 0.15 * scallop);
  } else if (m < 22.5) col = vec3(0.7, 0.45, 0.04) * (0.8 + 0.3 * fine * rmHash(floor(hq.xy * 500.0)));
  else if (m < 23.5) col = vec3(0.6, 0.48, 0.34) * (0.7 + 0.5 * rmNoise(vec2(hq.x * 260.0 + hq.z * 190.0, hq.y * 34.0)));
  else if (m < 24.5) {
    // Warm wax blobs rise and fall in a coloured liquid.
    vec3 wax = h < 0.33 ? vec3(1.0, 0.42, 0.08) : h < 0.66 ? vec3(0.5, 1.0, 0.45) : vec3(1.0, 0.25, 0.4), liq = h < 0.33 ? vec3(0.6, 0.07, 0.3) : h < 0.66 ? vec3(0.06, 0.24, 0.6) : vec3(0.24, 0.1, 0.65);
    float f = 0.0;
    for (int i = 0; i < 3; i++) {
      float w = float(i), cy = 0.52 + 0.24 * sin(uRoomT * (0.23 + 0.07 * w) + w * 2.1 + seed), sz = 0.1 - 0.018 * w;
      vec2 q = vec2((y - cy) * 0.85, 0.16 * (1.0 - abs(dot(nn, d))));
      f += sz * sz / (dot(q, q) + 0.002);
    }
    col = vec3(0.03);
    glow = mix(liq * 0.75, wax * 1.35, smoothstep(0.8, 1.15, f)) * (0.55 + 0.45 * abs(dot(nn, d)));
    gloss = 0.8;
  } else if (m < 25.5) { col = vec3(0.4, 0.41, 0.43) * (0.6 + 0.5 * nn.y * nn.y); gloss = 1.2; }
  else if (m < 26.5) col = vec3(0.7, 0.69, 0.66) * (0.9 + 0.1 * fine * step(0.5, fract(hq.y * 9.0)));
  else if (m < 27.5) col = (h < 0.3 ? vec3(0.4, 0.25, 0.13) : h < 0.55 ? vec3(0.62, 0.5, 0.36) : h < 0.75 ? vec3(0.42, 0.42, 0.44) : h < 0.9 ? vec3(0.62, 0.36, 0.38) : vec3(0.66, 0.64, 0.6)) * (0.8 + 0.35 * rmNoise(hq.xy * 300.0 + hq.z * 170.0));
  else if (m < 28.5) {
    // The moon: grey seas on a lit ball.
    float sea = rmNoise(vec2(atan(nn.z, nn.x) * 2.2, nn.y * 3.0) + 3.0) + 0.5 * rmNoise(vec2(atan(nn.z, nn.x) * 7.0, nn.y * 9.0));
    col = vec3(0.6);
    glow = vec3(1.0, 0.9, 0.72) * (0.55 + 0.75 * smoothstep(0.5, 1.0, sea)) * (0.5 + 0.5 * abs(dot(nn, d)));
  } else if (m < 29.5) {
    // Rock salt, lit from inside: hot at the heart, rough outside.
    col = vec3(0.5, 0.28, 0.2);
    glow = vec3(1.0, 0.42, 0.14) * (0.35 + 1.1 * pow(abs(dot(nn, d)), 1.5)) * (0.75 + 0.5 * rmNoise(hq.xy * 90.0 + hq.z * 60.0));
  } else if (m < 30.5) {
    // A globe: land on blue sea, with pale lines of latitude.
    float land = rmNoise(vec2(atan(nn.z, nn.x) * 1.6 + hs, nn.y * 3.2)) + 0.4 * rmNoise(vec2(atan(nn.z, nn.x) * 6.0, nn.y * 9.0));
    col = mix(vec3(0.06, 0.2, 0.42), mix(vec3(0.3, 0.38, 0.14), vec3(0.5, 0.4, 0.22), rmNoise(nn.xy * 5.0)), smoothstep(0.72, 0.8, land));
    col = mix(col, vec3(0.6), 0.25 * fine * smoothstep(0.9, 1.0, abs(fract(nn.y * 4.0) * 2.0 - 1.0)));
    gloss = 0.6;
  } else if (m < 31.5) col = vec3(0.62, 0.5, 0.3);
  else {
    // Meat pressed in thin layers, charred in patches where the heat is.
    float layer = 0.8 + 0.25 * fine * sin(hq.y * 260.0 + 2.0 * rmNoise(vec2(an * 3.0, hq.y * 9.0))), charred = smoothstep(0.45, 0.8, rmNoise(vec2(an * 5.0, hq.y * 14.0)));
    col = (m < 32.5 ? mix(vec3(0.42, 0.2, 0.09), vec3(0.14, 0.06, 0.03), charred) : mix(vec3(0.62, 0.42, 0.18), vec3(0.4, 0.2, 0.07), charred)) * layer;
    gloss = 0.5;
  }
  // The inside of a bowl or a cup is in its own shade.
  if (own.w > 0.5 && m < 5.5) col *= 0.6 + 0.4 * smoothstep(0.2, 1.0, y);
  rmPrC = col;
  rmPrG = glow;
  rmPrS = gloss;
  rmPrN = nn;
  return best;
}`;
