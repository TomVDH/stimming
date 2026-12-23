// The belt's geometry and timing: pure functions, no DOM.
// One number drives it all: s, the length of belt paid out, in px.

export interface Box { x: number; y: number; w: number; h: number }
export interface Drum { x: number; y: number; r: number }
export interface Plan {
  /** The number of columns, and the cell's width and height. */
  cols: number; w: number; h: number;
  /** The left edge's cell centre, and the height the belt runs at. */
  gx: number; feedY: number;
  /** Rows in the order they leave the belt. */
  rows: Row[];
  drum: Drum;
  /** Cell size on the drum over cell size in the grid. */
  k: number;
  /** The gap between two turns on the drum. */
  gap: number;
  /** Feed time in ms, up to the last row's landing. */
  total: number;
}
export interface Row { from: number; n: number; y: number; s: number; t0: number; t1: number }
export interface Pose { x: number; y: number; rot: number; scale: number; landed: number; cut: boolean; drum: boolean }

const LIFT = 260;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const outCubic = (t: number) => 1 - (1 - t) ** 3;
const inOut = (t: number) => t * t * (3 - 2 * t);

/** The widest cell that fits n cells in a box. A null height scrolls: cells take the width at min or more. */
export function fit(n: number, w: number, h: number | null, ratio: number, max: number, min: number): { cols: number; w: number } {
  const wide = Math.max(1, Math.floor(w / min));
  if (h === null) return { cols: wide, w: Math.min(max, w / wide) };
  const side = (cols: number) => Math.min(max, w / cols, h / Math.ceil(n / cols) / ratio);
  const all = Array.from({ length: 24 }, (_, i) => i + 1), top = Math.max(...all.map(side));
  if (top < min) return { cols: wide, w: w / wide };
  // A slightly smaller cell is worth a wider grid that fills its side.
  const cols = Math.max(...all.filter((c) => side(c) >= top * 0.92));
  return { cols, w: side(cols) };
}

// The belt stretches from drum size to full size around the exit.
const A = -1, B = 1.6;
const run = (t: number) => t * t * t - (t * t * t * t) / 2;
/** Path length from the exit for a toy u cells past it. Below zero it is on the drum. */
export function along(u: number, k: number): number {
  const part = (v: number) => {
    if (v <= A) return k * (v - A);
    const t = clamp((v - A) / (B - A));
    return k * (Math.min(v, B) - A) + (1 - k) * (B - A) * run(t) + Math.max(0, v - B);
  };
  return part(u) - part(0);
}
export const stretch = (u: number, k: number) => k + (1 - k) * inOut(clamp((u - A) / (B - A)));

export function plan(n: number, grid: Box, drum: Drum, o: { ratio: number; max: number; min: number; scroll: boolean; quick: boolean }): Plan {
  const f = fit(n, grid.w, o.scroll ? null : grid.h, o.ratio, o.max, o.min);
  const w = f.w, h = w * o.ratio, count = Math.ceil(n / f.cols);
  const gx = grid.x + w / 2, feedY = drum.y + drum.r;
  // A short grid stands level with the preview; a tall one ends on the belt line.
  const tall = count * h;
  const top = o.scroll ? grid.y + h / 2 : clamp(drum.y - tall / 2, grid.y, grid.y + grid.h - tall) + h / 2;
  // The drum holds every toy: the turns fill the ring between its rim and the hub.
  const ring = Math.PI * drum.r * drum.r * (1 - 0.4 ** 2);
  const one = (2 * Math.PI * drum.r * 0.94) / n;
  const pitch = Math.min(w * 0.62, Math.max(one, Math.min(drum.r * 0.3, Math.sqrt(ring / (n * o.ratio * 1.08)))));
  const k = pitch / w, gap = pitch * o.ratio * 1.08;

  const lead = (drum.x - gx) / w - along(B, k) + B;
  // The row that travels farthest leaves first, so no row crosses another.
  const order = [...Array(count).keys()];
  if (o.scroll) order.reverse();
  const pace = (o.quick ? 0.6 : 1);
  const step = clamp(2100 / count, 110, 420) * pace, rest = step * 0.22, first = 900 * pace;
  let done = 0, t = 0;
  const rows = order.map((r, i): Row => {
    const from = r * f.cols, len = Math.min(f.cols, n - from);
    const t0 = t, t1 = t0 + (i ? step : first);
    const row = { from, n: len, y: top + r * h, s: lead + done, t0, t1 };
    done += len;
    t = t1 + rest;
    return row;
  });
  return { cols: f.cols, w, h, gx, feedY, rows, drum, k, gap, total: rows[rows.length - 1].t1 + LIFT };
}

/** Cells of belt paid out at time t. */
export function paid(p: Plan, t: number): number {
  let s = 0;
  for (let i = 0; i < p.rows.length; i++) {
    const r = p.rows[i];
    if (t < r.t0) return s;
    if (t < r.t1) {
      const q = (t - r.t0) / (r.t1 - r.t0);
      // The first pull spins the drum up; later rows run at a steady pace.
      return s + (r.s - s) * (i ? 0.5 * q + 0.5 * inOut(q) : q * q * (1.7 - 0.7 * q));
    }
    s = r.s;
  }
  return s;
}

/** Where a toy stands: seat is its place on the belt, row its row. */
export function pose(p: Plan, row: Row, col: number, seat: number, s: number, t: number): Pose {
  if (t >= row.t1) {
    const q = outCubic(clamp((t - row.t1) / LIFT));
    return { x: p.gx + col * p.w, y: p.feedY + (row.y - p.feedY) * q, rot: 0, scale: 1, landed: q, cut: true, drum: false };
  }
  const u = s - seat, scale = stretch(u, p.k), d = along(u, p.k) * p.w;
  if (d >= 0) return { x: p.drum.x - d, y: p.feedY, rot: 0, scale, landed: 0, cut: false, drum: false };
  // A spiral: r(a) = R - gap * a / 2pi. Solve its length for the angle.
  const g = p.gap / (2 * Math.PI), R = p.drum.r;
  const a = (R - Math.sqrt(Math.max(0, R * R + 2 * g * d))) / g;
  const rad = Math.max(0, R - g * a), phi = Math.PI / 2 - a;
  return { x: p.drum.x + rad * Math.cos(phi), y: p.drum.y + rad * Math.sin(phi), rot: -a, scale, landed: 0, cut: false, drum: true };
}
