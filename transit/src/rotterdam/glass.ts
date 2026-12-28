// The glass roof over the tracks: its folds, and which panels have solar cells. No three.js here.
import { GLASS } from './dims.ts';

/** A fold is a small gable along z. Each has two slopes. x from and to of the folds, z from and to of the panels, and the length of one panel. */
export const FOLDS = { count: 44, x0: 5.45, x1: 243.7, back: -123.4, rows: 113, step: 1.04, valley: 16.7, ridge: 17.4 } as const;
export const WIDE = (FOLDS.x1 - FOLDS.x0) / FOLDS.count, CITY = FOLDS.back + FOLDS.rows * FOLDS.step;
// Each slope from the west: the rows with solar cells, from and up to, counted from the back. Read off the Dutch air picture of PDOK (CC BY 4.0).
const CELLS = `2-94|2-93|3-34 52-66 74-92|3-34 52-66 74-91|4-34 52-65 74-90|5-35 52-65 75-88|5-35 53-65 76-87|6-36 53-64|5-36 57-61|5-37 54-62|5-50|4-61|4-29|3-25|2-23|2-22|1-19|1-20|1-18|0-18 31-44
1-26 29-46|0-48|1-49|0-52|1-51|0-55|1-49|8-54|25-50|37-53||||||5-8|6-13|5-20|6-25|5-33
7-39|7-45|9-51|9-54|10-54 66-70|6-56 63-76|5-56 63-74|2-75|1-73|0-74|1-18 21-72|0-73|1-71|0-72|1-37 43-69|0-37 43-71|1-35 45-69|19-35 45-55|21-34 47-54|22-36 47-54
24-52|24-53|32-52|38-52|46-51|||||||0-14|1-6 9-14|0-16|1-16|0-36|1-36|0-37|1-37|0-38
1-37|0-36|1-34|0-33|1-30|0-28|1-25|0-24`;
/** The rows with solar cells on each slope: pairs of from and up to. */
export const SOLAR: [number, number][][] = CELLS.replaceAll('\n', '|').split('|').map(s => (s ? s.split(' ').map(p => p.split('-').map(Number) as [number, number]) : []));
/** The rows of clear glass on a slope: what the solar cells leave. */
export function clear(slope: number): [number, number][] {
  const out: [number, number][] = [];
  let from = 0;
  for (const [a, b] of SOLAR[slope]) { if (a > from) out.push([from, a]); from = b; }
  if (from < FOLDS.rows) out.push([from, FOLDS.rows]);
  return out;
}
/** The two sides of a slope: x and height at the valley and at the ridge. */
export function slopeAt(slope: number) {
  const fold = slope >> 1, valley = FOLDS.x0 + WIDE * (fold + (slope & 1)), ridge = FOLDS.x0 + WIDE * (fold + 0.5);
  return { valley, ridge };
}
/** The outline of a column seen along z: a trunk that opens into two arms. x from its middle and height, half of it. The other half is its mirror. */
export const COLUMN = { deep: 0.55, half: [[0.42, 4.4], [0.36, 8.6], [0.5, 10], [0.95, 11], [1.8, 11.9], [5.0, 15.05], [5.75, 15.05]] as const, crotch: [[4.35, 15.05], [0.75, 12.05], [0, 11.75]] as const };
/** Where the columns stand along the tracks, and which of them stand over the stairs. */
export const columnsAt = () => Array.from({ length: GLASS.columns.count }, (_, i) => { const x = GLASS.columns.first + i * GLASS.columns.step; return { x, over: [[131, 143], [171, 183]].some(([a, b]) => x > a && x < b) }; });
