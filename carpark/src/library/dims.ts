// Under the library: the sizes of the hall, in metres. No three.js here.
// Three wide levels lie under a plaza. Each lower level reaches two rows further to the front, so every level shows an aisle.
// A level is a grid of cells: 9 columns along x, and 9, 11 or 13 rows from the back to the front.
export { BAY, DECK, STREET } from '../scene/dims.ts';
export const LEVELS = 3, COLS = 9, ROWS = [9, 11, 13], MOST = 13;
/** One cell's length along x, and its width along z. A car always lies along x. */
export const CELL = 5.7, LANE = 2.9;
/** The lifts stand in the middle column, one in each of these rows. */
export const LIFTS = [7, 4, 1], CORE = 4;
/** The columns of the lanes that join two aisles. */
export const CROSS = [2, 6];
/** The pallets of each level, and the robots of each level. The other bays stay free. */
export const EACH = [36, 44, 50], CREW = [2, 3, 3];
export const PALLETS = 130, ROBOTS = 8;

/** The height of a pallet that stands in a bay of level l, and the floor under it. */
export const HIGH = 3.4, LEG = 0.34, levelY = (l: number) => -3.1 - l * HIGH, floorY = (l: number) => levelY(l) - LEG;
/** A robot lifts its pallet by this much. */
export const RAISE = 0.06;
/** The floor plate's thickness. */
export const PLATE = 0.3;

/** Cell i of a level is column c, row r: i = r * COLS + c. */
export const cell = (r: number, c: number) => r * COLS + c;
export const rowOf = (i: number) => Math.floor(i / COLS), colOf = (i: number) => i % COLS;
export const cellX = (c: number) => (c - CORE) * CELL, cellZ = (r: number) => (r - LIFTS[0]) * LANE;
/** The cell nearest to x and z. */
export const cellAt = (x: number, z: number) => cell(Math.round(z / LANE) + LIFTS[0], Math.round(x / CELL) + CORE);

/** Rows 1, 4 and 7 are aisles. In front of row 8, every second row is one. */
export const isAisle = (r: number) => (r < 9 ? r % 3 === 1 : r % 2 === 1);
/** What a cell is: a lane, a bay, a lift, or open floor beside the lifts, where no pallet can go. */
export type Kind = 'lane' | 'bay' | 'lift' | 'floor';
export function kindOf(l: number, i: number): Kind {
  const r = rowOf(i), c = colOf(i), last = ROWS[l] - 1;
  if (isAisle(r)) return c === CORE && LIFTS.includes(r) ? 'lift' : 'lane';
  if (c === CORE && (r < 8 || r === last && l === 0)) return 'floor';
  return CROSS.includes(c) && r > 0 && r < last ? 'lane' : 'bay';
}
/** The bays of level l. */
export const baysOf = (l: number) => Array.from({ length: ROWS[l] * COLS }, (_, i) => i).filter(i => kindOf(l, i) === 'bay');
/** The first pallet of each level. A pallet never leaves its level. */
export const FIRST = [0, EACH[0], EACH[0] + EACH[1]];
export const levelOf = (p: number) => (p < FIRST[1] ? 0 : p < FIRST[2] ? 1 : 2);

/** The front edge of each level's floor, the back wall, and the side walls' inner face. */
export const EDGE = ROWS.map(n => cellZ(n - 1) + LANE / 2 + 0.2), BACK = cellZ(0) - LANE / 2 - 0.2, SIDE = COLS * CELL / 2 + 0.25;
export const WALL = 0.5;
/** The block of ground: half its width, its back, and its bottom. */
export const SOIL = { half: SIDE + 5.5, back: BACK - 4.5, low: floorY(LEVELS - 1) - 4.2 };
/** The street doors stand this far from the middle of a lift, on both sides. */
export const FACE = 3.5;
/** The library over the back rows: its floor's height, one storey, and its place. */
export const HOUSE = { y: 4.3, storey: 3.9, x: 19, back: BACK + 0.3, front: cellZ(3) + 0.5 };
