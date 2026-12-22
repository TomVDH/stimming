// Lens: what real glass does to a picture. The table and the maths; no renderer.
// tools/lenstrace.mjs traces each lens from its patent and writes the table below.
// Film draws it: filmcam-gl.ts on raw WebGL2, filmcam-tsl.ts on WebGPURenderer.
// Both load only when a lens knob is on. The knobs are LensLook in lens-fx.ts.
//
// Lengths are shares of the frame's half diagonal: r is 0 in the middle and 1 in the corner.
import { LENS_LIGHTS, type LensLight, type LensLook } from './lens-fx.js';
import type { StarSpec } from './starburst.js';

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
// The share of a ghost's light that bare, coated and multicoated glass sends back, eased for a screen.
const COAT = [2.5, 1, 0.3] as const;

/** A straight ray of light through a source: a spike or a streak. */
export type LensRay = {
  /** Its angle, its light at the source, its reach each way and its width, in frame heights. */
  a: number; k: number; reach: number; w: number;
  /** The distance between diffraction orders, in frame heights; 0 draws a smooth ray. */
  gap: number;
  /** Dispersion, then the two numbers of its falloff, then its anamorphic blue. */
  ca: number; fall: readonly [number, number]; blue: number;
  /** A faint wide skirt beside the line. */
  skirt: number;
};
/** A simulated starburst at a named light: its picture, strength, reach and blur in frame heights, and turn. */
export type LensStar = { spec: StarSpec; k: number; reach: number; blur: number; turn: number };
/** What one flare look draws. Highlights draw it from the picture, a named light from its place. */
export type FlareShot = {
  /** True when only the named lights flare. */
  named: boolean;
  /** m, b, and the light as RGB, for each of LENS_GHOSTS. */
  ghosts: readonly { m: number; b: number; rgb: readonly [number, number, number] }[];
  /** Any ghost to draw; how far red and blue part along a ghost's line. */
  ghostOn: boolean; ghostCa: number;
  rays: readonly LensRay[];
  /** The starbursts of a named light. Highlights draw spikes as rays. */
  stars: readonly LensStar[];
  /** The traced veil and ring, or the complete formula flare. */
  flare: LensFlare | null;
};
/** The numbers both shaders take. */
export type LensShot = FlareShot & {
  /** Anything to draw at all. */
  on: boolean;
  dist: readonly number[]; distK: number; bend: number; fit: number; wide: readonly number[];
  ca: readonly [number, number];
  /** The corner's darkness: 1 + x r² + y r⁴. */
  vig: readonly [number, number];
  rims: readonly number[]; blur: readonly [number, number]; oval: number;
  haze: number; mist: number;
  /** The dirt: its light, then its scale, reach, blur and contrast. */
  smudge: number; dirt: readonly [number, number, number, number];
  /** A ghost of a named light: the angle of one blade, and how round its edge is. */
  iris: readonly [number, number];
  /** Points on the aperture: LENS_TAPS for a ghost, LENS_BLUR for the corner. */
  taps: Float32Array; few: Float32Array;
};

/** Scale Lens amounts to flFlare and flBuoy gains, in veil, streak, ghost order. */
export const FORMULA_GAIN = { 2: [0.75, 0.7, 4], 3: [0.4, 0.7, 0.15] } as const;
/** Traced lights bypass flLens(). Model 0 is Spherical, 1 is Anamorphic. */
export type LensFlare = {
  traced: boolean;
  cinema: [number, number];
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

/** How much further red and blue diffract than green at dispersion 1. */
export const RAY_SPREAD = [0.3, 0, -0.26] as const;
/** How far one order smears over the band of a channel, and the width of the source's own order. */
export const RAY_ORDER = [0.07, 0.05] as const;
/** The light of a ray at t frame heights from its source, before its blue. Both shaders hold a twin. */
export function rayLight(r: LensRay, t: number): [number, number, number] {
  return RAY_SPREAD.map(d => {
    const s = 1 + d * r.ca, x = t / (r.reach * s), e = r.k * Math.exp(-r.fall[0] * x) / (1 + r.fall[1] * x) / s;
    if (!(r.gap > 0)) return e;
    const n = t / (r.gap * s), sharp = 1 / (39.478 * ((RAY_ORDER[0] * n) ** 2 + RAY_ORDER[1] ** 2));
    return e * Math.exp(sharp * (Math.cos(2 * Math.PI * n) - 1));
  }) as [number, number, number];
}
const BLADE = [3, 10] as const, MESH = [1.9, 2] as const, STREAK = [2.5, 3] as const;
/** The spikes of one source. Parallel edges share a line, so an odd blade count gives twice the spikes. */
export function lensSpikes(v: LensLook, blades: number, star: number, tall: number): LensRay[] {
  if (!(star > 0)) return [];
  // An anamorphic lens squeezes the picture, and the projector widens the flare with it.
  const wide = squeezeOf(v);
  return spikeRays(v, blades, star, tall).map(r => {
    const x = Math.cos(r.a) * wide, y = Math.sin(r.a), k = Math.hypot(x, y);
    return wide === 1 ? r : { ...r, a: Math.atan2(y, x), reach: r.reach * k, gap: r.gap * k };
  });
}
/** How much wider than tall the lens draws its flare: 1 for a spherical lens. */
export const squeezeOf = (v: LensLook): number => (v.lens > 0 ? LENSES[Math.round(v.lens) - 1]?.squeeze ?? 1 : 1);
function spikeRays(v: LensLook, blades: number, star: number, tall: number): LensRay[] {
  const turn = v.spikeTurn * Math.PI / 180, up = Math.PI / 2;
  // reach runs in half diagonals; tall turns it into frame heights.
  const fan = (n: number, a0: number, k: number, reach: number, o: Partial<LensRay> = {}): LensRay[] =>
    Array.from({ length: n }, (_, i) => ({ a: a0 + turn + i * Math.PI / n, k: k * star, reach: reach * v.spikeLen * tall, w: 0.0016 * v.spikeW, gap: 0, ca: v.spikeCa, fall: BLADE, blue: 0, skirt: 0, ...o }));
  switch (v.flare === 4 ? 6 : Math.round(v.spikes)) {
    // A cross-screen filter's grooves: 4, 6 or 8 points.
    case 1: return fan(2, Math.PI / 4, 0.9, 0.42);
    case 2: return fan(3, up, 0.8, 0.42);
    case 3: return fan(4, up, 0.7, 0.42);
    // Four vanes hold a reflector's second mirror.
    case 4: return fan(2, up, 1, 0.55);
    // Hexagonal mirror segments, and the strut that adds the short pair.
    case 5: return [...fan(3, up, 1, 0.5), ...fan(1, 0, 0.45, 0.24)];
    // Two sheer cloths, a cross for each: Moire veils' distances.
    case 6: {
      const mesh = { w: 0.0022 * v.spikeW, fall: MESH };
      return [
        ...fan(2, 0, 0.6, 0.49, { ...mesh, gap: 0.14 * v.spikeGap }),
        ...v.twistK > 0 ? fan(2, -v.spikeTwist * Math.PI / 180, 0.6 * v.twistK, 0.49, { ...mesh, reach: 0.49 * v.twistLen * tall, gap: 0.14 * v.twistGap, ca: v.twistCa }) : [],
      ];
    }
    default: return fan(blades % 2 ? blades : blades / 2, up + 0.2, 1, 0.22 + 0.04 * v.stop);
  }
}

/** The light of a starburst at strength 1. */
const STAR_LIT = 0.016;
/** The simulated starbursts of a named light: one, or two where the mesh has a second layer. */
export function lensStars(v: LensLook, blades: number, tall: number): LensStar[] {
  if (!(v.star > 0)) return [];
  const source = v.flare === 4 ? 6 : Math.round(v.spikes), turn = v.spikeTurn * Math.PI / 180, blur = 0.0009 * v.spikeW;
  // A smaller aperture spreads its pattern wider, and its edges straighten.
  const spec = { source, blades, round: 0.06 - 0.008 * v.stop, ca: v.spikeCa, gap: 0.23 * v.spikeGap };
  const one = { spec, k: v.star * STAR_LIT, reach: 0.6 * tall * v.spikeLen * (source ? 1 : 2 ** (v.stop / 8)), blur, turn };
  if (source !== 6 || !(v.twistK > 0)) return [one];
  return [one, { spec: { ...spec, ca: v.twistCa, gap: 0.23 * v.twistGap }, k: one.k * v.twistK, reach: 0.6 * tall * v.twistLen, blur, turn: turn - v.spikeTwist * Math.PI / 180 }];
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

  const blur: [number, number] = [(lens?.blur[0] ?? 0) * K * s + 0.04 * v.swirl, (lens?.blur[1] ?? 0) * K * s + 0.006 * v.swirl];
  const flare = flareShot(v, asp), haze = flare.named ? 0 : v.veil * 0.6 * coat ** 0.7, round = v.stop < 0.5 ? 1 : 0.15;
  return {
    ...flare, ...w,
    on: !!lens && K > 0 || flare.ghostOn || flare.rays.length + flare.stars.length > 0 || haze > 0 || v.mist > 0 || v.smudge > 0 || !!flare.flare || v.bend !== 0 || v.vig > 0 || v.swirl > 0,
    ca: [(lens?.ca[0] ?? 0) * K, (lens?.ca[1] ?? 0) * K], vig: [b - v4, v4],
    rims: [rims[0] / s, rims[1] / s, rims[2] / s, rims[3] / s], blur, oval: lens?.squeeze ? 1 / lens.squeeze : 1,
    haze, mist: v.mist, smudge: v.smudge, dirt: [v.dirtScale, v.dirtArea, v.dirtSoft, v.dirtCut],
    iris: [2 * Math.PI / Math.max(3, blades), round],
    taps: lensTaps(LENS_TAPS, blades, round), few: lensTaps(LENS_BLUR, blades, round),
  };
}

/**
 * Turns the flare's knobs into ghosts, rays and the formula's numbers.
 * Each part has one amount, and 0 turns that part off: a lens shapes a part, and never adds one.
 */
export function flareShot(v: LensLook, asp: number): FlareShot {
  const lens = v.lens > 0 ? LENSES[Math.round(v.lens) - 1] : undefined, tall = Math.hypot(asp, 1) / 2;
  const s = 2 ** (-v.stop / 2), blades = Math.round(v.blades) >= 3 ? Math.round(v.blades) : lens?.blades ?? 6, coat = COAT[Math.round(v.coat)] ?? 1;
  // Ghosts shrink as the aperture closes, and the brightest one sets the scale.
  // A formula flare draws its own in their place.
  const formula = v.flare === 2 || v.flare === 3, named = v.flare > 0;
  const ghostK = formula ? 0 : v.ghost * 0.3 * coat ** 0.7, src = lens ?? LENSES[3];
  const seen = src.ghosts.map(([m, b0, k, ...c]) => {
    // Compress defocus without flattening distinct reflections into one disc.
    const r = b0 * s, b = named ? 0.004 + r / (7 + 3.5 * r) : Math.min(0.32, Math.max(0.02, r));
    return { m, b, k: k / (r * r + 0.01), c };
  });
  const top = Math.max(...seen.map(g => g.k));
  const white = v.coat < 0.5 ? 0.75 : 0;
  const film = v.coat > 0 && v.coatNm > 0, nm = (i: number) => Math.max(0, v.coatNm + v.coatVar * toss(i));
  const ghosts = seen.map((g, i) => {
    const own = film ? coatColour(nm(i * 2), nm(i * 2 + 1)) : g.c, mean = (own[0] + own[1] + own[2]) / 3, sat = film ? v.coatSat : 1;
    const m = 1 + (g.m - 1) * v.ghostGap, k = (g.k / top) ** (named ? 0.5 : 0.7) * Math.min(1, 0.1 / g.b) ** 0.7 * ghostK * (g.m > 1 ? v.ghostBack : 1);
    // A ghost at the frame's centre would divide by nothing.
    const at = Math.abs(m) < 0.02 ? 0.02 : m;
    return { m: at, b: g.b * v.ghostSize, rgb: own.map(x => (x + (mean - x) * (1 - sat) + (1 - x) * white) * k) as [number, number, number] };
  });
  const rays = named ? [] : lensSpikes(v, blades, v.star, tall), stars = named ? lensStars(v, blades, tall) : [], streak = formula ? 0 : v.streak;
  if (streak > 0) rays.push({ a: 0, k: 1.3 * streak, reach: 1.3 * v.streakLen * tall, w: 0.0016 * v.streakW, gap: 0, ca: 0, fall: STREAK, blue: v.streakTint, skirt: 0.12 });
  // An amount of 1 looks as strong in each type.
  const even = FORMULA_GAIN[v.flare === 3 ? 3 : 2];
  const flare: LensFlare | null = named && (v.veil > 0 || v.ring > 0 || formula && (v.streak > 0 || v.ghost > 0)) ? {
    traced: !formula,
    cinema: [v.streakEcho, v.ghostOval],
    model: v.flare === 3 ? 1 : 0, k: formula ? [v.veil * even[0], v.streak * even[1], v.ghost * even[2]] : [v.veil * coat ** 0.7, 0, 0], ring: v.ring, size: v.size, ghostSize: v.ghostSize, tint: v.streakTint,
    optics: [Math.round(v.blades), v.ghostCa, Math.round(v.coat) - 1],
    // flBuoy()'s own numbers, then flFlare()'s.
    look: v.flare === 3 ? [209 / v.streakW, 0.22 * v.streakLen, 20, v.ghostGap] : [1 / v.streakW, 1.4 * v.streakLen, 20, v.ghostGap],
    style: [v.warmth, v.ghostBack],
  } : null;
  return { named, ghosts, ghostOn: ghostK > 0, ghostCa: v.ghostCa, rays, stars, flare };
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

/** A ray drawn from the highlights: blurs along its angle, each wider, and the share of each in the sum. */
export type LensLine = {
  a: number;
  /** The step of each blur, in pixels, and its light as RGB. */
  px: number[]; rgb: [number, number, number][];
  /** The share of a wide light's own brightness that the line leaves out. */
  area: number;
  /** Woven mesh: the pixels from order to order, the spread of one, and the light of the first LINE_ORDERS. */
  gap: number; fan: number; orders: number[];
};
/** Taps each way in one blur, how fast they fade, and one over their sum. */
export const LINE_TAPS = 6, LINE_FALL = 0.1;
export const LINE_NORM = 1 / Array.from({ length: LINE_TAPS }, (_, i) => 2 * Math.exp(-LINE_FALL * (i + 1) ** 2)).reduce((a, b) => a + b, 1);
/** Blurs in one line at most, and the orders of diffraction it draws. */
export const LINE_STEPS = 6, LINE_ORDERS = 4;
/** The light of a ray at strength 1: for each frame height of highlight, and at a named light. */
const LINE_LIT = 7.3;
export const KEY_RAY = 1.5;
/** The streak's blue, at the source and at the far end. */
export const RAY_BLUE = [[0.5, 0.7, 1], [0.12, 0.36, 1]] as const;
// A blur of step 1 spreads by this many pixels.
const SIGMA = Math.sqrt(0.5 / LINE_FALL);
/** The rays as blurs, for a glare pass h pixels high. Their sum follows rayLight(), so no pass shows. */
export function lensLines(rays: readonly LensRay[], h: number): LensLine[] {
  return rays.map(r => {
    // A wide light blurs its own spikes away, so a window or a white wall draws few.
    const area = r.gap > 0 || r.skirt > 0 ? 0 : 0.85, first = 1.3;
    if (r.gap > 0) {
      const gap = r.gap * h, px = [first, first * 2.6, first * 6.8], bare = { ...r, gap: 0, ca: 0 };
      const part = (n: number) => rayLight(bare, n * r.gap)[1] * LINE_LIT * r.gap * 2.507 * Math.min(0.4, Math.hypot(RAY_ORDER[0] * n, RAY_ORDER[1]));
      const own = part(0) / 2;
      return { a: r.a, px, rgb: [[own, own, own], [own, own, own], [0, 0, 0]], area, gap, fan: 0.28 * r.ca, orders: Array.from({ length: LINE_ORDERS }, (_, i) => part(i + 1)) };
    }
    const last = Math.max(first * 2, r.reach * h * 0.45 / SIGMA), n = Math.min(LINE_STEPS, Math.max(2, 1 + Math.ceil(Math.log(last / first) / Math.log(2.6)))), grow = (last / first) ** (1 / (n - 1));
    const px = Array.from({ length: n }, (_, i) => first * grow ** i), sigma = px.map((_, i) => SIGMA * Math.hypot(...px.slice(0, i + 1)));
    // Find the mix of Gaussians that gives the ray: scale each by its error, again and again.
    const t0 = sigma[0] * 0.5, at = Array.from({ length: 48 }, (_, i) => t0 * (r.reach * h * 1.2 / t0) ** (i / 47)), want = at.map(t => rayLight(r, t / h));
    const bell = at.map(t => sigma.map(q => Math.exp(-t * t / (2 * q * q)) / (2.507 * q)));
    const rgb = px.map(() => [0, 0, 0] as [number, number, number]);
    for (let c = 0; c < 3; c++) {
      let w = sigma.map(q => q * want[0][c]);
      for (let pass = 0; pass < 80; pass++) {
        const have = bell.map(b => b.reduce((sum, x, j) => sum + x * w[j], 1e-12));
        w = w.map((x, j) => {
          let up = 0, all = 0;
          bell.forEach((b, i) => { const share = b[j] / have[i]; up += share * want[i][c] / have[i]; all += share; });
          return all > 0 ? x * up / all : x;
        });
      }
      w.forEach((x, i) => { const b = RAY_BLUE[0][c] + (RAY_BLUE[1][c] - RAY_BLUE[0][c]) * i / (n - 1); rgb[i][c] = x / h * LINE_LIT * (1 + (b - 1) * r.blue); });
    }
    return { a: r.a, px, rgb, area, gap: 0, fan: 0, orders: Array(LINE_ORDERS).fill(0) };
  });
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

/** Where a light at screen UV (0,0 bottom left) shows once the lens has bent the picture: lensWarp() backward. */
export function lensPlace(s: Pick<LensShot, 'dist' | 'distK' | 'bend' | 'fit' | 'wide'>, at: readonly [number, number], asp: number): [number, number] {
  const hd = Math.hypot(asp, 1) / 2, tx = (at[0] - 0.5) * asp / hd, ty = (at[1] - 0.5) / hd, far = Math.hypot(tx, ty);
  if (far < 1e-9) return [0.5, 0.5];
  // Down the light's own line first: walk out to the first crossing, then halve.
  const out = (r: number) => { const [a, b] = lensWarp(s, tx / far * r, ty / far * r); return (a * tx + b * ty) / far; };
  let lo = 0, hi = 0.05;
  while (out(hi) < far && hi < 12) { lo = hi; hi += 0.05; }
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (out(m) < far) lo = m; else hi = m; }
  let x = tx / far * hi, y = ty / far * hi;
  // A cylinder bends the line itself: Newton's method takes out what is left.
  for (let i = 0; i < 6 && (s.wide[0] || s.wide[1]); i++) {
    const e = 1e-4, [a, b] = lensWarp(s, x, y), [ax, bx] = lensWarp(s, x + e, y), [ay, by] = lensWarp(s, x, y + e);
    const j = [(ax - a) / e, (ay - a) / e, (bx - b) / e, (by - b) / e], det = j[0] * j[3] - j[1] * j[2];
    if (Math.abs(det) < 1e-6) break;
    x -= ((a - tx) * j[3] - (b - ty) * j[1]) / det;
    y -= ((b - ty) * j[0] - (a - tx) * j[2]) / det;
  }
  return [x * hd / asp + 0.5, y * hd + 0.5];
}

/** Streaks, starbursts and ghosts that the named lights may draw together. */
export const LENS_RAYS = LENS_LIGHTS, LENS_STARS = LENS_LIGHTS * 2, KEY_GHOSTS = LENS_GHOSTS * LENS_LIGHTS;
/** The named lights, ready for a shader. Every array holds 4 numbers an entry, and serves every frame. */
export type FlarePack = {
  /** Lights, streaks, starbursts and ghosts in use, and whether any light has a formula flare. */
  lights: number; rays: number; stars: number; ghosts: number; formula: boolean;
  /** x, y, radius, strength; kind, half length, turn, size; colour and model, -1 for none. */
  key: Float32Array; at: Float32Array; col: Float32Array;
  /** Veil, streak, ghosts, ring; blades, dispersion, coat, blue; look; warmth, rear ghosts, ghost size, traced. */
  amt: Float32Array; opt: Float32Array; look: Float32Array; style: Float32Array; cinema: Float32Array;
  /** A ray: its light, cosine, sine, strength; reach, gap, dispersion, width; falloff, blue, skirt. */
  rayA: Float32Array; rayB: Float32Array; rayC: Float32Array;
  /** A starburst: light, turn, layer, strength; reach, core, skirt, aperture flag. */
  starA: Float32Array; starB: Float32Array;
  /** A ghost: colour and its light; magnification, radius, dispersion, penumbra. */
  ghostA: Float32Array; ghostB: Float32Array;
};
export function flarePack(): FlarePack {
  const v = (n: number) => new Float32Array(n * 4), L = LENS_LIGHTS;
  return {
    lights: 0, rays: 0, stars: 0, ghosts: 0, formula: false, key: v(L), at: v(L), col: v(L), amt: v(L), opt: v(L), look: v(L), style: v(L), cinema: v(L),
    rayA: v(LENS_RAYS), rayB: v(LENS_RAYS), rayC: v(LENS_RAYS), starA: v(LENS_STARS), starB: v(LENS_STARS), ghostA: v(KEY_GHOSTS), ghostB: v(KEY_GHOSTS),
  };
}
/**
 * Fills the pack: every light when the lens's own type names lights, else those with a look of their own.
 * layer gives the place of a starburst's picture.
 * kept holds the shot of each own look; the caller empties it when the lens or the frame's shape changes.
 */
export function packFlares(p: FlarePack, s: LensShot, v: LensLook, lights: readonly LensLight[], asp: number, kept: Map<object, FlareShot>, layer: (s: StarSpec) => number): FlarePack {
  p.lights = p.rays = p.stars = p.ghosts = 0;
  p.formula = false;
  for (const l of lights) {
    if (p.lights === LENS_LIGHTS) break;
    if (!(l.k > 0) || !s.named && !l.look) continue;
    let f: FlareShot = s;
    if (l.look) {
      // One light cannot flare as Highlights: it takes the traced lens at its place.
      const o = { ...v, ...l.look };
      f = kept.get(l.look) ?? flareShot({ ...o, flare: o.flare || 1 }, asp);
      kept.set(l.look, f);
    }
    const n = p.lights++, i = n * 4, [x, y] = lensPlace(s, l.at, asp), c = l.col ?? [1, 1, 1], g = f.flare, size = Math.max(0.001, l.size ?? 1);
    const radius = Math.max(0, l.r ?? 0);
    p.key.set([x, y, radius, l.k], i);
    p.at.set([l.len ? 2 : 0, l.len ?? 0, l.turn ?? 0, size * (g?.size ?? 1)], i);
    p.col.set([c[0], c[1], c[2], g ? g.model : -1], i);
    if (g) {
      p.formula = true;
      p.amt.set([g.k[0], g.k[1], g.k[2], g.ring], i);
      p.opt.set([g.optics[0], g.optics[1], g.optics[2], g.tint], i);
      p.look.set(g.look, i);
      p.style.set([g.style[0], g.style[1], g.ghostSize, +g.traced], i);
      p.cinema.set(g.cinema, i);
    }
    for (const r of f.rays) {
      if (p.rays === LENS_RAYS) break;
      const j = p.rays++ * 4;
      p.rayA.set([n, Math.cos(r.a), Math.sin(r.a), r.k * KEY_RAY], j);
      p.rayB.set([r.reach * size, r.gap * size, r.ca, r.w], j);
      p.rayC.set([r.fall[0], r.fall[1], r.blue, r.skirt], j);
    }
    for (const r of f.stars) {
      if (p.stars === LENS_STARS) break;
      const j = p.stars++ * 4;
      p.starA.set([n, r.turn, layer(r.spec), r.k], j);
      // Resolve the bright core separately from the whole luminous disc.
      const core = Math.hypot(r.blur, radius * 0.09), skirt = Math.hypot(r.blur * 2, radius * 0.55);
      p.starB.set([r.reach * size, core, skirt, r.spec.source === 0 ? 1 : 0], j);
    }
    if (f.ghostOn) for (const q of f.ghosts) {
      if (!(q.rgb[1] > 0)) continue;
      const j = p.ghosts++ * 4;
      // The projected source widens the reflection and dilutes its light.
      const b = q.b * size, spread = radius * Math.abs(q.m) * 2 / Math.hypot(asp, 1);
      const image = Math.hypot(b, spread), gain = (b / image) ** 2;
      p.ghostA.set([q.rgb[0] * gain, q.rgb[1] * gain, q.rgb[2] * gain, n], j);
      p.ghostB.set([q.m, image, f.ghostCa, 0.035 + 0.5 * spread / image], j);
    }
  }
  return p;
}
