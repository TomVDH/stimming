// The shopping centre on the south-west corner, with the bank's tall glass wall. Pure: no three.js here.
// Its place follows the city's outlines. The parts, their widths and their heights are read from Street View (July 2024).
import { BLOCK, street } from './dims.ts';
import { BUILDINGS } from './map.ts';
import type { Point } from './map.ts';

/** The city's outlines that the centre fills. */
export const PARTS_OF_IT = [0, 2, 12, 17];
const [corner, south] = BUILDINGS[2].line, west = BUILDINGS[17].line[5], long = (b: Point) => Math.hypot(b[0] - corner[0], b[1] - corner[1]), unit = (b: Point): Point => [(b[0] - corner[0]) / long(b), (b[1] - corner[1]) / long(b)];
const W = unit(west), S = unit(south);
/** The place w metres west along Broadway and n metres south along the Drive from the corner. */
export const at = (w: number, n: number): Point => [corner[0] + W[0] * w + S[0] * n, corner[1] + W[1] * w + S[1] * n];
/** The pavement's height at the corner. All heights are over it. */
export const FOOT = street(...corner);
/** Where the block's front edge cuts the Drive's front. */
export const END = (BLOCK.front - corner[1]) / S[1];
/** The parts by metres west and south: the low front on the Drive, the hall behind it, the stair tower, the raw concrete part, the grey part on Broadway. */
export const LOWS = { w: [0, 2.7], n: [2.9, 34.3], top: 7.75 }, HALL = { w: [2.7, 14.2], n: [0, 34.3], top: 9.9 }, TOWER = { w: [2.5, 14], n: [34.3, 43], top: 13.2, peak: 14.1 }, RAW = { w: [0, 14], n: [43, 60], top: 12.1 }, GREY = { w: [14.8, long(west)], top: 8.6 };
/** The teeth on the hall's roof. Each rises to the north and ends in a steep side. */
export const TEETH = { long: 5.3, count: 3, top: 11.45 };
/** The canopy's underside, its thickness and how far it stands out. */
export const CANOPY = { y: 3.75, thick: 0.16, out: 1.3 };
/** An outline between these metres west and south, cut at the block's front edge. */
export function quad([w0, w1]: number[], [n0, n1]: number[]): Point[] {
  const line = [at(w0, n0), at(w1, n0), at(w1, n1), at(w0, n1)], z = BLOCK.front;
  return line.flatMap((a, i) => {
    const b = line[(i + 1) % 4], cut: Point = [a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]), z], keep = a[1] <= z;
    return [...(keep ? [a] : []), ...(keep === b[1] <= z ? [] : [cut])];
  });
}
