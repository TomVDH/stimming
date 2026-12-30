// Where the lamps hang: on the city's own poles, over the Drive and its pavements, the side streets, the lanes and the park. Pure: no three.js here.
// The poles come from the map. A pole beside a side street moves to the nearest free place off the road. The heights and the arms are read from Street View.
import { nearest, path, within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { WIRE } from '../trolley.ts';
import { BLOCK, STREET } from './dims.ts';
import { HIGHWAY, HIGHWAYS, KERB, LOTS, PARK, WIDER } from './built.ts';
import { PLANTS } from './green.ts';
import { CROSS, HOUSES, LANES as BACKS, POSTS, SIDE_POSTS } from './map.ts';
import { BENCHES, BINS, FLAG, MEMORIAL, path as outline, PATHS, PAVED, SHELTER, STANDS, TABLES, WALLS } from './park.ts';
import { MASTS } from './turns.ts';

/** A lamp on an arm. high is the lamp's height over its pole's foot, and reach how far out it hangs along dx, dz. power is its light against a street lamp's.
 * own is true when no other pole stands there: it needs a post. */
export interface Arm { x: number; z: number; high: number; dx: number; dz: number; reach: number; power: number; own: boolean }
const HIGH = WIRE.post + 0.35;
/** The poles of the Drive end here. The arm leaves them lower, and sweeps up to its lamp. */
export const TIP = 9.1;
const near = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// ---- The Drive ----
/** The poles of the Drive that stand on the strip. A corner's mast takes the place of the pole there. */
export const POLES: readonly Point[] = POSTS.filter(p => p[0] > BLOCK.x0 && p[0] < BLOCK.x1).map(p => MASTS.find(m => m.dx && near(m.at, p) < 2)?.at ?? p);
/** One lamp over the road on each pole. */
export const ROAD: readonly Arm[] = POLES.map(([x, z]) => ({ x, z, high: 9.9, dx: 0, dz: -Math.sign(z), reach: 2.9, power: 1.2, own: false }));
/** One bell over the pavement on each pole. */
export const BELLS: readonly Arm[] = POLES.map(([x, z]) => ({ x, z, high: 3.1, dx: 0, dz: Math.sign(z), reach: 0.62, power: 0.13, own: false }));

/** The banners: two on each pole, one over the road and one over the pavement. From East 4th to Charles they are red and cream, and beyond violet and white. */
export const BANNERS: readonly { x: number; z: number; italian: boolean }[] = POLES.map(([x, z]) => ({ x, z, italian: x > 360 && x < 1040 }));
/** Where a banner hangs: its foot and its top over the pavement, and how far it reaches from the pole. */
export const CLOTH = { low: 4.25, high: 6.3, near: 0.2, far: 0.95 };
/** Baskets of flowers hang under the road's banner on the poles by the Italian shops. */
export const basket = (x: number) => x > 930 && x < 1040;

// ---- Beside it ----
interface Road { line: Point[]; half: number; kind: 'street' | 'lane' }
const SIDES: Road[] = CROSS.filter(c => !c.open).flatMap(({ west, east, wide }) => [[west, -1], [east, 1]].flatMap(([x, k]): Road[] => x === null ? [] : [{ line: [[x, k! * STREET.half], [x, k! * BLOCK.front]], half: wide / 2, kind: 'street' }]));
const ROADS: Road[] = [{ line: HIGHWAY, half: KERB, kind: 'street' }, ...SIDES, ...BACKS.map((line): Road => ({ line, half: 2.6, kind: 'lane' }))];
const edge = (r: Road, p: Point) => nearest(r.line, p).d - r.half, rim = (l: readonly Point[], p: Point) => nearest([...l, l[0]], p).d;
const PATHWAYS = PATHS.map(outline), THINGS: Point[] = [MEMORIAL, FLAG, ...TABLES, ...BENCHES.map(b => b.at), ...BINS, ...WALLS.flat()];
const inPark = ([x, z]: Point) => x > PARK.x0 && x < PARK.x1 && z < -STREET.pave;
/** True where a pole can stand: off the roads, the houses, the car parks, the trees, and all that stands in the park. */
function free(p: Point): boolean {
  if (Math.abs(p[1]) < STREET.pave || Math.abs(p[1]) > BLOCK.front - 0.8 || p[0] < 0.8 || p[0] > BLOCK.x1 - 0.8) return false;
  if (ROADS.some(r => edge(r, p) < 0.45) || [...HIGHWAYS, ...WIDER].some(l => within(p, l) || rim(l, p) < 0.45)) return false;
  if (HOUSES.some(h => within(p, h.line) || rim(h.line, p) < 0.35) || LOTS.some(l => !l.yard && within(p, l.ground))) return false;
  if (PLANTS.some(t => near([t.x, t.z], p) < 1.1) || MASTS.some(m => near(m.at, p) < 1.5)) return false;
  return !inPark(p) || !PATHWAYS.some(l => within(p, l) || rim(l, p) < 0.3) && !PAVED.some(l => within(p, l)) && THINGS.every(q => near(q, p) > 1.2) && !(p[0] > SHELTER.x0 - 1 && p[0] < SHELTER.x1 + 1 && p[1] > SHELTER.z0 - 1)
    && !(p[0] < STANDS.x + 1.5 && p[1] < STANDS.from + 1.5 && p[1] > STANDS.to - 0.6);
}
/** The free place nearest to p, up to 6 m away. */
function place(p: Point): Point | null {
  let best: Point | null = null, far = 6;
  for (let x = p[0] - 6; x <= p[0] + 6; x += 0.3) for (let z = p[1] - 6; z <= p[1] + 6; z += 0.3) { const d = near([x, z], p); if (d < far && free([x, z])) { best = [x, z]; far = d; } }
  return free(p) ? p : best;
}
/** The way from a pole to the middle of its road. */
function towards(line: readonly Point[], p: Point): Point {
  const q = path(line).at(nearest(line, p).s), d = near([q.x, q.z], p);
  return [(q.x - p[0]) / d, (q.z - p[1]) / d];
}
const REACH = { street: 1.5, lane: 0.6 }, POWER = { street: 0.85, lane: 0.45 };
/** The lamps beside the Drive: on the poles of the side streets and the lanes. */
export const BESIDE: Arm[] = [];
/** The low lamps of the park and of the square at Kitchener. */
export const LOW: Arm[] = [];
for (const spot of SIDE_POSTS) {
  // A corner's mast holds the lamp of the pole beside it.
  const mast = MASTS.find(m => !m.dx && near(m.at, spot) < 3.2), p = mast?.at ?? place(spot);
  if (!p || [...BESIDE, ...LOW].some(l => near([l.x, l.z], p) < 3)) continue;
  const road = ROADS.reduce((a, b) => edge(b, p) < edge(a, p) ? b : a), off = edge(road, p);
  if (off > 5) {
    // One that stands behind the houses belongs to the next street.
    if (inPark(p) || p[0] < 30 || LOTS.some(l => l.yard && within(p, l.ground))) LOW.push({ x: p[0], z: p[1], high: 4.4, dx: 0, dz: 1, reach: 0, power: 0.35, own: true });
    continue;
  }
  const [dx, dz] = towards(road.line, p);
  BESIDE.push({ x: p[0], z: p[1], high: road.kind === 'lane' ? 7 : HIGH, dx, dz, reach: Math.min(3.4, off + REACH[road.kind]), power: POWER[road.kind], own: !mast });
}
/** True for a mast that holds a lamp, so that it is as high as the other poles. */
export const holds = (at: Point) => BESIDE.some(l => !l.own && l.x === at[0] && l.z === at[1]);
