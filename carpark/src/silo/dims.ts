// The glass silo's sizes, in metres. No three.js here.
// Cells stand in a ring round one lift, like slices of a cake. The front slices are cut away.
// An angle counts in bays: 0 looks at the front, 4 to the right, 12 to the left.
import { BAY } from '../scene/dims.ts';

export { BAY, DECK, STREET } from '../scene/dims.ts';
/** The bays of a full ring, and one bay's angle. */
export const RING = 16, STEP = 2 * Math.PI / RING;
/** The first bay beside the cut, the bays that stand, and the levels of cells over the ground floor. */
export const FIRST = 3, COLS = 11, LEVELS = 16;
/** The slots, and the pallets. The rest of the slots stay free. */
export const SLOTS = LEVELS * COLS, PALLETS = 160;
/** The bay at each door: left, then right. */
export const DOOR_BAY = [12, 4];
/** The ground floor's height. */
export const GROUND = 3.6;
/** The floor of a level. Level -1 is the ground floor. */
export const levelY = (l: number) => (l < 0 ? 0 : GROUND + l * BAY.H);
/** The pit's floor, and the roof's lower face. */
export const PIT = -0.5, TOP = levelY(LEVELS) + 0.6;
/** From the middle to a pallet's centre: on the lift, and in a cell. */
export const ARM = 3.85, CELL = 9.65;
/** From the middle to the inner columns, the outer columns, and the glass. */
export const INNER = 6.95, OUTER = 12.2, GLASS = 12.8;
/** A car on a pallet looks out, away from the lift. */
export const faceOf = (k: number) => k * STEP - Math.PI / 2;
