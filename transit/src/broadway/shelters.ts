// The shelters at the bus stops: two on the Drive to the north, a double one on the Drive to the south, and a long canopy on Broadway to the west. Pure: no three.js here.
// Their places and sizes are read from Street View (July 2024). The other three stops have a sign alone, as in the pictures.
import { nearest, street } from './dims.ts';
import { pose, ROUTES } from './lanes.ts';
import type { RouteId } from './lanes.ts';
import { ROADS } from './map.ts';
import type { Point } from './map.ts';

/** A part between two posts, in metres from the shelter's left end as the street sees it. */
export type Part = [from: number, to: number];
/** A shelter: its stop, its ends in metres behind the front bumper of a bus that stands there, and how far its back stands from the kerb.
 * walls are its parts with glass and a bench. posts are the round posts of a canopy with no walls. ads are the panels at its ends, by their middle. */
export interface Plan { route: RouteId; from: number; to: number; back: number; walls: Part[]; posts: number[]; ads: number[]; roof: { behind: number; ahead: number; low: number; high: number } }
const GLASS = { behind: 0.15, ahead: 1.75, low: 2.36, high: 2.7 };
export const PLANS: readonly Plan[] = [
  // The first shelter stands between two trees, so it is 1 m shorter than the real one.
  { route: 'north', from: -2.5, to: 2, back: 3, walls: [[0.2, 4.4]], posts: [], ads: [0.12], roof: GLASS },
  { route: 'north', from: 5, to: 9.6, back: 3, walls: [[0.1, 4.5]], posts: [], ads: [], roof: GLASS },
  { route: 'south', from: -2.6, to: 8.4, back: 3, walls: [[0.2, 5.1], [6.4, 10.8]], posts: [], ads: [0.12, 10.88], roof: GLASS },
  { route: 'west', from: -5.1, to: 4.3, back: 3.6, walls: [], posts: [0.45, 4.1, 5.5, 8.7], ads: [9.25], roof: { behind: 1.1, ahead: 1.3, low: 2.5, high: 2.84 } },
];
/** The sizes of a panel and of a bench: along the kerb, out to the kerb, and high. */
export const PANEL = { thick: 0.2, wide: 1.35, high: 2.15 }, BENCH = { long: 2, wide: 0.42, high: 0.46, off: 0.14 };

const kerbs = ROADS.filter(r => r.kind === 'primary' || r.kind === 'secondary');
const past = (p: Point) => Math.min(...kerbs.map(r => nearest(r.line, p).d - r.wide / 2));
/** A shelter in its place: at gives the point s metres from its left end and d metres out to the kerb from its back. */
export interface Shelter extends Plan { long: number; foot: number; at: (s: number, d: number) => Point }
export const SHELTERS: readonly Shelter[] = PLANS.map(plan => {
  const { way, halt } = ROUTES[plan.route], p = pose(way, halt - (plan.from + plan.to) / 2, { x: 0, z: 0, dx: 1, dz: 0 }), h = Math.hypot(p.dx, p.dz), [dx, dz] = [p.dx / h, p.dz / h], long = plan.to - plan.from;
  let off = 1;
  while (off < 12 && past([p.x - dz * off, p.z + dx * off]) < plan.back) off += 0.02;
  // The street sees the front of the bus on its left.
  const at = (s: number, d: number): Point => { const u = long / 2 - s, v = off - d; return [p.x + dx * u - dz * v, p.z + dz * u + dx * v]; };
  return { ...plan, long, at, foot: street(...at(long / 2, 0)) };
});
const quad = ({ at }: Shelter, [s0, s1]: Part, [d0, d1]: Part): Point[] => [at(s0, d0), at(s1, d0), at(s1, d1), at(s0, d1)];
/** Where a bench stands in a part, along the shelter. */
export const benchIn = ([a, b]: Part): Part => [(a + b - BENCH.long) / 2, (a + b + BENCH.long) / 2];
/** What people walk round at one shelter: each part from its glass to the front of its bench, the panels and the posts, as outlines. */
const solidOf = (s: Shelter): Point[][] => [
  ...s.walls.map(w => quad(s, w, [-0.08, BENCH.off + BENCH.wide])),
  ...s.ads.map(a => quad(s, [a - PANEL.thick / 2, a + PANEL.thick / 2], s.walls.length ? [0, PANEL.wide] : [-PANEL.wide / 2, PANEL.wide / 2])),
  ...s.posts.map(o => quad(s, [o - 0.15, o + 0.15], [-0.15, 0.15])),
];
/** The same for the corner north-east of the crossing and for the one south-west of it. */
export const SOLID: Record<'station' | 'south', readonly Point[][]> = { station: SHELTERS.filter(s => s.route !== 'south').flatMap(solidOf), south: SHELTERS.filter(s => s.route === 'south').flatMap(solidOf) };
const side = (a: Point, b: Point, c: Point) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const ALL = [...SOLID.station, ...SOLID.south];
/** True where the straight way from a to b leads through a part of a shelter. */
export const through = (a: Point, b: Point) => ALL.some(l => l.some((p, i) => { const q = l[(i + 1) % l.length]; return side(a, b, p) * side(a, b, q) < 0 && side(p, q, a) * side(p, q, b) < 0; }));
/** True where a person has room to stand beside the shelters' parts. */
export const roomy = (p: Point) => ALL.every(l => nearest([...l, l[0]], p).d > 0.38);
/** The lamps under the roofs, one for each part. */
export const LIGHTS: readonly { x: number; y: number; z: number }[] = SHELTERS.flatMap(s => (s.walls.length ? s.walls : [[s.posts[0], s.posts[1]], [s.posts[2], s.posts[3]]] as Part[]).map(([a, b]) => { const [x, z] = s.at((a + b) / 2, s.walls.length ? 0.7 : 0); return { x, y: s.foot + s.roof.low + 0.02, z }; }));
