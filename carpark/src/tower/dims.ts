// The tower's sizes, in metres. No three.js here.
import { BAY } from '../scene/dims.ts';

export { BAY, DECK, STREET } from '../scene/dims.ts';
// Bays, floors and rows. Row 0 is the front.
export const B = 10, F = 8, R = 4;
// Each row has a clear ground floor between its doors, and one gap on each floor over it, but the top one.
export const EACH = B * F - (B - 2) - (F - 2), PALLETS = R * EACH;
/** The ends of each row's ground floor: a car leaves at EXIT and comes in at ENTRY. Both count in the row's own slots. */
export const EXIT = 0, ENTRY = B - 1;
/** The same places in the slots of the whole tower. */
export const EXITS = Array.from({ length: R }, (_, r) => r * B * F + EXIT), ENTRIES = EXITS.map(i => i + ENTRY);
/** The tower's left face; the ways out are here, and the ways in at the other end. */
export const X0 = -B * BAY.L / 2;
/** The rows stand this far apart; the inner columns lie between them. */
export const APART = BAY.D + 0.1;
/** The centre z of a row; row 0 is the front. */
export const rowZ = (r: number) => ((R - 1) / 2 - r) * APART;
/** The column height, and the front and back column lines. */
export const tall = F * BAY.H + 0.3, zf = rowZ(0) + BAY.D / 2, zr = -zf;
/** The z of each column line, front to back: row r stands between lines r and r + 1. */
export const LINES = Array.from({ length: R + 1 }, (_, i) => (i === 0 ? zf : i === R ? zr : rowZ(i - 0.5)));

/** The centre x of a bay and the floor line y of a floor. */
export const bayX = (x: number) => X0 + (x + 0.5) * BAY.L;
export const floorY = (y: number) => y * BAY.H;
