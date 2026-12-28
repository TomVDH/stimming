// The time of day and the frame loop, on the shared diorama kit. The sharp shadows and the people follow the view.
import { makeConditions } from '../../../shared/conditions.js';
import { fxValues } from '../../../shared/fxrows.js';
import { DAYTIME_FX } from '../../../shared/daytime-fx.js';
import { makeDay } from '../../../shared/diorama/day.js';
import { makeLoop } from '../../../shared/diorama/loop.js';
import { makeWeather } from '../../../shared/diorama/weather.js';
import { HOURS, paceAt } from '../hours.ts';
import { savedSky, SKIES } from '../skies.ts';
import { FILM } from './film.ts';
import { FIRST_HOUR, OPENS } from './hour.ts';
import { placeCars, road } from './scene/cars.ts';
import { dimSignals } from './scene/signals.ts';
import { CUT, PUDDLE } from './scene/grey.ts';
import { shine } from './scene/lamps.ts';
import { FIGURES, GI, LIGHTS, LIT, RAIN, RAYS, WALKERS } from './scene/light.ts';
import { SUN, WORLD } from './scene/world.ts';
import { renderer, STAGE, TOY } from './setup.ts';
import { climb, look, reach, VIEW } from './view.ts';

export const HOUR = fxValues(DAYTIME_FX, TOY);
export const FIRST_SKY = savedSky(TOY);
export const WEATHER = makeWeather({ conditions: makeConditions({ storm: SKIES[FIRST_SKY], direction: { x: 0.9, z: 0.4 } }), uWet: PUDDLE.uniforms.uWet });
export const DAY = makeDay({
  renderer, world: WORLD, lit: LIT, gi: GI, lights: LIGHTS, rays: RAYS, cut: CUT, weather: WEATHER,
  hour: OPENS, tau: HOUR.tau, runs: FIRST_HOUR === 'day', front: { hour: HOURS.afternoon, way: SUN }, pace: paceAt, streets: () => {},
  tell({ lamps, day, exposure }) { shine(lamps, exposure); dimSignals(1 / exposure); FIGURES.dim(0.3 + 0.7 * day); },
});
const walk = (dt: number) => WALKERS.step(dt, look.x, reach());
placeCars();
/** The loop. It runs while the traffic does. */
export const LOOP = makeLoop({
  toy: TOY, stage: STAGE, world: WORLD, view: VIEW, cut: CUT, film: FILM, rays: RAYS, rain: RAIN, weather: WEATHER, day: DAY,
  drive(dt) { road.step(Math.min(dt, 0.1)); placeCars(dt); walk(dt); }, still() { placeCars(); walk(0); }, people: FIGURES.draw,
  before() { climb(); if (WORLD.follow(look.x, reach())) renderer.shadowMap.needsUpdate = true; },
});
export const { tv, draw, wake } = LOOP;
