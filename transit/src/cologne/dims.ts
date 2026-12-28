// The place's heights and sizes, in metres. No three.js here. map.ts holds what comes from the map.
// Height 0 is the station square. x runs to the west, and z to the north, to the viewer.
import { nearest, within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, CITY as LINES, HALL as CORNERS, ROADS, STEPS as STAIRS, TERRACE as TERRACES, TRACKS } from './map.ts';

export { BLOCK };
/** The foot of the soil, and the bed of the river. */
export const BASE = -17, BED = -15.4;
/** The river, one fixed level. A guess: the cathedral's hill stands about 17 m over it. */
export const WATER = -12;
/** The quay beside the river: its height, a guess, and where the city's ground ends over it. */
export const QUAY = { y: -4, x: -263.5 };
/** The terrace round the cathedral: the wide stairs climb 5 m to it. thick is its slab. */
export const TERRACE = { top: 5, thick: 0.9 };
/** The viaduct: its top and its slab, and the top of the rails. The tracks were raised by 6 m. */
export const DECK = { top: 5.75, thick: 1.1 }, RAIL = 6;
/** A road lies a little over the ground. */
export const ROAD = 0.05;
/** The Stadtbahn: its platforms, its rails, the floor of its tunnels, and their ceiling. Guesses. half is half the width of a tunnel. */
export const CITY = { platform: -10, rail: -10.9, floor: -11.3, ceiling: -6.4, half: 2.7 };
/** The room of its station, round the two platforms of the map. It runs on past the block. */
export const ROOM: Point[] = [[77, -34.4], [96, -35.8], [126, -40.8], [151, -43.4], [151, -61.9], [144.7, -60.7], [99.4, -55.7], [85.6, -57.6], [77, -56.8]];

/** The old hall: its arch springs from the platforms and rises 22 m on the map. every is the space between two ribs, a guess. */
export const HALL = (() => {
  const [a, b, , d] = CORNERS, long = Math.hypot(d[0] - a[0], d[1] - a[1]), wide = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return { mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as Point, along: [(d[0] - a[0]) / long, (d[1] - a[1]) / long] as Point, across: [(b[0] - a[0]) / wide, (b[1] - a[1]) / wide] as Point, long, half: wide / 2, foot: RAIL + 0.8, rise: 22, every: 8.5 };
})();
/** The point s metres north of the old hall's south end, and w metres beside its middle, to the river's side. */
export const inHall = (s: number, w: number): Point => [HALL.mid[0] + HALL.along[0] * s + HALL.across[0] * w, HALL.mid[1] + HALL.along[1] * s + HALL.across[1] * w];
/** The roof of glass peaks behind the hall, from the air picture: its fields along and across the hall, where the first one starts, and the heights of a field's corners, of the middle of its sides, and of its peak. The heights are guesses. */
export const PEAKS = { long: 20, wide: 22.2, start: -7, first: -46, rows: 5, columns: 4, low: RAIL + 6.6, side: RAIL + 9.6, peak: RAIL + 13.5 };

/** The cathedral over its own floor, which lies level with the terrace. */
export const DOM = {
  tower: 157.38, base: 71, storey: 45.8, turret: 109.9, gallery: 96, ridge: 61.1, eaves: 45.6, aisle: 20, middle: 109,
  /** The middles of its two towers, and of the crossing. */
  towers: [[121, -89], [120.6, -123.2]] as Point[], crossing: [56, -104.4] as Point, choir: [14.3, -103.3] as Point,
  /** The nave from the choir to the west front, and the two arms: their ends, and half their width. */
  nave: { x0: 14.3, x1: 130.4, z: -104.6, half: 7.6 }, arms: { x: 56, z0: -143, z1: -66, half: 7.8 },
};
/** The bridge: where its steel starts, its first arch, and the middles of its three pairs of tracks. The arch's heights are guesses. */
export const BRIDGE = { x: -263, span: 119, half: 4.5, portal: 8.5, rise: 16, pairs: [-77.8, -89.6, -100.7] };

/** The wide stairs: the lower edge from the river's side on, how deep they are, and their treads. */
export const STEPS = (() => {
  const a = STAIRS.find(p => p[0] === 27.1)!, b = STAIRS.find(p => p[0] === 97)!, long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return { a, b, long, deep: 9.6, treads: 32, up: [(b[1] - a[1]) / long, -(b[0] - a[0]) / long] as Point };
})();
/** How far up the stairs a point lies, from 0 to 1. Null beside them. */
export function climb([x, z]: Point): number | null {
  const { a, b, long, deep, up } = STEPS, u = ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / long, v = (x - a[0]) * up[0] + (z - a[1]) * up[1];
  return u > 0 && u < long && v > 0 && v < deep ? v / deep : null;
}
/** The ground's height at a point under the sky, without the viaduct. */
export function ground(p: Point): number {
  const up = climb(p);
  if (up !== null) return TERRACE.top * Math.ceil(up * STEPS.treads) / STEPS.treads;
  if (p[0] < QUAY.x) return QUAY.y;
  return TERRACES.some(l => within(p, l)) ? TERRACE.top : 0;
}
/** How near the nearest track lies to a point. */
export const toTrack = (p: Point) => Math.min(...TRACKS.map(l => nearest(l, p).d));
/** How far a point lies from the edge of the nearest road. It is below 0 on a road. */
export const toRoad = (p: Point) => Math.min(...ROADS.map(r => nearest(r.line, p).d - r.wide / 2));
/** True where the ground is hollow for the Stadtbahn. more widens it. */
export const hollow = (p: Point, more = 0) => within(p, ROOM) || LINES.some(l => nearest(l, p).d < CITY.half + more);

/** The sizes of the plain trains and cars. */
export const BOXES = {
  fast: { long: 24.3, wide: 2.95, high: 3.9, gap: 0.5 }, tall: { long: 25, wide: 2.8, high: 4.6, gap: 0.5 }, local: { long: 16.5, wide: 3.02, high: 4.3, gap: 0.3 },
  city: { long: 28, wide: 2.65, high: 3.6, gap: 0.6 }, car: { long: 4.4, wide: 1.8, high: 1.5, gap: 9 },
} as const;
