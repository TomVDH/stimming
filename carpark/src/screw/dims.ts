// The screw tower's sizes, in metres. No three.js here.
// Two ramps wind round one core, like a double screw. The whole tower turns on a fixed thread.
// So it climbs or sinks as it turns, and a cell always moves along the same spiral line.
// An angle counts in bays: 0 looks at the front, 4 to the right, 12 to the left.
export { DECK, STREET } from '../scene/dims.ts';

/** The bays of a full turn, and one bay's angle. */
export const RING = 16, STEP = 2 * Math.PI / RING;
/** The ramps, the cells of one ramp, and the pallets. Each pallet keeps its cell. */
export const RAMPS = 2, CELLS = 64, PALLETS = RAMPS * CELLS;
/** The height between one ramp and the next, and the climb from one cell to the next. */
export const COIL = 2.7, RISE = 2 * COIL / RING;
/** The bay at each door: left, then right. Each ramp has its own door. */
export const DOOR_BAY = [12, 4];
/** From the middle to a pallet's centre, the core's columns, the ramp's edge, and the hole in the street. */
export const CELL = 9.65, CORE = 6.9, EDGE = 12.3, HOLE = 12.8;
/** The ramp's top lies this far under the middle of a cell, and it is this thick. */
export const SINK = 0.26, THICK = 0.1;
/** The tower's foot and its top, from the lowest cells. */
export const FOOT = -1.3, HEAD = (CELLS - 0.5) * RISE + 2.3;
/** The pit's floor, and the plane of the cut through the ground. */
export const PIT = -(CELLS - 1) * RISE - 2.9, CUT = 7.4;
/** The block of ground: half its width, its back, and its bottom. */
export const SOIL = { half: 21, back: -18, low: PIT - 2.4 };
/** A car on a pallet looks out, away from the core. */
export const faceOf = (k: number) => k * STEP - Math.PI / 2;
