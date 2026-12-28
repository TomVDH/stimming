// Segment 1 of the Drive, from North Grandview Highway to East 5th: its corners, paint, car parks and roofs. Pure: no three.js here.
// The map gives the streets, the crossings and the houses. What this file adds is read from above and from Street View (July 2024), and nothing is copied.
import { beside, fine, within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, part, STREET } from './dims.ts';
import { CROSS, HOUSES, ZEBRAS } from './map.ts';

/** The segment ends here, past the corners of East 5th. */
export const END = 272;
const { half, pave } = STREET;
/** A house counts to the segment by its middle. */
export const own = (line: readonly Point[]) => line.reduce((s, p) => s + p[0], 0) / line.length < 262;

/** A round corner: its radius, how far it reaches along the Drive and into the side street, and the pavement's width there. */
export const CORNER = { r: 4.5, along: 8, into: 8, walk: 3.9 };
/** One corner of a side street with the Drive. x is the side street's kerb, a the way along the Drive from it, and b the side of the Drive. walk is the pavement's width beside the side street. */
export interface Corner { x: number; a: 1 | -1; b: 1 | -1; walk: number }
/** The corners of the straight side streets. The pavement gets narrower where a house stands close. */
export const CORNERS: Corner[] = CROSS.filter(c => !c.open).flatMap(c => (['west', 'east'] as const).flatMap(side => {
  const mid = c[side], b = side === 'east' ? 1 : -1;
  return mid === null || mid > END ? [] : ([-1, 1] as const).map((a): Corner => {
    const x = mid + a * c.wide / 2, near = Math.min(...HOUSES.flatMap(h => h.line).filter(p => p[1] * b > 0 && (p[0] - x) * a > 0).map(p => (p[0] - x) * a));
    return { x, a, b, walk: Math.min(CORNER.walk, near - 0.15) };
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
export const RUNS: [number, number][] = [[31, 146.4], [172, 254]];
/** The crossings with two painted lines, cut at the kerbs. */
export const CROSSINGS: Point[][] = ZEBRAS.filter(l => l[0][0] < END && l[l.length - 1][0] > 3).map(l => {
  // A crossing of the Drive stays between its kerbs. One of the highway stays on the wider ground.
  const all = fine(l, 0.25), over = l.some(p => Math.abs(p[1]) < 1), on = all.filter(p => p[0] > 0.4 && (over ? Math.abs(p[1]) < half - 0.6 : WIDER.some(w => within(p, w))));
  return on.length > 8 ? [on[0], on[on.length - 1]] : [];
}).filter(l => l.length);
/** The lines where cars wait: from z to z. They keep right. */
export const WAITS: { x: number; from: number; to: number }[] = [{ x: 147.6, from: 0.3, to: half - 0.4 }, { x: 170.9, from: 0.4 - half, to: -0.3 }, { x: 30.4, from: 0.4 - half, to: -0.3 }];

/** A car park: its ground, and lines between the bays. Each line goes from a point to a point. */
export interface Lot { ground: Point[]; bays: [Point, Point][] }
const rows = (x0: number, x1: number, step: number, z0: number, z1: number): [Point, Point][] => Array.from({ length: Math.round((x1 - x0) / step) + 1 }, (_, i) => { const x = x0 + (x1 - x0) * i / Math.round((x1 - x0) / step); return [[x, z0], [x, z1]]; });
export const LOTS: Lot[] = [
  // Behind the long market.
  { ground: [[52, -33], [90, -33.4], [90, -43.2], [45, -43.2], [47.5, -37]], bays: rows(56, 88.5, 2.6, -34.2, -39.2) },
  // The gap between the green house and the low one.
  { ground: [[99.3, -pave], [108.6, -pave], [108.6, -43.2], [99.3, -43.2]], bays: rows(100, 108, 2.7, -37.5, -42.6) },
  // The car park behind the wire fence.
  { ground: [[194.3, 13.2], [214.4, 13.2], [214.4, 41.6], [196.6, 41.6], [196.6, 32], [194.3, 31]], bays: [...Array.from({ length: 7 }, (_, i): [Point, Point] => [[209.4, 15.2 + i * 2.6], [214.2, 15.2 + i * 2.6]]), ...Array.from({ length: 6 }, (_, i): [Point, Point] => [[195, 15.2 + i * 2.6], [199.8, 15.2 + i * 2.6]])] },
];
/** The wire fence before that car park, with its way in. */
export const FENCE: { line: Point[]; high: number; step: number }[] = [{ line: [[194.4, 13], [201.6, 13]], high: 1.8, step: 2.4 }, { line: [[206.8, 13], [214.4, 13]], high: 1.8, step: 2.5 }];

/** Lines between the bays on the roof of the low house at the highway: cars park there. */
export const DECK: [Point, Point][] = [...rows(17, 41, 2.7, 13.6, 18.2), ...rows(17, 44, 2.7, 27, 31.6), ...rows(11, 44, 2.75, 33, 37.4)];
/** A house with a lower and an upper part: a point in it, the height of the low part, and the outline and height of the upper one. */
export const STEPS: { at: Point; low: number; line: Point[]; high: number }[] = [
  // The brick flats: the top floor stands back behind a strip of garden.
  { at: [100, 25], low: 9.6, line: [[70.1, 16.7], [121.1, 16.2], [121.2, 19.7], [123.3, 19.7], [123.4, 33.6], [121.1, 33.6], [121.1, 34.7], [118.4, 34.7], [118.4, 36.5], [77.3, 36.9], [77.3, 34.8], [70.3, 34.9]], high: 12.2 },
  // The blue hall: a lower front, and the big roof behind it.
  { at: [138, -26], low: 10.4, line: [[148, -16.4], [128.9, -16.3], [128.8, -40.5], [147.9, -40.6]], high: 13.2 },
];
/** A point in each house that has its own look (scene/houses1.ts). */
export const PLACES = {
  market: [60, -20], black: [84, -20], green: [94, -20], pale: [114, -20], yellow: [124, -15], hall: [138, -26], long: [190, -24], blueAwning: [215, -22], shingles: [225, -22], whiteBrick: [235, -22], twoShops: [245, -22],
  closed: [25, 25], flats: [100, 25], fruitShop: [132, 25], coffee: [144, 25], office: [180, 25], pink: [218, 25], blue: [226, 25], garage: [255, 30],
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
