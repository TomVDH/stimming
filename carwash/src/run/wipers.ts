// Load order: run/stations runs first.
import './stations.ts';
import { clamp } from '../util.ts';
import { stages } from './stations.ts';
import { simStep } from '../glass/step.ts';
import { draw } from '../draw.ts';

// Angles in radians round each pivot; the passenger blade follows the driver's.
export const PARK = 0.05, TOPA = 1.85;
export const wip = { a: PARK, prev: PARK, mode: 'rest', t: 0, target: PARK, held: false };
export const passenger = (a: number) => 0.04 + (a - PARK) * 0.84;
export function stepWipers(dt: number) {
  wip.prev = wip.a;
  if (wip.mode === 'cycle') {
    // One stroke up and back takes 1.3 s.
    wip.t += dt / 1.3;
    if (wip.t >= 1) {
      if (wip.held) wip.t -= 1;
      else { wip.t = 1; wip.mode = 'rest'; }
    }
    wip.a = PARK + (TOPA - PARK) * (0.5 - 0.5 * Math.cos(wip.t * Math.PI * 2));
  } else if (wip.mode === 'hand') {
    // The blade follows the hand, as fast as the motor allows.
    const d = wip.target - wip.a, max = 5 * dt;
    wip.a += clamp(d, -max, max);
  } else if (wip.a > PARK + 1e-4) {
    wip.a = Math.max(PARK, wip.a - 3 * dt);
  } else wip.a = PARK;
  return Math.abs(wip.a - wip.prev) > 1e-5;
}
// With motion reduced, a wipe clears its fan in one step and the blades rest again.
export function instantWipe() {
  wip.prev = PARK; wip.a = TOPA;
  stages(0);
  simStep(0);
  wip.prev = wip.a = PARK;
  stages(0);
  draw();
}
