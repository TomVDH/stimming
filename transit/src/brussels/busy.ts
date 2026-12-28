// How busy the place is at each hour of the day. Guesses. Pure: no three.js here.
import { day, rush } from '../hours.ts';

/** The people in the place at an hour. */
export const peopleAt = (h: number) => Math.round(40 + 600 * day(h) + 220 * rush(h));
/** The share of the trains, the trams, the buses and the cars that run, 0 to 1. */
export const trafficAt = (h: number) => Math.min(1, 0.2 + 0.72 * day(h) + 0.2 * rush(h));
/** The most people that an hour asks for. */
export const MOST = 860;
