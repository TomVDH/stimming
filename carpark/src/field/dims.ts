// The robot valet field: its grid and its sizes, in metres. No three.js here.
// Cars stand bumper to bumper in rows along x, six to a row. A row opens at both ends on an aisle.
export { STREET } from '../scene/dims.ts';
/** The grid: columns along x and rows from the back to the front. A car always looks along -x. */
export const COLS = 10, ROWS = 18, CELL = 5.2, LANE = 2.5;
/** The free rows, which join the two aisles. */
export const CROSS = [0, 8, 16];
/** The places of a row, and the columns of the first and the last one. */
export const DEEP = 6, FIRST = 2, LAST = 7;
/** The row of the cabins, out on the left and in on the right. */
export const CABINS = [12, 8, 4];
/** The robots, and the row where they charge. */
export const ROBOTS = 6, PADS = 17;

/** Cell i is column c, row r: i = r * COLS + c. */
export const cell = (r: number, c: number) => r * COLS + c;
export const rowOf = (i: number) => Math.floor(i / COLS), colOf = (i: number) => i % COLS;
export const cellX = (c: number) => (c - (COLS - 1) / 2) * CELL, cellZ = (r: number) => (r - 8) * LANE;
/** The cell nearest to x and z. */
export const cellAt = (x: number, z: number) => cell(Math.min(ROWS - 1, Math.max(0, Math.round(z / LANE) + 8)), Math.min(COLS - 1, Math.max(0, Math.round(x / CELL + (COLS - 1) / 2))));

/** What a cell is: a lane, a place, a cabin for cars that leave or that come, a charger, or nothing. */
export type Kind = 'lane' | 'place' | 'out' | 'in' | 'pad' | 'none';
export function kindOf(i: number): Kind {
  const r = rowOf(i), c = colOf(i);
  if (r === PADS) return c >= FIRST && c < FIRST + ROBOTS ? 'pad' : 'none';
  if (c === 0 || c === COLS - 1) return !CABINS.includes(r) ? 'none' : c ? 'in' : 'out';
  return CROSS.includes(r) || c < FIRST || c > LAST ? 'lane' : 'place';
}
/** The rows that hold cars. */
export const BANKS = Array.from({ length: PADS }, (_, r) => r).filter(r => !CROSS.includes(r));
export const PLACES = BANKS.length * DEEP;
/** These places stay free, so there is always room to move the cars in front. */
export const SPARE = 9;

// A holder is whatever can carry a car: a place, a cabin or a robot. The kit calls each one a pallet.
/** The first holder of the out cabins, of the in cabins and of the robots. */
export const OUTS = PLACES, INS = OUTS + CABINS.length, HANDS = INS + CABINS.length, HOLDERS = HANDS + ROBOTS;
/** The cell of each place and each cabin. */
export const CELLS = [...BANKS.flatMap(r => Array.from({ length: DEEP }, (_, n) => cell(r, FIRST + n))), ...CABINS.map(r => cell(r, 0)), ...CABINS.map(r => cell(r, COLS - 1))];
/** The holder on each cell, or -1. */
export const HOLDER = Array.from({ length: ROWS * COLS }, (_, i) => CELLS.indexOf(i));
/** The charger of robot r. */
export const padOf = (r: number) => cell(PADS, FIRST + r);

/** A robot lifts a car by this much. */
export const RAISE = 0.1;
/** The street doors stand this far from the middle of a cabin. */
export const FACE = 3.3;
/** The edges of the asphalt: half its length along x, its back and its front. */
export const EDGE = { x: cellX(COLS - 1) + FACE + 0.6, back: cellZ(0) - LANE / 2 - 1, front: cellZ(PADS) + LANE / 2 + 0.9 };
