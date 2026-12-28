// How busy the place is at each hour of the day. Guesses. Pure: no three.js here.
import { day, rush } from '../hours.ts';

/** The people in the place at an hour. */
export const peopleAt = (h: number) => Math.round(50 + 770 * day(h) + 230 * rush(h));
/** The most people that an hour asks for. */
export const MOST = 1050;
/** The share of the trains, the trams, the buses, the cars and the bicycles that run, 0 to 1. */
export const trafficAt = (h: number) => Math.min(1, 0.2 + 0.72 * day(h) + 0.2 * rush(h));
