// The screw's work: it turns until a cell stands at its door.
// Pallet i is cell n of ramp r: i = r * CELLS + n. The place of the tower is the cell number at both doors.
// Pure: no three.js, no DOM.
import { goneAt, timeOf } from '../pace.ts';
import { CELLS, DOOR_BAY, PALLETS, RING, RISE } from './dims.ts';

export const NONE = -1;
export const rampOf = (p: number) => Math.floor(p / CELLS), cellOf = (p: number) => p % CELLS;
/** The pallet across the tower. It comes to the other door at the same time. */
export const twin = (p: number) => (p + CELLS) % PALLETS;

/** The tower's top turn in degrees a second, its pull, and the rest before a turn in seconds. */
export const PACE = { turn: 15, twist: 3, pause: 0.6 };
const DEG = 360 / RING;
/** The seconds of a turn from cell a to cell b. */
export const turnTime = (a: number, b: number) => timeOf(Math.abs(b - a) * DEG, PACE.turn, PACE.twist);
/** The share of a turn over d cells that is done after t of its own seconds. The rows can change the pace, so its own time counts. */
export const turnShare = (d: number, t: number, own: number) =>
  (d ? goneAt(Math.abs(d) * DEG, PACE.turn, PACE.twist, t / own * turnTime(0, d)) / (Math.abs(d) * DEG) : 1);

/** Where pallet p stands when the tower is at pos: its bay and its height. */
export const bayOf = (p: number, pos: number) => DOOR_BAY[rampOf(p)] + cellOf(p) - pos;
export const heightOf = (p: number, pos: number) => (cellOf(p) - pos) * RISE;

/** The cell of the next stop: the asked pallet with the shortest turn. */
export const nextStop = (pos: number, asked: number[]) =>
  asked.map(cellOf).reduce((a, b) => (Math.abs(b - pos) < Math.abs(a - pos) ? b : a));
/** The asked pallets that stand at a door when the tower stops at cell n. */
export const atStop = (n: number, asked: number[]) => asked.filter(p => cellOf(p) === n);
