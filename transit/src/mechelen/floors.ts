// Where people can walk: the platforms, the hall with the square, the bus station, the way to the town, and the level of the bicycles. Pure: no three.js here.
import { foot, makeRoutes, post, round, top, wall } from '../../../shared/diorama/routes.js';
import type { Floor, Stairs, Wall } from '../../../shared/diorama/routes.js';
import { beside, fine, within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { COLUMNS } from './columns.ts';
import { BLOCK, BUSES, DECK, edges, feet, flights, LOW, middle, RACKS, SHOPS, SLANT, SQUARE, STAIR, stops, STREET, WELL } from './dims.ts';
import { PLATFORMS, PLAZAS, ROADS } from './map.ts';
import { RAMP } from './paths.ts';
import { ZEBRAS } from './zebras.ts';
import type { FloorId } from './zebras.ts';

const FLIGHTS = flights(), { x0, x1 } = BLOCK, [LANE, FRONT] = BUSES.lane;
/** The strip from a to b, half metres to each side. */
function strip(a: Point, b: Point, half: number, pad = 0.3): Wall {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / long * half, (b[0] - a[0]) / long * half];
  return round([[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], pad);
}
const box = ([a, b, c, d]: readonly [number, number, number, number], pad?: number) => wall(a, b, c, d, pad);
/** The road for buses, and the corner where they turn in. */
const BUSWAY: Wall[] = [
  ...SLANT.slice(1).map((p, i) => strip(SLANT[i], p, 3.4)),
  round([[-6, LANE], [2.2, 53.4], [9, 61.5], [9, LANE]], 0.3), round([[9, 61.5], [27, LANE], [9, LANE]], 0.3),
  wall(-114.5, x1 + 40, LANE, FRONT, 0.3),
];
/** The streets on the city side. */
const STREETS: Wall[] = ROADS.filter(l => !l.some(p => p[0] > -20 && p[1] > -76)).flatMap(l => l.slice(1).map((p, i): [Point, Point] => [l[i], p])).filter(([a, b]) => Math.max(a[0], b[0]) > -112 && Math.min(a[0], b[0]) < 100 && Math.max(a[1], b[1]) > -140 && Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.1).map(([a, b]) => strip(a, b, 3.4));
const EDGE_IN = fine(beside(SLANT, -3.5), 3), EDGE_OUT = fine(beside(SLANT, 5.5), 3);
const HALL: Point[] = [...EDGE_IN.filter(p => p[0] > -97 && p[1] < 66), [14, LANE], [74.5, LANE], [74.5, -44.3], [x1 - 0.5, -44.3], [x1 - 0.5, -62], [90, -62], [86, -67], [9, -67], [7, -85], [-46, -84.4], [-52, -78], [-62, -76.4], [-85, -78], [-96, -74]];
/** People keep to the way beside the slanted road, and to the strip before the buses. So few corners make the ways quick to find. */
const YARD: Point[] = [[x0 + 0.5, 57], [-34, 57], [-66, -9], ...EDGE_OUT.filter(p => p[1] > -9 && p[1] < 61), [4, LANE], [-114.6, LANE], [-114.6, FRONT], [66, FRONT], [66, 97.3], [x0 + 0.5, 97.3]];
const ISLE: Point[] = [[-38, -92.1], [-17, -92.1], [-17, -118]], [TOWN] = PLAZAS;
/** The pavement between the crossing and the paving on the side of the town. */
const APRON: Point[] = [[-33.6, -108.6], [-30.1, -112.2], [-30, -116], [-39, -112]];
const [PAVED] = [SQUARE.paved], KERB = STREET.walk - 0.05;
const inAny = (x: number, z: number, ...l: (readonly Point[])[]) => l.some(o => within([x, z], o));
const posts = (y: number) => COLUMNS.filter(c => c.y === y && (!y || c.x > 0)).map(({ x, z, r }) => post(x, z, r, 0.25));

const platform = (i: number): Floor => {
  const row = PLATFORMS[i], from = Math.max(x0, row.rows[0][0]) + 1;
  return {
    y: DECK.platform, lane: 0.35,
    inside: (x, z) => { if (x < from || x > x1 - 1) return false; const { back, front } = edges(row, x); return z > back + 0.5 && z < front - 0.5; },
    // An arch leaves the platform at a slope, so nobody walks under its foot.
    walls: [...FLIGHTS.filter((_, k) => k >> 1 === i).map(f => top(f, DECK.platform - DECK.ceiling, 0.3)), ...feet().map(x => wall(x - 2.5, x + 2.5, middle(row, x) - 0.6, middle(row, x) + 0.6, 0.3))],
  };
};
const stop = (i: number): Floor => {
  const [x, z] = stops()[i], c = Math.cos(BUSES.turn), s = Math.sin(BUSES.turn);
  return { y: STREET.walk, lane: 0.25, walls: [], inside: (u, v) => Math.abs((u - x) * c + (v - z) * s) < BUSES.long / 2 - 0.4 && Math.abs((v - z) * c - (u - x) * s) < BUSES.wide / 2 - 0.3 };
};
export const FLOORS = {
  hall: {
    y: 0, lane: 0.5, inside: (x, z) => inAny(x, z, HALL),
    rise: (x, z) => x > PAVED[0] && x < PAVED[1] && z > PAVED[2] && z < PAVED[3] ? KERB : 0,
    walls: [...BUSWAY, ...STREETS, ...FLIGHTS.map(f => foot(f, 0.3)), wall(WELL.a, WELL.b, WELL.c, WELL.d, 0.35), ...SHOPS.map(s => box(s, 0.4)), wall(75, x1 + 40, -44.1, LANE, 0.3),
      box(SQUARE.water, 0.4), ...SQUARE.beds.map(([a, b]) => wall(a, b, -64, -59.5, 0.4)), box(SQUARE.green, 0.4), box(SQUARE.office, 0.4), ...posts(0)],
  },
  yard: { y: 0, lane: 0.5, inside: (x, z) => inAny(x, z, YARD), walls: [...BUSWAY, ...posts(0)] },
  bikes: {
    y: LOW.floor, lane: 0.4, inside: (x, z) => x > 11 && x < 60 && z > -32 && z < 24,
    walls: [...RACKS.filter(r => r[1] > 0).map(r => box(r, 0.25)), wall(STAIR.x0, STAIR.x1, STAIR.foot, WELL.d, 0.35), wall(RAMP.x - RAMP.wide / 2, RAMP.x + RAMP.wide / 2, RAMP.top, RAMP.foot, 0.3), ...posts(LOW.floor)],
  },
  isle: { y: 0, lane: 0.4, inside: (x, z) => inAny(x, z, ISLE), walls: STREETS },
  town: { y: 0, lane: 0.5, inside: (x, z) => inAny(x, z, TOWN, APRON), rise: (x, z) => inAny(x, z, TOWN) ? KERB : 0, walls: STREETS },
  ...Object.fromEntries(PLATFORMS.map((_, i) => [`p${i}`, platform(i)])),
  ...Object.fromEntries(stops().map((_, i) => [`s${i}`, stop(i)])),
} as Record<FloorId, Floor>;
const mid = (STAIR.x0 + STAIR.x1) / 2;
/** The wide steps down the well. */
export const CLIMBS: Stairs<FloorId>[] = [{ a: [mid, WELL.d + 0.5], b: [mid, STAIR.foot - 0.5], ends: ['hall', 'bikes'], w: STAIR.x1 - STAIR.x0 }];
/** The ways over all floors. */
export const ROUTES = makeRoutes<FloorId>({ floors: FLOORS, links: FLIGHTS.map((f, k) => [f, `p${k >> 1}`, 'hall'] as const), crossings: ZEBRAS, stairs: CLIMBS });
