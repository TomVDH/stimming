// The robots' traffic on the field.
import { traffic } from '../traffic.ts';
import { CELL, COLS, LANE } from './dims.ts';

/** The robots' top speed and pull with a van, the time to take hold of a car, and the pause at each corner. */
export const PACE = { drive: 1.5, pull: 0.7, hook: 1.8, corner: 0.3 };
export const { cellsOf, share, runTime, book, route } = traffic({ cols: COLS, cell: CELL, lane: LANE }, PACE);
