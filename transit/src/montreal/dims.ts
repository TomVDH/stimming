// The place's heights and sizes, in metres. No three.js here. map.ts holds what comes from the map.
// Height 0 is rue Saint-Antoine beside the viaduct. x runs up the hill to the north-west, and z to the north-east, to the viewer.
import { fine, nearest, path, within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, HOUSES, LAND, METRO as LINES, PLATFORMS, ROADS, TRACKS } from './map.ts';

export { BLOCK };
/** The foot of the soil. */
export const BASE = -15;
/** The rails lie level over the whole block. The viaduct leaves 4.05 m of room over rue Saint-Antoine; its thickness is a guess. */
export const RAIL = 5.3, BED = 5.05;
/** The slab of the viaduct. */
export const DECK = { thick: 0.9, x: -74 };
/** The platforms over the rails: a guess. */
export const PLATFORM = 1.2;
/** The room of the tracks under the hill: its ceiling, its back wall, and where it opens under the concrete block. The ceiling is a guess. */
export const ROOM = { ceiling: 10.15, back: -24, x: -47 };
/** The space that the concrete block takes out of the hill, down to the tracks. */
export const PIT = { x0: -173.5, x1: ROOM.x, back: -25 };
/** The station hall: its floor, its ceiling and its roof, which is a car park. The floor and the ceiling are guesses. */
export const HALL = { x0: -9, x1: 64.5, front: 86.5, floor: 12, ceiling: 21.4, roof: 30 };
/** The long room of the hall, across the tracks. Its place and its size are guesses from photographs: the four stairs in its middle go to the platforms under it.
 * sill is the foot of the high windows, over the shops, and fin the space between two slanted fins. */
export const NAVE = { x0: 14, x1: 44, z0: -14, z1: 85.5, sill: 16.4, top: 21.4, fin: 8.3 };
/** The openings of its stairs in the floor, over the platforms of the REM and of tracks 13 to 18. half is half their width. */
export const WELLS = { x0: 24, x1: 35, half: 1.8, z: [10.4, 32.4, 49, 65.5] };
/** True over an opening of the stairs. */
export const inWell = (x: number, z: number, more = 0) => x > WELLS.x0 - more && x < WELLS.x1 + more && WELLS.z.some(m => Math.abs(z - m) < WELLS.half + more);
/** A road lies a little over the ground. */
export const ROAD = 0.08;
/** The metro's tunnel, 22.6 m under the street at its station. half is half its width; the other heights are guesses. */
export const METRO = { platform: -10, rail: -11.1, floor: -11.5, ceiling: -6.6, half: 3.4 };
/** The roofs over height 0, from the city's height model. */
export const ROOFS = { garden: 55, ring: 61, over: 27, overEnds: 24, underOver: 10.4, hotel: 91, hotelTop: 100, podium: 35.5, west: 31, westLow: 23.5, tower: 133, towerTop: 140, towerFoot: 32.5, offices: 75.5, officesTop: 89, officesFoot: 33, hallTop: 37.5 };
/** Rows of windows on a wall: from and to are heights, storey is the step from row to row, high is a window's height.
 * every is the space from window to window, and share is how much of it is glass. */
export interface Rows { from: number; to: number; storey: number; high: number; every: number; share: number }
/** The windows of the houses, by eye from photographs. The number of floors is published for the hotel, the offices and the concrete block. out is how far they stand before the wall. */
export const FRONTS = {
  out: 0.04,
  hotel: { from: 38.4, to: 90, storey: 3.35, high: 1.6, every: 3.6, share: 0.72 },
  hotelTop: { from: 92.6, to: 99.4, storey: 3.35, high: 1.6, every: 3.6, share: 0.72 },
  podium: { from: 24.5, to: 34.6, storey: 5, high: 2.2, every: 9, share: 0.94 },
  offices: { from: 35, to: 74.5, storey: 3.6, high: 1.7, every: 4.2, share: 0.94 },
  tower: { from: 34.6, to: 131.5, storey: 3.7, high: 1.9, every: 4, share: 0.96 },
  /** The concrete block is blind up to its offices. */
  concrete: { from: 35, to: 54, storey: 4.1, high: 2.1, every: 3.2, share: 0.8 },
  ring: { from: 56.3, to: 60.4, storey: 5, high: 2.2, every: 4, share: 0.78 },
  brick: { from: 26.4, to: 28.4, storey: 5, high: 1.3, every: 3.4, share: 0.7 },
  doors: { from: 12.6, to: 16.4, storey: 9, high: 3.4, every: 7.5, share: 0.7 },
} satisfies Record<string, Rows | number>;

/** The height of the hill at a point, as if no track ran under it. */
export function hill(x: number, z: number): number {
  const { dx, dz, high } = LAND, u = Math.min(high[0].length - 1.001, Math.max(0, (x - BLOCK.x0) / dx)), v = Math.min(high.length - 1.001, Math.max(0, (z - BLOCK.back) / dz)), i = Math.floor(u), k = Math.floor(v), s = u - i, t = v - k;
  return (high[k][i] * (1 - s) + high[k][i + 1] * s) * (1 - t) + (high[k + 1][i] * (1 - s) + high[k + 1][i + 1] * s) * t;
}
/** What lies over the level of the tracks: the lid on their room, the strip of soil behind it that sinks, the open pit, or nothing. */
export type Layer = 'lid' | 'strip' | 'pit' | 'low';
export function layer(x: number, z: number): Layer {
  if (hill(x, z) <= BED) return 'low';
  if (x > PIT.x0 && x < PIT.x1 && z > PIT.back) return 'pit';
  return z < ROOM.back ? 'strip' : x > ROOM.x ? 'lid' : 'strip';
}
/** The soil that always stands: the hill up to the level of the tracks. */
export const low = (x: number, z: number) => Math.min(hill(x, z), BED);
/** True inside the station hall. */
export const inHall = (x: number, z: number) => x > HALL.x0 && x < HALL.x1 && z > ROOM.back && z < HALL.front;
/** The ground under the sky, or the floor of the hall. */
export const ground = (x: number, z: number) => inHall(x, z) ? HALL.floor : layer(x, z) === 'pit' ? BED : hill(x, z);
/** The middle of the metro's tunnel at z. */
export const metroAt = (z: number) => LINES.reduce((s, [a, b]) => s + a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]), 0) / LINES.length;

/** The outline of a box on the ground. */
export const oblong = (x0: number, x1: number, z0: number, z1: number): Point[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** Numbers from a to b in even steps, with the extra ones between them. */
export function steps(a: number, b: number, step: number, extra: readonly number[] = []): number[] {
  const n = Math.max(1, Math.round((b - a) / step)), all = [...Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), ...extra.filter(v => v > a && v < b)].sort((p, q) => p - q);
  return all.filter((v, i) => !i || v - all[i - 1] > 0.05);
}
/** The land goes by tiles with these edges. */
export const TILES = { x: steps(BLOCK.x0, BLOCK.x1, 4, [PIT.x0, PIT.x1, HALL.x0, HALL.x1, WELLS.x0, WELLS.x1]), z: steps(BLOCK.back, BLOCK.front, 5.5, [PIT.back, ROOM.back, HALL.front, ...WELLS.z.flatMap(z => [z - WELLS.half, z + WELLS.half])]) };

/** A line with round corners: each bend starts this many metres before its corner at most, and never past the middle of a side. */
export function rounded(line: readonly Point[], reach = 11): Point[] {
  return line.flatMap((p, i) => {
    const a = line[i - 1], b = line[i + 1];
    if (!a || !b) return [p];
    const u = Math.hypot(p[0] - a[0], p[1] - a[1]), v = Math.hypot(b[0] - p[0], b[1] - p[1]), t = Math.min(reach, u * 0.48, v * 0.48);
    if (t < 0.3) return [p];
    const from: Point = [p[0] + (a[0] - p[0]) * t / u, p[1] + (a[1] - p[1]) * t / u], to: Point = [p[0] + (b[0] - p[0]) * t / v, p[1] + (b[1] - p[1]) * t / v], N = 6;
    return Array.from({ length: N + 1 }, (_, k): Point => { const s = k / N, w = [(1 - s) ** 2, 2 * s * (1 - s), s * s]; return [w[0] * from[0] + w[1] * p[0] + w[2] * to[0], w[0] * from[1] + w[1] * p[1] + w[2] * to[1]]; });
  });
}
/** The ways of the trains: from the foot of the hill over the switches to the top end of each track. The bends at the switches are round. */
export const RUNS: Record<string, Point[]> = Object.fromEntries(TRACKS.filter(t => t.line[t.line.length - 1][0] > 200).map(({ track, line }) => {
  let way = [...line];
  for (let more = true; more;) {
    // A switch lies at the end of the piece below, or at a point on its way.
    const [x, z] = way[0], at = (l: readonly Point[]) => l.findIndex((p, i) => i > 0 && Math.hypot(p[0] - x, p[1] - z) < 0.05), under = TRACKS.find(t => at(t.line) > 0);
    more = !!under;
    if (under) way = [...under.line.slice(0, at(under.line)), ...way];
  }
  return [track === 'REM' ? `REM ${Math.round(line[line.length - 1][1])}` : track, rounded(way)];
}));
/** Each rail bed once: the ways of the trains without the parts that they share, then the tracks that no train uses. */
export const LAID: Point[][] = (() => {
  const laid: Point[][] = [];
  for (const way of Object.values(RUNS)) {
    let now: Point[] = [];
    const parts: Point[][] = [], old = [...laid];
    for (const p of fine(way, 5)) {
      if (old.every(l => nearest(l, p).d > 0.05)) { now.push(p); continue; }
      if (now.length) parts.push([...now, p]);
      // The next part starts on the shared rail.
      now = [p];
    }
    if (now.length > 1) parts.push(now);
    laid.push(...parts.filter(l => l.length > 1));
  }
  const ways = Object.values(RUNS);
  return [...laid, ...TRACKS.map(t => t.line).filter(l => { const { long, at } = path(l), m = at(long / 2); return ways.every(w => nearest(w, [m.x, m.z]).d > 0.4); })];
})();
/** The edges of the viaduct at x: the outer tracks and platforms, with some room beside them. */
function edges(x: number): [number, number] {
  const cross = (l: readonly Point[]) => l.flatMap((b, i) => { const a = l[(i || l.length) - 1]; return a[0] > x !== b[0] > x ? [a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])] : []; });
  const all = TRACKS.flatMap(t => cross(t.line));
  return [Math.min(...all) - 3, Math.max(...all) + 3];
}
/** The viaduct's outline: from the foot of the hill to where the tracks lie on the ground. */
export const VIADUCT: Point[] = (() => {
  const xs = steps(BLOCK.x0 + 0.01, DECK.x, 6);
  return [...xs.map((x): Point => [x, edges(x)[0]]), ...xs.map((x): Point => [x, Math.min(BLOCK.front, edges(x)[1])]).reverse()];
})();
/** Where rue Saint-Antoine runs under the viaduct: no wall stands there. */
export const UNDERPASS: [number, number] = [-204, -174];

/** How near the nearest track lies to a point. */
export const toTrack = (p: Point) => Math.min(...LAID.map(l => nearest(l, p).d));
/** How far a point lies from the edge of the nearest road. It is below 0 on a road. */
export const toRoad = (p: Point) => Math.min(...ROADS.map(r => nearest(r.line, p).d - r.wide / 2));
/** The middle of each platform across the block. */
export const PLATFORMS_Z = PLATFORMS.map(({ line }) => (Math.min(...line.map(p => p[1])) + Math.max(...line.map(p => p[1]))) / 2);
/** The platform under a point. */
export const platformAt = (p: Point) => PLATFORMS.find(l => within(p, l.line));
export const OUTLINES = Object.values(HOUSES);

/** The plain cars, and the largest cross-section of the metro. */
export const BOXES = { metro: { wide: 2.7, high: 3.7 }, car: { long: 4.4, wide: 1.8, high: 1.5 } } as const;
