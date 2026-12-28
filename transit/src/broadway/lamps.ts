// Where the lamps hang: on the city's own posts, under the roofs of both stations, in the halls, and over the theatre's doors. Pure: no three.js here.
import { DOWN, HALL, LOWER, nearest, path, street, UPPER, within } from './dims.ts';
import { LIFT, roofAt } from './lower.ts';
import { BACK_POSTS, ROADS, STATION } from './map.ts';
import type { Point } from './map.ts';
import { NORTH_KERB, SOUTH_KERB } from './north.ts';
import { hallAt, hallHigh, MASTS, wingAt, wingHigh } from './roofs.ts';
import { LIGHTS as SHELTERS } from './shelters.ts';
import { grid } from './south.ts';
import { STREET as TREES } from './green.ts';
import { ENTRY, LOW } from './store.ts';
import { DOORS } from './theatre.ts';
import { HOLDERS, WIRE } from './wires.ts';

/** A lamp over the street: its post, its own place, and the way of its arm. */
export interface StreetLamp { post: Point; x: number; y: number; z: number; dx: number; dz: number }
/** A lamp under a roof. power is its light against a street lamp's. */
export interface Lamp { x: number; y: number; z: number; power: number }
/** The arm's length. */
export const ARM = 2.4;
const BIG = ROADS.filter(r => r.kind === 'primary' || r.kind === 'secondary');
/** One lamp on each post, over the nearest big street. */
export const STREET: readonly StreetLamp[] = HOLDERS.map(post => {
  const { line } = BIG.reduce((a, b) => nearest(a.line, post).d - a.wide / 2 < nearest(b.line, post).d - b.wide / 2 ? a : b), p = path(line).at(nearest(line, post).s), long = Math.hypot(p.x - post[0], p.z - post[1]), dx = (p.x - post[0]) / long, dz = (p.z - post[1]) / long;
  return { post, x: post[0] + dx * ARM, y: street(...post) + WIRE.post + 0.35, z: post[1] + dz * ARM, dx, dz };
});
/** The lamps on the road behind the trench, on the city's posts at both kerbs. They sink with the earth.
 * A post on the road or far from its kerb moves to it, and one in a tree moves along it. */
export const BACK: readonly StreetLamp[] = BACK_POSTS.map(([x0, z0]) => {
  const north = z0 < -90, side = (x: number) => north ? Math.min(z0, NORTH_KERB(x) - 0.55) : Math.min(Math.max(z0, SOUTH_KERB(x) + 0.55), SOUTH_KERB(x) + 1.9), dz = north ? 1 : -1, clear = (x: number) => TREES.every(t => Math.hypot(t.x - x, t.z - side(x)) > 1.7);
  const x = Array.from({ length: 21 }, (_, i) => x0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.3).find(clear) ?? x0, z = side(x);
  return { post: [x, z], x, y: street(x, z) + WIRE.post + 0.35, z: z + dz * ARM, dx: 0, dz };
});
/** The roofs of the halls and bridges over the street, as in scene/station.ts. */
const ROOF = 11;
const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** A row of lamps from a to b, about step metres apart. */
function row(a: Point, b: Point, step: number, y: number, power: number): Lamp[] {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
  return Array.from({ length: n }, (_, i) => { const [x, z] = mix(a, b, (i + 0.5) / n); return { x, y, z, power }; });
}
/** Lamps over a floor, step metres apart, and 1.2 m or more from its walls. */
function over(line: Point[], step: number, y: number, power: number): Lamp[] {
  const xs = line.map(p => p[0]), zs = line.map(p => p[1]), out: Lamp[] = [], loop = [...line, line[0]];
  for (let x = Math.min(...xs) + step / 2; x < Math.max(...xs); x += step) for (let z = Math.min(...zs) + step / 2; z < Math.max(...zs); z += step) if (within([x, z], line) && nearest(loop, [x, z]).d > 1.2) out.push({ x, y, z, power });
  return out;
}
const { island, outer, houseEast, overEast, overWest } = STATION, side = (p: Point[], t: number): [Point, Point] => [mix(p[0], p[3], t), mix(p[1], p[2], t)];
// A lamp near its floor needs less light than one over the street.
const NEAR = 0.3;
/** The lamps under the roofs. */
export const INSIDE: readonly Lamp[] = [
  // Over the platform, over the hall and the escalators, under the hall's floor, and on the bridge to it.
  ...[-4, 4].flatMap(z => row([DOWN.x2, LOWER.mid + z], [LOWER.x1, LOWER.mid + z], 6, 0, 0.45)).map(l => ({ ...l, y: roofAt(l.x, l.z - LOWER.mid) - 0.56 })),
  ...[-2.6, 2.6].flatMap(z => row([HALL.x0, LOWER.mid + z], [DOWN.x2 - 1, LOWER.mid + z], 6, 0, NEAR)).map(l => ({ ...l, y: roofAt(l.x, l.z - LOWER.mid, 0) - 0.6 })),
  ...[-3, 3].flatMap(z => row([LOWER.x0, LOWER.mid + z], [DOWN.x1 - 1, LOWER.mid + z], 6, HALL.y - 1.7, NEAR)).filter(l => l.x < LIFT.x0 || l.x > LIFT.x1),
  ...over([[HALL.x0, LOWER.mid + 6], [HALL.x1, LOWER.mid + 6], [HALL.x1, -24.8], [HALL.x0, -24.8]], 6, HALL.roof - 0.9, NEAR),
  ...over(houseEast, 6.5, ROOF - 0.7, NEAR),
  // Two rows under the old hall's arch.
  ...[3, 9, 15, 21].flatMap(s => [0.3, 0.7].map((u): Lamp => { const [x, z] = hallAt(u, s); return { x, y: Math.min(hallHigh(s) - 0.5, UPPER + 4.4), z, power: NEAR }; })),
  ...[LOW.east, LOW.west].flatMap(p => over(p, 5, UPPER - 1.3, 0.55)),
  ...[1.5, 6].flatMap(d => [3.5, 9.5].map((o): Lamp => { const [x, z] = ENTRY.at(o, d); return { x, y: street(x, z) + ENTRY.high - 0.35, z, power: NEAR }; })),
  ...row([-79, -21.7], [-50, -21.3], 7, street(-64, -21.5) + 4.3, NEAR),
  ...[overEast, overWest].flatMap(p => over(p, 5, ROOF - 0.7, NEAR)),
  ...row(...side(outer, 0.5), 7, UPPER + 4, 0.4),
  ...row(...side(island, 0.5), 7, UPPER + 3.2, 0.4),
  // One lamp hangs under the wing beside each mast.
  ...MASTS.map(({ v }): Lamp => { const [x, z] = wingAt(0.55, v); return { x, y: wingHigh(0.55) - 0.75, z, power: 0.4 }; }),
  ...DOORS,
  ...SHELTERS.map(p => ({ ...p, power: 0.12 })),
  // The south lobby, the hall on 10th Avenue, and the front there.
  ...[[-19.8, 3], [-19.8, 15], [-19.8, 27], [-19.8, 40], [-6.5, 3], [-6.5, 13], [-8, 22], [-8, 34], [-8, 45], [-20.4, 57], [-13.4, 57], [-20.4, 68], [-13.4, 68], [-16.4, 76]].map(([e, n]): Lamp => { const [x, z] = grid(e, n); return { x, y: street(x, z) + 5.2, z, power: 0.45 }; }),
];
