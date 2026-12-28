// Where people can walk: the pavements, both stations, the halls and the bridges, and the stairs between them. Pure: no three.js here.
import { foot, makeRoutes, post, round, wall } from '../../../shared/diorama/routes.js';
import type { Floor, Stairs, Wall } from '../../../shared/diorama/routes.js';
import { COLUMN, COLUMNS, LIFT, SCREEN, SCREENS } from './lower.ts';
import { BLOCK, columns, DOWN, edges, HALL, LOWER, lower, nearest, street, UPPER, within } from './dims.ts';
import { EAST_BRIDGE, EAST_HALL } from './frames.ts';
import { GATE, LINKS, ROWS, spread } from './gates.ts';
import { CORNER, KERB, poleOf, pose, ROUTES as BUSES, square, STOPS } from './lanes.ts';
import { BUILDINGS, DECKS, ROADS, STATION, TRACKS } from './map.ts';
import type { Point } from './map.ts';
import { STREET } from './green.ts';
import { BLOCKS, ISLANDS, MASTS, onLot, PLANTS } from './carpark.ts';
import { BACK_WALL, BIKES, BOXES, FRONT, MACHINES, PIERS, ROOMS, SOUTH_STAIRS, WEST_WALL } from './south.ts';
import { lowEnd, MAST, MASTS as STEMS } from './roofs.ts';
import { SOLID } from './shelters.ts';
import { CLOSED } from './southeast.ts';
import { ENTRY, LOW, STORE } from './store.ts';
import { HOLDERS } from './wires.ts';
import type { Corner } from './zebras.ts';
import { ZEBRAS } from './zebras.ts';

/** east is the upper floor of the big station house with the newer platform, and west the other house with the old platform. */
export type FloorId = Corner | 'hall' | 'lower' | 'east' | 'west';
const BIG = ROADS.filter(r => r.kind === 'primary' || r.kind === 'secondary');
/** How far a point lies past the kerb of the big streets. It is less than 0 on a street. */
export const pastKerb = (p: Point) => Math.min(...BIG.map(r => nearest(r.line, p).d - r.wide / 2));

// ---- Walls ----
/** A thin wall from a to b. pad is the room that people leave to it. */
function fence(a: Point, b: Point, pad = 0.35): Wall {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long * 0.05, (b[1] - a[1]) / long * 0.05];
  return round([[a[0] - u[0] - u[1], a[1] - u[1] + u[0]], [b[0] + u[0] - u[1], b[1] + u[1] + u[0]], [b[0] + u[0] + u[1], b[1] + u[1] - u[0]], [a[0] - u[0] + u[1], a[1] - u[1] - u[0]]], pad);
}
/** The sides of an outline as walls, but for the open ones. */
const fences = (line: readonly Point[], open: number[] = [], pad?: number) => line.flatMap((p, i) => open.includes(i) ? [] : [fence(p, line[(i + 1) % line.length], pad)]);
/** The strip from a to b, half metres to each side. */
const strip = (a: Point, b: Point, half: number, pad: number) => { const long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / long * half, (b[0] - a[0]) / long * half]; return round([[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], pad); };
const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** An outline that bends in, as pieces that do not. */
function pieces(line: readonly Point[]): Point[][] {
  const area = line.reduce((s, p, i) => { const q = line[(i + 1) % line.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), left = area > 0 ? [...line] : [...line].reverse(), out: Point[][] = [];
  const turn = (a: Point, b: Point, c: Point) => (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
  for (let guard = 0; left.length > 2 && guard < 99; guard++) {
    if (left.every((b, i) => turn(left[(i || left.length) - 1], b, left[(i + 1) % left.length]) > -1e-6)) { out.push(left); break; }
    const i = left.findIndex((b, k) => { const a = left[(k || left.length) - 1], c = left[(k + 1) % left.length]; return turn(a, b, c) > 1e-6 && !left.some(p => p !== a && p !== b && p !== c && turn(a, b, p) >= 0 && turn(b, c, p) >= 0 && turn(c, a, p) >= 0); });
    if (i < 0) break;
    out.push([left[(i || left.length) - 1], left[i], left[(i + 1) % left.length]]);
    left.splice(i, 1);
  }
  // A sliver has sides that never meet, so with its padding it would be a wall across the whole block.
  return out.filter(l => Math.min(...l.map((a, i) => { const b = l[(i + 1) % l.length]; return Math.max(...l.map(p => Math.abs(turn(a, b, p)))) / Math.hypot(b[0] - a[0], b[1] - a[1]); })) > 0.4);
}
/** A building as walls. A sharp corner gets a blunt end, or its padding would reach metres out over the pavement. */
const solid = (line: readonly Point[]) => pieces(line).map((l): Wall => {
  const { sides, pad } = round(l, 0.35);
  return { pad, sides: sides.flatMap((s, i) => {
    const q = sides[(i + 1) % sides.length], [x, z] = l[(i + 1) % l.length], u = s.x + q.x, v = s.z + q.z, long = Math.hypot(u, v);
    return long > 1.2 ? [s] : [s, { x: u / long, z: v / long, d: (u * x + v * z) / long }];
  }) };
});

// ---- The street ----
const [O, U, V] = [CORNER, square(1, 0), square(0, 1)], [ux, uz, vx, vz] = [U[0] - O[0], U[1] - O[1], V[0] - O[0], V[1] - O[1]], det = ux * vz - uz * vx;
/** The place on the corner's own axes: metres to the east along Broadway, and metres to the south along the Drive. */
const onAxes = (x: number, z: number) => { const p = x - O[0], q = z - O[1]; return [(p * vz - q * vx) / det, (q * ux - p * uz) / det]; };
const { drive, broadway, bend } = KERB, KERBS = bend * (1 - Math.SQRT1_2);
/** The road at a corner, up to a line that touches the round kerb. */
const rounding = (u: number, v: number): Wall => { const k = 2 * KERBS; return round([square(u * (drive - 0.5), v * (broadway - 0.5)), square(u * (drive + k), v * (broadway - 0.5)), square(u * (drive - 0.5), v * (broadway + k))], 0.3); };
const ROAD: Wall[] = [
  ...BIG.flatMap(({ line, wide }) => line.slice(1).map((b, i) => { const a = line[i], long = Math.hypot(b[0] - a[0], b[1] - a[1]), e = Math.min(1, 0.6 / long); return strip(mix(a, b, -e), mix(a, b, 1 + e), wide / 2, 0.3); })),
  ...[-1, 1].flatMap(u => [-1, 1].map(v => rounding(u, v))),
];
const D = DECKS.drive, B = DECKS.broadway;
/** The trench beside and between its bridges. Each has a rail. */
const DROPS: Wall[] = [
  [[-140, -22.7], D[0], D[3], [-160, -69.6]] as Point[],
  [D[1], [-47.9, -26.4], [-47.9, -72], [-105, -73], D[2]] as Point[],
  [[-22.3, -25.8], B[0], B[10], [93, -72], [-33, -72], [-33.6, -42.4]] as Point[],
].map(l => round(l, 0.35));
const SIGNS = STOPS.map(id => { const { way, halt } = BUSES[id]; const p = pose(way, halt - 0.4, { x: 0, z: 0, dx: 1, dz: 0 }); return signAt(p); });
/** The first spot to the right of a way that lies this far past the kerb. */
export function besideKerb(p: { x: number; z: number; dx: number; dz: number }, far: number): Point {
  let off = 1.2;
  while (off < 9 && pastKerb([p.x - p.dz * off, p.z + p.dx * off]) < far) off += 0.05;
  return [p.x - p.dz * off, p.z + p.dx * off];
}
/** The sign of a bus stop. */
export function signAt(p: { x: number; z: number; dx: number; dz: number }): Point { return besideKerb(p, 0.5); }
/** True where less than 2 m lie between a building and the kerb. */
const narrow = (p: Point) => BUILDINGS.some(b => nearest([...b.line, b.line[0]], p).d + Math.max(0, pastKerb(p)) < 2);
// Where a pavement is narrow, people squeeze past a trunk or a lamp post.
const POSTS: Wall[] = [...HOLDERS.map(p => post(...p, 0.14, narrow(p) ? 0.05 : 0.3)), ...[-1, 1].flatMap(u => [-1, 1].map(v => post(...poleOf(u, v), 0.15, 0.3))), ...SIGNS.map(p => post(...p, 0.05, 0.3)),
  // The guideway's columns.
  ...[TRACKS.upperWest, TRACKS.upperEast].flatMap(columns).filter(c => c.z > -26 && c.z < BLOCK.front).map(c => post(c.x, c.z, 0.7, 0.35)),
  ...STREET.filter(t => !t.back).map(t => post(t.x, t.z, 0.12, narrow([t.x, t.z]) ? 0.05 : 0.35))];
const { houseEast, houseWest, overWest, island, outer, canopy } = STATION;

// ---- The stairs ----
/** One flight of stairs: its foot, its top and its width. hole is how long the hole over its end is. */
export interface Flight { foot: Point; top: Point; w: number; hole?: number }
/** The stairs in the two station houses, in the south lobby and behind the door on 10th Avenue: the foot on the street or in the hall, the top on the upper floor. */
export const STAIRS: Record<'east' | 'west' | 'outer' | 'island' | 'tenth', Flight> = { ...SOUTH_STAIRS, east: { foot: [-35.9, -39] as Point, top: [-26, -24] as Point, w: 2.8 }, west: { foot: [-38.4, -17.6] as Point, top: [-31.4, -6.2] as Point, w: 2.2 } };
/** The hole over the end of a flight of stairs. */
export function wellOf({ foot: a, top: b, w, hole = 5 }: Flight): Point[] {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), c = mix(b, a, hole / long), n = [-(b[1] - a[1]) / long * w / 2, (b[0] - a[0]) / long * w / 2];
  return [[b[0] + n[0], b[1] + n[1]], [c[0] + n[0], c[1] + n[1]], [c[0] - n[0], c[1] - n[1]], [b[0] - n[0], b[1] - n[1]]];
}
/** People step on this far before the end. */
const STEP = 0.9;
const before = (a: Point, b: Point): Point => mix(a, b, -STEP / Math.hypot(b[0] - a[0], b[1] - a[1]));
const inner = (a: Point, b: Point, d: number): Point => mix(a, b, d / Math.hypot(b[0] - a[0], b[1] - a[1]));
/** The ramp up to the hall. */
export const RAMP = { a: [-43, -23.1] as Point, b: [-43, -25.2] as Point, w: 7 };

/** Each row of fare gates is shut from wall to wall. Its lanes are ways of their own. */
const SHUT = (floor: FloorId) => ROWS.filter(r => r.floor === floor).map(({ mid: [x, z], across: [u, v], ends: [lo, hi] }) => strip([x + u * lo, z + v * lo], [x + u * hi, z + v * hi], GATE.long / 2, 0.35));

/** One corner of the street. */
const corner = (u: number, v: number, more: Wall[] = []): Floor => ({
  y: 0, lane: 0.45, rise: street,
  inside: (x, z) => { if (x < BLOCK.x0 + 0.5 || x > BLOCK.x1 - 0.5 || z > BLOCK.front - 0.5 || z < BLOCK.back) return false; const [p, q] = onAxes(x, z); return p * u > 0 && q * v > 0; },
  walls: [...ROAD, ...DROPS, ...POSTS, ...[...BUILDINGS.map(b => b.line), ...STORE].flatMap(solid), ...more],
});
/** An upper floor. Its outline is made of outlines that touch, and walls that stand round them. */
const upper = (parts: readonly (readonly Point[])[], walls: Wall[]): Floor => ({ y: UPPER, lane: 0.5, walls, inside: (x, z) => parts.some(l => within([x, z], l)) });
const stairs = (s: Flight) => ({ low: strip(inner(s.foot, s.top, 0.35), s.top, s.w / 2, 0.3), well: round(wellOf({ ...s, top: inner(s.top, s.foot, 0.35) }), 0.3) });
const EAST = stairs(STAIRS.east), WEST = stairs(STAIRS.west), OUTER = stairs(STAIRS.outer), ISLAND = stairs(STAIRS.island), SOUTH = stairs(STAIRS.tenth);

/** The round columns on one floor. */
const stems = (foot: 'hall' | 'platform') => COLUMNS.filter(c => c.foot === foot).map(c => post(c.x, c.z, COLUMN, 0.3));
export const FLOORS: Record<FloorId, Floor> = {
  station: {
    ...corner(1, -1, [...fences(LOW.east), ...fences(LOW.west, [1]), WEST.low, ...SHUT('station'),
      // The station's front beside the store, but for its door.
      fence(ENTRY.at(-0.5), ENTRY.at(ENTRY.piers[0][1])), fence(ENTRY.at(ENTRY.piers[1][0]), ENTRY.at(ENTRY.wide)),
      // The hall's glass front, but for its way in, and its end inside the big house.
      fence([HALL.x0, -24.5], [-46.8, -24.5]), fence([-39.2, -24.5], [HALL.x1, -24.5]),
      // The shelters at the bus stops, and the masts of the roof over the forecourt.
      ...SOLID.station.map(l => round(l, 0.25)),
      ...STEMS.map(m => post(...m.at, MAST.foot, 0.3)),
      ...[0.06, 0.35, 0.65, 0.94].map(t => post(...mix(mix(canopy[0], canopy[1], 0.5), mix(canopy[3], canopy[2], 0.5), t), 0.13, 0.3))]),
    inside: (x, z) => {
      if (x > BLOCK.x1 - 0.5 || x < BLOCK.x0 + 0.5 || z < BLOCK.back) return false;
      const [p, q] = onAxes(x, z);
      return p > 0 && q < 0 && !(x > HALL.x0 && x < HALL.x1 && z < -24.4 && z > HALL.north);
    },
    rise: (x, z) => street(x, z) + (within([x, z], LOW.west) ? 0.12 : 0),
  },
  shops: corner(-1, -1), south: corner(-1, 1, SOLID.south.map(l => round(l, 0.25))),
  // The south lobby has rooms in its middle, and is open to the street on both sides of them. A wall parts it from the hall on 10th Avenue. The closed bank has a fence.
  market: { ...corner(1, 1, [round(CLOSED, 0.3), ...BOXES.map(l => round(l, 0.35)), round(ROOMS, 0.35), round(WEST_WALL, 0.35), round(BACK_WALL, 0.35), ...[BIKES, ...FRONT, ...MACHINES].map(l => round(l, 0.3)), ...PIERS.map(p => post(...p, 0.6, 0.35)), OUTER.low, ISLAND.low, SOUTH.low, ...SHUT('market'),
    // The rows of parked cars, the islands, the trees and the lamp posts of the car park.
    ...[...BLOCKS, ...ISLANDS].map(l => round(l, 0.35)), ...PLANTS.filter(p => p.kind !== 'laurel').map(p => post(p.x, p.z, 0.15, 0.3)), ...MASTS.map(p => post(...p, 0.32, 0.3))]),
    rise: (x, z) => street(x, z) + (onLot([x, z]) ? 0.05 : 0) },
  hall: { y: HALL.y, lane: 0.6, inside: (x, z) => x > HALL.x0 + 0.3 && x < HALL.x1 - 0.3 && z > HALL.north + 0.3 && z < -24.8, walls: [fence(houseEast[1], houseEast[2]), EAST.low, ...stems('hall')] },
  lower: {
    y: 0, lane: 0.5, rise: x => lower(x), inside: (x, z) => x > LOWER.x0 + 0.5 && x < LOWER.x1 - 0.5 && z > edges(x).north + 0.35 && z < edges(x).south - 0.35,
    walls: [foot(DOWN), wall(LIFT.x0, LIFT.x1, LOWER.mid - LIFT.half, LOWER.mid + LIFT.half, 0.35), ...stems('platform'), ...SCREENS.map(x => strip([x - SCREEN.long / 2, LOWER.mid], [x + SCREEN.long / 2, LOWER.mid], SCREEN.wing, 0.3))],
  },
  east: upper([EAST_HALL, EAST_BRIDGE, outer], [...fences(EAST_HALL, [0]), ...fences(EAST_BRIDGE, [2, 4]), fence(outer[0], outer[1]), fence(outer[2], outer[3]), fence(outer[3], outer[0]), EAST.well, OUTER.well]),
  // Nobody walks where the old hall's roof comes down.
  west: (f => ({ ...f, inside: (x: number, z: number) => f.inside(x, z) && !lowEnd([x, z]) }))(upper([houseWest, overWest, island], [...fences(houseWest, [3]), ...fences(overWest, [0, 2]), fence(island[0], island[1]), fence(island[2], island[3]), fence(island[3], island[0]), WEST.well, ISLAND.well, SOUTH.well])),
};
const flightOf = (s: Flight, down: FloorId, up: FloorId): Stairs<FloorId> => ({ a: before(s.foot, s.top), b: before(s.top, s.foot), ends: [down, up], w: s.w });
/** The stairs and the ramp at an angle. */
export const CLIMBS: Stairs<FloorId>[] = [flightOf(STAIRS.east, 'hall', 'east'), flightOf(STAIRS.west, 'station', 'west'), flightOf(STAIRS.outer, 'market', 'east'), flightOf(STAIRS.island, 'market', 'west'), flightOf(STAIRS.tenth, 'market', 'west'), { a: RAMP.a, b: RAMP.b, ends: ['station', 'hall'], w: RAMP.w }];
const net = makeRoutes<FloorId>({ floors: FLOORS, links: [[DOWN, 'hall', 'lower']], crossings: ZEBRAS, stairs: [...CLIMBS, ...LINKS] });
let seed = 7;
const chance = () => (seed = seed * 16807 % 2147483647) / 2147483647;
/** The ways over all floors. Each one leads through its own lane of the fare gates. */
export const ROUTES: typeof net = { ...net, route(a, b) { const way = net.route(a, b); return way && spread(way, net.route, chance); } };
