// The tower's sizes, in metres. No three.js here.
import { B, F, R } from '../park.ts';

// Bay length, floor height and row depth.
export const BAY = { L: 5.6, H: 2.4, D: 2.8 };
/** The tower's left face; the exit door stands here. */
export const X0 = -B * BAY.L / 2;
/** The rows stand this far apart; the inner columns lie between them. */
export const APART = BAY.D + 0.1;
/** The centre z of a row; row 0 is the front. */
export const rowZ = (r: number) => ((R - 1) / 2 - r) * APART;
/** The column height, and the front and back column lines. */
export const tall = F * BAY.H + 0.3, zf = rowZ(0) + BAY.D / 2, zr = -zf;
/** The z of each column line, front to back: row r stands between lines r and r + 1. */
export const LINES = Array.from({ length: R + 1 }, (_, i) => (i === 0 ? zf : i === R ? zr : rowZ(i - 0.5)));
// The pallet top stands this high over its floor line.
export const DECK = 0.14;
// The street lies level with a ground-floor pallet top.
export const STREET = DECK;

/** The centre x of a bay and the floor line y of a floor. */
export const bayX = (x: number) => X0 + (x + 0.5) * BAY.L;
export const floorY = (y: number) => y * BAY.H;
