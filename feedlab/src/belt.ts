// The feed's motion: pure functions, no DOM.
// The dial turns one slot for each beat, and its toys leave at 6 o'clock.
// They run left along the bottom row. A full row stops the dial for one beat and steps up.

export interface Pose { x: number; y: number; scale: number }
/** Runs the string has made, and steps up the grid has made. */
export interface Beat { run: number; lift: number }
export interface Plan {
  count: number; cols: number;
  /** Runs from the dial to the last column. */
  gap: number;
  /** One entry for each beat: true runs the string, false steps the rows up. */
  beats: boolean[];
}
/** Where the dial and the grid stand, in pixels. */
export interface Place {
  cx: number; cy: number; rad: number;
  /** A toy's size on the dial over its size in the grid. */
  k: number;
  /** The last column's centre, the column pitch, the bottom row's centre and the row pitch. */
  last: number; pitch: number; y: number; step: number;
}

const soft = (v: number) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };
// The part of a beat that moves; the rest holds.
const MOVE = 0.8;

/** The rows a view holds may be more than the toys fill: the rows still climb to the top. */
export function plan(count: number, cols: number, view: number, gap: number): Plan {
  const rows = Math.ceil(count / cols), beats: boolean[] = [];
  for (let row = 0; row < rows; row++) {
    beats.push(...Array<boolean>(row ? cols : gap + cols - 1).fill(true));
    if (row < rows - 1) beats.push(false);
  }
  beats.push(...Array<boolean>(Math.max(0, view - rows)).fill(false));
  return { count, cols, gap, beats };
}

/** The runs and steps made after b beats. */
export function beat(p: Plan, b: number): Beat {
  const at = Math.min(p.beats.length, Math.max(0, b)), whole = Math.floor(at);
  const out = { run: 0, lift: 0 };
  for (let i = 0; i < whole; i++) out[p.beats[i] ? 'run' : 'lift']++;
  if (whole < p.beats.length) out[p.beats[whole] ? 'run' : 'lift'] += soft((at - whole) / MOVE);
  return out;
}

/** The runs after which a toy's row is full; every toy in the row stops on that run. */
export const stops = (p: Plan, i: number) => (Math.floor(i / p.cols) + 1) * p.cols - 1 + p.gap;

/** Toy i on the dial, on the string, or in its column. */
export function pose(p: Plan, w: Place, i: number, b: Beat): Pose {
  const u = b.run - i, col = i % p.cols, row = Math.floor(i / p.cols);
  if (u <= 0) {
    const a = Math.PI * (1 + 2 * u / p.count);
    return { x: w.cx + w.rad * Math.sin(a), y: w.cy - w.rad * Math.cos(a), scale: w.k };
  }
  const v = Math.min(u, p.gap + p.cols - 1 - col), up = Math.max(0, b.lift - row);
  return {
    x: v < p.gap ? w.cx + (w.last - w.cx) * v / p.gap : w.last - (v - p.gap) * w.pitch,
    y: w.cy + w.rad + (w.y - w.cy - w.rad) * soft(v) - up * w.step,
    scale: w.k + (1 - w.k) * soft(v),
  };
}
