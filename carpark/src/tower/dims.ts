// The tower's sizes, in metres. No three.js here.
import { BAY } from '../scene/dims.ts';

export { BAY, DECK, STREET } from '../scene/dims.ts';
// Bays, floors and rows. Row 0 is the front.
export const B = 10, F = 8, R = 4;
// Each row keeps one gap on each floor under the top.
export const PALLETS = R * (B * F - (F - 1));
// The exits: bay 0 on the ground floor of the front row and of the back row.
export const EXITS = [0, (R - 1) * F * B];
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

/** The centre x of a bay and the floor line y of a floor. */
export const bayX = (x: number) => X0 + (x + 0.5) * BAY.L;
export const floorY = (y: number) => y * BAY.H;
