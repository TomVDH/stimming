// Load order: view/camera runs first.
import '../view/camera.ts';
import { Color } from 'three';
import { dayAt } from '../../../shared/daytime.js';
import { makeYear } from '../keeper/year.ts';
import { stepAt } from '../keeper/steps.ts';
import type { YearState } from '../keeper/year.ts';
import { flow, setFlow } from '../sim/solve.ts';
import { HEMI, SUN } from '../world/ground.ts';
import { setMist } from '../water/mist.ts';

export const year = makeYear();

// The solve's flow eases to the schedule over about this many seconds.
const FLOW_EASE = 4;
// A Dev discharge holds until the next season.
let override: number | null = null;
year.onSeason(() => { override = null; });
export function holdFlow(q: number): void { override = q; setFlow(q); }

const tint = new Color();
// The step's light eases in over about this many seconds.
const LIGHT_EASE = 5;
let hour = stepAt(year.at()).hour, cloud = stepAt(year.at()).weather;
// The step's light on the sun and the sky fill; dt 0 jumps straight to it.
function light(s: YearState, dt = 0): void {
  const p = stepAt(s);
  const k = dt > 0 ? Math.min(1, dt / LIGHT_EASE) : 1;
  hour += (p.hour - hour) * k;
  cloud += (p.weather - cloud) * k;
  const d = dayAt(hour);
  SUN.position.set(d.sun[0] * 20, Math.max(0.15, d.sun[1]) * 20, d.sun[2] * 20);
  SUN.color.setRGB(d.light[0], d.light[1], d.light[2]);
  // Cloud cuts the sun more than the sky.
  SUN.intensity = 1.3 * d.level * (1 - 0.65 * cloud);
  HEMI.color.copy(tint.setRGB(d.ambient[0], d.ambient[1], d.ambient[2])).lerp(tint.setRGB(0.55, 0.6, 0.58), 0.5 + 0.4 * cloud);
  HEMI.intensity = 1.5 * (0.35 + 0.65 * d.day);
  setMist(cloud);
}

// dt: the simulated seconds since the last call, so the year pauses asleep.
export function stepYear(dt: number): YearState {
  const s = year.step(dt);
  if (override === null) setFlow(flow() + (s.flow - flow()) * Math.min(1, dt / FLOW_EASE));
  light(s, dt);
  return s;
}

// Next season: the flow and the light keep easing from where they are, so nothing jumps.
export function nextSeason(): YearState {
  return year.skip();
}

light(year.at());
setFlow(year.at().flow);
