// The weather: one storm value drives the rain, the wet ground and the clouds before the sun.
import { reduced } from '../../shared/stim.js';
import { hubConditions } from './conditions.ts';
import { TOY } from './setup.ts';
import { wetUniforms } from './scene/puddle.ts';

/** The storm for each choice in the Settings. */
export const SKIES = { dry: 0, light: 0.3, rain: 0.52, storm: 0.85 } as const;
export type Sky = keyof typeof SKIES;
let first: Sky = 'dry';
try { const v = localStorage.getItem(`stimming.${TOY}.sky`); if (v && v in SKIES) first = v as Sky; } catch { /* storage is off */ }
export const chosenSky = () => first;

export const conditions = hubConditions(SKIES[first]);
// The houses round the block break part of the wind.
const SHELTER = 0.6;
export const wind = () => conditions.wind(SHELTER);
let storm: number = SKIES[first], wet = storm > 0.08 ? 1 : 0;
/** Lets the weather change to a storm value. */
export const turnTo = (to: number) => { storm = to; };
/** The most water that this rain leaves on the ground. */
const most = () => conditions.air.air > 0.02 ? 0.55 + 0.45 * conditions.air.air : 0;
// The clouds come in s seconds. The ground wets faster than it dries.
const COME = 1.8, WETS = 5, DRIES = 12;
const ease = (from: number, to: number, dt: number, s: number) => reduced() || Math.abs(to - from) < 0.004 ? to : from + (to - from) * (1 - Math.exp(-dt / s));
/** Moves the weather on by dt seconds. True while it changes. */
export function stepWeather(dt: number): boolean {
  const was = conditions.storm, before = wet;
  if (was !== storm) conditions.set({ storm: ease(was, storm, dt, COME) });
  wet = ease(wet, most(), dt, most() > wet ? WETS : DRIES);
  wetUniforms.uWet.value.x = wet;
  wetUniforms.uWet.value.y = conditions.air.air;
  return conditions.storm !== was || wet !== before;
}
/** Sets the weather at once. */
export function setStorm(to: number) { storm = to; conditions.set({ storm }); wet = most(); stepWeather(0); }
/** Moves the clock on: the rings in the puddles, and the gusts. */
export function runWeather(dt: number) {
  conditions.to(conditions.time + dt);
  wetUniforms.uWet.value.z = conditions.time % 1000;
}
