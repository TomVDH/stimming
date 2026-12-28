// The shape of the hall: its corners, and the faces between them. No three.js here.
// The top comes from the height map. The ceiling, the leaning wall and the two feet come from the architects' section and photographs.
import { nearest, within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { leanOf, STEEL } from './dims.ts';
import { ROOFS } from './map.ts';

export type Spot = [x: number, y: number, z: number];
const top = leanOf('top'), valley = leanOf('valley'), west = leanOf('west');
/** The wooden ceiling leans as one flat face: its height at x and z. */
export const ceiling = (x: number, z: number) => -28.74 + 0.262 * x + 0.0059 * z;
const onTop = (x: number, z: number): Spot => [x, top(x, z), z], onCeiling = (x: number, z: number): Spot => [x, ceiling(x, z), z];
const mix = (a: Spot, b: Spot, t: number): Spot => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const toward = (a: Spot, b: Spot, d: number) => mix(a, b, d / Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));

/** The back end of the high edge, on the steel and on the wood. */
export const APEX = onTop(167.8, 5.5), HEART = onCeiling(168, 5);
/** The west corner of the steel, and its foot. */
export const WEST = onTop(124.3, 113.5), WEST_FOOT = onCeiling(124, 112.6);
/** Where the tip would be with no round corner. The steel turns round over this many metres on both sides of it. */
export const TIP = onTop(208.3, 162.2), ROUND = 3.4;
/** The east foot: the outer corner of the valley, and the lower end of the wood. */
export const EAST: Spot = [203.9, valley(203.9, 142.6), 142.6], EAST_FOOT: Spot = [203, 2.2, 140.5];
/** The inner corner under the tip, where the band of steel, the ceiling and the leaning wall meet. */
export const INNER = onCeiling(201.3, 148);
/** The round corner at the tip, from the front edge to the edge that comes down. */
export const CURVE: Spot[] = (() => { const a = toward(TIP, WEST, ROUND), b = toward(TIP, EAST, ROUND); return Array.from({ length: 13 }, (_, i) => { const t = i / 12; return mix(mix(a, TIP, t), mix(TIP, b, t), t); }); })();
/** The outer corner of the valley on the east side, on the steel and under it. */
export const REACH: Spot = [216.8, valley(216.8, 69), 69], REACH_LOW: Spot = [216.6, REACH[1] - 0.8, 69.2];
/** The eaves on the side to the buses: on the steel, then under it. */
const EAVES: [x: number, z: number][] = [[113.3, 0], [120.8, 71.1]];
export const EAVE_TOP: Spot[] = [...EAVES.map(([x, z]): Spot => [x, west(x, z), z]), WEST], EAVE_LOW: Spot[] = [...EAVES.map(([x, z]): Spot => [x, west(x, z) - STEEL, z]), WEST_FOOT];
const CORNER: Spot = [166.5, west(166.5, 0) - STEEL, 0];

/** The faces under the steel, as corners: the ceiling, the ceiling on the side to the buses, and the underside of the valley. */
export const UNDER: Record<'ceiling' | 'side' | 'valley', Spot[]> = { ceiling: [WEST_FOOT, INNER, HEART], side: [HEART, CORNER, ...EAVE_LOW], valley: [HEART, EAST_FOOT, REACH_LOW] };
/** The leaning wall of wood, from the ceiling down to the valley. */
export const WALL: Spot[] = [INNER, EAST_FOOT, HEART];
const flat = (s: Spot): Point => [s[0], s[2]];
/** The height of the triangle a, b, c over a point. */
function over(p: Point, a: Spot, b: Spot, c: Spot) {
  const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]), u = ((b[2] - c[2]) * (p[0] - c[0]) + (c[0] - b[0]) * (p[1] - c[2])) / d, v = ((c[2] - a[2]) * (p[0] - c[0]) + (a[0] - c[0]) * (p[1] - c[2])) / d;
  return u * a[1] + v * b[1] + (1 - u - v) * c[1];
}
/** The band of steel under the edge, as four flat faces. */
const BAND: Spot[][] = [[WEST, TIP, INNER], [WEST, INNER, WEST_FOOT], [TIP, EAST, INNER], [EAST, EAST_FOOT, INNER]];
const TRIS = [...Object.values(UNDER), WALL, ...BAND].flatMap(l => l.slice(2).map((c, i) => [l[0], l[i + 1], c] as const));
/** The underside of all the steel over a point: the hall's own faces, or the flat roofs beside them. */
export function underside(p: Point): number {
  const hit = TRIS.filter(t => within(p, t.map(flat))).map(t => over(p, ...t));
  if (hit.length) return Math.min(...hit);
  for (const n of ['strip', 'east'] as const) if (within(p, ROOFS[n].line) || nearest([...ROOFS[n].line, ROOFS[n].line[0]], p).d < 1) return leanOf(n)(...p) - STEEL;
  // Beside every face the nearest one counts.
  const near = TRIS.map(t => { const l = t.map(flat); return { t, d: nearest([...l, l[0]], p).d }; }).sort((a, b) => a.d - b.d)[0];
  return over(p, ...near.t);
}
/** The top of the steel over a point, or nothing. */
export function upside(p: Point): number | null {
  for (const n of ['top', 'west', 'valley', 'strip', 'east'] as const) if (within(p, ROOFS[n].line)) return leanOf(n)(...p);
  return null;
}
/** The skylights: the place of each peak, from the height map. Every one is a pyramid on three corners, its peak 3.3 m over the steel. */
export const SKYLIGHTS: Point[] = [[152, 77], [156.5, 55], [161, 98.5], [169, 44], [171, 66], [173.5, 87.5], [183.5, 98.5]];
export const PYRAMID = { high: 3.3, feet: [[0.9, -7], [-3, 3.7], [1.8, 5]] as readonly Point[] };
/** The slots of light in the ceiling: one under each skylight, and two before the glass front. Both ends. */
export const SLOTS: [Point, Point][] = [...SKYLIGHTS.map(([x, z]): [Point, Point] => [[x + 1.2, z - 4.6], [x - 1.2, z + 4.6]]), [[174, 124], [178.5, 113.5]], [[186.5, 131], [191.5, 119]]];
/** The screen on the leaning wall: its two ends along the block, and its lower and upper side. */
export const SCREEN = { from: 70.8, to: 109.6, low: 11.75, high: 16.75 };
/** The point of the leaning wall at a depth and a height. */
export function onWall(z: number, y: number): Spot {
  const [a, b, c] = WALL, n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
  return [a[0] - (n[1] * (y - a[1]) + n[2] * (z - a[2])) / n[0], y, z];
}
