// The time of day and the frame loop, on the shared diorama kit. The trains and all that drives in the streets move.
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
import { placeCyclists } from './scene/cyclists.ts';
import { FIGURES } from './scene/people.ts';
import { placeTrains, runTrains, trains } from './scene/trains.ts';
import { placeBuses, traffic } from './scene/buses.ts';
import { placeCars } from './scene/cars.ts';
import { placeTrams } from './scene/trams.ts';
import { SUN, WORLD } from './scene/world.ts';
import { renderer, STAGE, TOY } from './setup.ts';
import { VIEW } from './view.ts';

export const HOUR = fxValues(DAYTIME_FX, TOY);
export const FIRST_SKY = savedSky(TOY);
/** The weather. The rain comes with a wind from the south-west, over the tracks to the zoo. */
export const WEATHER = makeWeather({ conditions: makeConditions({ storm: SKIES[FIRST_SKY], direction: { x: -0.7, z: -0.71 } }), uWet: PUDDLE.uniforms.uWet });
export const DAY = makeDay({
  renderer, world: WORLD, lit: LIT, gi: GI, lights: LIGHTS, rays: RAYS, cut: CUT, weather: WEATHER,
  hour: OPENS, tau: HOUR.tau, runs: FIRST_HOUR === 'day', front: { hour: HOURS.afternoon, way: SUN }, pace: paceAt, streets(hour) { trains.busy = traffic.busy = trafficAt(hour); },
  tell({ day }) { FIGURES.dim(0.3 + 0.7 * day); },
});
// The rays take the vehicles once all of them stand.
const place = () => { placeTrains(); placeTrams(); placeBuses(); placeCars(); placeCyclists(); V.boxes!.update(); };
place();
/** The loop. It runs while they do. */
export const LOOP = makeLoop({ toy: TOY, stage: STAGE, world: WORLD, view: VIEW, cut: CUT, film: FILM, rays: RAYS, rain: RAIN, weather: WEATHER, day: DAY, drive(dt) { runTrains(dt); traffic.step(dt); placeTrams(); placeBuses(dt); placeCars(dt); placeCyclists(); V.boxes!.update(); }, still: place, people: FIGURES.draw });
export const { tv, draw, wake } = LOOP;
