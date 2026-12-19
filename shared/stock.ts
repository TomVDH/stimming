// Stock: what real film and real sensors do to a picture. Tables and maths; no renderer.
// filmcam-gl.ts and filmcam-tsl.ts draw it; film.ts holds the knobs (FilmMedium).
//
// The film numbers come from the makers' data sheets (CREDITS.md):
// the density curve in stops round mid-grey, and the grain each colour layer has.
// The sheets give no number for colour strength: sat, lo and hi are set by eye.
// The sensor numbers are measured electrons (photonstophotos.net).
import type { FilmLook, FilmMedium } from './film.js';

type RGB = readonly [number, number, number];
export type Stock = {
  name: string; hint: string;
  kind: 'negative' | 'slide' | 'mono';
  /** Density a stop of light adds, on the straight part of the curve. */
  slope: number;
  /** Stops from mid-grey to where the curve lifts off, and how softly it does. */
  toe: number; toeS: number;
  /** Stops from mid-grey to where the curve levels, and how softly it does. */
  top: number; topS: number;
  /** Grain in each layer: rms density times 1000 through a 48 micron hole. */
  rms: RGB;
  /** Colour strength, then the tint of the shadows and of the highlights. */
  sat: number; lo: RGB; hi: RGB;
  /** Halation against a plain film: cinema film has a black back that stops it. */
  hal: number;
  /** How far the dyes fade with age. */
  fade: number;
};
const N: RGB = [1, 1, 1];

/** The stocks, in the order of STOCK_NAMES. */
export const STOCKS: readonly Stock[] = [
  { name: '50D', hint: 'ISO 50 daylight motion picture negative, ECN-2. Gamma 0.66, rms 4.8 / 4.7 / 8.5.', kind: 'negative', slope: 0.2, toe: -4.3, toeS: 0.7, top: 6, topS: 1, rms: [4.8, 4.7, 8.5], sat: 1.08, lo: [0.98, 1, 1.02], hi: [1.01, 1, 0.98], hal: 0.35, fade: 1 },
  { name: '250D', hint: 'ISO 250 daylight motion picture negative, ECN-2. Gamma 0.58, rms 5.5 / 7 / 14.', kind: 'negative', slope: 0.175, toe: -4.5, toeS: 0.7, top: 6.7, topS: 1, rms: [5.5, 7, 14], sat: 1.04, lo: [0.98, 1, 1.02], hi: [1.01, 1, 0.98], hal: 0.35, fade: 1 },
  { name: '500T', hint: 'ISO 500 tungsten motion picture negative, ECN-2. Gamma 0.60, rms 7 / 8 / 20.', kind: 'negative', slope: 0.18, toe: -4.5, toeS: 0.7, top: 6.7, topS: 1, rms: [7, 8, 20], sat: 0.96, lo: [0.94, 1, 1.07], hi: [1.02, 1, 0.97], hal: 0.35, fade: 1 },
  { name: 'Double-X', hint: 'ISO 250 panchromatic motion picture negative, D-96. Gamma 0.64, rms 14.', kind: 'mono', slope: 0.193, toe: -3.7, toeS: 0.9, top: 9, topS: 1, rms: [14, 14, 14], sat: 0, lo: N, hi: N, hal: 0.9, fade: 0 },
  { name: 'Portra 400', hint: 'ISO 400 daylight still negative, C-41. Gamma 0.56, rms 6.5 / 8 / 16.', kind: 'negative', slope: 0.169, toe: -4.2, toeS: 0.6, top: 9, topS: 1, rms: [6.5, 8, 16], sat: 0.94, lo: [1.01, 1, 0.99], hi: [1.03, 1, 0.94], hal: 0.6, fade: 0.8 },
  { name: 'Ektar 100', hint: 'ISO 100 daylight still negative, C-41. Gamma 0.56, rms 3.3 / 4 / 8.', kind: 'negative', slope: 0.17, toe: -4.4, toeS: 0.8, top: 7.5, topS: 2, rms: [3.3, 4, 8], sat: 1.28, lo: [0.97, 1, 1.04], hi: [1.02, 1, 0.99], hal: 0.6, fade: 0.8 },
  { name: 'Kodachrome 64', hint: 'ISO 64 daylight reversal, K-14. Gamma 2.2, rms 10.', kind: 'slide', slope: 0.66, toe: -3.6, toeS: 0.6, top: 1.4, topS: 1, rms: [10, 10, 10], sat: 1.14, lo: [1.03, 0.99, 0.97], hi: [1.02, 1, 0.97], hal: 0.4, fade: 0.15 },
  { name: 'Velvia 50', hint: 'ISO 50 daylight reversal, E-6. Gamma 2.3, rms 9.', kind: 'slide', slope: 0.69, toe: -4.2, toeS: 0.4, top: 1.1, topS: 1, rms: [9, 9, 9], sat: 1.45, lo: [1, 0.97, 1.05], hi: [1.01, 1, 0.99], hal: 0.4, fade: 0.6 },
  { name: 'Provia 100F', hint: 'ISO 100 daylight reversal, E-6. Gamma 2.2, rms 8.', kind: 'slide', slope: 0.66, toe: -4.1, toeS: 0.5, top: 1.1, topS: 1, rms: [8, 8, 8], sat: 1.12, lo: [0.99, 0.99, 1.04], hi: [0.99, 1, 1.02], hal: 0.4, fade: 0.6 },
  { name: 'Tri-X 400', hint: 'ISO 400 panchromatic still negative, T-Max developer. Gamma 0.61, rms 17.', kind: 'mono', slope: 0.184, toe: -4.2, toeS: 0.9, top: 9, topS: 1, rms: [17, 17, 17], sat: 0, lo: N, hi: N, hal: 0.6, fade: 0 },
  { name: '800T', hint: '500T without its remjet backing, rated ISO 800, C-41: strong halation.', kind: 'negative', slope: 0.185, toe: -4.2, toeS: 0.7, top: 6.7, topS: 1, rms: [8, 9, 22], sat: 1.02, lo: [0.92, 1, 1.09], hi: [1.02, 1, 0.97], hal: 3, fade: 1 },
];

/** The film's width in mm, in the order of GAUGE_NAMES. A small frame is enlarged more. */
export const GAUGES: readonly { mm: number; hint: string }[] = [
  { mm: 5.79, hint: '5.79 mm frame width.' },
  { mm: 12.52, hint: 'Super 16: 12.52 mm frame width.' },
  { mm: 24.89, hint: 'Super 35, 4-perf: 24.89 mm frame width.' },
  { mm: 36, hint: '135, 8-perf: 36 mm frame width.' },
  { mm: 52.5, hint: '5-perf 65 mm: 52.5 mm frame width.' },
  { mm: 70.4, hint: '15-perf 65 mm: 70.4 mm frame width.' },
];

export type Sensor = {
  name: string; hint: string;
  /** Electrons a pixel holds at its lowest ISO, that ISO, and its pixels in millions. */
  full: number; base: number; mp: number;
  /** Read noise in electrons: the part that stays, and the part that ISO 100 adds. */
  read: readonly [number, number];
  /** From this ISO on, a second gain with its own read noise. */
  dual?: readonly [iso: number, stays: number, adds: number];
  sat: number;
};
/** The sensors, in the order of SENSOR_NAMES. */
export const SENSORS: readonly Sensor[] = [
  { name: 'Full frame', hint: 'Sony A7 III: 24 MP, 95,764 e\u2212 full well, dual gain at ISO 640.', full: 95764, base: 100, mp: 24.2, read: [4.7, 4.3], dual: [640, 1.1, 6], sat: 1 },
  { name: 'Low light', hint: 'Sony A7S III: 12 MP, 187,035 e\u2212 full well, dual gain at ISO 1600.', full: 187035, base: 100, mp: 12.1, read: [9.2, 9.3], dual: [1600, 0.82, 12.4], sat: 1 },
  // 2.36 electrons a count over 12 bits less the black level.
  { name: 'Phone', hint: 'Sony IMX477: 12 MP, 1.55 \u00b5m pixels, 9,060 e\u2212 full well.', full: 9060, base: 100, mp: 12.3, read: [3.06, 0], sat: 1.12 },
  // No full well is published: the A7 III's, scaled to a lowest ISO of 250.
  { name: 'Global shutter', hint: 'Sony A9 III: 25 MP, base ISO 250, dual gain at ISO 800. No rolling shutter.', full: 38300, base: 250, mp: 24.6, read: [5.8, 6.8], dual: [800, 2.38, 0], sat: 1 },
  { name: 'CCD', hint: 'Nikon D200: 10 MP CCD, 29,273 e\u2212 full well, 13 e\u2212 read noise at every ISO.', full: 29273, base: 100, mp: 10, read: [13, 8.8], sat: 1.14 },
];

/** A sensor's read noise at an ISO, in electrons a pixel. */
export function readNoise(s: Sensor, iso: number): number {
  const [stays, adds] = s.dual && iso >= s.dual[0] - 1 ? [s.dual[1], s.dual[2]] : s.read;
  return Math.hypot(stays, adds * 100 / iso);
}
// An HD frame: each of its pixels sums this many of the sensor's.
const HD = 2.0736;
// Daylight gives red and blue fewer electrons than green, so their noise is larger.
const WELL: RGB = [0.5, 1, 0.6];
/** Noise on linear light 0 to 1: variance = shot * light + read. Both for an HD frame. */
export function sensorNoise(s: Sensor, iso: number): { shot: RGB; read: RGB } {
  const bin = s.mp / HD, white = s.full * Math.min(1, s.base / iso) * bin, r = readNoise(s, iso) * Math.sqrt(bin);
  const per = (f: (w: number) => number) => WELL.map(f) as unknown as RGB;
  return { shot: per(w => 1 / (white * w)), read: per(w => (r / (white * w)) ** 2) };
}

const softplus = (x: number) => (x > 30 ? x : Math.log1p(Math.exp(x)));
/** The stops the film has recorded at x stops from mid-grey: 0 under the toe, level over the top. */
const run = (s: Pick<Stock, 'toe' | 'toeS' | 'top' | 'topS'>, x: number) => s.toeS * softplus((x - s.toe) / s.toeS) - s.topS * softplus((x - s.top) / s.topS);
/** Density over clear film at x stops from mid-grey. A slide gets lighter with light. */
export function density(s: Stock, x: number): number {
  const on = s.slope * run(s, x);
  return s.kind === 'slide' ? s.slope * (s.top - s.toe) - on : on;
}
/** Cinema print film 2383: density over clear film, x stops of printing light from its mid-grey. */
const PRINT = { toe: -0.75, toeS: 0.45, top: 3.05, topS: 0.5 }, PRINT_SLOPE = 1.07;
export const printDensity = (x: number) => PRINT_SLOPE * run(PRINT, x);

const LOG2_10 = Math.log2(10), GREY = 0.18;
// A toy's picture already has the contrast of a screen: the scene has less.
const SCREEN = 1.45;
/** Folds light over from k up, so that it nears white and never reaches it. */
const fold = (l: number, k: number) => (l <= k ? l : k + (1 - k) * (1 - Math.exp(-(l - k) / (1 - k))));

/** Steps in the tone curve, and the display level at its end. */
export const CURVE_N = 512, CURVE_TOP = 1.6;

/**
 * The tone curve, as two rows of RGBA floats over display level 0 to CURVE_TOP.
 * Row 0 is the display level out. Row 1 is what one unit of density grain moves it.
 */
export function toneCurve(m: FilmMedium): Float32Array {
  const out = new Float32Array(CURVE_N * 2 * 4), s = m.body === 1 ? STOCKS[m.stock] : null;
  const knee = 1 - 0.85 * m.soft, peak = fold(2.6, knee);
  const roll = (l: number) => (m.soft > 0 ? fold(l, knee) / peak : l);
  const st = s && { ...s, slope: s.slope * (1 + 0.12 * m.push), toe: s.toe + 0.35 * m.push };
  const grey = st ? density(st, 0) : 0, clear = st ? density(st, st.kind === 'slide' ? 12 : -14) : 0;
  // The light a given density gives on the screen.
  const scan = (d: number) => {
    if (!st) return 0;
    if (st.kind === 'slide') return fold(GREY * 2 ** ((grey - d) * LOG2_10) * 1.06, 0.6);
    const stops = (x: number) => GREY * 2 ** ((x - grey) / st.slope * SCREEN);
    // The scanner takes most of the clear film's own level off the blacks.
    return fold(Math.max(0, stops(d) - 0.8 * stops(clear)), 0.45);
  };
  const projected = (d: number) => {
    const on = printDensity((grey - d) * LOG2_10);
    return Math.min(1, GREY * 10 ** (printDensity(0) - on) * 1.05);
  };
  const print = st && st.kind !== 'slide' ? m.print : 0;
  // Age takes the cyan dye first, so red comes through.
  const age = (s?.fade ?? 0) * m.fade, left: RGB = [1 - 0.6 * age, 1 - 0.18 * age, 1 - 0.34 * age];
  const show = (d: number, c: number) => {
    const l = scan(d) * (1 - print) + (print ? projected(d) * print : 0);
    return age > 0 ? Math.max(l, 1e-4) ** left[c] * (1 - 0.1 * age) : l;
  };
  for (let i = 0; i < CURVE_N; i++) {
    const level = i / (CURVE_N - 1) * CURVE_TOP, light = level ** 2.2;
    for (let c = 0; c < 3; c++) {
      let v = roll(light), g = 0;
      if (st && s) {
        const x = Math.log2(Math.max(light, 1e-6) / GREY) / SCREEN, d = density(st, x), dark = Math.exp(-(light / 0.06));
        const tint = (l: number) => l ** (1 / 2.2) * (s.hi[c] + (s.lo[c] - s.hi[c]) * Math.exp(-l / 0.12));
        v = roll(show(d, c));
        // Negatives are grainiest at the toe; slides and silver where they are dense.
        const rms = s.rms[c] / 1000 * (1 + 0.22 * m.push) * (st.kind === 'negative' ? 1 + 0.4 * dark : Math.sqrt(Math.max(0.05, Math.min(2.2, d))));
        const e = 0.01;
        g = Math.abs(tint(roll(show(d + e, c))) - tint(roll(show(d - e, c)))) / (2 * e) * rms;
        out[i * 4 + c] = tint(v);
      } else out[i * 4 + c] = v ** (1 / 2.2);
      out[(CURVE_N + i) * 4 + c] = g;
    }
    out[i * 4 + 3] = out[(CURVE_N + i) * 4 + 3] = 1;
  }
  return out;
}

/** Cells along one side of the noise tile, and the spread its bytes hold. */
export const TILE_N = 512, TILE_SPAN = 4;
/** A tile of noise: RGB three soft grains, A one hard one. Each has a spread of 1. */
export function noiseTile(): Uint8Array {
  const n = TILE_N, raw = new Float32Array(n * n * 4), out = new Uint8Array(n * n * 4);
  let seed = 0x2545f491;
  const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return ((seed >>> 0) + 0.5) / 4294967296; };
  for (let i = 0; i < raw.length; i += 2) {
    const r = Math.sqrt(-2 * Math.log(rnd())), a = 6.2831853 * rnd();
    raw[i] = r * Math.cos(a); raw[i + 1] = r * Math.sin(a);
  }
  // A 1 2 1 blur both ways has a spread of 3/8 of what went in.
  const at = (x: number, y: number, c: number) => raw[(((y + n) % n) * n + (x + n) % n) * 4 + c];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) {
    const v = c === 3 ? at(x, y, 3) : (4 * at(x, y, c) + 2 * (at(x - 1, y, c) + at(x + 1, y, c) + at(x, y - 1, c) + at(x, y + 1, c))
      + at(x - 1, y - 1, c) + at(x + 1, y - 1, c) + at(x - 1, y + 1, c) + at(x + 1, y + 1, c)) / 16 / 0.375;
    out[(y * n + x) * 4 + c] = Math.round((Math.max(-TILE_SPAN, Math.min(TILE_SPAN, v)) / TILE_SPAN * 0.5 + 0.5) * 255);
  }
  return out;
}

/** A 3 by 3 colour matrix, row by row: strength 1 leaves the colour as it is. */
export function colourMix(sat: number, weights: RGB = [0.2126, 0.7152, 0.0722]): number[] {
  return [0, 1, 2].flatMap(r => [0, 1, 2].map(c => weights[c] * (1 - sat) + (r === c ? sat : 0)));
}
// Silver film sees blue strongly and deep red weakly.
const SILVER: RGB = [0.27, 0.48, 0.25];

/** Grains this small, in microns, still clump. */
const CLUMP = 9;
/** A 48 micron hole's area is this many microns squared. */
const HOLE = Math.PI * 24 * 24;
// The scanner's own blur takes part of the finest grain.
const SCANNED = 0.7;

/** Specks a frame can hold. */
export const DUST_N = 8;

/** What the stage's last pass takes from the body, for a frame w CSS pixels wide. */
export type BodyShot = {
  film: boolean; digital: boolean;
  mix: number[];
  /** Grain: its scale on the curve's second row, its size in CSS pixels; mono gives one grain to all three. */
  grain: number; size: number; mono: boolean;
  /** The film's own softness, in CSS pixels. */
  blur: number;
  /** Halation: its strength, its reach as a share of the frame width, and its tint. */
  hal: number; reach: number; tint: RGB;
  shot: RGB; read: RGB; chroma: number; band: number;
  hot: number; process: number; codec: number; smear: number;
  temp: RGB;
};
export function bodyShot(m: FilmMedium, amount: { grain: number; hal: number }, w: number, tint: ArrayLike<number>): BodyShot {
  const film = m.body === 1, digital = m.body === 2, s = film ? STOCKS[m.stock] : null, sen = digital ? SENSORS[m.sensor] : null;
  const um = GAUGES[m.gauge].mm * 1000 / Math.max(1, w), cell = Math.max(um, CLUMP) * m.grainSize;
  const iso = 100 * 2 ** m.iso, n = sen ? sensorNoise(sen, iso) : { shot: [0, 0, 0] as RGB, read: [0, 0, 0] as RGB }, k = m.noise ** 2;
  const warm: RGB = [1 + 0.3 * m.temp, 1, 1 - 0.34 * m.temp], lum = 0.2126 * warm[0] + 0.7152 + 0.0722 * warm[2];
  const mono = s?.kind === 'mono', scale = (v: RGB, by: number) => v.map(x => x * by) as unknown as RGB;
  return {
    film, digital,
    mix: s ? (mono ? colourMix(0, SILVER) : colourMix(s.sat)) : colourMix(sen?.sat ?? 1),
    grain: film ? amount.grain * Math.sqrt(HOLE) / cell * SCANNED : 0, size: cell / um, mono,
    blur: film ? 4.2 / um : 0,
    hal: digital ? 0 : amount.hal * (s?.hal ?? 1),
    // Halation is as wide on the film at every gauge, so a small frame shows more.
    reach: (0.16 / GAUGES[m.gauge].mm) * (1 + 4 * m.halo),
    tint: mono ? [0.8, 0.8, 0.8] : [tint[0], tint[1], tint[2]],
    shot: scale(n.shot, k), read: scale(n.read, k), chroma: m.chroma, band: digital ? m.noise * Math.min(1, m.iso / 12) * (m.sensor === 4 ? 1 : 0.5) : 0,
    hot: digital ? m.hot : 0, process: digital ? m.process : 0, codec: digital ? m.codec : 0, smear: m.sensor === 4 && digital ? m.smear : 0,
    temp: scale(warm, 1 / lum),
  };
}

const toss = (n: number, salt: number) => { const x = Math.sin(n * 78.233 + salt * 37.719) * 43758.5453; return x - Math.floor(x); };
/**
 * The dirt on this film frame, as [x, y, size, turn] and [kind, light] per speck.
 * kind 0 is a speck, 1 a hair, 2 a scratch; light is 1 for white and -1 for black, 0 for none.
 */
export function filmDust(now: number, m: FilmMedium, look: FilmLook, still: boolean): { at: Float32Array; as: Float32Array } {
  const at = new Float32Array(DUST_N * 4), as = new Float32Array(DUST_N * 2);
  if (m.body !== 1 || m.dust <= 0) return { at, as };
  const n = still ? 7 : Math.floor(now * look.fps / 1000);
  for (let i = 0; i < DUST_N; i++) {
    // A scratch stays for some frames and drifts; the rest last one frame.
    const kind = i === 0 ? 2 : i < 3 ? 1 : 0, f = kind === 2 ? Math.floor(n / 40) : n, r = (k: number) => toss(f + i * 101, k);
    const often = kind === 2 ? 0.5 : kind === 1 ? 0.22 : 0.75;
    if (r(1) > often * m.dust) continue;
    at.set([r(2) + (kind === 2 ? 0.002 * toss(n, 9) : 0), r(3), kind === 1 ? 0.02 + 0.07 * r(4) : 0.0012 + 0.005 * r(4) ** 3, r(5) * 6.2831853], i * 4);
    // Dirt on the negative prints white; dirt on a slide or a print is black.
    as.set([kind, (r(6) < (m.print > 0.5 || STOCKS[m.stock].kind === 'slide' ? 0.75 : 0.25) ? -1 : 1) * (kind === 2 ? 0.35 : 0.85)], i * 2);
  }
  return { at, as };
}
