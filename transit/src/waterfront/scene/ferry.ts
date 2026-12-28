// The two ferries: the shared model where the timetable has it, and a spare one at rest.
import { Matrix4 } from 'three';
import { reduced } from '../../../../shared/stim.js';
import { SLIPS, WATER } from '../dims.ts';
import { berth, bob, FIRST, ferryAt, HOME, STAY, trailAt } from '../ferry.ts';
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
/** Sets the seconds from the ferry's stop. Under 0 it is on its way in. */
export function setFerry(t: number) { time = t; }
/** Moves the ferries on by dt seconds. waves is how rough the water is, 0 to 1. */
export function runFerries(dt: number, waves: number) { time += dt; clock += dt; rough = waves; placeFerries(); }
