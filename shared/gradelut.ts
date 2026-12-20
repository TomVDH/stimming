// The grade as one 3D table, for both backends. Plain maths, no renderer.
// A change bakes a small table at once, and the full one when the knobs rest.
// The table takes scene light through a log curve and holds sRGB, past both ends of the screen's range.
// The reader takes four taps (tetrahedral) and clips after them.
// 99 colours of 100 land about one step of 255 from the exact maths (tests/grade.test.mjs).
// Exposure multiplies the light before the read, so it never bakes.
import { gradeBaked, gradeLook, type GradeLook } from './grade-fx.js';
import { REC709, toSrgb, type Rgb } from './colourspace.js';
import { gradeBefore } from './gradecolour.js';
import { toneCurve, type Aces2 } from './tonemap.js';

/** The table's sides: full, and while a knob moves. */
export const LUT_N = 49, LUT_QUICK = 25;
/** The log curve: light plus LUT_FLOOR, up to LUT_TOP, 8.5 stops over 18 % grey. */
export const LUT_FLOOR = 0.002, LUT_TOP = 64;
/** Two numbers that a shader needs: t = log2(x + LUT_FLOOR) * LUT_K + LUT_B. */
export const LUT_K = 1 / (Math.log2(LUT_TOP + LUT_FLOOR) - Math.log2(LUT_FLOOR)), LUT_B = -Math.log2(LUT_FLOOR) * LUT_K;

/** Light to the table's axis, 0 to 1. */
export const lutAt = (x: number) => Math.min(1, Math.max(0, Math.log2(Math.max(0, x) + LUT_FLOOR) * LUT_K + LUT_B));
/** The axis back to light. */
export const lutLight = (t: number) => (t <= 0 ? 0 : 2 ** ((t - LUT_B) / LUT_K) - LUT_FLOOR);

/** The whole grade of one colour, exposure apart: linear in, sRGB out, unclipped. */
export function gradeColour(v: GradeLook, aces: Aces2 | null = null): (c: Rgb) => Rgb {
  const curve = toneCurve(v, aces), first = gradeBefore(v), f = first ? (c: Rgb) => curve(first(c)) : curve;
  return c => { const o = f(c); return [toSrgb(o[0]), toSrgb(o[1]), toSrgb(o[2])]; };
}

/** Bakes a grade into an n by n by n table of RGBA, red fastest. */
export function gradeTable(v: GradeLook, n: number = LUT_N, aces: Aces2 | null = null): Float32Array {
  const f = gradeColour(v, aces), at = Array.from({ length: n }, (_, i) => lutLight(i / (n - 1))), out = new Float32Array(n * n * n * 4);
  let k = 0;
  for (const b of at) for (const g of at) for (const r of at) {
    const c = f([r, g, b]);
    out[k++] = c[0]; out[k++] = c[1]; out[k++] = c[2]; out[k++] = 1;
  }
  return out;
}

/** Reads a table as both shaders do. */
export function readTable(t: ArrayLike<number>, n: number, c: Rgb): [number, number, number] {
  const p = c.map(x => lutAt(x) * (n - 1)), i = p.map(x => Math.min(n - 2, Math.floor(x))), f = p.map((x, j) => x - i[j]);
  // The two corners between black's and white's, by the order of the fractions.
  const g = f.map((x, j) => +(x >= f[(j + 1) % 3])), l = g.map(x => 1 - x);
  const one = g.map((x, j) => Math.min(x, l[(j + 2) % 3])), two = g.map((x, j) => Math.max(x, l[(j + 2) % 3]));
  const hi = Math.max(...f), lo = Math.min(...f), mid = f[0] + f[1] + f[2] - hi - lo;
  const tap = (o: number[], ch: number) => t[(((i[2] + o[2]) * n + i[1] + o[1]) * n + i[0] + o[0]) * 4 + ch];
  const out = [0, 1, 2].map(ch => tap([0, 0, 0], ch) * (1 - hi) + tap(one, ch) * (hi - mid) + tap(two, ch) * (mid - lo) + tap([1, 1, 1], ch) * lo);
  return out.map(x => Math.min(1, Math.max(0, x))) as [number, number, number];
}

/** 32-bit floats to 16-bit ones, the sign kept. */
export function toHalf(a: Float32Array): Uint16Array {
  const bits = new Uint32Array(a.buffer, a.byteOffset, a.length), out = new Uint16Array(a.length);
  for (let i = 0; i < a.length; i++) {
    const b = bits[i], e = ((b >>> 23) & 255) - 112;
    // Rounding may carry into the exponent, which is the next float up.
    out[i] = (b >>> 16 & 0x8000) | (e > 0 ? Math.min(0x7bff, (e << 10) + ((b & 0x7fffff) + 0x1000 >>> 13)) : Math.round(Math.abs(a[i]) * 16777216));
  }
  return out;
}

let HALF: Float32Array | null = null;
/** Every half float's number. */
const halves = () => HALF ??= Float32Array.from({ length: 65536 }, (_, h) => {
  const e = h >> 10 & 31, m = h & 1023;
  return (h & 0x8000 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + m / 1024) : m * 2 ** -24);
});
/** Reads a half-float table for many half-float pixels: readTable() without its arrays. A null table is the sRGB curve alone. */
export function gradePixels(light: Uint16Array, gain: number, table: GradeLut['table']): Float32Array {
  const H = halves(), count = light.length >> 2, out = new Float32Array(count * 3), p = [0, 0, 0], step = [4, 0, 0], at = [0, 0, 0];
  if (table) { step[1] = table.n * 4; step[2] = table.n * table.n * 4; }
  for (let k = 0; k < count; k++) {
    if (!table) {
      for (let c = 0; c < 3; c++) out[k * 3 + c] = toSrgb(Math.min(1, Math.max(0, H[light[k * 4 + c]] * gain)));
      continue;
    }
    const { n, data } = table;
    let base = 0;
    for (let c = 0; c < 3; c++) {
      const x = lutAt(H[light[k * 4 + c]] * gain) * (n - 1), i = Math.min(n - 2, Math.floor(x));
      p[c] = x - i;
      base += i * step[c];
    }
    // The axes by the size of their fractions: the walk from black's corner to white's.
    at[0] = 0; at[1] = 1; at[2] = 2;
    if (p[at[0]] < p[at[1]]) { const s = at[0]; at[0] = at[1]; at[1] = s; }
    if (p[at[1]] < p[at[2]]) { const s = at[1]; at[1] = at[2]; at[2] = s; }
    if (p[at[0]] < p[at[1]]) { const s = at[0]; at[0] = at[1]; at[1] = s; }
    const hi = p[at[0]], mid = p[at[1]], lo = p[at[2]], one = base + step[at[0]], two = one + step[at[1]], end = two + step[at[2]];
    for (let c = 0; c < 3; c++) {
      const x = H[data[base + c]] * (1 - hi) + H[data[one + c]] * (hi - mid) + H[data[two + c]] * (mid - lo) + H[data[end + c]] * lo;
      out[k * 3 + c] = x < 0 ? 0 : x > 1 ? 1 : x;
    }
  }
  return out;
}

export type GradeLut = {
  /** The look now set. */
  readonly look: GradeLook;
  /** The table's side and its half floats; null while the grade needs none. */
  readonly table: { n: number; data: Uint16Array } | null;
  /** It counts up with each new table. */
  readonly version: number;
  /** Resolves when the full table stands. */
  readonly ready: Promise<void>;
  /** Grades RGBA half-float pixels as the shaders do, without overlay and dither: three sRGB numbers each. */
  pixels(light: Uint16Array): Float32Array;
  /** Changes values; missing ones keep theirs. */
  set(next: Partial<GradeLook>): void;
  dispose(): void;
};

/** Milliseconds a knob rests before the full table bakes. */
const REST = 140;
/**
 * Keeps the table of a look.
 * @param changed Runs when a better table stands, for a host that draws on change.
 */
export function makeGradeLut(look: Partial<GradeLook>, changed: () => void = () => {}): GradeLut {
  let v = gradeLook(look), table: GradeLut['table'] = null, version = 0, key = '', dead = false;
  let timer: ReturnType<typeof setTimeout> | undefined, aces: Aces2 | null = null, coming: Promise<void> | null = null;
  let done = () => {}, ready: Promise<void> = Promise.resolve();
  const bake = (n: number) => { table = { n, data: toHalf(gradeTable(v, n, aces)) }; version++; };
  const full = () => {
    timer = undefined;
    if (dead) { done(); return; }
    bake(LUT_N);
    done();
    changed();
  };
  const start = (quick: boolean) => {
    // Exposure, the overlay and dither stand outside the table.
    const next = gradeBaked(v) ? JSON.stringify({ ...v, ev: 0, check: 0, dither: 0 }) : '';
    if (next === key) return;
    key = next;
    clearTimeout(timer);
    timer = undefined;
    done();
    ready = Promise.resolve();
    if (!next) { table = null; version++; return; }
    if (v.curve === 6 && !aces) {
      coming ??= import('./aces2.js').then(m => { aces = m.aces2(100, REC709); });
      // ACES (Hill) stands in until the tables are there.
      ready = coming.then(() => { if (!dead && v.curve === 6) { key = ''; start(false); changed(); } });
      bake(LUT_QUICK);
      return;
    }
    if (!quick) { bake(LUT_N); return; }
    bake(LUT_QUICK);
    ready = new Promise(ok => { done = ok; });
    timer = setTimeout(full, REST);
  };
  start(false);
  return {
    get look() { return v; },
    get table() { return table; },
    get version() { return version; },
    get ready() { return ready; },
    pixels: light => gradePixels(light, 2 ** v.ev, table),
    set(next) { v = gradeLook({ ...v, ...next }); start(true); },
    dispose() { dead = true; clearTimeout(timer); done(); },
  };
}
