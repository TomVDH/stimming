// The market's car park: its ground, the slanted bays, the islands, the plants, the lamps, and which bays hold a car. Pure: no three.js here.
// The rows, the slant and the islands follow the view from the air. The block's edge cuts the car park off.
import { BLOCK, street, within } from './dims.ts';
import type { Point } from './map.ts';
import { grid } from './south.ts';
import { KINDS, MIX } from './traffic.ts';

/** The bays lie at 60 degrees: a bay's width along its row, and how far a double row runs to each side of its middle line. SHIFT is how far a line leans over a whole row. */
const PITCH = 3, HALF = 4.9, SHIFT = 2 * HALF / Math.tan(Math.PI / 3), LEAN: Point = [Math.cos(Math.PI / 3), -Math.sin(Math.PI / 3)];
/** The double rows: the middle line's metres south of the front, and the ends of the row in metres east. */
const ROWS = [{ n: 11, from: 65, upTo: 85 }, { n: 27.4, from: 64, upTo: 110 }, { n: 43.7, from: 64, upTo: 110 }, { n: 60.2, from: 64, upTo: 110 }];
/** How many of the bays hold a car, and the most cars. The rays know 250 vehicles, and the trains need most of them. */
const FULL = 0.68, MOST = 40;
const dice = (seed: number) => () => (seed = seed * 16807 % 2147483647) / 2147483647;
/** The part of an outline on the block, far metres inside its edge. */
function cut(line: Point[], far = 0): Point[] {
  const x1 = BLOCK.x1 - far;
  return line.flatMap((b, i) => { const a = line[(i || line.length) - 1], hit: Point[] = a[0] > x1 !== b[0] > x1 ? [[x1, a[1] + (b[1] - a[1]) * (x1 - a[0]) / (b[0] - a[0])]] : []; return b[0] <= x1 ? [...hit, b] : hit; });
}
const line = (pts: Point[]) => pts.map(([e, n]) => grid(e, n));
/** The asphalt, and the way in from Broadway over the pavement. The way out to 10th Avenue lies at the south end. */
export const GROUND: Point[] = cut(line([[52, -1.4], [128, -1.4], [128, 73], [59, 73], [57, 75], [57, 82.2], [47, 82.2], [47, 71], [48.8, 69], [48.8, 46], [52, 44]]));
export const DRIVEWAY: Point[] = line([[63, -6.4], [75, -6.4], [74, -1.3], [64, -1.3]]);
/** One bay: its middle, the way that its car points, and one line of paint at each side. */
export interface Bay { x: number; z: number; dx: number; dz: number }
const bays: Bay[] = [], lines: [Point, Point][] = [], rows: Point[][] = [], islands: Point[][] = [];
const fits = (p: Point) => p[0] < BLOCK.x1 - 1.2;
const [o, l] = [grid(0, 0), grid(...LEAN)], way: Point = [l[0] - o[0], l[1] - o[1]];
for (const { n, from, upTo } of ROWS) {
  // The foot of line i, and its top on the other side of the row.
  const foot = (i: number): Point => grid(from + i * PITCH, n + HALF), head = (i: number): Point => grid(from + i * PITCH + SHIFT, n - HALF);
  let i = 0;
  for (; from + i * PITCH + SHIFT < upTo && fits(head(i)) && fits(foot(i)); i++) {
    lines.push([foot(i), head(i)]);
    if (!i) continue;
    for (const k of [0.25, 0.75]) { const [x, z] = grid(from + (i - 0.5) * PITCH + SHIFT * k, n + HALF * (1 - 2 * k)); bays.push({ x, z, dx: way[0], dz: way[1] }); }
  }
  const last = from + (i - 1) * PITCH;
  lines.push([grid(from + SHIFT / 2, n), grid(last + SHIFT / 2, n)]);
  rows.push([foot(0), grid(last, n + HALF), grid(last + SHIFT, n - HALF), head(0)]);
  islands.push(line([[from - 3.6, n + HALF - 0.5], [from - 0.7, n + HALF - 0.3], [from + SHIFT - 0.7, n - HALF + 0.3], [from + 0.6, n - HALF + 0.4], [from - 3.4, n + 0.6]]));
}
// The first row ends before the trees on Broadway, with an island of its own.
islands.push(line([[82.4, 15.6], [84.4, 15.8], [90, 6.4], [87.6, 6.2]]));
export { bays as BAYS, islands as ISLANDS, lines as LINES };
/** The rows as blocks to walk round. */
export const BLOCKS: readonly Point[][] = rows;
/** The planted strips: beside 10th Avenue, and behind the pavement of Broadway. */
export const STRIPS: Point[][] = [cut(line([[58.2, 74.2], [128, 74.2], [128, 80.6], [58.2, 80.6]]), 0.05), cut(line([[77.5, -1.2], [128, -1.2], [128, 1], [77.5, 1]]), 0.05)];
/** The arrows on the lanes: the middle, and the way in the market's grid. */
export const ARROWS = ([[69, 2.6, 0, 1], [72, 19, -1, 0], [94, 19, -1, 0], [74, 35.6, 1, 0], [90, 35.6, 1, 0], [72, 52, -1, 0], [84, 52, -1, 0], [57.5, 24, 0, -1], [54.6, 28, 0, 1], [57.5, 60, 0, -1], [54.6, 64, 0, 1]] as const).map(([e, n, u, v]) => { const [x, z] = grid(e, n), q = grid(e + u, n + v); return { x, z, dx: q[0] - x, dz: q[1] - z }; });
/** The lamp posts, each with two heads. */
export const MASTS: Point[] = [grid(66.8, 27.4), grid(78 + SHIFT / 2 + 1, 43.7), grid(86.4, 11)];
/** A plant of the car park. */
export interface Plant { x: number; z: number; high: number; kind: 'round' | 'cone' | 'spread' | 'laurel' }
export const PLANTS: Plant[] = (() => {
  const next = dice(83), out: Plant[] = [], put = (e: number, n: number, high: number, kind: Plant['kind']) => { const [x, z] = grid(e, n); if (x < BLOCK.x1 - 0.32 * high - 0.3) out.push({ x, z, high, kind }); };
  // Big trees beside the porch, on Broadway and along 10th Avenue, with one tall fir.
  put(50.6, -0.6, 9.5, 'round');
  for (const [e, n, h] of [[91, 2.4, 9], [98, 1.6, 10.5], [104.5, 3.4, 9.5], [64.6, 77.8, 7], [70.2, 77.4, 7.5]]) put(e, n, h, next() < 0.3 ? 'spread' : 'round');
  put(60, 78, 12, 'cone');
  for (let e = 78.6; e < 118; e += 1.5) put(e, -0.1 + 0.4 * next(), 0.9 + 0.5 * next(), 'laurel');
  for (let e = 60; e < 76; e += 1.6) put(e, 75.2 + 0.7 * next(), 0.8 + 0.6 * next(), 'laurel');
  // Each island has a small tree and some shrubs.
  for (const l of islands) {
    const [mx, mz] = [0, 1].map(k => l.reduce((s, p) => s + p[k], 0) / l.length);
    for (let i = 0, n = 0; i < 80 && n < 6; i++) {
      const x = mx + (next() - 0.5) * 8, z = mz + (next() - 0.5) * 8, p: Point = [x, z];
      if (!within(p, l) || l.some((a, k) => { const b = l[(k + 1) % l.length], u = b[0] - a[0], v = b[1] - a[1]; return Math.abs((x - a[0]) * v - (z - a[1]) * u) / Math.hypot(u, v) < 0.55; }) || out.some(q => Math.hypot(q.x - x, q.z - z) < 0.9) || MASTS.some(m => Math.hypot(m[0] - x, m[1] - z) < 0.8)) continue;
      out.push({ x, z, high: n ? 0.7 + 0.5 * next() : 3.6 + next(), kind: n ? 'laurel' : 'round' });
      n++;
    }
  }
  return out;
})();
/** A car that stands in a bay. It never drives. */
export interface Parked extends Bay { kind: typeof KINDS[number]; paint: number; s: number }
export const PARKED: readonly Parked[] = (() => {
  const next = dice(97), total = KINDS.reduce((s, k) => s + MIX[k], 0), out: Parked[] = [];
  for (const b of bays) {
    if (next() > FULL || out.length >= MOST) continue;
    let r = next() * total;
    const kind = KINDS.find(k => (r -= MIX[k]) < 0) ?? KINDS[0], back = next() < 0.4 ? -1 : 1, off = (next() - 0.5) * 0.4;
    // Nobody parks quite in the middle.
    out.push({ ...b, x: b.x + b.dx * off, z: b.z + b.dz * off, dx: b.dx * back, dz: b.dz * back, kind, paint: next(), s: 20 + 10 * next() });
  }
  return out;
})();
/** True on the asphalt of the car park. */
export const onLot = (p: Point) => within(p, GROUND);
/** The asphalt's height. */
export const lot = (x: number, z: number) => street(x, z) + 0.05;
