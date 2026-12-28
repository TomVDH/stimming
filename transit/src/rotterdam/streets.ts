// What lies and stands on the streets: paint, kerbs, beds, racks, shelters, signs, and the wires of the trams. Pure: no three.js here.
// The places are measured on the air picture and the city's own map (PDOK). A line that says guess is a guess.
import type { RoadSign } from '../boards.ts';
import { beside, fine, nearest, path, within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, STREET, TUBE, zOf } from './dims.ts';
import { ENTRY, PAVED, TRAMS, TUBES } from './map.ts';

const shift = (l: readonly Point[], z: number): Point[] => l.map(p => [p[0], p[1] + z]);
const between = (a: readonly Point[], b: readonly Point[], n: number): Point[][] => Array.from({ length: n }, (_, i) => a.map((p, k): Point => { const t = n > 1 ? i / (n - 1) : 0; return [p[0] + (b[k][0] - p[0]) * t, p[1] + (b[k][1] - p[1]) * t]; }));

/** A crossing: the middle of each white bar. The bars lie along the way of the cars. */
export interface Bars { name: string; bars: Point[][] }
const NORTH_BAR: Point[] = [[153.6, 197.1], [160, 198.1], [170, 198.75], [178, 198.7], [186, 198.2]];
const SOUTH_BAR: Point[] = [[159.7, 221.1], [168, 220.5], [181.7, 220]], SOUTH_PATH: Point[] = [[160.8, 224.8], [170, 224.2], [180.6, 224.1]];
export const CROSSINGS: Bars[] = [
  { name: 'west, north road', bars: between([[119.9, 194], [127.8, 194.9]], [[119.9, 197.1], [127.8, 198]], 4) },
  { name: 'west, south road', bars: between([[119.5, 225.7], [127.4, 224.9]], [[119.5, 228.7], [127.4, 227.9]], 4) },
  { name: 'square, north cycle path', bars: [0, 1.05].map(z => shift(NORTH_BAR, z)) },
  { name: 'square, north road', bars: [3, 4.2, 5.3].map(z => shift(NORTH_BAR, z)) },
  { name: 'square, south road', bars: [0, 1, 1.95].map(z => shift(SOUTH_BAR, z)) },
  { name: 'square, south cycle path', bars: [0, 1, 1.95, 2.85].map(z => shift(SOUTH_PATH, z)) },
  { name: 'south-west street', bars: between([[139.4, 232.6], [142.6, 236.9]], [[144.3, 231.8], [145.7, 236.4]], 6) },
  { name: 'south-east street', bars: between([[206.3, 230.9], [204.5, 236.4]], [[211.6, 232.2], [209.6, 237.2]], 6) },
  { name: 'east, north road', bars: between([[232.3, 193.5], [246, 193.3]], [[232.3, 196.7], [246, 196.5]], 4) },
  { name: 'east, south road', bars: between([[232.3, 228.2], [245.3, 228.2]], [[232.3, 230.1], [245.3, 230.3]], 3) },
  { name: 'bus station', bars: between([[93, 69.5], [94.3, 73.7]], [[99.2, 69.7], [99.4, 73.9]], 7) },
];
export const BAR = 0.5;

/** A painted line: its middle, its width, and dashes as metres of paint and of road. */
export interface Paint { line: Point[]; wide: number; dash?: [paint: number, gap: number] }
const arc: Point[] = [[69.3, 87.6], [88, 87.6], [89.5, 87.5], [92.4, 85.1], [93.8, 82.7], [94.4, 79.4], [94.2, 75.4]];
export const LINES: Paint[] = [
  // The bus station: the bus lane, the parking places, and a double line at each end of the bus lane.
  { line: [[8, 61.75], [69, 61.75]], wide: 0.15 },
  { line: arc, wide: 0.15 }, { line: [[-1, 89], [21, 90.7]], wide: 0.12 },
  { line: [[-10, 58.1], [13, 58.1]], wide: 0.12 }, { line: [[33.4, 58.1], [59.8, 58.1]], wide: 0.12, dash: [2, 1] },
  ...[74, 74.7].map((x): Paint => ({ line: [[x, 58.7], [x, 64.2]], wide: 0.35 })), ...[68.4, 69.1].map((x): Paint => ({ line: [[x, 82.9], [x, 90.6]], wide: 0.35 })),
  // The cross and the stripes beside the parking places.
  ...[33.5, 35.5].flatMap((x): Paint[] => [{ line: [[x, 56.1], [x + 2, 57.9]], wide: 0.12 }, { line: [[x, 57.9], [x + 2, 56.1]], wide: 0.12 }]),
  ...Array.from({ length: 10 }, (_, i): Paint => ({ line: [[60.8 + i * 0.85, 58], [62 + i * 0.85, 56.3]], wide: 0.3 })),
  // The bend is wide for a bus, so stripes fill its edge.
  ...([[93.4, 60, 91.9, 58.9], [94.7, 60.8, 93, 59.1], [95.8, 61.9, 94.4, 59.9], [96.8, 63, 96, 61], [97.5, 64.2, 97.4, 62], [98.2, 65.8, 98.6, 63.5], [98.8, 67.6, 99.2, 65.6]] as const).map(([a, b, c, d]): Paint => ({ line: [[a, b], [c, d]], wide: 0.35 })),
  // The Weena: the lanes of the ramps.
  { line: [[-10, 201.8], [105, 201.8]], wide: 0.12, dash: [1, 3] }, { line: [[-10, 217], [31, 218.3], [105, 220]], wide: 0.15 },
  // The cycle paths.
  { line: [[130.1, 199.4], [130.1, 202.4]], wide: 0.12 }, { line: [[130.1, 220.3], [130.1, 223.4]], wide: 0.12 }, { line: [[130.1, 205], [130.1, 218]], wide: 0.1, dash: [0.3, 2.7] },
  ...Array.from({ length: 7 }, (_, i): Paint => { const z = 170.9 + i * 0.95, x = 125.2 + i * 0.26, h = 0.9 * Math.sin((i + 0.7) / 7.4 * Math.PI); return { line: [[x - h, z + 0.15], [x + h, z - 0.15]], wide: 0.3 }; }),
];
/** Ribbed lines that lead people who cannot see. */
export const GUIDES: Point[][] = [[[110.8, 57], [101.7, 97.3]], [[112.6, 150], [120, 186]], [[120.6, 199], [120.6, 223.6]], [[239.1, 198.4], [239.1, 226.4]]];

/** White teeth: a driver gives way before them. Each tooth points at the driver. */
export interface Teeth { line: Point[]; to: Point }
export const TEETH: Teeth[] = [
  { line: [[135.5, 222.9], [144.6, 222]], to: [0, -1] },
  { line: [[135.5, 228.9], [143.4, 226.7]], to: [0, -1] },
  { line: [[208.7, 226.9], [222.6, 229.4]], to: [0, 1] },
];
/** Rows of white blocks: the two sides of a cycle path over a road. */
export const BLOCKS: Point[][] = [[[135.5, 229.7], [143.6, 227.6]], [[208.4, 227.5], [218.9, 231.2]], [[205.6, 230.1], [213.5, 231.9]]];
export const TOOTH = { step: 1, wide: 0.55, long: 0.6 }, BLOCK_STEP = 0.95;

/** A word on the road. at is its middle, to the way that its reader drives, high the letters' length, wide one letter with its gap. */
export interface Word { text: string; at: Point; to: Point; high: number; wide: number }
const lane = (x: number, z: number, way: 1 | -1): Word[] => [{ text: 'BUS', at: [x, z], to: [way, 0], high: 1.6, wide: 0.6 }, { text: 'LIJN', at: [x + 2.4 * way, z], to: [way, 0], high: 1.6, wide: 0.5 }];
export const WORDS: Word[] = [
  ...lane(0.8, 63.3, 1), ...lane(41, 63.3, 1), ...lane(0.9, 83.9, -1), ...lane(40.1, 86, -1), ...lane(82.8, 85.6, -1), ...lane(37.6, 215.9, 1),
  { text: '30', at: [156.3, 222.2], to: [1, 0], high: 1.6, wide: 0.75 }, { text: '30', at: [114.3, 194.9], to: [-1, 0], high: 1.6, wide: 0.75 }, { text: '30', at: [-6, 223.9], to: [1, 0], high: 1.6, wide: 0.75 },
  ...[45.9, 54.3].map((x): Word => ({ text: '^ KISS & RIDE ^', at: [x, 59.3], to: [0, -1], high: 1, wide: 0.55 })),
];
/** The arrows on the ramp: straight on or to the right. at is the tail. */
export const ARROWS: Point[] = [[36.6, 219.2], [61.4, 219.9], [86.4, 220.8]];

/** The two open ramps of the tunnel. No paint and no kerb lies over them. */
const inRamp = ([x, z]: Point) => (x < TUBE.roof[0] || x > TUBE.roof[1]) && TUBES.some(l => Math.abs(z - zOf(l, x)) < TUBE.half + 0.45);
const ROADS = PAVED.filter(s => s.kind === 'road'), RIDES = PAVED.filter(s => s.kind === 'cycle');
const on = (l: typeof PAVED, p: Point) => l.some(s => within(p, s.line) && !(s.holes ?? []).some(h => within(p, h)));
/** The height of the ground's paint at a point. */
export const paintY = (p: Point) => (on(RIDES, p) ? STREET.cycle : STREET.road) + 0.02;
/** The kerbs: a pale stone along each side of a road, where neither a road nor a cycle path goes on. */
export const KERB = { wide: 0.18, high: 0.1 };
export const KERBS: Point[][] = ROADS.flatMap(s => [s.line, ...(s.holes ?? [])]).flatMap(l => {
  const out: Point[][] = [], spots = fine([...l, l[0]], 1.2);
  let now: Point[] | null = null;
  for (let i = 1; i < spots.length; i++) {
    const [a, b] = [spots[i - 1], spots[i]], long = Math.hypot(b[0] - a[0], b[1] - a[1]), m: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n: Point = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long];
    const at = (d: number): Point => [m[0] + n[0] * d, m[1] + n[1] * d], sides = [0.25, -0.25].map(at), edge = [1, -1].some(k => on(ROADS, at(0.25 * k)) && [0.25, 0.45].every(d => !on(ROADS, at(-d * k)) && !on(RIDES, at(-d * k))));
    const free = m[0] > BLOCK.x0 + 0.1 && m[0] < BLOCK.x1 - 0.1 && m[1] < BLOCK.front - 0.1 && m[1] > 40 && !sides.some(inRamp) && !within(m, ENTRY) && TRAMS.every(t => nearest(t, m).d > 1);
    if (long > 1e-6 && edge && free) { if (now) now.push(b); else out.push(now = [a, b]); } else now = null;
  }
  return out;
});

/** The slope beside the station, with its two lawns and the racks: heights from the height map. */
export const SLOPE = { x0: BLOCK.x0, x1: 97, back: 30, front: 52 };
const RISE = [0.01, 0.18, 0.56, 0.9, 1.18, 1.17, 1.02, 0.84, 0.59, 0.33, 0.11, 0], ALONG: [number, number][] = [[-10, 0.7], [10, 0.78], [30, 0.95], [50, 1], [70, 0.88], [85, 0.6], [95, 0.2], [97, 0.1]];
/** The height of the ground at a point. */
export function groundY([x, z]: Point) {
  if (x < SLOPE.x0 || x > SLOPE.x1 || z < SLOPE.back || z > SLOPE.front) return 0;
  const i = Math.min(ALONG.length - 1, Math.max(1, ALONG.findIndex(a => a[0] >= x))), [a, b] = [ALONG[i - 1], ALONG[i]], k = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]), s = Math.min(10.999, (z - SLOPE.back) / 2), n = Math.floor(s);
  return k * (RISE[n] + (RISE[n + 1] - RISE[n]) * (s - n));
}
const grassAt = (p: Point) => PAVED.findIndex(s => s.kind === 'grass' && within(p, s.line));
/** The lawns on the slope, as places in PAVED. */
export const LAWNS = ([[-5, 42], [30, 45], [80, 42]] as Point[]).map(grassAt);
/** The beds with a low wall round them, as places in PAVED. The wall is a seat. */
export const BEDS = ([[142, 187], [195, 190], [148, 210], [193, 212], [155, 238], [182.3, 236.5], [87, 75]] as Point[]).map(grassAt);
export const BED = { wall: 0.5, grass: 0.42, wide: 0.4 };
/** The two boxes with plants beside the parking places: x from and to, z from and to. */
export const PLANTERS = [[15.9, 30.7, 54.2, 57.8], [76.1, 88.9, 54.3, 57.9]] as const;

/** The racks for bicycles: a line of places, with a bar along it. */
export const RACKS: [Point, Point][] = [
  [[2.8, 32.4], [59.4, 32.4]], [[2.8, 34.8], [59.4, 34.8]], [[61.6, 32.4], [90.6, 32.4]], [[61.6, 34.8], [90.6, 34.8]], [[25, 38.9], [57.8, 38.9]], [[62, 38.9], [89.3, 38.9]],
  [[59.4, 207.5], [106, 207.5]], [[59.4, 210.3], [106, 210.3]], [[75, 212.6], [106, 213.4]], [[11, 184.1], [34, 184.1]],
];
export const PLACE = 0.6;

/** The roofs of the bus station: x from and to, z from and to, and the height at x and z as a + b * x + c * z. */
export const BUS_ROOFS = [
  { box: [BLOCK.x0, -1.3, 71.7, 76.8], lean: [19.1, 0, -0.2] }, { box: [29.2, 39.1, 72.9, 77.9], lean: [10.4, 0.05, -0.108] }, { box: [44.1, 54.2, 71.4, 77], lean: [-6.2, 0.05, 0.11] },
] as const;
/** The walls round the metro's stairs in the bus station. The side to the west is open. */
export const STAIR_WALL: Point[] = [[69.8, 77.4], [74.7, 78.6], [82.2, 80.4], [83.8, 74], [71.4, 71]];

/** The poles of the stops and the road signs. Which way a sign looks follows its road. */
const CITY: Point = [-0.17, 0.985], sign = (kind: RoadSign['kind'], [x, z]: Point, [dx, dz]: Point): RoadSign => ({ kind, x, z, dx, dz });
export const BUS_STOPS = ([[16.9, 80.9], [21.4, 69.6], [58.7, 81.6], [64.1, 67.9]] as Point[]).map(p => sign('stop', p, [p[1] > 75 ? 1 : -1, 0]));
export const TRAM_STOPS = ([[208.6, 163.5], [215.6, 165], [225.5, 110], [240.6, 111]] as Point[]).map(p => sign('stop', p, CITY));
export const ROAD_SIGNS: RoadSign[] = [
  // At each crossing one sign looks at those who come.
  sign('crossing', [187.6, 197], [1, 0]), sign('crossing', [157.6, 219.6], [-1, 0]), sign('crossing', [127.3, 193.3], [1, 0]), sign('crossing', [118.4, 230.8], [-1, 0]), sign('crossing', [247.2, 192.2], [1, 0]), sign('crossing', [231.2, 231.6], [-1, 0]), sign('crossing', [91.2, 71.6], [0, -1]),
  sign('cycle', [125, 180.4], [0, 1]), sign('cycle', [121.6, 185.2], [1, 0]), sign('cycle', [229.7, 187.4], [1, 0]),
  // Only a bus may drive on past the parking places.
  sign('closed', [75.8, 65.6], [-1, 0]),
];

/** The poles of the trams' wires in pairs, with a cross wire between them. Most stand where the city's map has a mast, and the others are a guess. */
export const SPANS: [Point, Point][] = [
  [[225.6, 84], [249, 96]], [[216.3, 102.5], [245.6, 108.2]], [[211.2, 129.2], [241.1, 134.7]], [[206.9, 151.6], [237.6, 157.4]], [[203.6, 168], [233.7, 173.6]], [[202.9, 193.1], [231, 186]],
  [[198.6, 205.5], [231.4, 206.4]], [[196.6, 219.4], [230.7, 216.9]], [[188.6, 229.4], [213.5, 233.3]], [[242, 207], [242, 218.4]],
];
export const POLE = { high: 7.4, cross: 0.6 };
/** Where the tracks cross under a cross wire. */
export const holdsOf = ([a, b]: [Point, Point]): Point[] => {
  const out: Point[] = [], u = [b[0] - a[0], b[1] - a[1]];
  for (const l of TRAMS) for (let i = 1; i < l.length; i++) {
    const [p, q] = [l[i - 1], l[i]], v = [q[0] - p[0], q[1] - p[1]], d = u[0] * v[1] - u[1] * v[0], w = [p[0] - a[0], p[1] - a[1]];
    if (Math.abs(d) < 1e-9) continue;
    const s = (w[0] * v[1] - w[1] * v[0]) / d, t = (w[0] * u[1] - w[1] * u[0]) / d;
    if (s >= 0 && s <= 1 && t >= 0 && t <= 1) { const c: Point = [a[0] + u[0] * s, a[1] + u[1] * s]; if (out.every(o => Math.hypot(o[0] - c[0], o[1] - c[1]) > 0.2)) out.push(c); }
  }
  return out;
};

/** Points along a line, step metres apart, with the way of the line. */
export function along(line: readonly Point[], step: number) {
  const p = path(line), n = Math.max(1, Math.round(p.long / step));
  return Array.from({ length: n }, (_, i) => p.at((i + 0.5) * p.long / n));
}
/** The dashes of a line, or the line itself. */
export function dashes({ line, dash }: Paint): Point[][] {
  if (!dash) return [line];
  const p = path(line), out: Point[][] = [];
  for (let s = 0; s + dash[0] <= p.long; s += dash[0] + dash[1]) out.push([s, s + dash[0]].map((d): Point => { const { x, z } = p.at(d); return [x, z]; }));
  return out;
}
/** The four corners of a strip with this width round a line's piece. */
export const strip = (line: readonly Point[], wide: number): Point[] => [...beside(line, -wide / 2), ...beside(line, wide / 2).reverse()];

/** Each letter as lines in a cell 0.6 wide and 1 high, round its middle. */
export const LETTERS: Record<string, Point[][]> = {
  B: [[[-0.2, -0.5], [-0.2, 0.5], [0.1, 0.5], [0.2, 0.38], [0.2, 0.14], [0.08, 0.02], [-0.2, 0.02]], [[0.08, 0.02], [0.22, -0.12], [0.22, -0.38], [0.1, -0.5], [-0.2, -0.5]]],
  U: [[[-0.2, 0.5], [-0.2, -0.36], [-0.08, -0.5], [0.08, -0.5], [0.2, -0.36], [0.2, 0.5]]],
  S: [[[0.2, 0.36], [0.08, 0.5], [-0.08, 0.5], [-0.2, 0.36], [-0.2, 0.16], [0.2, -0.14], [0.2, -0.36], [0.08, -0.5], [-0.08, -0.5], [-0.2, -0.36]]],
  L: [[[-0.18, 0.5], [-0.18, -0.5], [0.2, -0.5]]], I: [[[0, 0.5], [0, -0.5]]],
  J: [[[0.14, 0.5], [0.14, -0.38], [0.02, -0.5], [-0.1, -0.5], [-0.18, -0.38]]],
  N: [[[-0.2, -0.5], [-0.2, 0.5], [0.2, -0.5], [0.2, 0.5]]],
  K: [[[-0.2, 0.5], [-0.2, -0.5]], [[0.2, 0.5], [-0.2, -0.06]], [[-0.08, 0.1], [0.22, -0.5]]],
  R: [[[-0.2, -0.5], [-0.2, 0.5], [0.1, 0.5], [0.2, 0.38], [0.2, 0.12], [0.1, 0], [-0.2, 0]], [[0.02, 0], [0.22, -0.5]]],
  D: [[[-0.2, -0.5], [-0.2, 0.5], [0.04, 0.5], [0.2, 0.32], [0.2, -0.32], [0.04, -0.5], [-0.2, -0.5]]],
  E: [[[0.2, 0.5], [-0.2, 0.5], [-0.2, -0.5], [0.2, -0.5]], [[-0.2, 0.02], [0.12, 0.02]]],
  '&': [[[0.24, -0.5], [-0.14, 0.24], [-0.08, 0.46], [0.06, 0.46], [0.1, 0.24], [-0.2, -0.12], [-0.18, -0.4], [-0.04, -0.5], [0.24, -0.12]]],
  '^': [[[0, -0.5], [0, 0.44]], [[-0.18, 0.18], [0, 0.46], [0.18, 0.18]]],
  3: [[[-0.2, 0.38], [-0.08, 0.5], [0.08, 0.5], [0.2, 0.36], [0.2, 0.16], [0.04, 0.02], [0.2, -0.14], [0.2, -0.36], [0.08, -0.5], [-0.08, -0.5], [-0.2, -0.38]]],
  0: [[[0.08, 0.5], [0.2, 0.34], [0.2, -0.34], [0.08, -0.5], [-0.08, -0.5], [-0.2, -0.34], [-0.2, 0.34], [-0.08, 0.5], [0.08, 0.5]]],
};
/** The lines of a word on the ground. */
export function strokes({ text, at: [x, z], to: [ux, uz], high, wide }: Word): Point[][] {
  return [...text].flatMap((c, i) => (LETTERS[c] ?? []).map(l => l.map(([a, b]): Point => { const r = (i - (text.length - 1) / 2) * wide + a * wide / 0.6, u = b * high; return [x - uz * r + ux * u, z + ux * r + uz * u]; })));
}
