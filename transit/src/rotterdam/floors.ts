// Where people can walk: the square and its pavements, the hall, the platforms, and the stairs and doors between them. Pure: no three.js here.
import { foot, makeRoutes, post, round, top, wall } from '../../../shared/diorama/routes.js';
import type { Floor, Stairs, Wall } from '../../../shared/diorama/routes.js';
import type { Flight } from '../../../shared/diorama/flights.js';
import { path, within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, DAM, FLIGHTS, METRO_Y, NORTH, PLATFORMS, STAIRS_Z, STEPS, WALK } from './dims.ts';
import type { Steps } from './dims.ts';
import { columnsAt } from './glass.ts';
import { CANOPIES, ENTRY, PAVED, STANDS, TREES } from './map.ts';
import { BEDS, groundY, LAWNS, PLANTERS, ROAD_SIGNS, SPANS } from './streets.ts';
import { ZEBRAS } from './zebras.ts';
import type { FloorId } from './zebras.ts';

/** People keep this far from an edge. */
const EDGE = 0.4, { x0, x1 } = BLOCK, L = x0 + 0.5, R = x1 - 0.5;
const box = (a: number, b: number, c: number, d: number): Point[] => [[a, c], [b, c], [b, d], [a, d]];
/** The trees, the poles and the signs. */
const STEMS: Point[] = [...TREES, ...SPANS.flat(), ...ROAD_SIGNS.map((s): Point => [s.x, s.z])];
/** Remembers the answers for squares of 0.2 m, since the crowd asks for the same places again and again. */
function remember(ask: (x: number, z: number) => boolean, lines: readonly (readonly Point[])[]): Floor['inside'] {
  const all = lines.flat(), a = Math.min(...all.map(p => p[0])), c = Math.min(...all.map(p => p[1])), n = Math.ceil((Math.max(...all.map(p => p[0])) - a) * 5) + 1, m = Math.ceil((Math.max(...all.map(p => p[1])) - c) * 5) + 1, known = new Uint8Array(n * m);
  return (x, z) => {
    const i = Math.floor((x - a) * 5), k = Math.floor((z - c) * 5);
    if (i < 0 || k < 0 || i >= n || k >= m) return false;
    return (known[k * n + i] ||= ask(a + (i + 0.5) / 5, c + (k + 0.5) / 5) ? 2 : 1) === 2;
  };
}
/** A wall with three sides round a square post. It gives fewer corners to walk by. */
const column = (x: number, z: number, half: number, pad = 0.2) => { const r = half * 2.1; return round([[x + r, z], [x - r / 2, z + r * 0.87], [x - r / 2, z - r * 0.87]], pad); };
/** A floor: its outlines, what stands on it, and its height. stems adds the trees and the poles on it. */
function floor(lines: readonly (readonly Point[])[], walls: Wall[] = [], { y = 0, lane = 0.5, edge = EDGE, rise, stems = true }: { y?: number; lane?: number; edge?: number; rise?: Floor['rise']; stems?: boolean } = {}): Floor {
  const inAny = (x: number, z: number) => lines.some(l => within([x, z], l)), own = stems ? STEMS.filter(([x, z]) => inAny(x, z)) : [];
  return { y, lane, rise, walls: [...walls, ...own.map(([x, z]) => column(x, z, 0.12))], inside: remember((x, z) => ([[0, 0], [edge, 0], [-edge, 0], [0, edge], [0, -edge]] as const).every(([u, v]) => inAny(x + u, z + v)), lines) };
}

/** The glass and the bench under each roof of the tram stop. */
const GLASS: Wall[] = CANOPIES.map(l => {
  const [p, q] = Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]) < 5 ? [[0, 1], [2, 3]] : [[0, 3], [1, 2]], mid = ([i, j]: number[]): Point => [(l[i][0] + l[j][0]) / 2, (l[i][1] + l[j][1]) / 2], way = path([mid(p), mid(q)]);
  const at = (s: number, off: number): Point => { const { x, z, turn } = way.at(s); return [x - Math.sin(turn) * off, z + Math.cos(turn) * off]; };
  return round([at(3, -0.05), at(way.long - 3, -0.05), at(way.long - 3, 0.6), at(3, 0.6)], 0.2);
});
const glassIn = (l: readonly Point[]) => GLASS.filter((_, i) => within([CANOPIES[i].reduce((s, p) => s + p[0], 0) / 4, CANOPIES[i].reduce((s, p) => s + p[1], 0) / 4], l));
/** A tram platform is this high. */
const STAND = 0.28, onStand = (x: number, z: number) => [...STANDS, ...CANOPIES].some(l => within([x, z], l));

/** The square with all that joins it: past the bus station, beside the office block, and along the Weena. */
const SQUARE: Point[] = [
  [L - 0.4, 30.4], [123.4, 30.4], [123.4, 45], [129.3, 113.1], [195.2, 114.9], [206.2, 61.1], [236, 58], [236, 77.5], [226, 87.5], [221.6, 99], [221.6, 103.3], [209.2, 170.2], [208.4, 174], [204.3, 193], [199, 195.9], [186, 197.3], [175, 198.2], [165, 197.9], [155, 196.8],
  [133, 192.4], [127.5, 194], [119.8, 193.7], [119.8, 190.8], [108, 188.6], [L - 0.4, 188.2], [L - 0.4, 180], [95, 180.2], [99.3, 178.9], [102.7, 175.6], [103.2, 168.9], [106.2, 168.2], [105.4, 159.8], [101.8, 160.4], [99, 146], [100.3, 144], [97.4, 132.6], [92.4, 97], [84.8, 95.9], [L - 0.4, 95.9],
  [L - 0.4, 91.6], [90.2, 91.6], [95.2, 90.7], [97.6, 89.3], [99.8, 87.3], [99.9, 64], [96.4, 60], [92, 58.2], [89, 53.9], [76, 53.9], [73.7, 55.7], [33.2, 55.7], [30.8, 53.9], [15.7, 53.9], [13.4, 55.7], [L - 0.4, 55.7],
];
const well = ({ a, b, wide }: Steps): Wall => {
  // The side where the stairs begin stays open.
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], w = wide / 2 + 0.1, at = (s: number, k: number): Point => [a[0] + u[0] * s - u[1] * k, a[1] + u[1] * s + u[0] * k];
  return round([at(0.7, -w), at(l + 0.2, -w), at(l + 0.2, w), at(0.7, w)], 0.4);
};
const DOWN = STEPS.filter(s => s.high === 0);
const SQUARE_WALLS: Wall[] = [
  // The office block, the bus station with its roads, and the hall.
  round([[-20, 95.6], [85, 95.6], [91.6, 97.2], [105.4, 159.8], [105.8, 167.8], [102.6, 174], [98.8, 178.6], [94.7, 179.8], [-20, 179.8]], 0.4), round([[-20, 55.7], [73.7, 55.7], [92, 58.2], [96.3, 60], [99.6, 64], [99.6, 87.2], [97.5, 89.3], [90.2, 91.5], [-20, 91.5]], 0.4),
  round([[123.9, 20], [123.9, 45], [129.8, 112.7], [194.9, 114.4], [205.8, 60.6], [205.8, 20]]), wall(205.8, 238, 20, 57.5),
  // The slope beside the station: its lawns, its racks and the boxes with plants.
  ...LAWNS.map(i => round(PAVED[i].line, 0.3)), wall(2.2, 60, 31.2, 36), wall(61.2, 91.2, 31.2, 36), wall(24.6, 58.4, 37.8, 40.2), wall(61.6, 89.8, 37.8, 40.2), ...PLANTERS.map(([a, b, c, d]) => wall(a, b, c, d, 0.4)),
  // The square: the entrance of the bicycle park, the beds, the stairs to the metro, and the hall's two feet.
  round(ENTRY), ...BEDS.map(i => PAVED[i].line).filter(l => l.every(p => p[1] > 180 && p[1] < 200)).map(l => round(l, 0.45)), well(DOWN[2]), post(124.6, 112, 1.2), post(203, 139.8, 1.8),
  // The trams: beside the platform, the curve to the north-east, and the tracks to the south.
  round([[221.7, 103.3], [209.3, 170.4], [250, 170.4], [250, 103.3]], 0.3), round([[221.7, 103.3], [221.7, 99], [226.2, 87.7], [240, 77], [250, 75], [250, 103.3]], 0.3), round([[209.2, 170.4], [204.4, 196], [204, 215], [250, 215], [250, 170.4]], 0.3),
  round([[95, 188.7], [107.5, 188.7], [119.6, 191], [119.6, 200], [95, 200]], 0.2), ...glassIn([[200, 171], [212, 171], [224, 102], [215, 102]]),
];

/** The two flights side by side on each landing, as one. */
const PAIRS = FLIGHTS.filter((_, i) => !(i % 2)).map((f, i) => ({ ...f, z: STAIRS_Z[i >> 1], w: 5.1 }));
/** The hall, the passage under the tracks with its landings, and the ground at the north entrance. */
const LANDING = 3.2, HALL: Point[][] = [
  [[124.2, 45], [130.2, 112.4], [194.6, 114], [205.4, 60.5], [205.2, 56.2], [177.5, 45.2], [172, 38], [142, 38], [140, 45.2]], box(144, 170, -120, 46), ...STAIRS_Z.map(z => box(PASS(0), PASS(1), z - LANDING, z + LANDING)), box(108, 181, BLOCK.back + 0.4, -119.8),
];
function PASS(i: 0 | 1) { return i ? 184.8 : 129.2; }
const hallY = (x: number, z: number) => z < -119.5 ? NORTH : z < 26.1 ? DAM.floor : z < 39 && x > 144 && x < 170 ? DAM.floor * (39 - z) / 12.9 : 0;
const HALL_WALLS: Wall[] = [
  round([[124, 27], [143.6, 27], [143.6, 39], [140, 45.1], [124, 45.1]], 0.4), round([[170.4, 27], [170.4, 39], [177.5, 45.2], [205.4, 56.2], [205.4, 27]], 0.4), well(DOWN[0]), well(DOWN[1]),
  // The shops between the landings.
  ...[...STAIRS_Z].reverse().flatMap((z, i, l) => { const from = z + LANDING, to = (l[i + 1] ?? 30) - LANDING; return to > from + 0.2 ? [wall(120, 144, from, to, 0.3), wall(170, 194, from, to, 0.3)] : []; }),
  wall(100, 144, -119.6, STAIRS_Z[6] - LANDING, 0.3), wall(170, 200, -119.6, STAIRS_Z[6] - LANDING, 0.3),
  ...Array.from({ length: 15 }, (_, i) => -114 + 9.2 * i).flatMap(z => [150.5, 163.5].map(x => column(x, z, 0.35))),
  ...PAIRS.map(f => foot(f)),
];

/** The stairs from the walkway end here on each platform. */
const FOOT = WALK.foot + 0.6;
const platform = (i: number): Floor => {
  const p = PLATFORMS[i], z = STAIRS_Z[i];
  return floor([box(p.x0 + 0.5, p.x1 - 0.5, p.back, p.front)], [
    ...PAIRS.slice(2 * i, 2 * i + 2).map(f => top(f, 2.95)), ...columnsAt().filter(c => !c.over && c.x < p.x1).map(c => column(c.x, z, 0.42)),
    // The stairs from the walkway, and the columns under it.
    wall(WALK.x0 + 0.8, WALK.foot, z - 1.4, z + 1.4, 0.3),
  ], { y: DAM.platform, lane: 0.4, edge: 0.45, stems: false });
};

const BUS: Point[] = [[L - 0.4, 67.4], [10, 68.1], [22, 69.1], [34, 68.2], [46, 67.6], [66, 67.5], [76, 65.4], [84, 64.4], [89.2, 66.8], [92.4, 70.4], [93, 74], [92.7, 79], [90, 82.4], [84, 83.4], [70, 82.4], [58, 81.4], [46, 82.6], [34, 82], [16, 80.8], [-2, 81], [L - 0.4, 80.4]];
const B: Point[] = [[225.1, 104], [227.8, 104.5], [215.3, 171.4], [212.6, 170.9]], C: Point[] = [[233.9, 105.7], [236.4, 106.2], [223.9, 173], [221.5, 172.6]], EAST: Point[] = [[239.8, 106.8], [R + 0.4, 106.8], [R + 0.4, 186.4], [238, 187.2], [230.6, 188.4], [229.2, 180], [227.4, 173.7]];
const bed = (i: number) => round(PAVED[BEDS[i]].line, 0.45);
/** The floors of the stops lie on one height. The hall, the square and the last platform have more than one. */
export const FLOORS = {
  square: floor([SQUARE], SQUARE_WALLS, { rise: (x, z) => x < 98 ? groundY([x, z]) : x > 204 && onStand(x, z) ? STAND : 0 }),
  hall: floor(HALL, HALL_WALLS, { rise: hallY, stems: false }),
  standB: floor([B], glassIn(B), { y: STAND, lane: 0.15, edge: 0.3 }), standC: floor([C], glassIn(C), { y: STAND, lane: 0.15, edge: 0.3 }),
  east: floor([EAST], glassIn([[241, 104], [246, 104], [234, 178], [227, 176]]), { rise: (x, z) => onStand(x, z) ? STAND : 0 }),
  bus: floor([BUS], [round([[72.6, 78.2], [82.5, 80.7], [84.1, 73.9], [74.2, 71.4]], 0.4), wall(85, 90.4, 72.4, 77.2, 0.4), ...[[30.2, 38.1, 75.4], [45.1, 53.2, 74.2], [-20, -2.3, 74.2]].map(([a, b, m]) => wall(a, b, m - 0.7, m + 0.7, 0.3))]),
  middle: floor([[[119.6, 198.3], [127.4, 198.4], [127.4, 224.4], [119.2, 224.8]]]),
  centre: floor([[[155.4, 203.8], [170, 204.4], [187.2, 204.4], [185.2, 212], [183, 219.6], [170, 220.2], [159.6, 220.7], [157.6, 212]]]),
  southWest: floor([[[106.2, 229.8], [127.6, 229.2], [133, 231.2], [139.4, 234.2], [141, 234.6], [141, 239.6], [L - 0.4, 239.6], [L - 0.4, 237], [106.2, 236.8]]], [wall(-20, 106, 225, 236.9, 0.3)]),
  south: floor([[[146.6, 236.6], [146.6, 231.6], [152, 230.2], [158, 229.1], [165, 228.2], [178, 227.8], [190, 228], [190, 232], [188, 239.7], [147.6, 239.7]]], [bed(4), bed(5)]),
  // Nobody sees the metro's hall, so it needs no outline of its own.
  metro: floor([box(20, 215, 50, 155)], [], { y: METRO_Y.hall, stems: false }),
  walkway: floor([box(WALK.x0, WALK.x1, WALK.back, WALK.front)], [], { y: WALK.floor, stems: false }),
  ...Object.fromEntries(PLATFORMS.map((_, i) => [`p${i}`, platform(i)])),
} as Record<FloorId, Floor>;

/** The doors in the glass of the hall: the middle of each on the glass, and the way in. */
const FRONT = (x: number): Point => [x, 112.6 + (x - 129.9) * 1.7 / 64.9];
export const DOORS: { at: Point; into: Point }[] = [...[144.2, 157.2, 170.2, 183.2].map(x => ({ at: FRONT(x), into: [0.026, -1] as Point })), { at: [126.84, 77.45], into: [0.996, -0.087] }, { at: [199.73, 89.96], into: [-0.98, -0.198] }];
/** How far in front of a door people come to it, how wide it is, and how high. */
export const DOOR = { step: 1.5, wide: 2.6, high: 2.6 };
/** All stairs, and the doors, which join two floors at one height. */
export const CLIMBS: Stairs<FloorId>[] = [
  ...DOORS.map(({ at: [x, z], into: [u, v] }): Stairs<FloorId> => ({ a: [x - u * DOOR.step, z - v * DOOR.step], b: [x + u * DOOR.step, z + v * DOOR.step], ends: ['square', 'hall'], w: DOOR.wide })),
  ...DOWN.map(({ a, b, wide }, i): Stairs<FloorId> => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l * 0.6, (b[1] - a[1]) / l * 0.6]; return { a: [a[0] - u[0], a[1] - u[1]], b: [b[0] + u[0], b[1] + u[1]], ends: [(['hall', 'hall', 'square', 'bus'] as const)[i], 'metro'], w: wide }; }),
  ...STAIRS_Z.map((z, i): Stairs<FloorId> => ({ a: [WALK.x1 - 0.6, z], b: [FOOT, z], ends: ['walkway', `p${i}`], w: 2.2 })),
];
/** The ways over all floors. */
export const WAYS = makeRoutes<FloorId>({ floors: FLOORS, links: FLIGHTS.map((f, i): [Flight, FloorId, FloorId] => [f, `p${i >> 2}`, 'hall']), crossings: ZEBRAS, stairs: CLIMBS });
