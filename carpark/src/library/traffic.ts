// The robots' traffic: a way through the grid that no other robot crosses at the same time.
// A way is a list of straight runs. The search knows when each cell is busy, and waits or goes round.
// A robot with no pallet drives under the parked cars. One with a pallet needs free floor.
// Pure: no three.js, no DOM.
import { goneAt, timeOf } from '../pace.ts';
import { CELL, COLS, colOf, LANE, rowOf } from './dims.ts';

export const NONE = -1;
/** The robots' top speed and pull with a van, the time to lift a pallet, and the pause at each corner. */
export const PACE = { drive: 1.2, pull: 0.6, hook: 0.8, corner: 0.4, lift: 1.2, haul: 0.6, pause: 0.4 };

/** One straight run of n cells along x or z. The signs of dc and dr give the way. */
export interface Run { from: number; to: number; t0: number; t1: number; far: number }
/** The part of a cell's time that a robot needs. */
export type Span = [number, number];
/** What the search needs to know about a level. */
export interface Floor {
  rows: number;
  // True where the robot may drive, and where it may stop at the end.
  open: (i: number) => boolean;
  goal: (i: number) => boolean;
  // The times when other robots need a cell.
  busy: Map<number, Span[]>;
}

const pitch = (from: number, to: number) => (rowOf(from) === rowOf(to) ? CELL : LANE);
const steps = (from: number, to: number) => (rowOf(from) === rowOf(to) ? Math.abs(to - from) : Math.abs(rowOf(to) - rowOf(from)));
/** The cells of a run, from its start to its end. */
export function cellsOf(from: number, to: number): number[] {
  const n = steps(from, to), by = Math.sign(to - from) * (rowOf(from) === rowOf(to) ? 1 : COLS);
  return Array.from({ length: n + 1 }, (_, k) => from + k * by);
}
// The time when a move of d metres has gone s metres.
function when(d: number, v: number, a: number, s: number): number {
  if (s <= 0) return 0;
  const T = timeOf(d, v, a), r = Math.min(v / a, T / 2), ramp = a * r * r / 2;
  if (s >= d) return T;
  return s <= ramp ? Math.sqrt(2 * s / a) : s >= d - ramp ? T - Math.sqrt(2 * (d - s) / a) : r + (s - ramp) / (a * r);
}
/** When a robot on a run of n cells comes into cell k, and when it is out of it again. A robot is as long as a cell. */
const spanOf = (d: number, w: number, k: number, T: number, stretch: number): Span =>
  [when(d, PACE.drive, PACE.pull, (k - 1) * w) * stretch, (k + 1) * w >= d + w ? T : when(d, PACE.drive, PACE.pull, (k + 1) * w) * stretch];
/** The share of a run that is done at time t, 0 to 1. The rows can change the speed during a run, so its own time counts. */
export function share(run: Run, t: number): number {
  const T = timeOf(run.far, PACE.drive, PACE.pull);
  return goneAt(run.far, PACE.drive, PACE.pull, (t - run.t0) / (run.t1 - run.t0) * T) / run.far;
}
/** The time of a run at a pace. */
export const runTime = (from: number, to: number, pace: number) => timeOf(steps(from, to) * pitch(from, to), PACE.drive, PACE.pull) / pace;

/** Adds the cells that a robot needs, and when. It stands on its first cell until it leaves, and stays on its last one. */
export function book(busy: Map<number, Span[]>, at: number, runs: Run[]) {
  const add = (i: number, a: number, b: number) => { const own = busy.get(i); if (own) own.push([a, b]); else busy.set(i, [[a, b]]); };
  let since = -Infinity, here = runs[0]?.from ?? at;
  for (const run of runs) {
    const all = cellsOf(run.from, run.to), w = pitch(run.from, run.to), T = run.t1 - run.t0, stretch = T / timeOf(run.far, PACE.drive, PACE.pull);
    for (const [k, i] of all.entries()) {
      const [a, b] = spanOf(run.far, w, k, T, stretch);
      if (!k) add(i, since, run.t0 + b);
      else if (k < all.length - 1) add(i, run.t0 + a, run.t0 + b);
      else { since = run.t0 + a; here = i; }
    }
  }
  add(here, since, Infinity);
}

// A little time between two robots in one cell.
const GAP = 0.25;
/** A stop on the way: its cell, the time there, and how long the cell stays free. */
interface Node { i: number; t: number; until: number; runs: Run[] }
/**
 * The way from cell at to a goal that ends first, or null. t: the robot can leave from then on.
 * after: it may not come onto the goal before that time.
 */
export function route(floor: Floor, at: number, t: number, pace: number, after = 0): Run[] | null {
  const { rows, open, goal, busy } = floor;
  // The end of the free time of cell i after time v.
  const freeTill = (i: number, v: number) => { let end = Infinity; for (const [a, b] of busy.get(i) ?? []) if (b > v) end = Math.min(end, a); return end; };
  const heap: Node[] = [{ i: at, t, until: freeTill(at, t), runs: [] }], seen = new Map<string, number>();
  for (let n = 0; heap.length && n < 4000; n++) {
    let best = 0;
    for (let j = 1; j < heap.length; j++) if (heap[j].t < heap[best].t) best = j;
    const here = heap[best];
    heap[best] = heap[heap.length - 1];
    heap.pop();
    if (goal(here.i) && here.until === Infinity && here.t >= after) return here.runs;
    if (here.i !== at && !open(here.i)) continue;
    const key = `${here.i},${here.until}`;
    if ((seen.get(key) ?? Infinity) <= here.t) continue;
    seen.set(key, here.t);
    const r = rowOf(here.i), c = colOf(here.i), ready = here.t + (here.runs.length ? PACE.corner : 0);
    for (const [dr, dc, most] of [[0, 1, COLS - 1 - c], [0, -1, c], [1, 0, rows - 1 - r], [-1, 0, r]]) {
      const w = dc ? CELL : LANE;
      for (let k = 1; k <= most; k++) {
        const to = here.i + k * (dr * COLS + dc);
        if (!open(to) && !goal(to)) break;
        const far = k * w, T = timeOf(far, PACE.drive, PACE.pull) / pace;
        let t0 = goal(to) ? Math.max(ready, after - spanOf(far, w, k, T, 1 / pace)[0]) : ready, moved = true;
        while (moved && t0 < Infinity) {
          moved = false;
          for (let j = 1; j <= k && !moved; j++) {
            const spans = busy.get(here.i + j * (dr * COLS + dc));
            if (!spans) continue;
            const [a, b] = spanOf(far, w, j, T, 1 / pace);
            for (const [from, end] of spans) if (t0 + a < end + GAP && t0 + b > from - GAP) { t0 = end + GAP - a + 1e-6; moved = true; break; }
          }
        }
        if (t0 === Infinity || t0 + spanOf(far, w, 0, T, 1 / pace)[1] > here.until - GAP) continue;
        const t1 = t0 + T;
        heap.push({ i: to, t: t1, until: freeTill(to, t1), runs: [...here.runs, { from: here.i, to, t0, t1, far }] });
        // No robot drives over a goal that is not open floor.
        if (!open(to)) break;
      }
    }
  }
  return null;
}
