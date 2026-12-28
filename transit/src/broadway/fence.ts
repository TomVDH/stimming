// The black iron fence on both sides of the Drive's bridge. It turns the corners, and runs on along the trench to the station and to the block's edge. Pure: no three.js here.
// The shape is read from Street View (July 2024). On the last metres to the station and to the block's edge its place is a guess.
import { BLOCK, HALL, trench } from './dims.ts';
import { DECKS } from './map.ts';
import type { Point } from './map.ts';

const D = DECKS.drive, every = 4;
/** The edge of the trench from x a to b, with the fence just inside the pavement. */
const edge = (a: number, b: number): Point[] => { const n = Math.ceil(Math.abs(b - a) / every); return Array.from({ length: n + 1 }, (_, i): Point => { const x = a + (b - a) * i / n; return [x, trench(x).south + 0.25]; }); };
/** The fence's lines. street is the side of the street: 1 is to the right of the way from the first point. */
export const FENCES: readonly { line: Point[]; street: 1 | -1 }[] = [
  { line: [D[2], D[1], ...edge(-78.6, HALL.x0 - 0.1)], street: 1 },
  { line: [D[3], D[0], ...edge(-116.5, BLOCK.x0 + 0.1)], street: -1 },
];
/** The sizes over the pavement: a post, the thin bars, the low boards, and the two heights of the rail that goes up from post to post. */
export const FENCE = { post: 3.9, wide: 0.17, bay: 3.7, bars: [3.25, 3.75], step: 0.2, boards: [0.2, 0.45, 0.7, 0.95], board: 0.16, out: 0.16, low: 2.55, high: 3.2 };
/** The concrete wall between the drugstore and Broadway's bridge. */
export const SHORT: Point[] = [[10.75, -25.6], [16, trench(16).south + 0.2], [24, trench(24).south + 0.3], DECKS.broadway[0]];
/** The posts of a line with the way to the next one. Each corner has one. */
export const bays = (line: readonly Point[]): [Point, Point][] => line.slice(1).flatMap((b, i) => {
  const a = line[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / FENCE.bay)), at = (t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  return Array.from({ length: n }, (_, k): [Point, Point] => [at(k / n), at((k + 1) / n)]);
});
