// How busy the place is at each hour of the day. Guesses. Pure: no three.js here.
import { day, rush } from '../hours.ts';

/** The share of the trains that run, 0 to 1. */
export const trafficAt = (h: number) => Math.min(1, 0.25 + 0.6 * day(h) + 0.35 * rush(h));
