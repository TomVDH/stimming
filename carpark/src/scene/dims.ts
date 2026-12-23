// The tower's sizes, in metres. No three.js here.
import { B, F } from '../park.ts';

// Bay length, floor height and depth.
export const BAY = { L: 5.6, H: 2.4, D: 2.8 };
/** The tower's left face; the exit door stands here. */
export const X0 = -B * BAY.L / 2;
/** The column height, and the front and back column lines. */
export const tall = F * BAY.H + 0.3, zf = BAY.D / 2, zr = -BAY.D / 2;
// The pallet top stands this high over its floor line.
export const DECK = 0.14;
// The street lies level with a ground-floor pallet top.
export const STREET = DECK;

/** The centre x of a bay and the floor line y of a floor. */
export const bayX = (x: number) => X0 + (x + 0.5) * BAY.L;
export const floorY = (y: number) => y * BAY.H;
