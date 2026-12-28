// The Pencil towers' sizes, in metres. No three.js here.
// Three slim towers stand in the gaps between houses. On each floor one car stands on each side of the lift.
export { DECK, STREET } from '../scene/dims.ts';

/** The towers, the floors of each one, and each tower's middle. */
export const FLOORS = [11, 14, 9], TOWERS = FLOORS.length, APART = 15.4;
export const towerX = (t: number) => (t - (TOWERS - 1) / 2) * APART;
/** The height of the lowest floor over the street, and of one floor. */
export const BASE = 3.1, HIGH = 2.32;
/** The height of a pallet on floor l. Floor -1 is the street. */
export const levelY = (l: number) => (l < 0 ? 0 : BASE + l * HIGH);
/** From the lift's middle to the middle of a rack. */
export const RACK = 2.56;
/** A place is on floor l, side 0 (left) or 1 (right): i = l * 2 + side. The first place of each tower in the whole row. */
export const PLACES = FLOORS.map(n => 2 * n), FIRST = FLOORS.map((_, t) => PLACES.slice(0, t).reduce((a, b) => a + b, 0)), ALL = PLACES.reduce((a, b) => a + b, 0);
export const levelOf = (i: number) => Math.floor(i / 2), sideOf = (i: number) => i % 2;
/** Some places of each tower stay free, so the lift can choose. */
export const SPARE = 2;
/** The pallets of each tower, and the first one of each. */
export const EACH = PLACES.map(n => n - SPARE), START = EACH.map((_, t) => EACH.slice(0, t).reduce((a, b) => a + b, 0)), PALLETS = EACH.reduce((a, b) => a + b, 0);
export const towerOf = (p: number) => { let t = TOWERS - 1; while (START[t] > p) t--; return t; };
/** Half the width of a tower, half its depth, and the height of its roof. */
export const WIDE = 4, FACE = 3.3, roofY = (t: number) => levelY(FLOORS[t]) + 0.5;
/** A car looks out of the front, the way that it leaves. */
export const AHEAD = 1.5 * Math.PI;
