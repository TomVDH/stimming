// The balance barge's sizes, in metres. No three.js here.
// The hull floats between two quays. Its front half is cut away at the aisle.
// x runs along the hull, 0 is its middle. The street and the open deck are at y 0.
import { BAY } from '../scene/dims.ts';

export { BAY, DECK, STREET } from '../scene/dims.ts';
/** The bays along the hull, the levels, those under the deck, and the rows behind the aisle. */
export const BAYS = 8, LEVELS = 7, HOLD = 4, ROWS = 2;
/** The slots of one half, its pallets, and all pallets. The rest of the slots stay free. */
export const SLOTS = BAYS * LEVELS * ROWS, EACH = 50, PALLETS = 2 * EACH;
export const bayX = (b: number) => (b - (BAYS - 1) / 2) * BAY.L;
/** The floor of a level. The deck's level is 0. */
export const levelY = (l: number) => (l - HOLD) * BAY.H;
/** The middle of row 0, beside the aisle, and of row 1 behind it. The aisle is at 0. */
export const ROW = [-2.95, -5.75];
/** The crane's place in front of each door. */
export const HOME = bayX(BAYS - 1);
/** Half the hull's length, the plane of the cut, and its back. */
export const HALF = 23.1, CUT = 1.75, BACK = -7.6;
/** The hold's floor, the hull's bottom, and the roof's lower face. */
export const FLOOR = levelY(0) - 0.2, BOTTOM = FLOOR - 1.7, ROOF = levelY(LEVELS) + 0.15;
/** The water's surface, the bed of the harbour, and the quays' faces. */
export const WATER = -1.9, BED = BOTTOM - 3.4, QUAY = HALF + 2.4;
/** A ramp reaches from the quay to this far from the middle. */
export const FLAP = 22.4;
/** The quays: their outer end, their front, their back, and the bottom of the ground. */
export const LAND = { half: QUAY + 9, cut: 7.4, back: -10.5, low: BED - 3.8 };
