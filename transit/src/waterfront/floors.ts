// Where people can walk: the pavements with the plaza, the old station, the hall with the walkway, both platforms and the pier. Pure: no three.js here.
// Nobody sees the inside of the old station yet: people go in at its three doors and come out in the hall.
import { makeRoutes, post, round } from '../../../shared/diorama/routes.js';
import type { Floor, Stairs, Wall } from '../../../shared/diorama/routes.js';
import { SHIPS } from '../../../shared/vehicles/sizes.js';
import { beside, fine, nearest, path, within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, LEDGE, moored, PIER, PLATFORM, PLAZA, SLIPS, STAIRS, STATION, street, WALK, wall, WELL } from './dims.ts';
import { CORDOVA, HALF, KERBS, kerbArc, MASTS, SEYMOUR, STOPS } from './lanes.ts';
import { COACH, HALL, LOTS, METRO, PIER as RAFT, PLAZA as DECK, STATION as HOUSE, TOWERS, TREES } from './map.ts';
import { signAt } from './stops.ts';
import { HOLDERS } from './wires.ts';
import { ZEBRAS } from './zebras.ts';
import type { Side } from './zebras.ts';

/** station is the pavement before the old station, with the plaza. hall holds the walkway too. inside and house are out of sight: the old station, and the house at the walkway's end. */
export type FloorId = Side | 'inside' | 'house' | 'hall' | 'metro' | 'coach' | 'pier';

// ---- Walls ----
/** A thin wall from a to b. pad is the room that people leave to it. */
function fence(a: Point, b: Point, pad = 0.35): Wall {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long * 0.05, (b[1] - a[1]) / long * 0.05];
  return round([[a[0] - u[0] - u[1], a[1] - u[1] + u[0]], [b[0] + u[0] - u[1], b[1] + u[1] + u[0]], [b[0] + u[0] + u[1], b[1] + u[1] - u[0]], [a[0] - u[0] + u[1], a[1] - u[1] - u[0]]], pad);
}
/** The sides of an outline as walls, but for the open ones. */
const fences = (line: readonly Point[], open: number[] = [], pad?: number) => line.flatMap((p, i) => open.includes(i) ? [] : [fence(p, line[(i + 1) % line.length], pad)]);
/** The strip from a to b, half metres to each side. */
function strip(a: Point, b: Point, half: number, pad = 0.3): Wall {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / long * half, (b[0] - a[0]) / long * half];
  return round([[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], pad);
}
const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// ---- The street ----
const { x0, x1, front } = BLOCK;
/** The z of a line's middle at x. The line runs from left to right. */
const zAt = (line: readonly Point[], x: number) => { const i = Math.min(line.length - 1, Math.max(1, line.findIndex(p => p[0] >= x))), [a, b] = [line[i - 1], line[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
const xOf = (z: number) => { const [a, b] = z > 111.1 ? [SEYMOUR[1], SEYMOUR[2]] : [SEYMOUR[2], SEYMOUR[3]]; return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]); };
const ROADS: Wall[] = [...CORDOVA.slice(2).map((p, i) => strip(CORDOVA[i + 1], p, HALF.cordova)), ...SEYMOUR.slice(2).map((p, i) => strip(SEYMOUR[i + 1], p, HALF.seymour)),
  // The road at a round kerb, up to a line through the middle of its arc.
  ...KERBS.map(side => { const { corner, arc } = kerbArc(side), m = arc[4], u: Point = [arc[8][0] - arc[0][0], arc[8][1] - arc[0][1]], k = 0.62; return round([corner, [m[0] - u[0] * k, m[1] - u[1] * k], [m[0] + u[0] * k, m[1] + u[1] * k]], 0.2); })];
const POSTS: Wall[] = [...[...HOLDERS, ...MASTS].map(p => post(...p, 0.14, 0.25)), ...STOPS.map(id => { const { x, z } = signAt(id); return post(x, z, 0.05, 0.25); })];
const onBlock = (x: number, z: number) => x > x0 + 0.5 && x < x1 - 0.5 && z < front - 0.5;
const over = (p: Point) => p[1] > zAt(CORDOVA, p[0]), towers = TOWERS.map(t => t.line);
const pavement = (east: boolean): Floor => ({ y: 0, lane: 0.45, rise: street, walls: [...ROADS, ...POSTS, ...towers.flatMap(l => fences(l))], inside: (x, z) => onBlock(x, z) && over([x, z]) && x > xOf(z) === east && !towers.some(l => within([x, z], l)) });
/** The wall behind the shelf, east of the old station. */
const RIM = fine([[64.7, wall(64.7).top], [98, wall(98).top]], 9);

// ---- The old station ----
const A = HOUSE.findIndex(p => p[0] === -18.7), FACE: [Point, Point] = [HOUSE[A], HOUSE[A + 1]], face = path(FACE);
/** The columns of the front, by their place along it, and the three doors: each lies between two columns, in the wall behind them. */
export const COLUMNS = { count: 14, end: 1.4 };
const gapAt = (i: number) => COLUMNS.end + (face.long - 2 * COLUMNS.end) * (i + 0.5) / (COLUMNS.count - 1);
const before = (s: number, off: number): Point => { const { x, z, turn } = face.at(s); return [x - Math.sin(turn) * off, z + Math.cos(turn) * off]; };
export const DOORS = [3, 6, 9].map(gapAt).map(s => ({ out: before(s, 1), wall: before(s, -STATION.deep), in: before(s, -STATION.deep - 2), turn: face.at(s).turn }));
/** The ways from the old station into the hall. */
const BACK = [-14, 4].map((x): { a: Point; b: Point } => ({ a: [x, 41], b: [x, 33.6] }));

// ---- The hall and the walkway ----
const way = WALK.line, sideOf = (s: number) => beside(way, s), LEFT = sideOf(-WALK.wide / 2), RIGHT = sideOf(WALK.wide / 2);
/** The hall's side where the walkway starts. */
const OPEN = HALL.findIndex(p => p[0] === 5.8), [P, Q] = [HALL[OPEN], HALL[OPEN + 1]];
/** The points of that side where the walkway's own sides begin. */
const at = (line: Point[]) => { const [a, b] = line, t = nearest([P, Q], a).s / Math.hypot(Q[0] - P[0], Q[1] - P[1]); return { start: mix(P, Q, Math.min(0.97, Math.max(0.03, t))), next: b }; };
const [L, R] = [at(LEFT), at(RIGHT)].sort((p, q) => p.start[0] - q.start[0]);
const rails = (from: { start: Point; next: Point }, line: Point[]) => [fence(from.start, from.next, 0.4), ...line.slice(2).map((p, i) => fence(line[i + 1], p, 0.4))];
const lineOf = (from: typeof L) => from.next === LEFT[1] ? LEFT : RIGHT;
/** The stairs to the metro end in the hall behind their hole. */
const well: Wall = round([[WELL.a, WELL.c], [WELL.b - 0.4, WELL.c], [WELL.b - 0.4, WELL.d], [WELL.a, WELL.d]], 0.3);
/** The stairs to the commuter train come up at the hall's edge, so this side is open there. */
const EDGE = HALL.findIndex(p => p[0] === -20.8);

// ---- The pier ----
/** The ledge beside a dock: its side of the ferry, 1 to the right of the way out, and its four corners. */
export const ledgeAt = (slip: number, side: 1 | -1): Point[] => { const [x, z] = moored(SLIPS[slip]), [u, v] = SLIPS[slip].way, p = (off: number, s: number): Point => [x - v * side * off + u * s, z + u * side * off + v * s], l = LEDGE.long / 2; return [p(LEDGE.from, -l), p(LEDGE.from, l), p(LEDGE.to + 0.8, l), p(LEDGE.to + 0.8, -l)]; };
const LEDGES = [ledgeAt(0, 1), ledgeAt(0, -1)];
/** The pier's edge, but for the part beside the ledges of the ferry's dock. */
const RIMS: Wall[] = RAFT.flatMap((a, i) => {
  const b = RAFT[(i + 1) % RAFT.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5), free = Array.from({ length: n }, (_, k) => !LEDGES.some(l => within(mix(a, b, (k + 0.5) / n), l))), out: Wall[] = [];
  for (let k = 0; k < n; k++) { if (!free[k]) continue; let e = k; while (e < n && free[e]) e++; out.push(fence(mix(a, b, k / n), mix(a, b, e / n), 0.5)); k = e; }
  return out;
});
/** The ferry's place in its dock. Nobody walks over it. */
const DOCK = (({ at, way: [u, v] }) => strip([at[0] - u * 2, at[1] - v * 2], [at[0] + u * 46, at[1] + v * 46], SHIPS.ferry.wide / 2, 0.3))(SLIPS[0]);
/** The escalators at the walkway's end: their top on its floor and their foot in the house under it. Then the house's way to its door on the pier. */
export const DOWN: { top: Point; foot: Point } = { top: [59.9, -87.9], foot: [66.6, -98.3] };
const EXIT: [Point, Point] = [[69.6, -103], [83.6, -119.4]];

const deck = (line: readonly Point[], y: number): Floor => ({ y, lane: 0.4, inside: (x, z) => within([x, z], line) && nearest([...line, line[0]], [x, z]).d > 0.75, walls: STAIRS.filter(s => within(s.a, line)).map(s => strip(mix(s.a, s.b, 0.06), s.b, s.wide / 2, 0.3)) });
export const FLOORS: Record<FloorId, Floor> = {
  station: {
    y: 0, lane: 0.5,
    rise: (x, z) => within([x, z], DECK) ? z < wall(x).top ? PLAZA.top : Math.max(PLAZA.top, street(x, z)) : street(x, z),
    inside: (x, z) => onBlock(x, z) && !over([x, z]) && !within([x, z], HOUSE) && !within([x, z], LOTS[0]) && (within([x, z], DECK) || z > wall(x).top + 0.5 && (x < -48 || z > 54) && x < 97),
    walls: [...ROADS, ...POSTS, ...fences(HOUSE), ...fences(LOTS[0]), ...fences(DECK, [0]), ...RIM.slice(1).map((p, i) => fence(RIM[i], p)), ...TREES.filter(p => within(p, DECK)).map(p => post(...p, 0.17, 0.3))],
  },
  towers: pavement(false), corner: pavement(true),
  inside: { y: 0, lane: 0.5, walls: [], inside: (x, z) => within([x, z], HOUSE) && z > 39.5 },
  hall: {
    y: WALK.floor, lane: 0.6, inside: (x, z) => within([x, z], HALL) || nearest(way, [x, z]).d < WALK.wide / 2 - 0.35,
    walls: [well, ...fences(HALL, [OPEN, EDGE - 1, EDGE]), fence(P, L.start), fence(R.start, Q), ...rails(L, lineOf(L)), ...rails(R, lineOf(R)), fence(HALL[EDGE], mix(HALL[EDGE], HALL[EDGE + 1], 0.25)), fence(mix(HALL[EDGE], HALL[EDGE + 1], 0.8), HALL[EDGE + 1])],
  },
  metro: deck(METRO, PLATFORM.metro), coach: deck(COACH, PLATFORM.coach),
  house: { y: PIER.deck, lane: 0.5, walls: [], inside: (x, z) => nearest([DOWN.foot, EXIT[0]], [x, z]).d < 1.5 },
  // Only the finger to the left of the dock and the one to its right are in use.
  pier: { y: PIER.deck, lane: 0.6, inside: (x, z) => within([x, z], RAFT) && z < -104 || LEDGES.some(l => within([x, z], l)), walls: [...RIMS, DOCK] },
};
const step = (a: Point, b: Point, far = 0.9): Point => mix(a, b, -far / Math.hypot(b[0] - a[0], b[1] - a[1]));
/** The doors of the old station, the stairs from both platforms, and the escalators to the pier. */
export const CLIMBS: Stairs<FloorId>[] = [
  ...DOORS.map((d): Stairs<FloorId> => ({ a: d.out, b: d.in, ends: ['station', 'inside'], w: 1.6 })), ...BACK.map((l): Stairs<FloorId> => ({ ...l, ends: ['inside', 'hall'], w: 3 })),
  ...STAIRS.map((s, i): Stairs<FloorId> => ({ a: step(s.a, s.b, i ? 1 : 0.9), b: step(s.b, s.a, 0.8), ends: [i ? 'coach' : 'metro', 'hall'], w: s.wide })),
  { a: DOWN.top, b: DOWN.foot, ends: ['hall', 'house'], w: 2.4 }, { a: EXIT[0], b: EXIT[1], ends: ['house', 'pier'], w: 3 },
];
/** The ways over all floors. */
export const ROUTES = makeRoutes<FloorId>({ floors: FLOORS, links: [], crossings: ZEBRAS, stairs: CLIMBS });
