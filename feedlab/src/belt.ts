// The belt's motion: pure functions of time, no DOM.
// One reel holds one row: as many toys as line up in the grid.
// Times are in seconds. s is the belt paid out, in grid columns.

export interface Line {
  /** The first column's centre, the column pitch, and the row's height. */
  x0: number; pitch: number; y: number;
  /** The reel stands under the line; its top is the exit. */
  cx: number; r: number;
  /** Toys on the reel, and a toy's size there over its size in the grid. */
  n: number; k: number;
  /** The way the reel rolls in, from past the right edge. */
  roll: number;
}
export interface Pose { x: number; y: number; rot: number; scale: number }
/** One row at one moment. */
export interface Beat {
  s: number;
  /** The reel's distance from its stand. */
  off: number;
  /** The belt's speed over its mean. */
  v: number;
  /** The belt's slack, from 1 to 0, and the wave's phase. */
  slack: number; phase: number;
}

// The reel rolls in, and its spin throws the belt out before it stands.
export const ROLL = 1.35, OVERLAP = 0.32;
/** Time for one column at the mean speed, and the gap between two rows. */
export const BEAT = 0.34, LAG = 0.24;
// The part of the feed that speeds up, and the part that slows down.
const UP = 0.2, DOWN = 0.36, MEAN = 1 - (UP + DOWN) / 2;
// The belt surges between the columns and eases over each one.
const SURGE = 0.66;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const soft = (v: number) => v * v * (3 - 2 * v);
// The integral of soft() from 0 to v.
const area = (v: number) => v ** 3 - v ** 4 / 2;

// The belt stretches from reel size to grid size around the exit.
const A = -0.5, B = 1;
/** The reel's toy spacing over the grid's. */
const squeeze = (l: Line) => (2 * Math.PI * l.r) / l.n / l.pitch;

/** Path length from the exit, in columns, for a toy u columns past it. */
export function along(u: number, k: number): number {
  const part = (v: number) => k * (Math.min(v, B) - A) + (1 - k) * (B - A) * area(clamp((v - A) / (B - A))) + Math.max(0, v - B);
  return part(u) - part(0);
}

/** The exit's distance past the last column, so each toy lands clear of the reel. */
export const clear = (l: Line) => along(B, squeeze(l)) * l.pitch;

/** The belt paid out when the first toy stands on the first column. */
export const full = (l: Line) => (l.cx - l.x0) / l.pitch - along(B, squeeze(l)) + B;

/** How long the feed takes, and when the row stands still. */
export const span = (l: Line) => (full(l) + 0.5) * BEAT / MEAN;
export const lands = (l: Line) => ROLL - OVERLAP + span(l);

// The belt starts half a column back, so the reel is a closed ring.
function paid(l: Line, t: number): number {
  const q = clamp(t / span(l)), end = full(l);
  const out = clamp((q - 1 + DOWN) / DOWN);
  const way = (UP * area(clamp(q / UP)) + clamp(q - UP, 0, 1 - UP - DOWN) + DOWN * (out - area(out))) / MEAN;
  const s = -0.5 + (end + 0.5) * way;
  return s - (SURGE / (2 * Math.PI)) * Math.sin(2 * Math.PI * (s - end)) * soft(clamp(s + 0.5));
}

/** The row at t seconds after its reel starts to roll. */
export function beat(l: Line, t: number): Beat {
  const q = 1 - clamp(t / ROLL), feed = t - ROLL + OVERLAP, h = 0.008;
  return {
    s: paid(l, feed),
    off: l.roll * q * q,
    v: (paid(l, feed + h) - paid(l, feed - h)) / (2 * h) * BEAT,
    slack: soft(clamp(feed / 0.6)) * (1 - soft(clamp((feed / span(l) - 0.35) / 0.6))),
    phase: feed * 3.4,
  };
}

/** A place on the belt: seat 0 is the first toy, and a half seat is between two toys. */
export function pose(l: Line, seat: number, b: Beat): Pose {
  const u = b.s - seat, d = along(u, squeeze(l)) * l.pitch;
  const scale = l.k + (1 - l.k) * soft(clamp((u - A) / (B - A)));
  if (d < 1e-6) {
    const a = (b.off - d) / l.r;
    return { x: l.cx + b.off + l.r * Math.sin(a), y: l.y + l.r - l.r * Math.cos(a), rot: a, scale };
  }
  // The free belt waves until the pull takes up its slack.
  const far = soft(clamp(d / (l.pitch * 1.6))), len = l.pitch * 3.1, w = d / len * 2 * Math.PI - b.phase;
  const amp = l.pitch * 0.075 * b.slack * far;
  // A toy leans back against the pull.
  const lean = 0.042 * b.v * soft(clamp(d / l.pitch));
  // Until the reel stands, the exit is off its top by the last of the roll.
  const a = b.off / l.r, near = 1 - far;
  return { x: l.cx + b.off - d + l.r * Math.sin(a) * near, y: l.y + l.r * (1 - Math.cos(a)) * near + amp * Math.sin(w), rot: a * near - amp * Math.cos(w) * 2 * Math.PI / len + lean, scale };
}
