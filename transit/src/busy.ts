// How busy the hub is at each hour of the day. Pure: no three.js here.
import { bell, day, rush } from './hours.ts';

/** The people in the hub at an hour, and the cars and vans on its roads. More than 80 of them block the ring. */
export const peopleAt = (h: number) => Math.round(50 + 480 * day(h) + 250 * bell(h, 12.5, 0.8) + 3270 * rush(h));
export const carsAt = (h: number) => Math.round(8 + 54 * day(h) + 16 * rush(h));
/** The cyclists on the path at an hour. */
export const cyclistsAt = (h: number) => Math.round(3 + 8 * day(h) + 13 * rush(h));
/** The most of each that an hour asks for. */
export const MOST = { people: 3800, cars: 80, cyclists: 24 };
