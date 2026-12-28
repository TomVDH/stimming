// How busy the station is at each hour of the day. Guesses. Pure: no three.js here.
import { day, rush } from '../hours.ts';

/** The share of the trains, trams, buses, cars and cyclists that run, 0 to 1. */
export const trafficAt = (h: number) => Math.min(1, 0.2 + 0.65 * day(h) + 0.2 * rush(h));
