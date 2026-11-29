// Load order: view/camera runs first.
import '../view/camera.ts';
import { Color } from 'three';
import { dayAt } from '../../../shared/daytime.js';
import { makeYear } from '../keeper/year.ts';
import type { YearState } from '../keeper/year.ts';
import { flow, setFlow } from '../sim/solve.ts';
import { HEMI, SUN } from '../world/ground.ts';

export const year = makeYear();

// The solve's flow eases to the schedule over about this many seconds.
const FLOW_EASE = 4;
// A Dev discharge holds until the next season.
let override: number | null = null;
year.onSeason(() => { override = null; });
export function holdFlow(q: number): void { override = q; setFlow(q); }

const tint = new Color();
// The season's light on the sun and the sky fill.
function light(s: YearState): void {
  const d = dayAt(s.hour);
  SUN.position.set(d.sun[0] * 20, Math.max(0.15, d.sun[1]) * 20, d.sun[2] * 20);
  SUN.color.setRGB(d.light[0], d.light[1], d.light[2]);
  // Cloud cuts the sun more than the sky.
  SUN.intensity = 1.3 * d.level * (1 - 0.65 * s.weather);
  HEMI.color.copy(tint.setRGB(d.ambient[0], d.ambient[1], d.ambient[2])).lerp(tint.setRGB(0.55, 0.6, 0.58), 0.5 + 0.4 * s.weather);
  HEMI.intensity = 1.5 * (0.35 + 0.65 * d.day);
}

// dt: the simulated seconds since the last call, so the year pauses asleep.
export function stepYear(dt: number): YearState {
  const s = year.step(dt);
  if (override === null) setFlow(flow() + (s.flow - flow()) * Math.min(1, dt / FLOW_EASE));
  light(s);
  return s;
}

// Next season: the flow keeps easing from where it is, so nothing jumps.
export function nextSeason(): YearState {
  const s = year.skip();
  light(s);
  return s;
}

light(year.at());
setFlow(year.at().flow);
