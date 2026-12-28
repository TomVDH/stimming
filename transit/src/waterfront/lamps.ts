// Where the lamps hang: on the city's own street poles, on posts beside the harbour road, in the yard, in the car parks and on the plaza, and under the roofs. Pure: no three.js here.
// The street poles come from the map. All other places are guesses.
import { beside, nearest, path, within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { WIRE } from '../trolley.ts';
import { BLOCK, COLUMNS, feet, PIER, PLATFORM, PLAZA, STATION, street, toTrack, WALK, YARD } from './dims.ts';
import { CORDOVA, HALF, HARBOUR, SEYMOUR } from './lanes.ts';
import { COACH, HALL, LOTS, METRO, PIER as RAFT, PLAZA as DECK, STATION as HOUSE, TERMINAL, TREES } from './map.ts';
import { BAYS } from './parking.ts';
import { HOLDERS } from './wires.ts';

/** A lamp under a roof: its middle, and its light against a street lamp's. hang is the length of its rod.
 * A lamp too near to a thin roof loses its light to the side: the distance field is coarse there. */
export interface Lamp { x: number; y: number; z: number; power: number; hang?: number }
/** A post with one or two heads. foot is the ground's height, high the heads' height over it, and reach how far out they are along dx, dz. */
export interface Post { x: number; z: number; foot: number; high: number; dx: number; dz: number; reach: number; heads: 1 | 2; power: number }

// ---- On posts ----
/** The way from a point to the nearest place on a line. */
function towards(line: readonly Point[], [x, z]: Point): Point {
  const p = path(line).at(nearest(line, [x, z]).s), d = Math.hypot(p.x - x, p.z - z);
  return [(p.x - x) / d, (p.z - z) / d];
}
/** A lamp over the street on each pole that stands on the block. The arm starts over the trolley wires. */
export const STREET: readonly Post[] = HOLDERS.filter(p => p[1] < BLOCK.front - 0.5 && p[0] > BLOCK.x0 + 0.5).map(p => {
  const past = (line: readonly Point[], half: number) => nearest(line, p).d - half, [dx, dz] = towards(past(CORDOVA, HALF.cordova) < past(SEYMOUR, HALF.seymour) ? CORDOVA : SEYMOUR, p);
  return { x: p[0], z: p[1], foot: street(...p), high: WIRE.post + 0.35, dx, dz, reach: 2.4, heads: 1, power: 1 };
});
/** The posts beside the harbour road, on its side to the tracks. */
const quay = path(beside(HARBOUR, HALF.harbour + 1));
export const ROADSIDE: readonly Post[] = Array.from({ length: 7 }, (_, i) => quay.at(36 + i * 32)).filter(p => p.x > BLOCK.x0 + 2 && p.x < BLOCK.x1 - 2).map(({ x, z }) => {
  const [dx, dz] = towards(HARBOUR, [x, z]);
  return { x, z, foot: YARD, high: 8.5, dx, dz, reach: 2.2, heads: 1, power: 1 };
});
/** The places of a grid that good() takes, best first, and no two nearer than gap. */
function spread(x: [number, number], z: [number, number], gap: number, good: (p: Point) => number): Point[] {
  const all: { p: Point; v: number }[] = [], out: Point[] = [];
  for (let u = x[0]; u <= x[1]; u++) for (let w = z[0]; w <= z[1]; w++) { const v = good([u, w]); if (v > 0) all.push({ p: [u, w], v }); }
  for (const { p } of all.sort((a, b) => b.v - a.v)) if (out.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) >= gap)) out.push(p);
  return out;
}
const offFeet = (p: Point) => Math.min(...feet().map(f => Math.hypot(f.x - p[0], f.z - p[1])));
/** The tall masts between the tracks. Each stands where the room is widest. */
export const MASTS: readonly Post[] = spread([-20, 138], [-50, 2], 34, p => nearest(WALK.line, p).d > 11 && !within(p, DECK) && offFeet(p) > 4 ? toTrack(p) - 2.6 : 0)
  .map(([x, z]) => ({ x, z, foot: YARD, high: 15, dx: 0, dz: 1, reach: 0.9, heads: 2, power: 2.2 }));
/** The posts in the car parks, clear of each bay. */
export const PARKS: readonly Post[] = LOTS.flatMap((lot, k) => {
  const own = BAYS.filter(b => within([b.x, b.z], lot)), xs = lot.map(p => p[0]), zs = lot.map(p => p[1]), rim = [...lot, lot[0]];
  const off = (b: (typeof BAYS)[number], [x, z]: Point) => { const u = (x - b.x) * b.dx + (z - b.z) * b.dz, v = (z - b.z) * b.dx - (x - b.x) * b.dz; return Math.max(Math.abs(u) - 2.7, Math.abs(v) - 1.3); };
  return spread([Math.ceil(Math.min(...xs)), Math.max(...xs)], [Math.ceil(Math.min(...zs)), Math.max(...zs)], 21, p => within(p, lot) && nearest(rim, p).d > 0.7 && nearest(WALK.line, p).d > 5 && own.every(b => off(b, p) > 0.4) ? 5 - Math.abs(nearest(rim, p).d - 5) + 1 : 0)
    .map(([x, z]): Post => { const c = own[0]; return { x, z, foot: k ? YARD : street(x, z), high: 7, dx: c.dx, dz: c.dz, reach: 0.7, heads: 2, power: 0.6 }; });
});
/** The low posts on the plaza. */
export const SQUARE: readonly Post[] = [-40, -24, -8, 8, 24, 38].flatMap(z => [-60, -47].map((x): Post => ({ x: z > 0 && x > -50 ? x - 2 : x, z, foot: PLAZA.top, high: 4.6, dx: 1, dz: 0, reach: 0, heads: 1, power: 0.4 })))
  .filter(p => within([p.x, p.z], DECK) && nearest([...DECK, DECK[0]], [p.x, p.z]).d > 1.2 && TREES.every(t => Math.hypot(t[0] - p.x, t[1] - p.z) > 1.8));
export const POSTS: readonly Post[] = [...STREET, ...ROADSIDE, ...MASTS, ...PARKS, ...SQUARE];

// ---- Under roofs ----
/** A row of lamps from a to b, about step metres apart. */
function row(a: Point, b: Point, step: number, y: number, power: number): Lamp[] {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
  return Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n; return { x: a[0] + (b[0] - a[0]) * t, y, z: a[1] + (b[1] - a[1]) * t, power }; });
}
/** Lamps over a floor, step metres apart, and 1.2 m or more from its sides. */
function over(line: readonly Point[], step: number, y: number, power: number): Lamp[] {
  const xs = line.map(p => p[0]), zs = line.map(p => p[1]), rim = [...line, line[0]], out: Lamp[] = [];
  for (let x = Math.min(...xs) + step / 2; x < Math.max(...xs); x += step) for (let z = Math.min(...zs) + step / 2; z < Math.max(...zs); z += step) if (within([x, z], line) && nearest(rim, [x, z]).d > 1.2) out.push({ x, y, z, power });
  return out;
}
const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** The middle of an island platform at t, from its left end to its right end. The outline goes along one side and back along the other. */
const [m0, m3, m4, m7] = [METRO[0], METRO[3], METRO[4], METRO[7]], [c0, c1, c2, c3] = COACH;
const coach = (x: number): Point => mix(mix(c0, c3, 0.5), mix(c1, c2, 0.5), (x - BLOCK.x0) / 174.8);
const A = HOUSE.findIndex(p => p[0] === -18.7), porch = path(beside([HOUSE[A], HOUSE[A + 1]], -STATION.deep / 2) as Point[]);
export const INSIDE: readonly Lamp[] = [
  // Over both platforms: under the plaza and the hall, then under the canopy, between its posts.
  ...[0.25, 0.75].flatMap(t => row(mix(m0, m7, t), mix(m3, m4, t), 6, PLAZA.top - PLAZA.thick - 0.45, 0.35)),
  ...row(coach(-64), coach(19), 6.5, WALK.floor - 1, 0.4),
  ...Array.from({ length: 18 }, (_, i): Lamp => { const [x, z] = coach(26.25 + 4.5 * i); return { x, y: PLATFORM.coach + 3.35, z, power: 0.25, hang: 0.65 }; }),
  ...over(HALL, 6, WALK.roof - 0.4, 0.35),
  ...WALK.line.slice(1).flatMap((b, i) => row(WALK.line[i], b, 7, WALK.roof - 0.4, 0.35)),
  // The pier's roof reaches over the docks, but its lamps hang over the raft alone.
  ...over(TERMINAL, 8, PIER.roof - 1.3, 0.4).filter(l => within([l.x, l.z], RAFT)).map(l => ({ ...l, hang: 0.9 })),
  // Behind the old station's front: one between each two columns.
  ...Array.from({ length: COLUMNS.count - 1 }, (_, i): Lamp => { const { x, z } = porch.at(COLUMNS.end + (porch.long - 2 * COLUMNS.end) * (i + 0.5) / (COLUMNS.count - 1)); return { x, y: STATION.column - 0.9, z, power: 0.45 }; }),
];
