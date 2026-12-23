// The belt's geometry: pure functions, no DOM.
// One reel holds one row: as many toys as line up in the grid.
// s is the belt paid out, in grid columns.

export interface Line {
  /** The first column's centre, the column pitch, and the row's height. */
  x0: number; pitch: number; y: number;
  /** The reel stands under the line; its top is the exit. */
  cx: number; r: number;
  /** Toys on the reel, and a toy's size there over its size in the grid. */
  n: number; k: number;
}
export interface Pose { x: number; y: number; rot: number; scale: number }

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// The belt stretches from reel size to grid size around the exit.
const A = -0.5, B = 1;

/** The reel's toy spacing over the grid's. */
const squeeze = (l: Line) => (2 * Math.PI * l.r) / l.n / l.pitch;

/** Path length from the exit, in columns, for a toy u columns past it. */
export function along(u: number, k: number): number {
  const part = (v: number) => {
    const t = clamp((v - A) / (B - A));
    return k * (Math.min(v, B) - A) + (1 - k) * (B - A) * (t ** 3 - t ** 4 / 2) + Math.max(0, v - B);
  };
  return part(u) - part(0);
}

/** The exit's distance past the last column, so each toy lands clear of the reel. */
export const clear = (l: Line) => along(B, squeeze(l)) * l.pitch;

/** The belt paid out when the first toy stands on the first column. */
export const full = (l: Line) => (l.cx - l.x0) / l.pitch - along(B, squeeze(l)) + B;

/** Quick off the reel, hard into the grid. */
export const pull = (q: number) => 1 - (1 - clamp(q)) ** 2.4;

export function pose(l: Line, seat: number, s: number): Pose {
  const u = s - seat, d = along(u, squeeze(l)) * l.pitch;
  const t = clamp((u - A) / (B - A)), scale = l.k + (1 - l.k) * t * t * (3 - 2 * t);
  if (d >= 0) return { x: l.cx - d, y: l.y, rot: 0, scale };
  const a = -d / l.r;
  return { x: l.cx + l.r * Math.sin(a), y: l.y + l.r - l.r * Math.cos(a), rot: a, scale };
}
