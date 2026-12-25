// The robots' traffic under the library.
// A robot with no pallet drives under the parked cars. One with a pallet needs free floor.
import { ELEVATOR } from '../pace.ts';
import { traffic } from '../traffic.ts';
import { CELL, COLS, LANE } from './dims.ts';

/** The robots' top speed and pull with a van, the time to lift a pallet, the pause at each corner, and the lifts' speed, pull and pause. */
export const PACE = { drive: 1.2, pull: 0.6, hook: 0.8, corner: 0.4, lift: ELEVATOR.speed, haul: ELEVATOR.pull, pause: 0.4 };
export const { cellsOf, share, runTime, book, route } = traffic({ cols: COLS, cell: CELL, lane: LANE }, PACE);
