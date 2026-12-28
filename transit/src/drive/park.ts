// Grandview Park as far as the strip goes: 48 m back from the Drive, with its paving, paths, walls and what stands there. Pure: no three.js here.
// The paths, the memorial, the hut and the shelter have their places from the map. The rest is read from above and from Street View.
import { part } from './dims.ts';
import { PARK } from './built.ts';
import { beside, fine } from '../lines.ts';
import type { Point } from '../lines.ts';

/** The pavement of the Drive ends at EDGE. The strip ends at BACK. */
const EDGE = -11.6, BACK = -59.8, SIDE = 2.4;
/** The lawn: all of the park that has no other ground. */
export const LAWN: Point[] = [[PARK.x0 + SIDE, EDGE], [PARK.x1 - SIDE, EDGE], [PARK.x1 - SIDE, BACK], [PARK.x0 + SIDE, BACK]];
/** The middle of the round place, where the memorial stands. */
export const MEMORIAL: Point = [1094.9, -21.1];
/** A point on a ring round the memorial. 0 degrees looks to the Drive, and 90 to the north. */
export const round = (r: number, deg: number): Point => [MEMORIAL[0] + r * Math.sin(deg * Math.PI / 180), MEMORIAL[1] + r * Math.cos(deg * Math.PI / 180)];
const arc = (r: number, a: number, b: number, step = 6): Point[] => { const n = Math.max(1, Math.round(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => round(r, a + (b - a) * i / n)); };
const ring = (r0: number, r1: number, a: number, b: number): Point[] => [...arc(r1, a, b), ...arc(r0, a, b).reverse()];
const RADIUS = 16;
/** Trodden earth under the big trees. */
export const EARTH: Point[] = [[1084, -31], [1082.6, -41], [1086.4, -48.6], [1097.6, -49], [1102.6, -44], [1104, -34], [1102, -27], [1086, -27]];
/** The pale concrete: the round place, its arm to Charles Street, and its arm to the hut. */
export const PAVED: Point[][] = [
  part(part(arc(RADIUS, 0, 354), 1, EDGE, -1), 1, -29.4, 1),
  [[1082, -15.6], [1081.4, -24], [1072, -22.4], [1060.4, -17.2], [1054.4, -13.4], [1054.4, EDGE], [1059.4, EDGE], [1064, -14.2], [1072, -15.6]],
  [[1106, -14.4], [1119, -14.2], [1125.8, -13.6], [1126.4, EDGE], [1131.6, EDGE], [1131.2, -15], [1132.6, -19.6], [1118.4, -19.6], [1118.4, -20.4], [1113, -20.4], [1113, -21.2], [1106, -21.2]],
];
/** Dark pavers in the concrete. */
export const DARK: Point[][] = [ring(15.2, 15.9, -118, -56), ring(4.4, 5, 0, 180), ring(4.4, 5, 180, 360), ring(5, 8, -34, -28), ring(5, 8, 30, 36)];
/** Slabs that lie loose in the earth. */
export const SLABS: { at: Point; long: number; wide: number }[] = [{ at: [1091.6, -30.6], long: 2.8, wide: 2.4 }, { at: [1093.4, -36.4], long: 2.8, wide: 2.4 }, { at: [1090, -42.4], long: 2.8, wide: 2.4 }, { at: [1098.8, -34], long: 0.6, wide: 2.6 }, { at: [1100, -36.8], long: 0.6, wide: 2 }, { at: [1086.8, -36.4], long: 0.7, wide: 2.2 }, { at: [1088, -46.4], long: 0.7, wide: 2.6 }, { at: [1096.6, -46.6], long: 0.7, wide: 2 }];
/** The paths of asphalt, by their middle, and half their width. */
export const PATHS: { line: Point[]; half: number }[] = [
  { line: [[PARK.x1 - SIDE, -54.2], [1120, -52.4], [1104.4, -50.8], [1082.7, -50.1], [1064.3, -46.5], [PARK.x0 + SIDE, -42.4]], half: 1 },
  { line: [[1119.2, -20], [1119.1, -25], [1116.3, -35.4], [1112.6, -42.5], [1111.7, -51.6]], half: 0.9 },
  { line: [[1112.6, -42.5], [1108.8, -34.6], [1105.2, -26.6]], half: 0.9 },
  { line: [[1077, -48.8], [1077, -40.9], [1072.6, -31.4], [1069, -23.8], [1068.8, -20]], half: 0.9 },
  { line: [[1110.6, -51.2], [1108.2, -59.2]], half: 0.9 },
];
/** The low walls of concrete round the memorial. One can sit on them. */
export const WALLS: Point[][] = [[8.4, -96, -42], [8.4, -26, 26], [8.4, 40, 62], [11, -76, -22], [11, 60, 84]].map(([r, a, b]) => arc(r, a, b));
export const WALL = { half: 0.29, high: 0.48 };
/** A step that runs round between the walls. */
export const STEP: Point[] = arc(9.8, -96, -8);
/** Tables with seats, benches with their colour and where they look in degrees, and bins. */
export const TABLES: Point[] = [[1091.6, -30.6], [1093.4, -36.4], [1090, -42.4]];
export const BENCHES: { at: Point; deg: number; hue: 'blue' | 'orange' }[] = [{ at: [1117.6, -39], deg: 65, hue: 'blue' }, { at: [1074.6, -44], deg: 90, hue: 'orange' }, { at: [1124, -51], deg: 0, hue: 'blue' }, { at: [1066, -44.8], deg: 10, hue: 'orange' }, { at: [1099.6, -52.6], deg: 180, hue: 'blue' }];
export const BINS: Point[] = [[1087.6, -26.2], [1106.4, -23.6], [1107.2, -23.6]];
/** The pole with the flag, and the shelter of the bus stop: from x to x, and from z to z. */
export const FLAG: Point = [1111.4, -24.8];
export const SHELTER = { x0: 1120.5, x1: 1125.1, z0: -13.4, z1: -11.9 };
/** The stands for the hire bicycles beside Charles Street: from z to z, one each STAND metres. This share holds a bicycle. */
export const STANDS = { x: PARK.x0 + 1.5, from: -18.4, to: -35.9, step: 0.8, full: 0.6 };
/** Bushes beside the hut: place, height and width. */
export const BUSHES: [x: number, z: number, high: number, wide: number][] = [[1135.6, -20.6, 1.5, 2.6], [1136.2, -23.2, 1.7, 2.8], [1135.4, -25.8, 1.4, 2.4], [1136.4, -28.2, 1.3, 2.2], [1136, -13.6, 1.1, 2], [1113.6, -13.2, 0.9, 1.2]];
/** The outline of a path. */
export const path = ({ line, half }: typeof PATHS[number]): Point[] => { const l = fine(line, 2); return [...beside(l, -half), ...beside(l, half).reverse()]; };
