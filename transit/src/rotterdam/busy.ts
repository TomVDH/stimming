// How busy the place is at each hour of the day. Guesses. Pure: no three.js here.
import { day, rush } from '../hours.ts';

/** The share of the trains, the trams, the buses, the cars and the bicycles that run, 0 to 1. */
export const trafficAt = (h: number) => Math.min(1, 0.2 + 0.72 * day(h) + 0.2 * rush(h));
