// How busy the block is at each hour of the day. Pure: no three.js here.
import { bell, day, rush } from '../hours.ts';

/** The people on the block at an hour, and the cars on its streets. More cars than this jam the corner. */
export const peopleAt = (h: number) => Math.round(30 + 290 * day(h) + 130 * bell(h, 12.5, 0.8) + 850 * rush(h));
export const carsAt = (h: number) => Math.round(5 + 34 * day(h) + 6 * rush(h));
/** The most of each that an hour asks for. */
export const MOST = { people: 1180, cars: 45 };
