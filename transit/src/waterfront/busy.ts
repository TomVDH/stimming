// How busy the place is at each hour of the day. Guesses. Pure: no three.js here.
import { bell, day, rush } from '../hours.ts';

/** The people in the place at an hour, and the cars on its three streets. */
export const peopleAt = (h: number) => Math.round(25 + 230 * day(h) + 60 * bell(h, 12.5, 0.8) + 300 * rush(h));
export const carsAt = (h: number) => Math.round(3 + 14 * day(h) + 8 * rush(h));
/** The most of each that an hour asks for. */
export const MOST = { people: 620, cars: 25 };
