// The Autostacker: the sizes of the building, in metres. No three.js here.
// Eight floors of bays stand over a street floor. The front half is cut away, so the bays lie behind an open aisle.
// Four lifts stand in the aisle. A line of belts runs along the front of the street floor, from the right to the left.
export { STREET } from '../scene/dims.ts';
import { STREET } from '../scene/dims.ts';
export const FLOORS = 8, COLS = 12;
/** The column of each lift. A lift serves its own column and the one on each side. */
export const LIFTS = [1, 4, 7, 10];
/** One cell's length along x, and its width along z. A car always looks along -x. */
export const CELL = 5.2, LANE = 2.6;
/** The height of the lowest floor over the street, and of one floor. */
export const BASE = 4.3, HIGH = 2.6;
export const cellX = (c: number) => (c - (COLS - 1) / 2) * CELL;
/** The middle of the street belts, of the aisle with the lifts, and of the bays. */
export const BELT = LANE, AISLE = 0, BAY = -LANE;
/** The height where the tyres stand on floor f. Floor -1 is the street. */
export const floorY = (f: number) => (f < 0 ? STREET : BASE + f * HIGH);

/** Bay b is column c on floor f: b = f * COLS + c. */
export const BAYS = FLOORS * COLS;
export const bay = (f: number, c: number) => f * COLS + c;
export const floorOf = (b: number) => Math.floor(b / COLS), colOf = (b: number) => b % COLS;
/** The lift that serves column c. */
export const liftOf = (c: number) => Math.floor(c / 3);

// A holder is whatever can carry a car: a bay, the end of the belts, or a trip. The kit calls each one a pallet.
/** The holder at the way out, the one at the way in, and the first one of the cars on their way. */
export const EXIT = BAYS, ENTRY = BAYS + 1, TRIPS = BAYS + 2, MOST = 16, HOLDERS = TRIPS + MOST;

/** The street doors stand this far from the middle of the first and the last belt. */
export const FACE = 3.2;
/** The building: half its length, its back, the cut at the front of the floors, and its roof. */
export const HOUSE = { x: cellX(COLS - 1) + CELL / 2 + 0.3, back: BAY - LANE / 2 - 0.35, cut: AISLE + LANE / 2, top: BASE + FLOORS * HIGH };
/** The block of ground: half its length, its back, its front and its bottom. */
export const PLOT = { x: HOUSE.x, back: HOUSE.back - 5, front: 13, low: -3.6 };
