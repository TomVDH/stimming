// The Paternoster's sizes, in metres. No three.js here.
// Four loops of cabins stand side by side. Each loop hangs on a chain at its front and one at its back.
export { DECK, STREET } from '../scene/dims.ts';

/** The loops, the cabins of one loop, and the pallets. Pallet i is cabin n of loop g: i = g * CABINS + n. */
export const LOOPS = 4, CABINS = 26, PALLETS = LOOPS * CABINS;
/** The chain from one cabin to the next, and all of it. */
export const STEP = 2.6, ROUND = CABINS * STEP;
/** The links of a chain between two cabins, and the length of one. */
export const LINKS = 13, PITCH = STEP / LINKS;
/** The chain wheels: 26 teeth, so one tooth fits one link. */
export const TEETH = 26, WHEEL = TEETH * PITCH / (2 * Math.PI);
/** From a chain to the pin that a cabin hangs on, and from the loop's middle line to that pin. */
export const ARM = 1.9 - WHEEL, OUT = WHEEL + ARM;
/** An arm swings round while its cabin is this near to an end, in metres of chain. */
export const SWING = 2.4;
/** The pin stands this high over its pallet. A cabin is this wide and this high. */
export const PIN = 2.34, CABIN = { wide: 2.6, high: 2.4 };
/** The heights of the lower and the upper wheels. */
export const LOW = PIN + OUT, TOP = LOW + ROUND / 2 - Math.PI * WHEEL;
/** From one loop to the next, and each loop's middle. */
export const APART = 6.9;
export const loopX = (g: number) => (g - (LOOPS - 1) / 2) * APART;
/** Half the width of the garage, and its height. */
export const SIDE = LOOPS * APART / 2, TALL = TOP + OUT + 0.55;
/** From the middle: the chains, the frame, and the inner face of the doors. */
export const CHAIN = 2.98, FRAME = 3.2, FACE = 3.4;
/** A car on a pallet looks out of the front, the way that it leaves. */
export const AHEAD = 1.5 * Math.PI;
