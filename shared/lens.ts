// Lens: what real glass does to a picture. The table and the maths; no renderer.
// tools/lenstrace.mjs traces each lens from its patent and writes the table below.
// Film draws it: filmcam-gl.ts on raw WebGL2, filmcam-tsl.ts on WebGPURenderer.
// Both load only when a lens knob is on. The knobs are LensLook in lens-fx.ts.
//
// Lengths are shares of the frame's half diagonal: r is 0 in the middle and 1 in the corner.
import { LENS_LIGHTS, type LensLight, type LensLook } from './lens-fx.js';

/** One traced lens. */
export type Lens = {
  key: string; patent: string;
  /** The widest f-number, and the blades of the aperture. */
  fno: number; blades: number;
  /** The undistorted picture's radius over the film's, in powers of r squared. */
  dist: readonly number[];
  /** A cylinder's extra bend across the width, in powers of x squared. */
  wide?: readonly number[];
  /** The light toward the corner with no rim in the way, in powers of r squared. */
  own: readonly number[];
  /** The two rims' shadows on the aperture: how far each moves by the corner, and its radius. */
  rims: readonly number[];
  /** How much larger red and blue stand in the corner than green. */
  ca: readonly number[];
  /** The corner's blur at full aperture: round the middle, then toward it. */
  blur: readonly number[];
  /** Reflections: size of the second picture, its blur, its light, and its colour through a coat. */
  ghosts: readonly (readonly number[])[];
  /** How much a cylinder squeezes the width. */
  squeeze?: number;
};

/** The lenses, in the order of the lens knob from 1 up. */
export const LENSES: readonly Lens[] = [
  // <lenses> tools/lenstrace.mjs --write fills this table.
  { key: 'biotar', patent: 'US 1,786,916 (Merté, 1930), example 1', fno: 1.4, blades: 10, dist: [0.9373, 0.04658, 0.005454, 0.01066], own: [1.289, -1.033], rims: [0.8445, 1.042, 0.4751, 1], ca: [-0.00033, 0.0006034], blur: [0.002471, 0.01628], ghosts: [[-1.218, 1.693, 0.7492, 0.05476, 0.1401, 1], [2.153, 1.931, 0.6681, 0.5183, 0.4448, 1], [0.5818, 2.16, 0.6986, 0.9258, 0.4819, 1], [1.195, 2.195, 0.6986, 0.9258, 0.4819, 1], [3.187, 2.509, 0.5803, 1, 0.5605, 0.8097], [2.983, 4.889, 0.7042, 0.9715, 0.4928, 1]] },
  { key: 'petzval', patent: 'US 2,500,046 (Schade, 1950)', fno: 2, blades: 14, dist: [1.002, -0.0005438, -0.001067, -0.0008275], own: [0.2392, -0.31], rims: [0.7465, 1.104, 0.3527, 1.003], ca: [-0.000533, 0.0009367], blur: [-0.01072, 0.01788], ghosts: [[1.155, 0.1609, 0.8018, 0.5182, 0.3783, 1], [1.985, 0.2028, 0.7425, 0.1382, 0.1441, 1], [1.485, 0.4231, 0.8018, 1, 0.3963, 0.8929], [2.591, 1.348, 0.8018, 0.2292, 0.1455, 1], [0.6439, 1.972, 0.7425, 0.6755, 0.4396, 1], [-0.451, 2.369, 0.7206, 0.1399, 0.1765, 1]] },
  { key: 'triplet', patent: 'US 2,503,751 (Litten, Aklin and Altman, 1950), figure 2', fno: 1.9, blades: 6, dist: [0.9883, 0.01192, 0.0008791, -0.001071], own: [-0.1492, 0.06554], rims: [0, 2, 0.7406, 1.354], ca: [-0.001979, 0.00365], blur: [-0.0003565, -0.001376], ghosts: [[-0.06671, 0.8543, 0.7981, 0.5277, 0.38, 1], [1.932, 1.3, 0.9839, 0.04872, 0.06232, 1], [0.9061, 1.261, 0.8802, 0.07974, 0.07649, 1], [1.569, 1.333, 0.7981, 0.2808, 0.332, 1], [0.3802, 1.605, 0.7981, 0.04104, 0.1237, 1], [0.5338, 4.532, 1.085, 0.8093, 0.1853, 1]] },
  { key: 'planar', patent: 'DE 1,170,157 (Carl Zeiss, 1964)', fno: 1.4, blades: 6, dist: [0.9802, 0.01952, 0.0005234, -0.0002158], own: [0.73, -0.7395], rims: [0.89, 1, 0.5218, 1], ca: [-0.0002843, 0.0005931], blur: [-0.00003065, 0.001515], ghosts: [[0.7461, 0.2049, 1.105, 0.5338, 0.1153, 1], [1.397, 0.747, 1.26, 0.01125, 0.02734, 1], [0.3968, 0.934, 1.26, 0.1524, 0.203, 1], [-0.2165, 1.067, 1.105, 1, 0.1184, 0.1383], [2.343, 1.17, 0.9699, 0.04658, 0.07705, 1], [1.946, 1.067, 0.7857, 0.7163, 0.4282, 1]] },
  { key: 'anamorphic', patent: 'US 6,512,636 (2003), example 2: its front part, on the Planar', fno: 2, blades: 8, dist: [0.9941, 0.00581, 0.00004583, -0.000005442], own: [0.362, -0.3054], rims: [0.6692, 1, 0.4096, 1], ca: [-0.000302, 0.0006328], blur: [-0.00141, 0.001158], ghosts: [[0.7461, 0.2647, 1.105, 0.5338, 0.1153, 1], [1.36, 0.7279, 0.8979, 0.9998, 0.3853, 1], [0.3968, 1.207, 1.26, 0.1524, 0.203, 1], [-0.2165, 1.38, 1.105, 1, 0.1184, 0.1383], [2.343, 1.512, 0.9699, 0.04658, 0.07705, 1], [1.946, 1.379, 0.7857, 0.7163, 0.4282, 1]], squeeze: 1.942, wide: [0.0773, 0.02032] },
  { key: 'fisheye', patent: 'US 4,256,373 (Horimoto, 1981), embodiment 1', fno: 2.8, blades: 6, dist: [0.5498, 0.2465, -0.04895, 0.2513], own: [-0.08321, -0.01359], rims: [0, 2, 0, 2], ca: [-0.001022, 0.001961], blur: [0.00629, 0.004813], ghosts: [[1.5, 0.05582, 1.025, 0.03326, 0.0675, 1], [1.184, 0.1386, 0.774, 0.1292, 0.2701, 1], [1.656, 0.1551, 0.7272, 0.5478, 0.2854, 1], [0.8235, 0.08683, 0.591, 0.1061, 0.2292, 1], [0.121, 0.3097, 0.7009, 0.1841, 0.04371, 1], [1.836, 1.154, 1.016, 0.03374, 0.07229, 1]] },
  // </lenses>
];

/** Ghosts drawn, and points on the aperture for a ghost and for the corner's blur. */
export const LENS_GHOSTS = 6, LENS_TAPS = 20, LENS_BLUR = 12;
/** A light at full white counts as this much light: the screen clips the rest. */
export const LENS_HOT = 6;
/** The light in the ghost of a named light at strength 1. */
export const KEY_GHOST = 0.6;
/** Its light in the streak and the spikes, over its radius: a point streaks as a disc does. */
export const KEY_HOT = 0.16;

// The share of a ghost's light that bare, coated and multicoated glass sends back, eased for a screen.
const COAT = [1, 0.4, 0.12] as const;

/** The numbers both shaders take. */
export type LensShot = {
  /** Anything to draw at all; anything that needs the bright-light passes. */
  on: boolean; light: boolean;
  dist: readonly number[]; distK: number; bend: number; fit: number; wide: readonly number[];
  ca: readonly [number, number];
  /** The corner's darkness: 1 + x r² + y r⁴. */
  vig: readonly [number, number];
  rims: readonly number[]; blur: readonly [number, number]; oval: number;
  /** m, b, and the light as RGB, for each of LENS_GHOSTS. */
  ghosts: readonly { m: number; b: number; rgb: readonly [number, number, number] }[];
  /** How far red and blue part along a ghost's line. */
  ghostCa: number;
  haze: number; star: number; spikes: readonly LensSpike[]; spikeCa: number; mist: number;
  /** The streak: its light, its length and its blue. */
  streak: number; streakLen: number; streakTint: number;
  /** The dirt: its light, then its scale, reach, blur and contrast. */
  smudge: number; dirt: readonly [number, number, number, number];
  /** True when only the named lights flare. */
  named: boolean;
  /** A ghost of a named light: the angle of one blade, and how round its edge is. */
  iris: readonly [number, number];
  /** The formula flare at the named lights, or null. */
  flare: LensFlare | null;
  /** Points on the aperture: LENS_TAPS for a ghost, LENS_BLUR for the corner. */
  taps: Float32Array; few: Float32Array;
};

/** What flLens() in flare.js takes. model 0 is Spherical, 1 is Anamorphic. */
export type LensFlare = {
  model: 0 | 1; k: [number, number, number]; ring: number; size: number; ghostSize: number; tint: number;
  /** Blades, dispersion, coat from -1 to 1. Then thinness, length, core falloff, spacing. Then warmth and the rear ghost. */
  optics: [number, number, number]; look: [number, number, number, number]; style: [number, number];
};
/** The share of light at a wavelength that glass of index 1.6 sends back through a film of index 1.38. */
export const coatBack = (nm: number, wave: number) => {
  const a = (1 - 1.38) / (1 + 1.38), b = (1.38 - 1.6) / (1.38 + 1.6), c = 2 * a * b * Math.cos(4 * Math.PI * 1.38 * nm / wave);
  return (a * a + b * b + c) / (1 + a * a * b * b + c);
};
const BANDS = [[590, 670], [510, 580], [430, 490]] as const;
/** The colour of a ghost that leaves two coated surfaces, brightest channel 1: thin-film interference. */
export function coatColour(nm1: number, nm2: number): [number, number, number] {
  const c = BANDS.map(([lo, hi]) => { let s = 0; for (let i = 0; i < 5; i++) { const w = lo + (hi - lo) * i / 4; s += coatBack(nm1, w) * coatBack(nm2, w); } return s; });
  const top = Math.max(...c);
  return [c[0] / top, c[1] / top, c[2] / top];
}
// A fixed draw from -1 to 1 for each surface.
const toss = (i: number) => { const x = Math.sin(i * 127.1 + 31.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };

/** One line of a starburst: its angle, its light, and its reach each way in half diagonals. */
export type LensSpike = { a: number; k: number; reach: number; /** True keeps the orders of diffraction apart. */ orders?: boolean };
/** The spikes of one highlight. Parallel edges share a line, so an odd blade count gives twice the spikes. */
export function lensSpikes(v: LensLook, blades: number): LensSpike[] {
  const turn = v.spikeTurn * Math.PI / 180, fan = (n: number, a0: number, k: number, reach: number) =>
    Array.from({ length: n }, (_, i) => ({ a: a0 + turn + i * Math.PI / n, k, reach: reach * v.spikeLen }));
  const up = Math.PI / 2;
  switch (Math.round(v.spikes)) {
    // A cross-screen filter's grooves: 4, 6 or 8 points.
    case 1: return fan(2, Math.PI / 4, 0.9, 0.42);
    case 2: return fan(3, up, 0.8, 0.42);
    case 3: return fan(4, up, 0.7, 0.42);
    // Four vanes hold a reflector's second mirror.
    case 4: return fan(2, up, 1, 0.55);
    // Hexagonal mirror segments, and the strut that adds the short pair.
    case 5: return [...fan(3, up, 1, 0.5), ...fan(1, 0, 0.45, 0.24)];
    // Two sheer cloths: a cross for each, 14 % of the picture's height to an order, as Moire veils.
    case 6: return [...fan(2, 0, 0.6, 0.49), ...fan(2, -v.spikeTwist * Math.PI / 180, 0.6, 0.49)].map(l => ({ ...l, orders: true }));
    default: return fan(blades % 2 ? blades : blades / 2, up + 0.2, 1, 0.22 + 0.04 * v.stop);
  }
}

/** Points spread evenly over an aperture of n blades; round 1 is a circle. */
export function lensTaps(count: number, n: number, round: number): Float32Array {
  const out = new Float32Array(count * 2), step = 2 * Math.PI / Math.max(3, n);
  for (let i = 0; i < count; i++) {
    const a = i * 2.399963, t = ((a % step) + step) % step, flat = Math.cos(step / 2) / Math.cos(t - step / 2);
    const r = Math.sqrt((i + 0.5) / count) * (flat + (1 - flat) * round);
    out[i * 2] = Math.cos(a) * r; out[i * 2 + 1] = Math.sin(a) * r;
  }
  return out;
}

/** The share of the aperture two rims leave open at radius r; s is the aperture's own radius. */
export function lensOpen(rims: readonly number[], r: number, s: number): number {
  let n = 0, all = 0;
  for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) {
    const x = (i + 0.5) / 12 - 1, y = (j + 0.5) / 12 - 1;
    if (x * x + y * y > 1) continue;
    all++;
    if (Math.hypot(x * s, y * s + rims[0] * r) <= rims[1] && Math.hypot(x * s, y * s - rims[2] * r) <= rims[3]) n++;
  }
  return n / all;
}

/** Where the picture's point sits that the film shows at (x, y); both run from the middle. */
export function lensWarp(s: Pick<LensShot, 'dist' | 'distK' | 'bend' | 'fit' | 'wide'>, x: number, y: number): [number, number] {
  const q = Math.min(1.2, x * x + y * y), d = s.dist;
  const g = Math.max(0.05, d[0] + q * (d[1] + q * (d[2] + q * d[3]))) ** s.distK * (1 + s.bend * q) / (1 + s.bend) * s.fit;
  return [x * g * (1 + x * x * (s.wide[0] + x * x * s.wide[1])), y * g];
}

const STRAIGHT = [1, 0, 0, 0], CLEAR = [0, 2, 0, 2];

/** Turns the knobs into what the shaders take. asp is the frame's width over its height. */
export function lensShot(v: LensLook, asp: number): LensShot {
  const lens = v.lens > 0 ? LENSES[Math.round(v.lens) - 1] : undefined, K = lens ? v.lensK : 0;
  const s = 2 ** (-v.stop / 2), blades = Math.round(v.blades) >= 3 ? Math.round(v.blades) : lens?.blades ?? 6;
  const coat = COAT[Math.round(v.coat)] ?? 1;

  // The frame's own edge must not show: the warped corners and sides stay inside it.
  const w = { dist: lens?.dist ?? STRAIGHT, distK: K, bend: v.bend * (v.bend > 0 ? 0.9 : 0.3), fit: 1, wide: (lens?.wide ?? [0, 0]).map(x => x * K) };
  const hx = asp / Math.hypot(asp, 1), hy = 1 / Math.hypot(asp, 1);
  let far = 0;
  for (let i = 0; i <= 12; i++) for (const [x, y] of [[hx, hy * i / 12], [hx * i / 12, hy]]) {
    const [a, b] = lensWarp(w, x, y);
    far = Math.max(far, a / hx, b / hy);
  }
  w.fit = 1 / far;

  // The light at two radii gives the curve: the rims, the glass, then the knob.
  const rims = lens?.rims ?? CLEAR, lit = (q: number) => {
    const r = Math.sqrt(q), own = lens ? Math.max(0.02, (1 + lens.own[0] * q + lens.own[1] * q * q) * lensOpen(rims, r, s) / Math.max(0.02, lensOpen(rims, 0, s))) : 1;
    return Math.min(1, own) ** K * Math.exp(-2.2 * v.vig * q);
  };
  const Q = 0.4225, a = lit(Q) - 1, b = lit(1) - 1, v4 = (a - b * Q) / (Q * Q - Q);

  // Ghosts shrink as the aperture closes, and the brightest one sets the scale.
  // A formula flare draws its own in their place.
  const formula = v.flare === 2 || v.flare === 3, named = v.flare > 0, cloth = v.flare === 4 ? v.streak : 0;
  const ghostK = formula ? 0 : K * coat * 0.16 + v.ghost * 0.3, src = lens ?? LENSES[3];
  const seen = src.ghosts.map(([m, b0, k, ...c]) => ({ m, b: Math.min(0.32, Math.max(0.02, b0 * s)), k: k / ((b0 * s) ** 2 + 0.01), c }));
  const top = Math.max(...seen.map(g => g.k));
  const white = v.coat < 0.5 ? 0.75 : 0;
  const film = v.coat > 0 && v.coatNm > 0, nm = (i: number) => Math.max(0, v.coatNm + v.coatVar * toss(i));
  const ghosts = seen.map((g, i) => {
    const own = film ? coatColour(nm(i * 2), nm(i * 2 + 1)) : g.c, mean = (own[0] + own[1] + own[2]) / 3, sat = film ? v.coatSat : 1;
    const m = 1 + (g.m - 1) * v.ghostGap, k = (g.k / top) ** 0.7 * Math.min(1, 0.1 / g.b) ** 0.7 * ghostK * (g.m > 1 ? v.ghostBack : 1);
    // A ghost at the frame's centre would divide by nothing.
    const at = Math.abs(m) < 0.02 ? 0.02 : m;
    return { m: at, b: g.b * v.ghostSize, rgb: own.map(x => (x + (mean - x) * (1 - sat) + (1 - x) * white) * k) as [number, number, number] };
  });

  const blur: [number, number] = [(lens?.blur[0] ?? 0) * K * s + 0.04 * v.swirl, (lens?.blur[1] ?? 0) * K * s + 0.006 * v.swirl];
  // Moiré adds the two cloths' crosses to the spikes, and each keeps its own share.
  const own = v.star + K * 0.3 * v.stop / 7, star = own + cloth, share = (l: LensSpike[], k: number) => (k > 0 ? l.map(x => ({ ...x, k: x.k * k / star })) : []);
  const spikes = cloth ? [...share(lensSpikes(v, blades), own), ...share(lensSpikes({ ...v, spikes: 6, spikeLen: v.streakLen }, blades), cloth)] : lensSpikes(v, blades);
  const streak = formula ? 0 : (v.flare === 4 ? 0 : v.streak) + (lens?.squeeze ? 0.4 * K : 0), haze = K * coat * 0.1 + (named ? 0 : v.veil * 0.6);
  const flare: LensFlare | null = named && (v.veil > 0 || v.ring > 0 || formula && (v.streak > 0 || v.ghost > 0)) ? {
    model: v.flare === 3 ? 1 : 0, k: formula ? [v.veil, v.streak, v.ghost] : [v.veil, 0, 0], ring: v.ring, size: v.size, ghostSize: v.ghostSize, tint: v.streakTint,
    optics: [Math.round(v.blades), v.ghostCa, Math.round(v.coat) - 1],
    // flBuoy()'s own numbers, then flFlare()'s.
    look: v.flare === 3 ? [209 / v.streakW, 0.22 * v.streakLen, 20, v.ghostGap] : [1 / v.streakW, 1.4 * v.streakLen, 20, v.ghostGap],
    style: [v.warmth, v.ghostBack],
  } : null;
  const round = v.stop < 0.5 ? 1 : 0.15, light = ghostK > 0 || star > 0 || streak > 0 || haze > 0 || v.mist > 0 || v.smudge > 0;
  return {
    on: !!lens && K > 0 || light || !!flare || v.bend !== 0 || v.vig > 0 || v.swirl > 0, light, ...w,
    ca: [(lens?.ca[0] ?? 0) * K, (lens?.ca[1] ?? 0) * K], vig: [b - v4, v4],
    rims: [rims[0] / s, rims[1] / s, rims[2] / s, rims[3] / s], blur, oval: lens?.squeeze ? 1 / lens.squeeze : 1,
    ghosts, ghostCa: v.ghostCa, haze, star, spikes, spikeCa: v.spikeCa, mist: v.mist,
    streak, streakLen: v.streakLen, streakTint: v.streakTint, smudge: v.smudge, dirt: [v.dirtScale, v.dirtArea, v.dirtSoft, v.dirtCut],
    named, iris: [2 * Math.PI / Math.max(3, blades), round], flare,
    taps: lensTaps(LENS_TAPS, blades, round), few: lensTaps(LENS_BLUR, blades, round),
  };
}

/** The dirt on the front glass: a map this wide and high, one byte a point. */
export const GRIME_W = 1024, GRIME_H = 512;
export function lensGrime(): Uint8Array {
  const map = new Float32Array(GRIME_W * GRIME_H);
  let seed = 0x1f123bb5;
  const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
  // Smooth noise from a 64 x 64 lattice: it breaks up every edge.
  const lattice = Float32Array.from({ length: 4096 }, rnd), ease = (t: number) => t * t * (3 - 2 * t);
  const noise = (x: number, y: number) => {
    const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j), at = (a: number, b: number) => lattice[(b & 63) * 64 + (a & 63)];
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };
  // One mark: an outline of its own, light in the middle, feathered to nothing.
  const mark = (r: number, k: number, soft: number) => {
    const x = rnd() * GRIME_W, y = rnd() * GRIME_H, long = 1 + 0.9 * rnd(), a = rnd() * 6.283, c = Math.cos(a), n = Math.sin(a);
    const [w2, w3, w5] = [0.3 * rnd(), 0.22 * rnd(), 0.1 * rnd()], [p2, p3, p5] = [6.283 * rnd(), 6.283 * rnd(), 6.283 * rnd()], R = r * long * 1.7, off = rnd() * 60;
    for (let j = Math.max(0, Math.floor(y - R)); j <= Math.min(GRIME_H - 1, y + R); j++) for (let i = Math.max(0, Math.floor(x - R)); i <= Math.min(GRIME_W - 1, x + R); i++) {
      const u = ((i - x) * c + (j - y) * n) / long, v = (j - y) * c - (i - x) * n, t = Math.atan2(v, u);
      const edge = r * (1 + w2 * Math.sin(2 * t + p2) + w3 * Math.sin(3 * t + p3) + w5 * Math.sin(5 * t + p5));
      const d = Math.hypot(u, v) / edge + (soft > 0.6 ? 0.5 * (noise(i * 0.05 + off, j * 0.05) - 0.5) : 0);
      if (d < 1) map[j * GRIME_W + i] += k * ease(Math.min(1, (1 - d) / soft)) * (soft > 0.6 ? 0.45 + 0.75 * noise(i * 0.09, j * 0.09 + off) : 1);
    }
  };
  // Grease in wide faint patches, then drops and dust in three sizes.
  for (let i = 0; i < 16; i++) mark(50 + 70 * rnd(), 0.035 + 0.05 * rnd(), 1);
  for (let i = 0; i < 70; i++) mark(7 + 20 * rnd() ** 2, 0.05 + 0.11 * rnd(), 0.85);
  for (let i = 0; i < 150; i++) mark(2 + 3 * rnd(), 0.08 + 0.16 * rnd(), 0.75);
  for (let i = 0; i < 320; i++) mark(0.9 + 1.1 * rnd(), 0.14 + 0.36 * rnd() ** 2, 0.6);
  return Uint8Array.from(map, x => Math.min(255, x * 255));
}

/** One line of light: its angle, how far the last pass spreads its colours, and each pass's step in pixels and light. */
export type LensLine = {
  a: number; ca: number; passes: { px: number; rgb: [number, number, number] }[];
  /** How fast the taps fade outward, and one over their sum. */
  fall: number; norm: number;
  /** The share of a wide light's own brightness that the line leaves out. */
  area: number;
};
/** Taps each way in one pass of a line. */
export const LINE_TAPS = 6;
// Red diffracts further than blue, so a spike runs from blue to red.
const SPECTRUM = [[0.55, 0.75, 1], [0.9, 1, 0.7], [1, 0.5, 0.22]], BLUE = [[0.5, 0.7, 1], [0.25, 0.5, 1], [0.12, 0.36, 1]];
/** The starburst's and the streak's lines, for a glare pass h pixels high. */
export function lensLines(s: LensShot, asp: number, h: number): LensLine[] {
  const half = Math.hypot(asp, 1) / 2 * h, out: LensLine[] = [];
  const add = (a: number, reach: number, k: number, grow: number, tint: number[][], ca = 0, area = 0, orders = false) => {
    // A step may grow 4.4 times a pass: the pass before fills the gap, so no bead shows.
    // Orders of diffraction are beads, so cloth takes wider gaps and fewer taps.
    const fall = orders ? 0.22 : 0.1, far = orders ? 3.6 : 4.4, most = orders ? 5 : 4.4;
    const last = Math.max(1.3, reach * half / far), n = Math.max(2, 1 + Math.ceil(Math.log(last / 1.3) / Math.log(most))), r = (last / 1.3) ** (1 / (n - 1));
    let all = 1;
    for (let i = 1; i <= LINE_TAPS; i++) all += 2 * Math.exp(-fall * i * i);
    out.push({ a, ca, fall, norm: 1 / all, area, passes: Array.from({ length: n }, (_, i) => {
      const at = i / (n - 1) * 2, j = Math.min(1, Math.floor(at)), f = at - j;
      return { px: 1.3 * r ** i / (orders && i && i < n - 1 ? 1 + 1.2 * ca : 1), rgb: tint[j].map((x, c) => (x + (tint[j + 1][c] - x) * f) * k * grow ** i) as [number, number, number] };
    }) });
  };
  const tint = (k: number) => SPECTRUM.map(c => c.map(x => 1 + (x - 1) * s.spikeCa * k));
  // Each pass of a spike holds less light than the one before, so it tapers to nothing.
  // A wide light blurs its own spikes away, so a window or a white wall draws few.
  if (s.star > 0) for (const l of s.spikes) add(l.a, l.reach, s.star * l.k * (l.orders ? 0.18 : 0.26), l.orders ? 1.15 : 0.8, tint(l.orders ? 0.5 : 1), s.spikeCa, l.orders ? 0 : 0.85, l.orders);
  if (s.streak > 0) add(0, 1.3 * s.streakLen, s.streak * 0.42, 1.4, BLUE.map(c => c.map(x => 1 + (x - 1) * s.streakTint)));
  return out;
}

/** The glow's pyramid: each level holds the one before it at half size, and level 0 is the bright light. */
export const GLOW_LEVELS = 8;
/** The share of each level in three blurs: diffusion and haze; light on the dirt; halation. w and h are level 0's. */
export type LensGlow = { veil: Float32Array; lit: Float32Array; skin: Float32Array };
export function lensGlow(s: Pick<LensShot, 'mist' | 'haze' | 'smudge' | 'dirt'>, hal: number, reach: number, w: number, h: number): LensGlow {
  const none = () => new Float32Array(GLOW_LEVELS + 1), out = { veil: none(), lit: none(), skin: none() };
  const top = Math.min(GLOW_LEVELS, Math.floor(Math.log2(Math.max(w, h, 2))));
  // A blur of px pixels falls between two levels; level l alone blurs by 0.76 * 2^l.
  const put = (to: Float32Array, px: number, k: number) => {
    const l = Math.min(top, Math.max(1, Math.log2(Math.max(px, 1) / 0.764))), i = Math.min(top - 1, Math.floor(l));
    to[i] += k * (i + 1 - l); to[i + 1] += k * (l - i);
  };
  if (s.mist > 0) for (const [r, k] of [[0.005, 0.1], [0.014, 0.16], [0.035, 0.2], [0.085, 0.22]]) put(out.veil, r * h, k * s.mist);
  if (s.haze > 0) for (const [r, k] of [[0.08, 0.1], [0.22, 0.16]]) put(out.veil, r * h, k * s.haze);
  if (s.smudge > 0) { put(out.lit, 0.047 * s.dirt[1] * w, 0.5); put(out.lit, 0.15 * s.dirt[1] * w, 1.6); }
  // The film base sends light back as a tight core and a wide skirt.
  if (hal > 0) { put(out.skin, 0.95 * reach * w, 0.65); put(out.skin, 2.47 * reach * w, 0.5); }
  return out;
}

/** Where a light at screen UV (0,0 bottom left) shows once the lens has bent the picture. */
export function lensPlace(s: LensShot, at: readonly [number, number], asp: number): [number, number] {
  const hd = Math.hypot(asp, 1) / 2, tx = (at[0] - 0.5) * asp / hd, ty = (at[1] - 0.5) / hd;
  let x = tx, y = ty;
  for (let i = 0; i < 12; i++) { const [a, b] = lensWarp(s, x, y); x += (tx - a) * 0.8; y += (ty - b) * 0.8; }
  return [x * hd / asp + 0.5, y * hd + 0.5];
}

/** One named light as the shaders take it: its place on the bent picture, its radius and strength, its shape and its colour. */
export type LensKey = { x: number; y: number; r: number; k: number; size: number; kind: 0 | 2; len: number; turn: number; col: readonly [number, number, number] };
export function lensKeys(s: LensShot, lights: readonly LensLight[], asp: number): LensKey[] {
  if (!s.named) return [];
  return lights.filter(l => l.k > 0).slice(0, LENS_LIGHTS).map(l => {
    const [x, y] = lensPlace(s, l.at, asp);
    return { x, y, r: Math.max(0.009, l.r ?? 0), k: l.k, size: l.size ?? 1, kind: l.len ? 2 : 0, len: l.len ?? 0, turn: l.turn ?? 0, col: l.col ?? [1, 1, 1] };
  });
}
