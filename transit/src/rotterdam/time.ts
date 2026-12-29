// The time of day and the frame loop, on the shared diorama kit.
import { makeConditions } from '../../../shared/conditions.js';
import { fxValues } from '../../../shared/fxrows.js';
import { DAYTIME_FX } from '../../../shared/daytime-fx.js';
import { makeDay } from '../../../shared/diorama/day.js';
import { makeLoop } from '../../../shared/diorama/loop.js';
import { makeWeather } from '../../../shared/diorama/weather.js';
import { HOURS, paceAt } from '../hours.ts';
import { savedSky, SKIES } from '../skies.ts';
import { peopleAt, trafficAt } from './busy.ts';
import { FILM } from './film.ts';
import { FIRST_HOUR, OPENS } from './hour.ts';
import { showBikes } from './scene/bikes.ts';
import { CUT, PUDDLE } from './scene/grey.ts';
import { GI, LIGHTS, LIT, RAIN, RAYS, V } from './scene/light.ts';
import { busyPeople, crowd, FIGURES } from './scene/people.ts';
import { traffic } from './scene/cars.ts';
import { placeTraffic, runTraffic } from './scene/traffic.ts';
import { metro, placeTrains, runTrains, trains } from './scene/trains.ts';
import { camera, SUN, WORLD } from './scene/world.ts';
import { renderer, STAGE, TOY } from './setup.ts';
import { VIEW } from './view.ts';

export const HOUR = fxValues(DAYTIME_FX, TOY);
export const FIRST_SKY = savedSky(TOY);
/** The weather. The rain comes with the usual wind here, from the south-west. */
export const WEATHER = makeWeather({ conditions: makeConditions({ storm: SKIES[FIRST_SKY], direction: { x: 0.89, z: -0.46 } }), uWet: PUDDLE.uniforms.uWet });
export const DAY = makeDay({
  renderer, world: WORLD, lit: LIT, gi: GI, lights: LIGHTS, rays: RAYS, cut: CUT, weather: WEATHER,
  // The sun is true in the afternoon: it stands south-west, over the Weena.
  hour: OPENS, tau: HOUR.tau, runs: FIRST_HOUR === 'day', front: { hour: HOURS.afternoon, way: SUN }, pace: paceAt,
  streets(hour, how) { trains.busy = metro.busy = traffic.busy = trafficAt(hour); busyPeople(peopleAt(hour), how); },
  tell({ day }) { FIGURES.dim(0.3 + 0.7 * day); },
});
// The rays take the vehicles once all of them stand.
const place = () => { placeTraffic(); placeTrains(); V.boxes!.update(); };
place();
/** The loop. It runs while the vehicles do. */
export const LOOP = makeLoop({ toy: TOY, stage: STAGE, world: WORLD, view: VIEW, cut: CUT, film: FILM, rays: RAYS, rain: RAIN, weather: WEATHER, day: DAY, drive(dt) { const step = Math.min(dt, 0.1); runTraffic(step, crowd.all); runTrains(dt); crowd.step(step); V.boxes!.update(); }, still: place, people: FIGURES.draw, before: () => showBikes(camera.position) });
export const { tv, draw, wake } = LOOP;
