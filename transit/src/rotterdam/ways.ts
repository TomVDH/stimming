// The ways of all that drives in the streets: cars, buses, trams and bicycles, and the junctions where they meet. Pure: no three.js here.
// The lines are the map's. How many take each way, and how often a bus or a tram comes, are guesses.
import { partsOf } from '../crossings.ts';
import type { Part } from '../crossings.ts';
import { passesIn } from '../junctions.ts';
import type { Areas, Pass } from '../junctions.ts';
import { beside, nearest, path as measure } from '../lines.ts';
import type { Point } from '../lines.ts';
import type { Stop } from '../sight.ts';
import { spotsOn } from '../ways.ts';
import type { Spots } from '../ways.ts';
import { BLOCK, DAM, NORTH, PARK, STREET, tubeY } from './dims.ts';
import { TRAMS, TUBES, WAYS } from './map.ts';
import { ZEBRAS } from './zebras.ts';

/** The junctions. A way waits where it comes into an outline. */
const AREAS: Areas = {
  /** Where the cycle path from the station crosses the north road, and where a car may turn to the south road. */
  north: [[121, 184], [121, 206], [133, 206], [144, 203.5], [151, 203], [151, 192], [138, 184]],
  /** The other end of that turn, with the street to the south. */
  south: [[121, 213], [121, 240], [139, 240], [150, 234], [150, 219], [140, 213]],
  /** Where the trams cross both roads and each other. The street from the south comes in here too. */
  trams: [[211, 184.5], [203, 199], [197.5, 212], [191, 226], [184, 247], [200, 247], [204.5, 237], [213, 236], [223, 232.5], [222, 219.5], [251, 219], [251, 206], [236, 203], [231, 198], [229, 184.5]],
  /** The bend of the bus station: the lane of the buses and the lane beside it. */
  bend: [[70, 57], [70, 92], [101, 92], [101, 57]],
};
export type Kind = 'car' | 'bus' | 'tram' | 'bike';
/** Half the width of each kind. */
const WIDE: Record<Kind, number> = { car: 0.95, bus: 1.5, tram: 1.15, bike: 0.35 };
/** One way. share is how many of a hundred cars or cyclists take it, and every the seconds between two buses or trams. halts are the places where the front stops.
 * top is its speed limit. y is the height of the road. down is where a cyclist gets off, for the ramp to the bicycle park. deep is true in the road tunnel, under all others. */
export interface Route extends Spots { id: string; kind: Kind; share: number; every: number; halts: number[]; top?: number; y: (x: number, z: number) => number; down: number; deep: boolean; inside: 'start' | 'end' | null; gives: Stop[]; passes: Pass[]; parts: Part[] }

/** Cuts each corner three times, so that a way turns in a bend. */
function smooth(line: readonly Point[]): Point[] {
  let l = [...line];
  for (let n = 0; n < 3; n++) l = l.flatMap((p, i): Point[] => { if (!i || i === l.length - 1) return [p]; const cut = (q: Point): Point => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.min(0.25, 2.5 / d); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }; return [cut(l[i - 1]), cut(l[i + 1])]; });
  return l;
}
/** Parts of a way in a row, with no point twice. */
const join = (...parts: (readonly Point[])[]): Point[] => parts.flat().filter((p, i, l) => !i || Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 0.3);
const back = (l: readonly Point[]) => [...l].reverse();
/** The part of a line up to a point of it, and the part from there on. */
const near = (l: readonly Point[], [x, z]: Point) => l.reduce((best, p, i) => Math.hypot(p[0] - x, p[1] - z) < Math.hypot(l[best][0] - x, l[best][1] - z) ? i : best, 0);
/** A track up to the switch at a point of it. */
const upTo = (l: readonly Point[], p: Point): Point[] => { const { s } = nearest(l, p); return [...l.filter((_, i) => i === 0 || measure(l.slice(0, i + 1)).long < s - 0.5), p]; };
const until = (l: readonly Point[], p: Point) => l.slice(0, near(l, p) + 1), from = (l: readonly Point[], p: Point) => l.slice(near(l, p));
/** The length on a way that lies nearest to a point. */
export function nearestOn({ spots, long }: Pick<Spots, 'spots' | 'long'>, [x, z]: Point) {
  let s = 0, d = Infinity;
  for (let i = 0; i <= long; i++) { const e = Math.hypot(spots[2 * i] - x, spots[2 * i + 1] - z); if (e < d) { d = e; s = i; } }
  return { s, d };
}
const road = () => STREET.road;
/** The cycle path: flat in the square, and down under the tracks to the north. */
const path = (_x: number, z: number) => z > 26.1 ? STREET.cycle : z > -119.5 ? 0.02 + (z - 26.1) * 0.004 : NORTH + 0.05;
type More = Partial<Pick<Route, 'share' | 'every' | 'top' | 'y' | 'inside' | 'deep'>> & { halts?: Point[]; down?: Point };
function route(kind: Kind, id: string, line: readonly Point[], { halts = [], down, share = 0, every = 0, top = kind === 'bike' ? 5 : undefined, y = kind === 'bike' ? path : road, inside = null, deep = false }: More): Route {
  const way = spotsOn(kind === 'tram' ? line : smooth(line));
  return { ...way, id, kind, share, every, top, y, inside, deep, halts: halts.map(p => nearestOn(way, p).s), down: down ? nearestOn(way, down).s : Infinity, gives: [], passes: deep ? [] : passesIn(AREAS, { ...way, gives: [] }, WIDE[kind]), parts: deep ? [] : partsOf(ZEBRAS, way.spots, WIDE[kind]) };
}

const { north, link, south, out, in: into, cycleWest, cycleEast, cycleCross, cycleNorth } = WAYS;
const [A, B]: Point[] = [link[0], link[link.length - 1]], M = into[into.length - 1];
/** The street to the south goes on to the front of the block. */
const OUT: Point[] = [...out, [144.6, 236.5], [145.6, 242], [146, 300]];
/** A tube of the road tunnel, a lane off its middle, in the way of the traffic. It runs on past the block. */
const tube = (i: 0 | 1, off: number): Point[] => { const l: Point[] = [[BLOCK.x0 - 60, TUBES[i][0][1]], ...TUBES[i], [BLOCK.x1 + 60, TUBES[i][TUBES[i].length - 1][1]]]; return beside(i ? l : back(l), off); };
/** The lane beside the buses, round the bus station, and the lane of the buses. Both are measured between the kerbs of the map. */
const LOOP: Point[] = [[-60, 60.2], [76, 60.2], [87, 60.4], [94, 63.2], [97.6, 69], [98, 80], [95.6, 86.6], [88, 89.4], [-60, 89.4]];
const LANE: Point[] = [[-60, 64.2], [-10, 64.4], [6, 65], [14, 66], [22, 66.6], [32, 65.7], [44, 65.1], [66, 65.1], [72, 63.4], [78, 61.6], [86, 61.6], [92, 63.8], [95.8, 69], [96.4, 78], [93.6, 84.6], [88, 86.2], [78, 85.7], [70, 84.8], [62, 83.8], [54, 83.9], [46, 84.8], [34, 84.6], [24, 83.6], [14, 83.4], [0, 84.2], [-60, 84.4]];
export const CARS: Route[] = [
  route('car', 'north road', north, { share: 24 }), route('car', 'south road', south, { share: 24 }),
  route('car', 'round', join(until(north, A), link, from(south, B)), { share: 5 }),
  route('car', 'north to south', join(until(north, A), link, OUT), { share: 3 }), route('car', 'south road to south', join(until(south, B), OUT), { share: 3 }),
  route('car', 'from the south', join(into, from(south, M)), { share: 9 }),
  route('car', 'bus station', LOOP, { share: 8 }),
  ...([[0, 1.55], [0, -1.55], [1, 1.55], [1, -1.55]] as const).map(([i, off]) => route('car', `tunnel ${i} ${off > 0 ? 'right' : 'left'}`, tube(i, off), { share: 6, top: 50 / 3.6, y: tubeY, deep: true })),
];
export const BUSES: Route[] = [route('bus', 'far stops', LANE, { every: 75, halts: [[65, 65.1], [57.5, 83.8]] }), route('bus', 'near stops', LANE, { every: 85, halts: [[22.4, 66.5], [15.7, 83.4]] })];

/** Past the block the two tracks to the north-east become one. */
const AWAY: Point[] = [[258, 80.2], [292, 80.2]];
/** Tram tracks in a row, by their place in TRAMS. stop is a point at the front of a tram, at its platform. Each runs on past the block. */
function tram(id: string, every: number, tracks: number[], stop?: Point): Route {
  const last = tracks[tracks.length - 1], line = tracks.reduce<Point[]>((l, i) => join(l.length ? upTo(l, TRAMS[i][0]) : l, TRAMS[i]), []), on = (a: Point, b: Point): Point => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [b[0] + (b[0] - a[0]) / d * 40, b[1] + (b[1] - a[1]) / d * 40]; };
  return route('tram', id, [on(line[1], line[0]), ...line, ...(last === 10 || last === 11 ? AWAY : [on(line[line.length - 2], line[line.length - 1])])], { every, halts: stop ? [stop] : [] });
}
const STOP = { a: [211.7, 166.3], b: [217.7, 166.5], c: [230.8, 114.3], d: [236.7, 114.6] } as const satisfies Record<string, Point>;
const at = (p: readonly [number, number]): Point => [p[0], p[1]];
export const TRAM_ROUTES: Route[] = [
  tram('a to south', 230, [6, 12, 13], at(STOP.a)), tram('b to east', 330, [1, 15, 4, 5], at(STOP.b)), tram('b to south', 420, [1, 15, 13], at(STOP.b)),
  tram('south to c', 230, [8, 7, 10], at(STOP.c)), tram('east to d', 330, [0, 2, 11], at(STOP.d)), tram('south to d', 420, [8, 3, 2, 11], at(STOP.d)),
  tram('east to south', 440, [14]), tram('south to east', 440, [9, 5]),
];

/** A path in both ways has a lane on each side of its middle. */
const HALF = 0.95, W: Point = [130.2, 191.8], S: Point = [130.5, 233.7];
const toNorth = beside(cycleNorth, HALF), fromNorth = beside(back(cycleNorth), HALF), up = beside(back(cycleCross), HALF), down = beside(cycleCross, HALF);
/** The ramp to the bicycle park: a rider comes round its open side. */
const RAMP: Point[] = [[131.8, 186], [133, 180.6], [137.6, 178.6], PARK.ramp.a, PARK.ramp.b], slope = (x: number, z: number) => { const { a, b } = PARK.ramp, t = ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / Math.hypot(b[0] - a[0], b[1] - a[1]) ** 2; return z > 177.5 ? STREET.cycle : PARK.floor * Math.min(1, Math.max(0, t)) + 0.05; };
const side = (l: readonly Point[], x: number) => l.map((p): Point => [p[0] + x, p[1]]);
export const RIDES: Route[] = [
  route('bike', 'west', cycleWest, { share: 16 }), route('bike', 'east', cycleEast, { share: 16 }),
  route('bike', 'north to east', join(fromNorth, down, from(cycleEast, S)), { share: 13 }), route('bike', 'west to north', join(until(cycleEast, S), up, toNorth), { share: 13 }),
  route('bike', 'east to north', join(until(cycleWest, W), toNorth), { share: 10 }), route('bike', 'north to west', join(fromNorth, from(cycleWest, W)), { share: 10 }),
  route('bike', 'into the park', join(until(cycleEast, S), up, side(RAMP, 1.2)), { share: 11, inside: 'end', down: PARK.ramp.a, y: slope }),
  route('bike', 'out of the park', join(back(side(RAMP, -1.6)), from(cycleWest, W)), { share: 11, inside: 'start', down: PARK.ramp.a, y: slope }),
];
export const RAIL = DAM.rail;
