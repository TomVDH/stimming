// The time of day and the frame loop, on the shared diorama kit.
import { makeConditions } from '../../../shared/conditions.js';
import { fxValues } from '../../../shared/fxrows.js';
import { DAYTIME_FX } from '../../../shared/daytime-fx.js';
import { makeDay } from '../../../shared/diorama/day.js';
import { makeLoop } from '../../../shared/diorama/loop.js';
import { makeWeather } from '../../../shared/diorama/weather.js';
import { HOURS, paceAt } from '../hours.ts';
import { savedSky, SKIES } from '../skies.ts';
import { trafficAt } from './busy.ts';
import { FILM } from './film.ts';
import { FIRST_HOUR, OPENS } from './hour.ts';
import { CUT, PUDDLE } from './scene/grey.ts';
import { GI, LIGHTS, LIT, RAIN, RAYS, V } from './scene/light.ts';
import { FIGURES } from './scene/people.ts';
import { placeTrains, runTrains, trains } from './scene/trains.ts';
import { SUN, WORLD } from './scene/world.ts';
import { renderer, STAGE, TOY } from './setup.ts';
import { VIEW } from './view.ts';

export const HOUR = fxValues(DAYTIME_FX, TOY);
export const FIRST_SKY = savedSky(TOY);
/** The weather. The rain comes with a wind from the west, down the hill. */
export const WEATHER = makeWeather({ conditions: makeConditions({ storm: SKIES[FIRST_SKY], direction: { x: -0.8, z: -0.6 } }), uWet: PUDDLE.uniforms.uWet });
export const DAY = makeDay({
  renderer, world: WORLD, lit: LIT, gi: GI, lights: LIGHTS, rays: RAYS, cut: CUT, weather: WEATHER,
  // The shared sun is turned, so that the afternoon lights the side of the first view.
  hour: OPENS, tau: HOUR.tau, runs: FIRST_HOUR === 'day', front: { hour: HOURS.afternoon, way: SUN }, pace: paceAt, streets(hour) { trains.busy = trafficAt(hour); },
  tell({ day }) { FIGURES.dim(0.3 + 0.7 * day); },
});
// The rays take the trains once all of them stand.
const place = () => { placeTrains(); V.boxes!.update(); };
place();
/** The loop. It runs while the trains do. */
export const LOOP = makeLoop({ toy: TOY, stage: STAGE, world: WORLD, view: VIEW, cut: CUT, film: FILM, rays: RAYS, rain: RAIN, weather: WEATHER, day: DAY, drive(dt) { runTrains(dt); V.boxes!.update(); }, still: place, people: FIGURES.draw });
export const { tv, draw, wake } = LOOP;
