// The time of day and the frame loop, on the shared diorama kit. Nothing drives yet.
import { makeConditions } from '../../../shared/conditions.js';
import { fxValues } from '../../../shared/fxrows.js';
import { DAYTIME_FX } from '../../../shared/daytime-fx.js';
import { makeDay } from '../../../shared/diorama/day.js';
import { makeLoop } from '../../../shared/diorama/loop.js';
import { makeWeather } from '../../../shared/diorama/weather.js';
import { FILM } from './film.ts';
import { CUT, PUDDLE } from './scene/grey.ts';
import { FIGURES, GI, LIGHTS, LIT, RAIN, RAYS } from './scene/light.ts';
import { SUN, WORLD } from './scene/world.ts';
import { renderer, STAGE, TOY } from './setup.ts';
import { VIEW } from './view.ts';

/** The hours to pick from. There is no night yet: no lamp stands. */
export const HOURS = { noon: 12.5, afternoon: 16.13, golden: 17.6, dusk: 19 } as const;
export type Hour = keyof typeof HOURS;
let first: Hour = 'afternoon';
try { const v = localStorage.getItem(`stimming.${TOY}.hour`); if (v && v in HOURS) first = v as Hour; } catch { /* storage is off */ }
export const chosen = () => first;
export const HOUR = fxValues(DAYTIME_FX, TOY);
/** The weather: dry and still for now. */
const WEATHER = makeWeather({ conditions: makeConditions({ storm: 0 }), uWet: PUDDLE.uniforms.uWet });
export const DAY = makeDay({
  renderer, world: WORLD, lit: LIT, gi: GI, lights: LIGHTS, rays: RAYS, cut: CUT, weather: WEATHER,
  // The sun is true at noon. The shared sun moves the other way on this map, so it stays on the open side all day.
  hour: HOURS[first], tau: HOUR.tau, runs: false, front: { hour: HOURS.noon, way: SUN }, pace: () => 0, streets: () => {},
  tell({ day }) { FIGURES.dim(0.3 + 0.7 * day); },
});
/** The loop. It rests while the view stands still. */
export const LOOP = makeLoop({ toy: TOY, stage: STAGE, world: WORLD, view: VIEW, cut: CUT, film: FILM, rays: RAYS, rain: RAIN, weather: WEATHER, day: DAY, drive: () => false, still() {}, people: FIGURES.draw });
export const { tv, draw, wake } = LOOP;
