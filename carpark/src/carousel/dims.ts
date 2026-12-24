// The Carousel's sizes, in metres. No three.js here.
// Each level has three rings of cars round one lift. The two inner rings have one gap each.
// An angle is in radians: 0 looks at the front, a quarter turn looks right.
export { DECK, STREET } from '../scene/dims.ts';

/** The levels, the cells of each ring, and the cell that stays free. The outer ring needs no gap. */
export const LEVELS = 3, CELLS = [8, 21, 34], GAPS = [0, 0, -1], RINGS = CELLS.length;
/** The pallets of each ring, of one level, and all of them. */
export const OWN = CELLS.map((n, i) => n - +(GAPS[i] >= 0)), EACH = OWN.reduce((a, b) => a + b), PALLETS = LEVELS * EACH;
/** From the middle to the pallets' centres of ring 0, and from one ring to the next. */
export const NEAR = 5.8, APART = 5.95, MID = CELLS.map((_, i) => NEAR + i * APART);
/** The inner and outer edge of each ring's frame. */
export const EDGE = [[3.1, 8.57], [9.04, 14.5], [14.99, 20.43]];
/** The columns between the rings: how far out they stand, their angles, and half their width. No car crosses there. */
export const POSTS = [8.805, 14.745], TURNS = Array.from({ length: 6 }, (_, n) => (n + 0.5) * Math.PI / 3), POST = 0.15;
/** The lift's disc, the hole in its bridge, the pit, and the pit wall's back. */
export const DISC = 2.98, SHAFT = 3.06, HOLE = 20.6, WALL = 21.2;
/** The height of a level, and of its pallets. Level 0 is the top one. */
export const HIGH = 3, levelY = (l: number) => -3.2 - l * HIGH;
/** The pit's floor, and the plane of the cut through the ground. */
export const PIT = levelY(LEVELS - 1) - 1, CUT = 13;
/** The block of ground: half its width, its back, and its bottom. */
export const SOIL = { half: 28, back: -27, low: PIT - 3.8 };
/** From the middle to the doors on the bridge, half the bridge's width, and the disc of its middle. */
export const FACE = 3.5, BRIDGE = 2.9, HUB = 4.8;
/** At the street the lift looks left, the way that a car leaves. */
export const AWAY = 1.5 * Math.PI;
/** A car at angle a looks out, away from the lift. */
export const faceOf = (a: number) => a - Math.PI / 2;
