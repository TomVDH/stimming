// Where people can walk: the station, the squares and pavements, the platforms, and the levels under the street. Pure: no three.js here.
import { makeRoutes, post, round, wall } from '../../../shared/diorama/routes.js';
import type { Floor, Stairs, Wall } from '../../../shared/diorama/routes.js';
import { within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, CLIMB, COLUMNS, DECK, DEEP, freePost, HALL, HALLS, holeOver, island, LOWER_STEPS, lowOf, REFUGE, STAIRS, STREET, UPS } from './dims.ts';
import { POSTS } from './lamps.ts';
import { HALTS, PLATFORMS, TREES } from './map.ts';
import { ROAD_SIGNS } from './signs.ts';
import { HOLDERS } from './tramwires.ts';
import { POLES, SPANS } from './wires.ts';
import { ZEBRAS } from './zebras.ts';
import type { FloorId } from './zebras.ts';

/** People keep this far from an edge, in metres. */
const EDGE = 0.4;
const inAny = (x: number, z: number, lines: readonly (readonly Point[])[]) => lines.some(l => within([x, z], l));
/** The lamp posts, the trunks, the masts, the trams' poles and the signs on a floor at height y. */
const stems = (y: number, lines: readonly (readonly Point[])[]) => [...POSTS.filter(p => Math.abs(p.foot - y) < 0.2), ...(y === STREET.walk ? [...TREES.map(t => t.at), ...SPANS.flatMap(s => [s.front, s.back]), ...HOLDERS.flatMap(h => h.poles), ...ROAD_SIGNS.map((s): Point => [s.x, s.z])].map(([x, z]) => ({ x, z })) : y === STREET.halt ? ROAD_SIGNS : POLES)].filter(p => inAny(p.x, p.z, lines));
/** True inside one of the outlines, and not at an edge. */
const inside = (lines: readonly (readonly Point[])[], edge = EDGE) => (x: number, z: number) => [[0, 0], [edge, 0], [-edge, 0], [0, edge], [0, -edge]].every(([u, v]) => inAny(x + u, z + v, lines));
const floor = (lines: readonly (readonly Point[])[], walls: Wall[] = [], y: number = STREET.walk, lane = 0.5, edge = EDGE): Floor => {
  const stand = stems(y, lines), free = inside(lines, edge);
  return { y, lane, walls: [...walls, ...stand.map(p => post(p.x, p.z, 0.1, 0.25))], inside: (x, z) => free(x, z) && stand.every(p => Math.abs(p.x - x) > 0.3 || Math.abs(p.z - z) > 0.3) };
};
const LEFT = BLOCK.x0 + 0.4;

const posts: Wall[] = [];
for (let x = BLOCK.x0 + 6; x < -38; x += 8) for (let z = -112; z < 22; z += 8) if (freePost(x, z)) posts.push(post(x, z, 0.4, 0.3));
for (let z = -84; z < 22; z += 8) posts.push(post(-35.8, z, 0.4, 0.3));
/** The hall with the pavement beside the bus lane. The station's house ends it. */
const STATION: Point[] = [[LEFT, -118], [-33, -117.4], [-34.4, -95.4], [-34, -91], [-31.4, -91], [-33.3, 21.5], [-33.5, 44], [-36, 48.6], [-37.6, 48.6], [-37.6, 25], [LEFT, 25]];
const HOUSE = wall(-80, -37.7, 25.2, 52, 0.4);
/** The square behind the station. The road round the covered street and the viaduct cut into it. */
const NORTH: Point[] = [[-33.6, -92.4], [-31.8, -113.4], [-31.8, -143.4], [-28.2, -144.2], [-24.4, -147.4], [-23.2, -152], [-25.4, -157.6], [-28.4, -160.4], [-28.4, -161.8], [-11, -164.6], [-8.9, -164.6], [-6.4, -156.5], [-4.2, -149.9], [2.7, -135.4], [6.1, -130.1], [11, -124.4], [16.4, -119.9], [22.2, -116], [30.6, -111.1], [38.6, -108.5], [38.3, -106.5], [130.6, -76.9], [142.6, -75], [143.2, -42], [139.9, -42.8], [136.8, -44.2], [15.2, -98.9], [3.4, -90], [-31.3, -90.6]];
const NORTH_WALLS = [round([[-31.2, -86], [-31.2, -91.4], [-27.8, -96.8], [-23.7, -101.4], [-15.5, -105.5], [-8, -105.5], [-2, -102.8], [2.5, -97], [3.5, -86]], 0.4), round([[15.2, -98.8], [122.7, -48.4], [122.7, 0], [8, -60]], 0.4), round([[122, -48.7], [137, -44], [137, 0], [122, 0]], 0.4)];
// The road beside the square bends round it, so a straight way would cross it.
const KERB: Point[] = [[-8.9, -164.6], [-4.2, -149.9], [2.7, -135.4], [11, -124.4], [22.2, -116], [38.6, -108.5]];
KERB.slice(1).forEach((b, i) => { const a = KERB[i], long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / long * 5, -(b[0] - a[0]) / long * 5]; NORTH_WALLS.push(round([a, b, [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], 0.3)); });
const BACK: Point[] = [[-1.2, -164.5], [2.4, -152.7], [6.6, -143.2], [13.4, -133.2], [22.4, -124.5], [32.3, -118.1], [42.9, -114.6], [56.8, -109.8], [121.7, -89.6], [142.4, -82.9], [142.8, -111], [137.6, -111.2], [124.5, -98.8], [103.1, -100.6], [42.2, -119.1], [42, -140.2], [35.6, -141.3], [28.4, -139.7], [19.5, -141.2], [13.1, -145.4], [8.8, -150.5], [6.3, -158.6], [6.9, -164.5]];
const BACK_WALLS = [round([[42.4, -119.3], [103.1, -100.8], [124.4, -99], [137.4, -111.4], [137.4, -150], [42.4, -150]], 0.4), round([[6.5, -159], [8.9, -150.6], [13.2, -145.4], [19.6, -141.2], [28.4, -139.8], [35.6, -141.4], [40, -146], [40, -170], [7, -170]], 0.4)];
/** The covered street beside the trams, and the square. */
const FRONT: Point[] = [[-8.4, 14], [-7.6, -43.7], [2.6, -43.7], [1.4, 17], [5, 19.6], [5.2, 29], [131.4, 29], [132.6, 25.2], [141.6, 25], [140.8, 30.2], [139.6, 34.9], [138.9, 36.8], [136.4, 40], [134.8, 41.4], [131.8, 43.3], [127.6, 45.2], [122.4, 46.5], [116.6, 46.9], [61.9, 45.9], [11.6, 45], [6.9, 44.2], [5.3, 43.6], [1.4, 41.8], [-1.3, 39.7], [-3.7, 37], [-5.3, 34.5], [-7, 30.5], [-8, 27]];
const shaft = holeOver(STAIRS.street, 0.62), FRONT_WALLS = [round([[1.3, 17.2], [5.4, 20], [60, 20], [60, -30], [2.8, -44]], 0.3), wall(5.4, 131.4, 14, 28.9, 0.3), wall(shaft.a - 0.1, shaft.b + 0.1, shaft.c + 0.5, shaft.d, 0.3)];
for (let z = -84; z < 22; z += 8) for (const x of COLUMNS(z)) if (x > -10 && z > -44) FRONT_WALLS.push(post(x, z, 0.5, 0.25));
const ISLE: Point[] = [[-28, 26.8], [-28.3, 40], [-26.6, 43.2], [-24.4, 42.4], [-21.2, 38], [-20.8, 26.8], [-19.6, -46], [-24.8, -46], [-25.6, 5.6]];
const ISLE_WALLS = Array.from({ length: 14 }, (_, i) => -84 + 8 * i).filter(z => z > -46).map(z => post(COLUMNS(z)[0], z, 0.5, 0.2));
const MID: Point[] = [[-10, 52.5], [0.6, 51.7], [46.2, 52.2], [49, 53.8], [50.1, 56.2], [48.9, 58.2], [41.2, 58.1], [37.9, 54.8], [-9, 53.8]], THIN: Point[] = [[-18.4, 66.3], [48.6, 67.3], [48.6, 68.1], [-18.4, 67.5]];
const NEAR: Point[] = [[-30.7, 79.5], [-30.4, 76], [-28.3, 73.6], [-26.6, 73.2], [-9.1, 73.4], [-9.1, 75.6], [45.2, 76.1], [45.2, 74.4], [47.3, 75.4], [48.6, 77], [49, 79.8], [44.6, 79.8], [44.6, 78.7], [-22.4, 77.8], [-26.6, 79.8]], NOSE: Point[] = [[38.6, 73.9], [45.4, 74.2], [45.4, 78.6], [38.6, 78.6]];
const FAR: Point[] = [[56.2, 79.8], [56.3, 76.9], [57.5, 75], [60, 74.2], [70.7, 74.4], [70.7, 76.4], [145.6, 76.6], [148.6, 76.8], [150.4, 79.8]], CORNER: Point[] = [[LEFT, 73.2], [-40.8, 73.9], [-37.2, 74.5], [-36, 76], [-35.9, 79.8], [-40.6, 79.8], [-45.3, 77.4], [LEFT, 77]];

const [CORRIDOR, ROOM, SHAFT] = HALLS, box = ({ a, b, c, d }: typeof ROOM): Point[] => [[a, c], [b, c], [b, d], [a, d]];
const UNDER_WALLS: Wall[] = [];
{
  const h = holeOver(STAIRS.upper);
  // The rail stands round the hole, and the stairs begin at its far side.
  UNDER_WALLS.push(wall(h.a - 0.1, h.b + 0.1, h.c, h.d - 0.5, 0.3), wall(ROOM.a, CORRIDOR.a, 20, ROOM.c, 0.2), wall(ROOM.a, CORRIDOR.a, ROOM.d, 90, 0.2), wall(CORRIDOR.b, ROOM.b, ROOM.d, 90, 0.2), wall(CORRIDOR.b, SHAFT.a, 20, ROOM.c, 0.2), wall(SHAFT.b, ROOM.b, 20, ROOM.c, 0.2));
  for (let z = -56; z < 78; z += 9) for (const x of [-26.4, -8.2]) if (z > -34 || x < -10) UNDER_WALLS.push(post(x, z, 0.5, 0.25));
}
const UP = island('upper'), DOWN = island('lower'), LAND: Point[] = [[STAIRS.upper.x - 3.3, 55], [STAIRS.upper.x + 3.3, 55], [STAIRS.upper.x + 3.3, 65.6], [STAIRS.upper.x - 3.3, 65.6]];
const red = Array.from({ length: 11 }, (_, i) => -34 + 8 * i).filter(z => z < STAIRS.lower.z1 - 1.5 || z > STAIRS.lower.z0 + 1.5).map(z => post(-17, z, 0.5, 0.25)), well = holeOver(STAIRS.lower), { upper, lower, street } = STAIRS;
/** The platforms of the trains, each with the hole of its stairs. */
const platform = (i: number): Floor => {
  const { line } = PLATFORMS[i], up = UPS.find(u => u.i === i), part: Point[][] = [line], stand = stems(DECK.platform, part);
  return { y: DECK.platform, lane: 0.4, walls: [...(up ? [wall(up.hole.a - 0.1, up.hole.b - 0.5, up.hole.c - 0.1, up.hole.d + 0.1, 0.3)] : []), ...stand.map(p => post(p.x, p.z, 0.1, 0.25))], inside: (x, z) => x > BLOCK.x0 + 0.6 && x < BLOCK.x1 && inside(part, 0.55)(x, z) && stand.every(p => Math.abs(p.x - x) > 0.3 || Math.abs(p.z - z) > 0.3) };
};
/** The platforms that people reach: those of tracks 3 to 20. */
export const OWN = PLATFORMS.map((p, i) => ({ i, n: +p.tracks.split(', ')[1] })).filter(p => p.n > 3 && p.n < 22).map(p => p.i);
const HALT = STREET.halt;
export const FLOORS = {
  station: floor([STATION], [HOUSE, ...posts, ...UPS.map(({ z }) => wall(CLIMB.foot + 0.5, CLIMB.top + 0.3, z - CLIMB.w / 2 - 0.1, z + CLIMB.w / 2 + 0.1, 0.3))]),
  isle: floor([ISLE], ISLE_WALLS), south: { ...floor([HALTS[0], REFUGE], [], HALT, 0.2, 0.3), rise: (x, z) => z < 14 ? HALT : STREET.walk },
  front: { ...floor([FRONT], FRONT_WALLS), rise: (x, z) => within([x, z], HALTS[1]) ? HALT : STREET.walk },
  mid: floor([MID], [round([[-20, 54.6], [37.9, 55.2], [41.2, 58.4], [41.2, 70], [-20, 70]], 0.3)]), thin: floor([THIN], [], STREET.walk, 0, 0.1), near: floor([NEAR, NOSE], [], STREET.walk, 0.3), far: floor([FAR], [], STREET.walk, 0.3), corner: floor([CORNER], [], STREET.walk, 0.3),
  north: floor([NORTH], NORTH_WALLS), back: floor([BACK], BACK_WALLS),
  under: floor(HALLS.map(box), UNDER_WALLS, HALL),
  upperMetro: floor([UP.metro, LAND], [...red, wall(well.a - 0.1, well.b + 0.1, well.c, well.d - 0.5, 0.3)], DEEP.upper, 0.4), upperTram: floor([UP.tram], [], lowOf('upper'), 0.3, 0.35),
  lowerMetro: floor([DOWN.metro], [...red, wall(lower.x - lower.w / 2 - 0.1, lower.x + lower.w / 2 + 0.1, lower.z1 + 0.5, lower.z0, 0.3)], DEEP.lower, 0.4), lowerTram: floor([DOWN.tram], [], lowOf('lower'), 0.3, 0.35),
  ...Object.fromEntries(OWN.map(i => [`p${i}`, platform(i)])),
} as Record<FloorId, Floor>;

/** The x of the edge between the two halves of a level's island at z. */
const edgeAt = (l: ReturnType<typeof island>, z: number) => { const [e, f] = l.edge; return e[0] + (f[0] - e[0]) * (z - e[1]) / (f[1] - e[1]); };
const halves = (l: ReturnType<typeof island>, high: FloorId, low: FloorId): Stairs<FloorId>[] => LOWER_STEPS.z.map(z => { const x = edgeAt(l, z), s = l.left ? 1 : -1; return { a: [x - s * 0.7, z], b: [x + s * (LOWER_STEPS.run + 0.35), z], ends: [high, low], w: LOWER_STEPS.w }; });
const STEP = 0.6;
/** All stairs, and the short links between two floors at one height. */
export const CLIMBS: Stairs<FloorId>[] = [
  { a: [street.x, street.z0 - STEP], b: [street.x, street.z1 + STEP], ends: ['front', 'under'], w: street.w },
  { a: [upper.x, upper.z0 + STEP], b: [upper.x, upper.z1 - STEP], ends: ['under', 'upperMetro'], w: upper.w },
  { a: [lower.x, lower.z0 + STEP], b: [lower.x, lower.z1 - STEP], ends: ['upperMetro', 'lowerMetro'], w: lower.w },
  ...halves(UP, 'upperMetro', 'upperTram'), ...halves(DOWN, 'lowerMetro', 'lowerTram'),
  ...UPS.map(({ i, z }): Stairs<FloorId> => ({ a: [CLIMB.top + STEP + 0.3, z], b: [CLIMB.foot - STEP, z], ends: [`p${i}`, 'station'], w: CLIMB.w })),
  { a: [-32.7, -90.2], b: [-32.8, -93.4], ends: ['station', 'north'], w: 2 },
];
/** The ways over all floors. */
export const WAYS = makeRoutes<FloorId>({ floors: FLOORS, links: [], crossings: ZEBRAS, stairs: CLIMBS });
