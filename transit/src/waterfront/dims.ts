// The place's heights and sizes, in metres. No three.js here. map.ts holds what comes from the map.
// Height 0 is Cordova Street at the old station, 13 m over the city's zero.
import type { Hole } from '../../../shared/diorama/flights.js';
import { SHIPS } from '../../../shared/vehicles/sizes.js';
import { nearest, path } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, SHELF, TRACKS, WALK as WAY, WALL, ZERO } from './map.ts';

export { BLOCK };
/** The back of what the light knows in full: just behind the pier. Open water lies past it. */
export const QUAY = -214;
/** The foot of the soil, the bed of the harbour, and its water. The water's height is the city's roof survey's. */
export const BASE = -26, BED = -21, WATER = -0.8 - ZERO;
/** The yard, its tracks, the harbour road and the land beside the pier. The contours give 4 to 5 m over the city's zero. */
export const YARD = 4.5 - ZERO;
/** The rail tops: the commuter train and the yard, then the metro, whose bed lies about a metre higher. */
export const RAIL = { yard: YARD + 0.25, metro: YARD + 1.2 };
/** The platforms. The metro's lies at the floor of its cars, 0.8 m over the rails. The commuter train's is low: 0.2 m. */
export const PLATFORM = { metro: RAIL.metro + 0.8, coach: RAIL.yard + 0.2 };
/** The walkway: its floor lies 7 m over the yard on the map, and its roof is from the roof survey. The hall over the tracks shares both. */
export const WALK = { floor: YARD + 7, roof: 16.7 - ZERO, wide: WAY.wide, line: WAY.line };
/** The plaza over the tracks: its top, and the thickness of its deck. */
export const PLAZA = { top: 0.12, thick: 1.2 };
/** The old station: its cornice, its roof's top, and the columns of its front. The first two are from the roof survey. */
export const STATION = { cornice: 17, top: 21.7, column: 11, wide: 1.1, deep: 3 };
/** The columns of the old station's front: how many, and how far the first stands from the front's end. */
export const COLUMNS = { count: 14, end: 1.4 };
/** The floating pier: its hull, its deck, its roof and its shed. The roofs are from the roof survey.
 * People walk level onto the ferry, so the deck lies at the ferry's floor. The survey gives it 1.55 m more. */
export const PIER = { hull: -15, deck: WATER + SHIPS.ferry.floor, roof: 5.9 - ZERO, shed: 7.1 - ZERO };
/** A road lies a little over the ground. */
export const ROAD = 0.08;

const { xs, zs, y } = SHELF;
const spot = (list: readonly number[], v: number, step: number) => { const t = Math.min(list.length - 1.0001, Math.max(0, (v - list[0]) / step)), i = Math.floor(t); return [i, t - i] as const; };
/** The street's height at x and z: flat pieces between the points of the map's grid. */
export function street(x: number, z: number): number {
  const [i, u] = spot(xs, x, xs[1] - xs[0]), [k, v] = spot(zs, z, zs[1] - zs[0]), a = y[i][k], b = y[i + 1][k], c = y[i][k + 1], d = y[i + 1][k + 1];
  // Two triangles share the side from a to d, as the ground's faces do.
  return u > v ? a + (b - a) * u + (d - b) * v : a + (d - c) * u + (c - a) * v;
}
/** The wall behind the street at x: the z of its top and of its foot. */
export function wall(x: number): { top: number; foot: number } {
  const i = Math.min(WALL.length - 1, Math.max(1, WALL.findIndex(r => r[0] >= x))), a = WALL[i - 1], b = WALL[i], t = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0])));
  return { top: a[1] + (b[1] - a[1]) * t, foot: a[2] + (b[2] - a[2]) * t };
}

/** The stairs, each with a lower and an upper end: from the metro and from the commuter train to the hall. */
export const STAIRS: { a: Point; b: Point; low: number; high: number; wide: number }[] = [
  { a: [-33, 28], b: [-21.5, 28.6], low: PLATFORM.metro, high: WALK.floor, wide: 3.2 },
  { a: [-35, 12.4], b: [-21, 13.3], low: PLATFORM.coach, high: WALK.floor, wide: 3 },
];
/** The hole in the hall's floor over the metro's stairs. The other flight comes up at the hall's edge. */
export const WELL: Hole = { a: -28.4, b: -21.8, c: 26.5, d: 30.4 };

type Track = (typeof TRACKS)[number];
/** The line that a train runs from this point on, over the switches: each time the piece that goes on most nearly straight. ahead is 1 to the east and -1 to the west. */
export function through(from: Point, kind?: Track['kind'], ahead: 1 | -1 = 1): Point[] {
  const near = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.3, left = TRACKS.filter(t => !kind || t.kind === kind).map(t => t.line), out: Point[] = [from];
  for (;;) {
    const end = out[out.length - 1], was = out[out.length - 2] ?? [end[0] - ahead, end[1]], way = Math.atan2(end[1] - was[1], end[0] - was[0]);
    const next = left.flatMap(l => [l, [...l].reverse()]).filter(l => near(l[0], end)).map(l => { const d = Math.atan2(l[1][1] - end[1], l[1][0] - end[0]) - way; return { l, off: Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) }; }).sort((a, b) => a.off - b.off)[0];
    if (!next || next.off > 0.6) return out;
    out.push(...next.l.slice(1));
  }
}
/** How near the middle of a track lies to a point. */
export const toTrack = (p: Point, not?: readonly Point[]) => Math.min(...TRACKS.filter(t => t.line !== not).map(t => nearest(t.line, p).d));

/** The sizes that the tests keep clear for trains, and those of the plain buses and cars. */
export const BOXES = {
  metro: { long: 16.6, wide: 2.65, high: 3.28, gap: 0.42 }, coach: { long: 25.9, wide: 3, high: 4.85, gap: 0.6 }, loco: { long: 17.9, wide: 3, high: 4.7, gap: 0.6 },
  wagon: { long: 19, wide: 2.6, high: 4.6, gap: 1.2 }, bus: { long: 12.2, wide: 2.55, high: 3.2, gap: 0.6 }, car: { long: 4.4, wide: 1.8, high: 1.5, gap: 9 },
} as const;
/** The two docks: the inner end's middle, and the way out to the water. */
export const SLIPS: { at: Point; way: Point }[] = [
  { at: [80.2, -144.9], way: [0.546, -0.838] },
  { at: [109.2, -126.2], way: [0.546, -0.838] },
];
/** The middle of a ferry that lies in a dock. */
export const moored = ({ at, way }: (typeof SLIPS)[number]): Point => { const s = SHIPS.ferry.long / 2 + 2; return [at[0] + way[0] * s, at[1] + way[1] * s]; };

/** The ledges that reach from the pier to a ferry's doors, from its middle out to each side. Guesses: the map leaves 2 m between them. */
export const LEDGE = { from: SHIPS.ferry.wide / 2 + 0.3, to: 8.9, long: 25, thick: 0.7 };

/** The feet of the walkway: pairs of columns at these metres of its length, between the tracks. */
export function feet(): { x: number; z: number; turn: number }[] {
  const way = path(WALK.line);
  return [11.5, 42, 68, 97].map(s => { const { x, z, turn } = way.at(s); return { x, z, turn }; });
}
