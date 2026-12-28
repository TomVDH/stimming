// The Drive from North Grandview Highway to William Street: its corners, paint, car parks and roofs. Pure: no three.js here.
// The map gives the streets, the crossings and the houses. What this file adds is read from above and from Street View (2018 to 2026), and nothing is copied.
import { beside, fine, within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, part, STREET } from './dims.ts';
import { CROSS, HOUSES, ZEBRAS } from './map.ts';

/** The street ends here, at the edge of the strip. */
export const END = BLOCK.x1 - 0.5;
const { half, pave } = STREET;

/** A round corner: its radius, how far it reaches along the Drive and into the side street, and the pavement's width there. */
export const CORNER = { r: 4.5, along: 8, into: 8, walk: 3.9 };
/** One corner of a side street with the Drive. x is the side street's kerb, a the way along the Drive from it, and b the side of the Drive. walk is the pavement's width beside the side street. */
export interface Corner { x: number; a: 1 | -1; b: 1 | -1; walk: number }
/** Grandview Park on the west side, from Charles Street to William Street: from x to x. */
export const PARK = { x0: 1050.5, x1: 1140.4 };
// The pavement beside the park is this wide in the two side streets.
const PATH = 2.4;
/** The corners of the straight side streets. The pavement gets narrower where a house stands close, and beside the park. */
export const CORNERS: Corner[] = CROSS.filter(c => !c.open).flatMap(c => (['west', 'east'] as const).flatMap(side => {
  const mid = c[side], b = side === 'east' ? 1 : -1;
  return mid === null || mid > END ? [] : ([-1, 1] as const).map((a): Corner => {
    const x = mid + a * c.wide / 2, near = Math.min(...HOUSES.flatMap(h => h.line).filter(p => p[1] * b > 0 && (p[0] - x) * a > 0).map(p => (p[0] - x) * a));
    return { x, a, b, walk: Math.min(b < 0 && (Math.abs(x - PARK.x0) < 1 && a > 0 || Math.abs(x - PARK.x1) < 1 && a < 0) ? PATH : CORNER.walk, near - 0.15) };
  });
}));
/** The outline of a corner's pavement: round at the kerb, then a leg along each street. */
export function corner({ x, a, b, walk }: Corner, by = 0): Point[] {
  const { r, along, into } = CORNER, z = b * half, at = (u: number, v: number): Point => [x + a * u, z + b * v];
  const arc = Array.from({ length: 9 }, (_, i): Point => { const t = Math.PI / 2 * i / 8; return at(r - (r - by) * Math.cos(t), r - (r - by) * Math.sin(t)); });
  return [...arc, at(along, by), at(along, pave - half), at(walk, pave - half), at(walk, into), at(by, into)];
}

/** The line of North Grandview Highway, from the Drive to the west. */
export const HIGHWAY: Point[] = [[8.9, -0.2], [19.1, -13.2], [37.8, -48.1], [48, -67.2]], KERB = 3.6;
const BIKES: Point[] = [[8.9, -0.2], [14.1, -13.2], [15.4, -16.4], [32.8, -50.5], [41.3, -67.2]];
const strip = (line: Point[], wide: number) => part([...beside(line, -wide), ...beside(line, wide).reverse()], 1, BLOCK.back, 1);
/** North Grandview Highway on the west side: its lane for cars, the path for bicycles, and the low wall between them. */
export const HIGHWAYS = [strip(HIGHWAY.slice(1), KERB), strip(BIKES.slice(1), 2)];
export const WALL: Point[] = fine(beside(HIGHWAY.slice(1), -3.4), 0.5).filter(p => p[1] > BLOCK.back + 1 && p[1] < -17);
/** The pavement at the highway's corners: the brick corner on the north-west, the small one on the south-west, and the east side. */
export const PLAZAS: Point[][] = [
  [[36, -half], [31, -half - 0.3], [28.3, -half - 1.8], [27.1, -half - 4.6], [27.3, -half - 7.5], [32, -30], [34.2, -30], [34.2, -pave], [36, -pave]],
  [[0, -half], [4.4, -half], [6.4, -half - 1.4], [7.6, -half - 4], [9.4, -17], [0, -17]],
  [[14, half], [10.6, half + 0.2], [8.9, half + 1.6], [8.2, half + 4], [0, 27.5], [0, 33.4], [11.6, 13.6], [14, pave]],
];
/** The Drive's roadway is wider at the highway: the ground of the crossing outside the street's own lines. */
export const WIDER: Point[][] = [[[0, half], [11, half], [8.9, half + 1.6], [8.2, half + 4], [0, 27.5]], [[4, -half], [31, -half], [28.3, -half - 1.8], [27.1, -half - 4.6], [24, -16], [8.5, -16], [7.6, -half - 4], [6.4, -half - 1.4]]];

/** The paint. Lines are drawn along the Drive between the crossings. */
export const PAINT = { line: 0.12, lane: 3.4, dash: 3, every: 9, zebra: 2, bar: 0.3, stop: 0.45 };
/** Where the lines along the Drive run: from x to x. */
export const RUNS: [number, number][] = [[31, 146.4], [172, 254], [265, 347.8], [372.8, 449], [473.4, 554], [567.5, 648], [678, 756.5], [769.5, 838.9], [874.6, 938], [951, 1033.6], [1056.9, 1138], [1152, END]];
/** East 1st is the wide street: its middle, half its width, and from where to where its lines run on each side. */
export const WIDE = { x: 662.7, half: 7.5, from: 16, to: 59 };
/** The crossings with two painted lines, cut at the kerbs. */
export const CROSSINGS: Point[][] = ZEBRAS.filter(l => l[0][0] < END && l[l.length - 1][0] > 3).map(l => {
  // A crossing of the Drive stays between its kerbs. One of the highway stays on the wider ground.
  const all = fine(l, 0.25), over = l.some(p => Math.abs(p[1]) < 1), on = all.filter(p => p[0] > 0.4 && (over ? Math.abs(p[1]) < half - 0.6 : Math.abs(p[0] - WIDE.x) < WIDE.half - 0.5 || WIDER.some(w => within(p, w))));
  return on.length > 8 ? [on[0], on[on.length - 1]] : [];
}).filter(l => l.length);
/** The lines where cars wait: from z to z. They keep right. */
export const WAITS: { x: number; from: number; to: number }[] = [{ x: 147.6, from: 0.3, to: half - 0.4 }, { x: 170.9, from: 0.4 - half, to: -0.3 }, { x: 30.4, from: 0.4 - half, to: -0.3 }, { x: 348.7, from: 0.3, to: half - 0.4 }, { x: 372, from: 0.4 - half, to: -0.3 }, { x: 449.9, from: 0.3, to: half - 0.4 }, { x: 472.4, from: 0.4 - half, to: -0.3 }, { x: 648.8, from: 0.3, to: half - 0.4 }, { x: 677.3, from: 0.4 - half, to: -0.3 }, { x: 839.7, from: 0.3, to: half - 0.4 }, { x: 873.8, from: 0.4 - half, to: -0.3 }, { x: 1034.4, from: 0.3, to: half - 0.4 }, { x: 1056.1, from: 0.4 - half, to: -0.3 }];
/** One painted crossing: triangles in three colours, n fields between two points. */
function painted([x0, z0]: Point, [x1, z1]: Point, n: number, k: number): { line: Point[]; hue: 'red' | 'green' | 'white' }[] {
  const w = PAINT.zebra - 0.3, long = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / long, dz = (z1 - z0) / long, at = (s: number, d: number): Point => [x0 + dx * s - dz * d, z0 + dz * s + dx * d];
  return Array.from({ length: n }, (_, i) => {
    const a = i * long / n, b = a + long / n, s = (i + k) % 2 ? w : -w, main = (['red', 'green'] as const)[(i + k) % 2];
    return [{ line: [at(a, s), at(a, -s), at(b, s)], hue: main }, { line: [at(a, -s), at(b, -s), at(b, s)], hue: i % 3 === 1 ? main === 'red' ? 'green' as const : 'red' as const : 'white' as const }];
  }).flat();
}
/** The painted ground between the lines of the crossings at East 4th, East 1st and Charles. */
export const ART = [
  ...[352, 368.9].flatMap((x, k) => painted([x, 0.7 - half], [x, half - 0.7], 6, k)),
  ...[651.6, 674.5].flatMap((x, k) => painted([x, 0.7 - half], [x, half - 0.7], 6, k)), ...[-12.8, 10.8].flatMap((z, k) => painted([656, z], [669.4, z], 6, k)),
  ...[1037.3, 1053.2].flatMap((x, k) => painted([x, 0.7 - half], [x, half - 0.7], 6, k)),
];

/** A car park: its ground, and lines between the bays. Each line goes from a point to a point. yard is true for a concrete ground. */
export interface Lot { ground: Point[]; bays: [Point, Point][]; yard?: boolean }
const rows = (x0: number, x1: number, step: number, z0: number, z1: number): [Point, Point][] => Array.from({ length: Math.round((x1 - x0) / step) + 1 }, (_, i) => { const x = x0 + (x1 - x0) * i / Math.round((x1 - x0) / step); return [[x, z0], [x, z1]]; });
const rowsOver = (x0: number, x1: number, step: number, z0: number, z1: number): [Point, Point][] => rows(Math.min(z0, z1), Math.max(z0, z1), step, x0, x1).map(l => l.map(([z, x]): Point => [x, z]) as [Point, Point]);
export const LOTS: Lot[] = [
  // Behind the long market.
  { ground: [[52, -33], [90, -33.4], [90, -43.2], [45, -43.2], [47.5, -37]], bays: rows(56, 88.5, 2.6, -34.2, -39.2) },
  // The gap between the green house and the low one.
  { ground: [[99.3, -pave], [108.6, -pave], [108.6, -43.2], [99.3, -43.2]], bays: rows(100, 108, 2.7, -37.5, -42.6) },
  // The car park behind the wire fence.
  { ground: [[194.3, 13.2], [214.4, 13.2], [214.4, 41.6], [196.6, 41.6], [196.6, 32], [194.3, 31]], bays: [...Array.from({ length: 7 }, (_, i): [Point, Point] => [[209.4, 15.2 + i * 2.6], [214.2, 15.2 + i * 2.6]]), ...Array.from({ length: 6 }, (_, i): [Point, Point] => [[195, 15.2 + i * 2.6], [199.8, 15.2 + i * 2.6]])] },
  // The yard of the car repair, under its canopy.
  { ground: [[432.4, -11.4], [450, -11.4], [450, -20.7], [432.4, -20.7]], bays: [], yard: true },
  // Behind the tan corner at East 3rd.
  { ground: [[470.4, 30.5], [484, 30.5], [484, 43.6], [470.4, 43.6]], bays: rows(472.6, 483, 2.6, 31, 36) },
  // The yard before the low orange house.
  { ground: [[514.4, -11.6], [523, -11.6], [523, -23.9], [514.4, -23.9]], bays: [], yard: true },
  // Beside the bank at East 1st.
  { ground: [[637.6, -11.8], [651.2, -11.8], [651.2, -47.6], [637.6, -47.6]], bays: rowsOver(645.8, 651, 2.7, -16, -46) },
  // Behind the grey green corner, and behind the shopping centre.
  { ground: [[571.6, 32.8], [601, 32.8], [601, 44.6], [571.6, 44.6]], bays: rows(573, 600, 2.7, 33.4, 38.4) },
  { ground: [[675, -45], [711, -45], [711, -59.4], [675, -59.4]], bays: rows(677, 709.4, 2.7, -46, -51) },
  // Behind the shops on both sides of Grant, and behind the grey house at Kitchener.
  { ground: [[804.8, 43.4], [841, 43], [841, 58.6], [804.8, 59]], bays: rows(807, 839.4, 2.7, 44, 49) },
  { ground: [[874.9, 31.6], [902.4, 34.6], [902.4, 47.6], [874.9, 47.6]], bays: rows(877, 894, 2.8, 34.6, 39.6) },
  { ground: [[907, -47], [914.8, -36.6], [933.6, -36.6], [933.6, -55.4], [907, -55.4]], bays: rows(916, 932, 2.7, -37.4, -42.4) },
  // West of the Drive, Kitchener is a square for people on foot. The road begins behind it.
  { ground: [[937, -11.4], [953.2, -11.4], [953.2, -38], [937, -38]], bays: [], yard: true },
  { ground: [[940, -38], [949, -38], [949, -59.4], [940, -59.4]], bays: [] },
  // Behind the brick flats and the green row, with cars along the walls and the lane. Then behind the shops across the street.
  { ground: [[954.4, -32.2], [984, -32.2], [984, -45.2], [954.4, -45.2]], bays: rowsOver(979, 983.8, 2.6, -44.6, -34.2) },
  { ground: [[984.8, -29.4], [1013.9, -29.4], [1013.9, -45.2], [984.8, -45.2]], bays: [...rowsOver(985, 989.8, 2.6, -44.6, -31.6), ...rowsOver(997, 1001.8, 2.6, -44.6, -34.2)] },
  { ground: [[954.4, 37.2], [988.4, 37.2], [988.4, 46.6], [954.4, 46.6]], bays: rows(957, 986.7, 2.7, 37.6, 42.4) },
];
/** The wire fence before that car park, with its way in. */
export const FENCE: { line: Point[]; high: number; step: number }[] = [{ line: [[194.4, 13], [201.6, 13]], high: 1.8, step: 2.4 }, { line: [[206.8, 13], [214.4, 13]], high: 1.8, step: 2.5 }];

/** Lines between the bays on the roof of the low house at the highway: cars park there. */
export const DECK: [Point, Point][] = [...rows(17, 41, 2.7, 13.6, 18.2), ...rows(17, 44, 2.7, 27, 31.6), ...rows(11, 44, 2.75, 33, 37.4)];
/** Terraces, tables and benches before the houses: from x to x, the side, and how far from the middle of the Drive a walker may go there. */
export const TERRACES: { from: number; to: number; side: 1 | -1; far: number }[] = [
  { from: 260.5, to: 266, side: 1, far: 10.3 }, { from: 273.2, to: 283.6, side: 1, far: 10 }, { from: 294, to: 300.4, side: 1, far: 9.9 }, { from: 391, to: 397, side: 1, far: 10 }, { from: 418.6, to: 422.2, side: 1, far: 9.6 }, { from: 471, to: 476, side: 1, far: 10.6 }, { from: 530.2, to: 540.5, side: 1, far: 10.1 }, { from: 546.6, to: 550.6, side: 1, far: 10.4 },
  { from: 414.4, to: 416.5, side: -1, far: 9.6 }, { from: 483.8, to: 487.6, side: -1, far: 10.1 },
  { from: 576.4, to: 580.6, side: -1, far: 10.2 }, { from: 582, to: 590.4, side: -1, far: 10.2 }, { from: 646.2, to: 650.8, side: 1, far: 9.9 },
  { from: 800.6, to: 811.4, side: -1, far: 9.4 }, { from: 886.8, to: 893.6, side: -1, far: 10.2 }, { from: 928.6, to: 935, side: -1, far: 10 }, { from: 805.4, to: 841.6, side: 1, far: 9.3 },
  { from: 985.6, to: 1010, side: -1, far: 9.6 }, { from: 953, to: 966.4, side: 1, far: 9.4 }, { from: 977, to: 984.4, side: 1, far: 9.9 }, { from: 1070.6, to: 1088, side: 1, far: 9.5 }, { from: 1105.4, to: 1125, side: 1, far: 9.6 },
];

/** A house with a lower and an upper part: a point in it, the height of the low part, and the outline and height of the upper one. */
export const STEPS: { at: Point; low: number; line: Point[]; high: number }[] = [
  // The brick flats: the top floor stands back behind a strip of garden.
  { at: [100, 25], low: 9.6, line: [[70.1, 16.7], [121.1, 16.2], [121.2, 19.7], [123.3, 19.7], [123.4, 33.6], [121.1, 33.6], [121.1, 34.7], [118.4, 34.7], [118.4, 36.5], [77.3, 36.9], [77.3, 34.8], [70.3, 34.9]], high: 12.2 },
  // The blue hall: a lower front, and the big roof behind it.
  // The plant shop: its brick house behind the low roof at the corner.
  { at: [785, -20], low: 4.7, line: [[791.8, -37.4], [781.9, -37.4], [781.9, -19], [780.2, -19], [780.2, -10.9], [791.8, -10.9]], high: 7.6 },
  // The long white house: its upper floors stand back between two towers.
  { at: [820, 30], low: 4.9, line: [[804.5, 42.2], [804.4, 11.7], [810.3, 11.7], [810.3, 17], [834.6, 17], [834.6, 11.6], [840.9, 11.6], [841, 41.9]], high: 11.9 },
  { at: [138, -26], low: 10.4, line: [[148, -16.4], [128.9, -16.3], [128.8, -40.5], [147.9, -40.6]], high: 13.2 },
  // The dark flats at Charles: the two upper floors stand back behind their balconies.
  { at: [1075, 20], low: 7.1, line: [[1054.4, 37.3], [1054.4, 13.4], [1094.7, 13.3], [1094.7, 29], [1091.7, 29], [1091.7, 35.6], [1090.4, 37.2]], high: 12.5 },
  // The orange house: its upper floor stands back behind a roof terrace.
  { at: [1115, 20], low: 3.95, line: [[1107, 15], [1121.4, 15], [1121.4, 24.6], [1107, 24.6]], high: 7.4 },
];
/** Red parasols with tables stand at the kerb before the orange house. On the real street they stand on a deck on the road. */
export const PARASOLS: Point[] = [[1108, 8.9], [1111.4, 8.9], [1114.5, 8.9], [1120.4, 8.9], [1123.6, 8.9]];
/** A point in each house of segment 1 that has its own look (scene/houses1.ts). */
export const PLACES = {
  market: [60, -20], black: [84, -20], green: [94, -20], pale: [114, -20], yellow: [124, -15], hall: [138, -26], long: [190, -24], blueAwning: [215, -22], shingles: [225, -22], whiteBrick: [235, -22], twoShops: [245, -22],
  closed: [25, 25], flats: [100, 25], fruitShop: [132, 25], coffee: [144, 25], office: [180, 25], pink: [218, 25], blue: [226, 25], garage: [255, 30],
} satisfies Record<string, Point>;
/** The same for segment 2 (scene/houses2.ts). */
export const PLACES2 = {
  terrace: [283, -20], twoAwnings: [301, -20], longFlats: [330, -20], greyCorner: [378, -20], ribbed: [395, -20], rough: [405, -20], brownBrick: [417, -20], brownTwin: [427, -20], repair: [441, -30], awningRow: [490, -20], orangeHut: [519, -35], greyBoards: [528, -20], greenTiles: [542, -20],
  pinkCorner: [267, 20], concrete: [284, 20], blackHouse: [299, 20], fiveShops: [330, 20], copper: [350, 15], navyAwnings: [365, 15], darkBrick: [397, 20], lilac: [408, 20], yellowRed: [418, 15], blackShop: [426, 15], laundry: [432, 20], tealCorner: [443, 20], tanBoards: [480, 20], blackBarrel: [495, 20], whiteBoards: [505, 20], porch: [515, 20], blackLow: [525, 20], glassTop: [535, 20], balcony: [546, 20],
} satisfies Record<string, Point>;
/** The same for segment 3 (scene/houses3.ts). */
export const PLACES3 = {
  roundAwnings: [576, -20], yellowTiles: [586, -20], brickPair: [601, -20], redHood: [616, -20], bank: [629, -20], centre: [730, -20],
  sageCorner: [580, 20], blackLow: [596, 20], greenMarket: [611, 20], whiteBays: [627, 20], redShop: [637, 20], redBays: [647, 20],
  brickCorner: [679, 20], stoneFoot: [688, 20], tealTrim: [698, 20], greenStalls: [708, 20], blackTiles: [718, 20], blueBays: [728, 20], blueFoot: [738, 20], greenBarrel: [748, 20],
} satisfies Record<string, Point>;
/** The same for segment 4 (scene/houses4.ts). */
export const PLACES4 = {
  plantShop: [785, -15], darkRibs: [796, -20], yellowArch: [806, -20], greyBays: [821, -20], creamBays: [831, -20], peach: [840, -20], brickArches: [849, -20], starAwning: [880, -20], orangeLow: [890, -20], whiteBrick: [900, -20], creamBoards: [909, -20], greyWood: [926, -20],
  yellowBrick: [779, 20], darkBoards: [789, 20], brownBoards: [799, 20], whiteLong: [820, 30], slateTrim: [867, 13], brownArches: [885, 20], yellowPink: [899, 20], slantShops: [908, 20], blackWhite: [920, 20], redBrick: [931, 20],
} satisfies Record<string, Point>;
/** The same for segment 5 (scene/houses5.ts). The hut stands in the park. */
export const PLACES5 = {
  brickFlats: [970, -20], greenRow: [1000, -20], lowWhite: [1019, -20], cornerBays: [1029, -20], hut: [1127, -23], greyCorner: [1160, -20],
  whiteCorner: [960, 20], copperEdge: [980, 20], whiteMarket: [1000, 20], pleats: [1015, 15], fireStair: [1027, 20], darkFlats: [1075, 20], darkRibs: [1100, 20], orangePorch: [1115, 20], limeTwin: [1130, 20], pinkCorner: [1160, 20],
} satisfies Record<string, Point>;
/** The sides of a house that one may see: its front on the Drive, and the sides to the south and to the north. left and right are as one sees them from outside. */
export function fronts(line: readonly Point[]): { name: 'front' | 'south' | 'north'; left: Point; right: Point }[] {
  const side = Math.sign(line.reduce((s, p) => s + p[1], 0)), edges = line.map((p, i) => [p, line[(i + 1) % line.length]] as const), flat = ([p, q]: readonly [Point, Point]) => Math.abs(p[0] - q[0]) > Math.abs(p[1] - q[1]);
  const long = ([p, q]: readonly [Point, Point]) => Math.hypot(p[0] - q[0], p[1] - q[1]), best = (list: typeof edges, far: (e: readonly [Point, Point]) => number) => list.length ? list.reduce((a, b) => long(b) - 2 * far(b) > long(a) - 2 * far(a) ? b : a) : null;
  const near = Math.min(...line.map(p => p[1] * side)), x0 = Math.min(...line.map(p => p[0])), x1 = Math.max(...line.map(p => p[0])), mid = (e: readonly [Point, Point], k: 0 | 1) => (e[0][k] + e[1][k]) / 2;
  const sort = (e: readonly [Point, Point], k: 0 | 1, up: boolean) => (e[0][k] < e[1][k]) === up ? { left: e[0], right: e[1] } : { left: e[1], right: e[0] };
  const f = best(edges.filter(flat), e => 6 * Math.abs(mid(e, 1) * side - near)), s = best(edges.filter(e => !flat(e)), e => 6 * Math.abs(mid(e, 0) - x0)), n = best(edges.filter(e => !flat(e)), e => 6 * Math.abs(mid(e, 0) - x1));
  return [...f ? [{ name: 'front' as const, ...sort(f, 0, side < 0) }] : [], ...s ? [{ name: 'south' as const, ...sort(s, 1, true) }] : [], ...n ? [{ name: 'north' as const, ...sort(n, 1, false) }] : []];
}
