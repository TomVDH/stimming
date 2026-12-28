// The two houses on the north-west corner: the dark bank and the brick health centre west of it. Pure: no three.js here.
// Their place follows the city's outlines. The parts, their widths and their heights are read from Street View (July 2024).
import { BLOCK, street } from './dims.ts';
import { BUILDINGS } from './map.ts';
import type { Point } from './map.ts';

/** The outlines in map.ts that these two fill: the bank, then the health centre. */
export const PARTS_OF_IT = [3, 15];
const line = BUILDINGS[3].line, corner = line[3], west = line[4], north = line[2], long = (b: Point) => Math.hypot(b[0] - corner[0], b[1] - corner[1]), unit = (b: Point): Point => [(b[0] - corner[0]) / long(b), (b[1] - corner[1]) / long(b)];
/** The way west along Broadway. */
export const W = unit(west);
const N = unit(north);
/** The place w metres west along Broadway and n metres north along the Drive from the corner. */
export const at = (w: number, n: number): Point => [corner[0] + W[0] * w + N[0] * n, corner[1] + W[1] * w + N[1] * n];

/** The bank: its length on each street, the wing behind the front, and its bands by their upper edges: painted brick, boards, windows, boards. */
export const BANK = { w: long(west), n: long(north), wing: [15.25, 9.55], foot: street(...corner), bands: [3.05, 4.25, 5.8, 7.5], deep: 0.45 };
/** The red band: how far it goes on Broadway and on the Drive, its height, and how far it stands out. */
export const RED = { w: 7.6, n: 8.65, y: [3.05, 4.05], out: 0.55 };
/** An opening in the ground floor, by metres along the front. */
export interface Opening { from: number; to: number; kind: 'window' | 'door' }
const row = (count: number, first: number, step: number, wide: number, kind: Opening['kind'] = 'window'): Opening[] => Array.from({ length: count }, (_, i) => ({ from: first + i * step, to: first + i * step + wide, kind }));
/** The openings on Broadway by metres west, and on the Drive by metres north. Brick piers stand between them. */
export const OPENINGS = {
  broadway: [...row(1, 1.4, 0, 2.8, 'door'), ...row(6, 6.4, 1.28, 0.75), ...row(1, 15.4, 0, 1.7, 'door'), ...row(2, 17.7, 1.35, 0.72)],
  drive: [...row(14, 2.7, 2.23, 1.5), ...row(1, 33.65, 0, 1.45, 'door')],
};
/** The upper windows: the first one's start, the step, the width and the count. */
export const UPPER = { broadway: [0.35, 2.6, 1.1, 8], drive: [0.7, 2.37, 1.05, 16] };

/** The health centre runs from the bank to the block's edge. */
export const LONG = Math.hypot(BUILDINGS[15].line[1][0] - west[0], BUILDINGS[15].line[1][1] - west[1]);
const BAY = (LONG - 0.5) / 5;
/** Its five bays of glass between brick piers, by metres west of its east end. The fourth is the entrance. */
export const BAYS = Array.from({ length: 5 }, (_, i) => ({ from: 1 + BAY * i, to: BAY * (i + 1), entrance: i === 3 }));
/** Its heights over the pavement at its middle, and how far the top floor stands back. */
export const CLINIC = { foot: street(...at(BANK.w + LONG / 2, 0)), brick: 12.1, top: 16.1, back: 2.4, canopy: 3.05, out: 1.3 };
/** An outline between these metres west and north, cut at the block's west edge. */
export function quad([w0, w1]: number[], [n0, n1]: number[]): Point[] {
  const line = [at(w0, n0), at(w1, n0), at(w1, n1), at(w0, n1)], x = BLOCK.x0;
  return line.flatMap((a, i) => {
    const b = line[(i + 1) % 4], cut: Point = [x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])], keep = a[0] >= x;
    return [...(keep ? [a] : []), ...(keep === b[0] >= x ? [] : [cut])];
  });
}
