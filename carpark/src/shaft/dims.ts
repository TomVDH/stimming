// The sunk shafts' sizes, in metres. No three.js here.
// Two round shafts stand side by side under the street, with one lift in each.
import { BAY } from '../scene/dims.ts';

export { BAY, DECK, STREET } from '../scene/dims.ts';
export const SHAFTS = 2, LEVELS = 14, COLS = 4;
/** The slots of one shaft, and its pallets. The rest of the slots stay free for the lift's work. */
export const SLOTS = LEVELS * COLS, EACH = 50, PALLETS = SHAFTS * EACH;
/** From one column to the next. The lift runs in the middle. */
export const CELL = 2.55;
/** Each shaft's middle, and each column's place from there: outer, inner, inner, outer. */
export const MID = [-8.6, 8.6], COL = [-2 * CELL, -CELL, CELL, 2 * CELL];
/** The floor of a level. Level -1 is the cabin on the street. */
export const levelY = (l: number) => (l < 0 ? 0 : -3 - l * BAY.H);
/** The bottom of the shafts, the wall's inner and outer radius, and the plane of the cut. */
export const DEEP = levelY(LEVELS - 1) - 0.35, INNER = 7.15, OUTER = 7.65, CUT = 3.05;
/** The block of ground: half its width, its back, and its bottom. */
export const SOIL = { half: 18.8, back: -12, low: DEEP - 4 };
/** The door's wall, behind the cabin. */
export const WALL = -3.1;
/** The car on a pallet looks to the street, away from the cut. */
export const FACE = Math.PI / 2;
