// The drugstore under the guideway on Broadway, and what it leaves of the station houses at street level. Pure: no three.js here.
// Its part east of the guideway is on the map. The part under it, and the station's front beside it, are read from Street View (July 2024).
import { STATION } from './map.ts';
import type { Point } from './map.ts';

const { store, houseEast, houseWest } = STATION, [back, , , east, joint] = store;
/** The store's front left corner, and the corners of its low part under the guideway. */
const SW: Point = [-28.24, 6.4], NW: Point = [-35.71, -5.56], NE: Point = [-26.12, -11.54], BACK: Point = [-33.37, -23.17];
/** Where the line behind the low part meets the part on the map. */
const MEET: Point = [joint[0] + (back[0] - joint[0]) * 0.5, joint[1] + (back[1] - joint[1]) * 0.5];
/** The store as outlines that touch: the part on the map, the part under the guideway, and the strip behind it. */
export const STORE: readonly Point[][] = [store, [SW, NW, NE, MEET, joint], [NE, BACK, back, MEET]];
/** The roof's height over the pavement at the front. */
export const TALL = 5.3;
/** The front on Broadway, from its left end as the street sees it: under the guideway, then past it. side is the short front beside the station. */
export const FRONTS = { low: [SW, joint] as [Point, Point], main: [joint, east] as [Point, Point], side: [NW, SW] as [Point, Point] };
/** The parts of both station houses at street level. The store fills the rest. The first side of each is its west wall, and the second its open end at the trench. */
export const LOW = { west: [NW, houseWest[1], houseWest[2], NE] as Point[], east: [BACK, houseEast[2], houseEast[3], houseEast[4], back] as Point[] };
/** The station's front beside the store: from the brick house to the store, with two piers. at gives a point o metres along it and d metres behind it. */
export const ENTRY = (() => {
  const a: Point = [-41.98, 8.37], b: Point = [-31.21, 1.65], wide = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Point = [(b[0] - a[0]) / wide, (b[1] - a[1]) / wide], inward: Point = [u[1], -u[0]];
  return { a, wide, u, inward, piers: [[2, 3.5], [9.6, 10.6]] as [number, number][], deep: 8, high: 4.3, at: (o: number, d = 0): Point => [a[0] + u[0] * o + inward[0] * d, a[1] + u[1] * o + inward[1] * d] };
})();
