// The weather on a diorama: one storm value drives the rain, the wet ground and the clouds before the sun.
import type { Vector4 } from 'three';
import type { Air, makeConditions } from '../conditions.js';
import { reduced } from '../stim.js';

// The clouds come in this many seconds. The ground wets faster than it dries.
const COME = 1.8, WETS = 5, DRIES = 12;
const ease = (from: number, to: number, dt: number, s: number) => reduced() || Math.abs(to - from) < 0.004 ? to : from + (to - from) * (1 - Math.exp(-dt / s));

type Conditions = ReturnType<typeof makeConditions<Air>>;
/** Makes the weather. conditions is the scene's own makeConditions(). uWet is the uniform of puddle.ts.
 * shelter is the part of the wind that the houses round the block let through. */
export function makeWeather({ conditions, uWet, shelter = 0.6 }: { conditions: Conditions; uWet: { value: Vector4 }; shelter?: number }) {
  /** The most water that this rain leaves on the ground. */
  const most = () => conditions.air.air > 0.02 ? 0.55 + 0.45 * conditions.air.air : 0;
  let storm: number = conditions.storm, wet = storm > 0.08 ? 1 : 0;
  const wind = () => conditions.wind(shelter);
  /** Lets the weather change to a storm value. */
  const turnTo = (to: number) => { storm = to; };
  /** Moves the weather on by dt seconds. True while it changes. */
  function step(dt: number): boolean {
    const was = conditions.storm, before = wet;
    if (was !== storm) conditions.set({ storm: ease(was, storm, dt, COME) });
    wet = ease(wet, most(), dt, most() > wet ? WETS : DRIES);
    uWet.value.x = wet;
    uWet.value.y = conditions.air.air;
    return conditions.storm !== was || wet !== before;
  }
  /** Sets the weather at once. */
  function set(to: number) { storm = to; conditions.set({ storm }); wet = most(); step(0); }
  /** Moves the clock on: the rings in the puddles, and the gusts. */
  function run(dt: number) {
    conditions.to(conditions.time + dt);
    uWet.value.z = conditions.time % 1000;
  }
  return { conditions, wind, turnTo, step, set, run };
}
export type Weather = ReturnType<typeof makeWeather>;
