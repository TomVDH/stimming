// Load order: run/colour runs first.
import './colour.ts';
import { reduced } from '../../../shared/stim.js';
import { state } from '../state.ts';
import { clamp } from '../util.ts';
import { val } from '../bar.ts';
import { S0, ROLLOFF, SPEED, DRIVE, S1 } from '../place.ts';
import { air, stages } from './stations.ts';
import { stepWipers } from './wipers.ts';
import { odd, stepStrange } from './strange.ts';
import { simStep } from '../glass/step.ts';

// The car's place along the tunnel, its speed and the run's state.
export const car = { s: S0, v: 0, mode: 'parked', t: 0, stopAt: -1, jolt: 0 };
// Bobbing: pitch and heave ease after the jolts.
export const bob = { p: 0, h: 0, vp: 0, vh: 0 };

export let seed = 0;

function stepCar(dt: number) {
  state.lastS = car.s;
  if (car.mode === 'rolling') {
    car.t += dt;
    const pace = val('pace', 1);
    // The chain pulls at a steady pace; past the exit the driver rolls out and brakes.
    const goal = (car.s < ROLLOFF ? SPEED : DRIVE * clamp((S1 - car.s) / 3 + 0.06)) * pace * (1 - odd.hold);
    car.v += (goal - car.v) * (1 - Math.exp(-dt / (car.s < ROLLOFF ? 0.45 : 0.9)));
    car.s = Math.min(S1, car.s + car.v * dt);
    if (car.s >= S1 - 0.002) { car.mode = 'done'; car.v = 0; car.stopAt = state.time; }
  }
  // The dryer's air shakes the body a little.
  if (air > 0.05 && !reduced()) { bob.vp += (Math.random() - 0.5) * 0.05 * air * dt * 30; bob.vh += (Math.random() - 0.5) * 0.04 * air * dt * 30; }
  // Pitch and heave on a damped spring.
  const k = 30, c = 7;
  bob.vp += (-k * bob.p - c * bob.vp) * dt;
  bob.vh += (-k * bob.h - c * bob.vh) * dt;
  bob.p += bob.vp * dt;
  bob.h += bob.vh * dt;
}
// One step of everything: the car, the wipers, the stages, the glass.
export function advance(dt: number) {
  state.time += dt;
  stepStrange();
  stepCar(dt);
  stepWipers(dt);
  stages(dt);
  simStep(dt);
  if (++seed > 997) seed = 1;
}
