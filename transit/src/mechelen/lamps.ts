// Where the lamps stand: along the streets, on the squares, on the platforms and at the bus stops, and the strips of light on the ceilings. Pure: no three.js here.
// The tall dark posts with two heads follow Street View (April 2026). All places are guesses.
import { fine, nearest, path, within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { AISLES, LIGHTS } from './streets.ts';
import { BLOCK, DECK, flights, HALL, holeOver, middle, PARK, ROAD, ROADS, STREET, stops } from './dims.ts';
import { offCycles, offStreets, PIERS, TERRACES, TREES } from './green.ts';
import { HOUSES, PLATFORMS } from './map.ts';
import { ZEBRAS } from './zebras.ts';

/** A post with two heads that look away from each other along dx, dz. foot is the ground's height, high the heads' height over it, and reach how far out they are. power is each one's light against a street lamp's. */
export interface Post { x: number; z: number; foot: number; high: number; dx: number; dz: number; reach: number; power: number; tone: 'black' | 'white' | 'steel' }
const clear = (p: Point) => offStreets(p) > 0.45 && offCycles(p) > 0.35 && TREES.every(t => Math.hypot(t.x - p[0], t.z - p[1]) > 2) && LIGHTS.every(l => Math.hypot(l.at[0] - p[0], l.at[1] - p[1]) > 2) && PIERS.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > 2)
  && ZEBRAS.every(z => nearest([[...z.a], [...z.b]], p).d > z.half + 0.7) && !HOUSES.some(h => within(p, h.line)) && !TERRACES.some(([a, b, c, d]) => p[0] > a - 0.6 && p[0] < b + 0.6 && p[1] > c - 0.6 && p[1] < d + 0.6)
  && p[0] > BLOCK.x0 + 2 && p[0] < BLOCK.x1 - 2 && p[1] > BLOCK.back + 2;
/** The streets, and the side on which their posts stand: metres from the middle, to the right. */
const ROWS: { line: Point[]; off: number; from: number }[] = [
  { line: [[-86.7, -95.5], [-77, -103.6], [-70.2, -113], [-66.2, -120.6], [-64.4, -129.6], [-64.5, -137.4], [-65.6, -164]], off: 4.2, from: 9 },
  { line: [[-101.5, -84.6], [-85.7, -82.4], [-70.2, -82], [-62.1, -80.3], [-54.2, -81.5]], off: 4.2, from: 5 },
  { line: [[-40.4, -95.4], [-33, -103.5], [-14.8, -122.8], [28, -160.5]], off: -6.2, from: 12 },
  { line: [[2.5, -92.1], [45.1, -92.5], [134, -93]], off: -4.4, from: 8 },
];
const street = ROWS.flatMap(({ line, off, from }): Post[] => {
  const way = path(line), out: Post[] = [];
  for (let s = from; s < way.long; s += 22) {
    // A post that would stand in the way moves on a little.
    for (const d of [0, 2, -2, 4, -4, 6]) {
      const { x, z, turn } = way.at(s + d), dx = Math.sin(turn), dz = -Math.cos(turn), p: Point = [x - dx * off, z - dz * off], side = Math.sign(off);
      if (s + d < way.long && clear(p)) { out.push({ x: p[0], z: p[1], foot: 0, high: 8, dx: dx * side, dz: dz * side, reach: 1.5, power: 1.35, tone: 'black' }); break; }
    }
  }
  return out;
});
/** The posts on the squares, and those between the bus road and the street. */
const SQUARES: Point[] = [[-47.4, -118], [-29.6, -117.6], [-114, -117.4], [-104, -119], [-94.6, -119.4], [-123, -72.6], [-104, -72.8], [-62, -55.4], [-47, -56.8], [-19, -56.8], [2, -56.4], [26, -58.6], [52, -58.6], [70, -58.6]];
const low = SQUARES.map(([x, z]): Post => ({ x, z, foot: z < -110 ? STREET.walk - 0.05 : 0, high: 5, dx: 1, dz: 0, reach: 0.7, power: 0.55, tone: 'black' }));
/** The posts on the platforms stand clear of the escalators and of the roof's feet. */
const ALONG = [-130, -112, -94, -80, -57, -42, -28, -5, 9, 22, 61, 76, 101, 118];
const platforms = PLATFORMS.flatMap(row => ALONG.filter(x => x > row.rows[0][0] + 3).map((x): Post => ({ x, z: middle(row, x), foot: DECK.platform, high: 4.4, dx: 0, dz: 1, reach: 0.75, power: 0.42, tone: 'white' })));
const buses = stops().map(([x, z]): Post => ({ x, z, foot: STREET.walk, high: 5.2, dx: 1, dz: 0, reach: 0.9, power: 0.6, tone: 'steel' }));
export const POSTS: Post[] = [...street, ...low, ...platforms, ...buses];

/** A strip of light under a ceiling: its middle, its length, and the way that it runs. */
export interface Strip { x: number; y: number; z: number; long: number; turn: number }
const { x0 } = BLOCK, HOLES = flights().map(holeOver), every = (a: number, b: number, step: number) => Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => a + i * step);
const row = (xs: number[], zs: readonly number[], y: number, long = 2.4): Strip[] => xs.flatMap(x => zs.map(z => ({ x, y, z, long, turn: 0 })));
/** The strips. They burn by day too. */
export const STRIPS: Strip[] = [
  // The hall. No strip hangs in the hole over an escalator.
  ...row(every(x0 + 10, HALL.x1 - 4, 10), [-33.5, -18.8, -4.8, 8.8, 22.8, 36.5, 49.2], DECK.ceiling - 0.09).filter(({ x, z }) => HOLES.every(h => x < h.a - 1.6 || x > h.b + 1.6 || z < h.c - 0.3 || z > h.d + 0.3)),
  // The bicycles and the short stop below.
  ...row(every(x0 + 10, HALL.x1 - 5, 10), [-33.5, -18.8, -4.8, 8.8, 22.8, 42, 58], STREET.slab - 0.05).filter(({ x, z }) => x < 33 || x > 48 || z > 17 || z < -29),
  // The tunnel, along the middle of both roads.
  ...ROADS.flatMap(line => fine(line, 12).filter((p, i) => i % 2 === 0 && p[0] > x0 + 2 && p[0] < HALL.x1 - 2).map(([x, z], i, l) => { const q = l[Math.min(l.length - 1, i + 1)], p = l[Math.max(0, i - 1)]; return { x, y: ROAD.ceiling - 0.05, z, long: 3, turn: Math.atan2(q[1] - p[1], q[0] - p[0]) }; })),
  // The car park, over its two aisles.
  ...PARK.floors.flatMap((_, i) => row(every(x0 + 7, PARK.x1 - 4, 9), [AISLES.z0, AISLES.z1], (i ? PARK.floors[i - 1] - PARK.slab : STREET.slab) - 0.05)),
];
