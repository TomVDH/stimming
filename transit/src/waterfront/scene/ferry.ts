// The two ferries: the shared model where the timetable has it, and a spare one at rest.
import { Matrix4 } from 'three';
import { reduced } from '../../../../shared/stim.js';
import { SHIPS as SIZES } from '../../../../shared/vehicles/sizes.js';
import { SLIPS, WATER } from '../dims.ts';
import { aboard, berth, bob, FIRST, ferryAt, HOME, STAY, trailAt } from '../ferry.ts';
import type { Ride } from '../../scene/riders.ts';
import { V } from './light.ts';
import { HARBOUR } from './water.ts';

const SHIPS = V.body('ferry', SLIPS.length), m = new Matrix4();
// With reduced motion a ferry lies in the dock with its doors open.
let time = reduced() ? STAY / 4 : -FIRST, clock = 0, rough = 0;
/** Puts both ferries on the water. */
export function placeFerries() {
  const now = ferryAt(time);
  SLIPS.forEach((_, i) => {
    const home = i === HOME;
    if (home && !now.shown) return;
    const { x, z, u, v } = berth(i, home ? now.off : 0);
    // Its own x points out of the dock, and its own z to the right of that way.
    m.set(u, 0, -v, x, 0, 1, 0, WATER, v, 0, u, z, 0, 0, 0, 1);
    SHIPS.set(m, { near: home ? now.middle : 0, far: home ? now.outer : 0, leads: home ? now.out : true, sway: reduced() ? undefined : bob(clock + i * 40, rough) });
  });
  SHIPS.done();
  HARBOUR.sail(reduced() ? [] : trailAt(time));
}
/** The seconds from the ferry's stop. */
export const ferryTime = () => time;
// The rows of seats, from the middle to each end, and the places across them.
const ROWS = [5.65, 6.45, 8.75, 9.5, 12, 12.9, 13.8, 14.7], ACROSS = [-4.2, -3.1, -1.4, -0.4, 0.6, 1.5, 3, 4], SEAT = 0.45;
/** How many people ride on the ferry at most. */
export const FERRY_SEATS = 2 * ROWS.length * ACROSS.length;
/** Calls put for each person on the ferry. They sit, so its floor hides their legs. */
export function ferryRiders(put: Ride) {
  const now = ferryAt(time), full = aboard(time) * 0.6;
  if (!now.shown) return;
  const { x, z, u, v } = berth(HOME, now.off), { y } = reduced() ? { y: 0 } : bob(clock, rough);
  let k = 0;
  for (const d of [-1, 1]) for (const row of ROWS) for (const w of ACROSS) {
    const n = k++, a = d * row;
    if (n * 0.618 % 1 < full) put(n, x + u * a - v * w, WATER + y + SIZES.ferry.floor - SEAT, z + v * a + u * w, d * u, d * v, false);
  }
}
/** Sets the seconds from the ferry's stop. Under 0 it is on its way in. */
export function setFerry(t: number) { time = t; }
/** Moves the ferries on by dt seconds. waves is how rough the water is, 0 to 1. */
export function runFerries(dt: number, waves: number) { time += dt; clock += dt; rough = waves; placeFerries(); }
