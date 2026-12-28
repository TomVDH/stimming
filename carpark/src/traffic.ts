// The robots' traffic: a way through the grid that no other robot crosses at the same time.
// A way is a list of straight runs. The search knows when each cell is busy, and waits or goes round.
// The garage says which cells are open to a robot.
// Pure: no three.js, no DOM.
import { goneAt, timeOf } from './pace.ts';

export const NONE = -1;
/** A grid of cells: its columns, a cell's length along x, and its width along z. */
export interface Grid { cols: number; cell: number; lane: number }
/** The robots' top speed and pull with a van, and the pause at each corner. */
export interface Pace { drive: number; pull: number; corner: number }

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

// A little time between two robots in one cell.
const GAP = 0.25;
/** A stop on the way: its cell, the time there, and how long the cell stays free. */
interface Node { i: number; t: number; until: number; runs: Run[] }
/** The traffic of one grid. The rows of the Dev sheet can change the pace. */
export function traffic({ cols, cell, lane }: Grid, pace: Pace) {
  const rowOf = (i: number) => Math.floor(i / cols), colOf = (i: number) => i % cols;
  const pitch = (from: number, to: number) => (rowOf(from) === rowOf(to) ? cell : lane);
  const steps = (from: number, to: number) => (rowOf(from) === rowOf(to) ? Math.abs(to - from) : Math.abs(rowOf(to) - rowOf(from)));
  /** The cells of a run, from its start to its end. */
  function cellsOf(from: number, to: number): number[] {
    const n = steps(from, to), by = Math.sign(to - from) * (rowOf(from) === rowOf(to) ? 1 : cols);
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
    [when(d, pace.drive, pace.pull, (k - 1) * w) * stretch, (k + 1) * w >= d + w ? T : when(d, pace.drive, pace.pull, (k + 1) * w) * stretch];
  /** The share of a run that is done at time t, 0 to 1. The rows can change the speed during a run, so its own time counts. */
  function share(run: Run, t: number): number {
    const T = timeOf(run.far, pace.drive, pace.pull);
    return goneAt(run.far, pace.drive, pace.pull, (t - run.t0) / (run.t1 - run.t0) * T) / run.far;
  }
  /** The time of a run at a pace. */
  const runTime = (from: number, to: number, times: number) => timeOf(steps(from, to) * pitch(from, to), pace.drive, pace.pull) / times;

  /** Adds the cells that a robot needs, and when. It stands on its first cell until it leaves, and stays on its last one. */
  function book(busy: Map<number, Span[]>, at: number, runs: Run[]) {
    const add = (i: number, a: number, b: number) => { const own = busy.get(i); if (own) own.push([a, b]); else busy.set(i, [[a, b]]); };
    let since = -Infinity, here = runs[0]?.from ?? at;
    for (const run of runs) {
      const all = cellsOf(run.from, run.to), w = pitch(run.from, run.to), T = run.t1 - run.t0, stretch = T / timeOf(run.far, pace.drive, pace.pull);
      for (const [k, i] of all.entries()) {
        const [a, b] = spanOf(run.far, w, k, T, stretch);
        if (!k) add(i, since, run.t0 + b);
        else if (k < all.length - 1) add(i, run.t0 + a, run.t0 + b);
        else { since = run.t0 + a; here = i; }
      }
    }
    add(here, since, Infinity);
  }

  /**
   * The way from cell at to a goal that ends first, or null. t: the robot can leave from then on.
   * after: it may not come onto the goal before that time.
   */
  function route(floor: Floor, at: number, t: number, times: number, after = 0): Run[] | null {
    const { rows, open, goal, busy } = floor;
    // The end of the free time of cell i after time v.
    const freeTill = (i: number, v: number) => { let end = Infinity; for (const [a, b] of busy.get(i) ?? []) if (b > v) end = Math.min(end, a); return end; };
    const heap: Node[] = [{ i: at, t, until: freeTill(at, t), runs: [] }], first = new Map<string, number>();
    // The first time at each cell, for each free time of it.
    const sooner = (i: number, until: number, t: number) => { const key = `${i},${until}`; if ((first.get(key) ?? Infinity) <= t) return false; first.set(key, t); return true; };
    while (heap.length) {
      let best = 0;
      for (let j = 1; j < heap.length; j++) if (heap[j].t < heap[best].t) best = j;
      const here = heap[best];
      heap[best] = heap[heap.length - 1];
      heap.pop();
      if (goal(here.i) && here.until === Infinity && here.t >= after) return here.runs;
      if (here.i !== at && !open(here.i)) continue;
      if (here.t > (first.get(`${here.i},${here.until}`) ?? Infinity)) continue;
      const r = rowOf(here.i), c = colOf(here.i), ready = here.t + (here.runs.length ? pace.corner : 0);
      for (const [dr, dc, most] of [[0, 1, cols - 1 - c], [0, -1, c], [1, 0, rows - 1 - r], [-1, 0, r]]) {
        const w = dc ? cell : lane;
        for (let k = 1; k <= most; k++) {
          const to = here.i + k * (dr * cols + dc);
          if (!open(to) && !goal(to)) break;
          const far = k * w, T = timeOf(far, pace.drive, pace.pull) / times;
          let t0 = goal(to) ? Math.max(ready, after - spanOf(far, w, k, T, 1 / times)[0]) : ready, moved = true;
          while (moved && t0 < Infinity) {
            moved = false;
            for (let j = 1; j <= k && !moved; j++) {
              const spans = busy.get(here.i + j * (dr * cols + dc));
              if (!spans) continue;
              const [a, b] = spanOf(far, w, j, T, 1 / times);
              for (const [from, end] of spans) if (t0 + a < end + GAP && t0 + b > from - GAP) { t0 = end + GAP - a + 1e-6; moved = true; break; }
            }
          }
          if (t0 === Infinity || t0 + spanOf(far, w, 0, T, 1 / times)[1] > here.until - GAP) continue;
          const t1 = t0 + T, until = freeTill(to, t1);
          if (sooner(to, until, t1)) heap.push({ i: to, t: t1, until, runs: [...here.runs, { from: here.i, to, t0, t1, far }] });
          // No robot drives over a goal that is not open floor.
          if (!open(to)) break;
        }
      }
    }
    return null;
  }
  return { cellsOf, share, runTime, book, route };
}
