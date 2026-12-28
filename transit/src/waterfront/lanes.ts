// The lanes of the cars and the buses on Cordova Street, Seymour Street and the harbour road. Pure: no three.js here.
// The number of lanes, the one way of Seymour Street and the two bus stops are on the map. All drive on the right.
import type { Pose } from '../../../shared/trafficsim.js';
import type { BusKind } from '../../../shared/vehicles/sizes.js';
import { beside, fine, nearest, path } from '../lines.ts';
import type { Point } from '../lines.ts';
import { poseAt, spotsOn } from '../ways.ts';
import type { Spots } from '../ways.ts';
import { ROAD, street, YARD } from './dims.ts';

/** A line that goes on straight past its ends. */
export function past(line: readonly Point[], before: number, after: number): Point[] {
  const on = (a: Point, b: Point, far: number): Point => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [b[0] + (b[0] - a[0]) / d * far, b[1] + (b[1] - a[1]) / d * far]; };
  return [...(before ? [on(line[1], line[0], before)] : []), ...line, ...(after ? [on(line[line.length - 2], line[line.length - 1], after)] : [])];
}
const back = (l: readonly Point[]) => [...l].reverse();
/** The middle of each street: Cordova Street and the harbour road to the east, and Seymour Street to the station. */
export const CORDOVA: Point[] = [[-74.1, 69.7], [-62.9, 72.8], [20.5, 97.2], [39, 102.6], [74.5, 114.6], [109, 127]];
export const SEYMOUR: Point[] = [[-7.9, 197.7], [5.9, 148.8], [16.6, 111.1], [20.5, 97.2]];
export const HARBOUR: Point[] = [[-77, -65.3], [-69, -64.7], [-46.3, -61.8], [-35.1, -60.9], [-23.4, -60.5], [-9.7, -60.5], [6, -60.9], [69, -65], [94, -67.3], [141, -70.9], [157, -73.4]];
/** Where Seymour Street meets Cordova Street. */
export const CORNER: Point = SEYMOUR[SEYMOUR.length - 1];
/** The width of a lane on each street, and half the width of each road. */
export const LANE = { cordova: 3.5, seymour: 3.25, harbour: 3.8 }, HALF = { cordova: 7.5, seymour: 6.5, harbour: 4 };

/** The two round kerbs where Seymour Street comes in: side -1 lies to the west, and 1 to the east. r is the radius. */
export const KERBS = [-1, 1] as const, ROUND = { [-1]: 3.5, 1: 5 } as Record<number, number>;
/** The point where the straight kerbs would meet, and the round kerb as points, from Seymour Street to Cordova Street. */
export function kerbArc(side: -1 | 1): { corner: Point; arc: Point[] } {
  const c = path(CORDOVA).at(nearest(CORDOVA, CORNER).s), s = path(SEYMOUR), { turn } = s.at(s.long - 1), r = ROUND[side], u = [Math.cos(c.turn), Math.sin(c.turn)], v = [-Math.cos(turn), -Math.sin(turn)];
  const at = (a: number, b: number): Point => [CORNER[0] + u[0] * a * side + v[0] * b, CORNER[1] + u[1] * a * side + v[1] * b], [a, b] = [HALF.seymour, HALF.cordova];
  return { corner: at(a - 0.2, b - 0.2), arc: Array.from({ length: 9 }, (_, i) => { const t = Math.PI / 2 * i / 8; return at(a + r - r * Math.cos(t), b + r - r * Math.sin(t)); }) };
}

const corner = path(CORDOVA), zero = nearest(CORDOVA, CORNER).s;
/** A point beside Cordova Street: metres to the east of the corner, and metres to the right of the way there. */
export const atCorner = (s: number, off: number): Point => { const { x, z, turn } = corner.at(zero + s); return [x - Math.sin(turn) * off, z + Math.cos(turn) * off]; };
/** The posts of the traffic lights: for the drivers to the east, to the west, and from Seymour Street. */
const FAR = HALF.cordova + 1.4;
export const MASTS: Point[] = [atCorner(13, FAR), atCorner(-12, -FAR), atCorner(8.4, -FAR)];

/** Who has green together. */
export type Group = 'cordova' | 'seymour';
export type Place = 'city' | 'harbour';
/** One way: its points, its top speed, its height, and where it waits for the lights. share is how many of a hundred cars of its place take it. */
export interface Lane extends Spots { id: string; place: Place; share: number; top: number; y: (x: number, z: number) => number; light?: { group: Group; at: number }; gives: [] }
/** The length on a lane that lies nearest to a point. */
export function lengthTo({ spots, long }: Spots, [x, z]: Point): number {
  let best = 0, d = Infinity;
  for (let s = 0; s <= long; s++) { const e = Math.hypot(spots[2 * s] - x, spots[2 * s + 1] - z); if (e < d) { d = e; best = s; } }
  return best;
}
/** Goes from one line to another round a bend that starts and ends r metres before and after the point where they meet. */
function turn(a: readonly Point[], b: readonly Point[], r: number): Point[] {
  const A = path(a), B = path(b);
  let best = Infinity, u = 0, v = 0;
  for (let s = 0; s < A.long; s += 0.25) { const p = A.at(s); for (let t = 0; t < B.long; t += 0.25) { const q = B.at(t), d = Math.hypot(p.x - q.x, p.z - q.z); if (d < best) { best = d; u = s; v = t; } } }
  const cut = (w: typeof A, from: number, upTo: number): Point[] => { const n = Math.ceil((upTo - from) / 4); return Array.from({ length: n + 1 }, (_, i) => { const { x, z } = w.at(from + (upTo - from) * i / n); return [x, z]; }); };
  const p = A.at(u - r), m = A.at(u), q = B.at(v + r);
  // A cubic with these arms lies within 0.03 r of a round bend.
  const arm = 0.552, c: Point = [p.x + (m.x - p.x) * arm, p.z + (m.z - p.z) * arm], d: Point = [q.x + (m.x - q.x) * arm, q.z + (m.z - q.z) * arm];
  const round = Array.from({ length: 13 }, (_, i): Point => { const t = (i + 1) / 14, k = 1 - t, f = [k * k * k, 3 * k * k * t, 3 * k * t * t, t * t * t]; return [f[0] * p.x + f[1] * c[0] + f[2] * d[0] + f[3] * q.x, f[0] * p.z + f[1] * c[1] + f[2] * d[1] + f[3] * q.z]; });
  return [...cut(A, 0, u - r), ...round, ...cut(B, v + r, B.long)];
}
const EAST = past(CORDOVA, 36, 30), WEST = back(EAST), NORTH = past(SEYMOUR, 0, 30), road = (x: number, z: number) => street(x, z) + ROAD, quay = () => YARD + ROAD;
const { cordova: C, seymour: S } = LANE, eastward = (k: number) => beside(EAST, (k + 0.5) * C), westward = (k: number) => beside(WEST, (k + 0.5) * C), up = (k: number) => beside(NORTH, (k - 1.5) * S);
const lane = (id: string, place: Place, share: number, top: number, line: readonly Point[]): Lane => ({ id, place, share, top, ...spotsOn(fine(line, 3)), y: place === 'city' ? road : quay, gives: [] });
const TOWN = 11, long = past(HARBOUR, 30, 30);
/** The ways. A name with Left or Right in it turns on the indicator. The lane to the west beside the station is the buses' own. */
export const LANES = {
  eastInner: lane('eastInner', 'city', 20, TOWN, eastward(0)), eastKerb: lane('eastKerb', 'city', 20, TOWN, eastward(1)),
  westInner: lane('westInner', 'city', 26, TOWN, westward(0)), westBus: lane('westBus', 'city', 0, TOWN, westward(1)),
  // The two left lanes of Seymour Street turn to the west, and the two right ones to the east.
  upLeft: lane('upLeft', 'city', 14, TOWN, turn(up(0), westward(0), 11)), busLeft: lane('busLeft', 'city', 0, TOWN, turn(up(1), westward(1), 14)),
  upRightInner: lane('upRightInner', 'city', 8, TOWN, turn(up(2), eastward(0), 12)),
  upRight: lane('upRight', 'city', 12, TOWN, turn(up(3), eastward(1), 8.5)),
  quayEast: lane('quayEast', 'harbour', 50, 9, beside(long, LANE.harbour / 2)), quayWest: lane('quayWest', 'harbour', 50, 9, beside(back(long), LANE.harbour / 2)),
} satisfies Record<string, Lane>;
export type LaneId = keyof typeof LANES;
export const IDS = Object.keys(LANES) as LaneId[];
/** Reads the point and the heading at s metres on a lane. */
export const pose = (l: Spots, s: number, out: Pose): Pose => poseAt(l, s, out);

/** The three crossings at the corner, by the point where each meets the street's middle. They are on the map. */
export const OVER: { at: Point; street: 'cordova' | 'seymour'; group: Group }[] = [
  { at: [11.9, 94.6], street: 'cordova', group: 'seymour' }, { at: [30, 99.9], street: 'cordova', group: 'seymour' }, { at: [17.3, 108.5], street: 'seymour', group: 'cordova' },
];
/** Half the width of a crossing, and the space from its edge to a front bumper at the lights. */
export const ZEBRA = 1.75, STAND = 1.4;
const light = (id: LaneId, group: Group, i: number) => { const l: Lane = LANES[id]; l.light = { group, at: lengthTo(l, OVER[i].at) - ZEBRA - STAND }; };
for (const id of ['eastInner', 'eastKerb'] as const) light(id, 'cordova', 0);
for (const id of ['westInner', 'westBus'] as const) light(id, 'cordova', 1);
for (const id of ['upLeft', 'busLeft', 'upRightInner', 'upRight'] as const) light(id, 'seymour', 2);

/** The two bus stops before the station. The front bumper stands here. */
const BAYS: Record<'east' | 'west', Point> = { east: [-7.7, 73.5], west: [-39.3, 64.5] };
export type StopId = keyof typeof BAYS;
export const STOPS = Object.keys(BAYS) as StopId[];
/** A bus route: its lane, its bus, its stop, and the seconds between two buses. How often they come is a guess. */
export interface Route { lane: LaneId; bus: Extract<BusKind, 'trolley' | 'trolleyBendy'>; stop: StopId | null; halt: number; every: number }
const route = (id: LaneId, bus: Route['bus'], stop: StopId | null, every: number): Route => ({ lane: id, bus, stop, halt: stop ? lengthTo(LANES[id], BAYS[stop]) : Infinity, every });
export const ROUTES = {
  upWest: route('busLeft', 'trolley', 'west', 95), upEast: route('busLeft', 'trolleyBendy', 'east', 110),
  along: route('westBus', 'trolley', 'west', 130), away: route('eastKerb', 'trolley', null, 85), awayLong: route('eastKerb', 'trolleyBendy', null, 140),
} satisfies Record<string, Route>;
export type RouteId = keyof typeof ROUTES;
export const ROUTE_IDS = Object.keys(ROUTES) as RouteId[];
/** The lanes with a trolley wire. */
export const WIRED: LaneId[] = ['eastKerb', 'westBus', 'busLeft'];
