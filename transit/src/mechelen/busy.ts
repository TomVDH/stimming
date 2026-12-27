// How busy the station is at each hour of the day. Guesses. Pure: no three.js here.
import { day, rush } from '../hours.ts';

/** The people in the place at an hour. */
export const peopleAt = (h: number) => Math.round(25 + 375 * day(h) + 300 * rush(h));
/** The share of the trains, the buses, the cars and the cyclists that run, 0 to 1. */
export const trafficAt = (h: number) => Math.min(1, 0.2 + 0.65 * day(h) + 0.2 * rush(h));
/** The most people that an hour asks for. */
export const MOST = 700;
