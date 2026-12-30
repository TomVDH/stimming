// Tsunami: the sea draws back off the shelf, then a tall surge runs in over the land.
// The draw-down eases the whole sea down at once, so the shallows and the beach drain.
// The surge raises only the deep water past the shelf; it breaks over the drained
// flats like a dam and the shallow-water solver carries it inland.
import { setSea, driveLevel } from './water.ts';
import { beginHavoc } from './director.ts';
import { push } from './events.ts';
import { GC } from './ground.ts';
import { FINE } from './grid.ts';
import { TICK } from './clock.ts';
import type { Point } from './grid.ts';
import type { World } from './world.ts';
import type { Hasher } from './hash.ts';

export interface Tsunami extends Point {
  t0: number;
  // How many phases the news has told.
  said: number;
  done: boolean;
  // Fluid cells of the whole sea, and of its deep part.
  sea: Int32Array;
  deep: Int32Array;
}

// Phase ends in seconds from the trigger; sea levels in metres.
// shelf: water deeper than this lifts in the surge. Rates: share of the gap closed per second.
export const TSUNAMI = {
  quiet: 2, drawn: 16, low: 26, crest: 30, high: 42, calm: 85,
  drop: 15, rise: 22, shelf: 20, drawRate: 0.5, surgeRate: 2, ebbRate: 0.5,
};
// Flooded land soaks every this many ticks.
const SOAK_EVERY = 15;

const ramp = (s: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (s - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Sea level s seconds into the tsunami. Adding zero turns -0 into 0.
export function tsunamiLevel(s: number) {
  const T = TSUNAMI;
  if (s < T.low) return -T.drop * ramp(s, T.quiet, T.drawn) + 0;
  if (s < T.high) return -T.drop + (T.drop + T.rise) * ramp(s, T.low, T.crest);
  return T.rise * (1 - ramp(s, T.high, T.calm)) + 0;
}

// One tsunami at a time; a second card while one runs does nothing.
export function startTsunami(w: World, { x = 0, z = 0 }: Partial<Point> = {}): Tsunami {
  if (w.tsunami && !w.tsunami.done) return w.tsunami;
  beginHavoc(w);
  // The sea and its deep part, fixed at the trigger.
  const f = w.fluid, sea: number[] = [], deep: number[] = [];
  for (let i = 0; i < f.d.length; i++) {
    if (f.bed[i] < -0.3 && f.d[i] > 0.3) sea.push(i);
    if (f.bed[i] < -TSUNAMI.shelf && f.d[i] > 0.3) deep.push(i);
  }
  w.tsunami = { t0: w.tick, x, z, said: 0, done: false, sea: Int32Array.from(sea), deep: Int32Array.from(deep) };
  return w.tsunami;
}

export function stepTsunami(w: World) {
  const ts = w.tsunami;
  if (!ts || ts.done) return;
  const T = TSUNAMI, f = w.fluid;
  const s = (w.tick - ts.t0) * TICK;
  const level = tsunamiLevel(s);
  setSea(f, level);
  if (s < T.low) driveLevel(f, ts.sea, level, T.drawRate * TICK);
  else if (s < T.high) driveLevel(f, ts.deep, level, T.surgeRate * TICK);
  else driveLevel(f, ts.deep, level, T.ebbRate * TICK);
  // The Gazette hears of each phase once.
  const said: [number, string][] = [[T.quiet, 'tsunami.drawback'], [T.low, 'tsunami.surge'], [T.calm, 'tsunami.over']];
  while (ts.said < said.length && s >= said[ts.said][0]) push(w, said[ts.said++][1], 1, ts.x, ts.z);
  if (s >= T.low && (w.tick - ts.t0) % SOAK_EVERY === 0) soak(w);
  if (s >= T.calm) {
    setSea(f, 0);
    ts.done = true;
  }
}

// Land under the flood turns wet; the ground keeps the mark after the water goes.
function soak(w: World) {
  const f = w.fluid, g = w.ground, n = f.n, k = FINE.n / n, N = FINE.n;
  let any = false;
  for (let iz = 0; iz < n; iz++) {
    for (let ix = 0; ix < n; ix++) {
      const i = iz * n + ix;
      if (f.bed[i] < 0.3 || f.d[i] < 0.2) continue;
      for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) {
        const j = ((iz * k + a) * N + ix * k + b) * 4 + GC.WET;
        if (g.a[j] < 230) { g.a[j] = 230; any = true; }
      }
    }
  }
  if (any) { g.dirty = true; g.version++; }
}

export function hashTsunami(w: World, h: Hasher) {
  const ts = w.tsunami;
  if (!ts) return;
  h.u32(ts.t0); h.u32(ts.said); h.u32(ts.done ? 1 : 0);
}
