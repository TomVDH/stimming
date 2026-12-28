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
import { CUT, PUDDLE } from './scene/grey.ts';
import { GI, LIGHTS, LIT, RAIN, RAYS, V } from './scene/light.ts';
import { buses, placeBuses, runBuses } from './scene/buses.ts';
import { showBikes } from './scene/bikes.ts';
import { cars, dimSignals, placeCars, runCars } from './scene/cars.ts';
import { runCrossings } from './scene/crossings.ts';
import { cyclists, placeCyclists, runCyclists } from './scene/cyclists.ts';
import { FOUNTAIN } from './scene/fountain.ts';
import { shine } from './scene/lamps.ts';
import { busyPeople, crowd, FIGURES, runPeople } from './scene/people.ts';
import { placeTrains, runTrains, trains } from './scene/trains.ts';
import { camera, SUN, WORLD } from './scene/world.ts';
import { renderer, STAGE, TOY } from './setup.ts';
import { VIEW } from './view.ts';

export const HOUR = fxValues(DAYTIME_FX, TOY);
export const FIRST_SKY = savedSky(TOY);
/** The weather. The wind blows along the tracks, to the right end. */
export const WEATHER = makeWeather({ conditions: makeConditions({ storm: SKIES[FIRST_SKY], direction: { x: 0.97, z: 0.24 } }), uWet: PUDDLE.uniforms.uWet });
export const DAY = makeDay({
  renderer, world: WORLD, lit: LIT, gi: GI, lights: LIGHTS, rays: RAYS, cut: CUT, weather: WEATHER,
  // The sun is true at noon. The shared sun moves the other way on this map, so it stays on the open side all day.
  hour: OPENS, tau: HOUR.tau, runs: FIRST_HOUR === 'day', front: { hour: HOURS.noon, way: SUN }, pace: paceAt,
  streets(hour, how) { trains.busy = buses.busy = cars.busy = cyclists.busy = trafficAt(hour); busyPeople(peopleAt(hour), how); },
  tell({ lamps, exposure, day }) { shine(lamps, exposure); dimSignals(1 / exposure); FIGURES.dim(0.3 + 0.7 * day); },
});
// The rays take the vehicles once all of them stand.
const rolling = [...buses.all, ...cars.all];
const place = () => { placeTrains(); placeBuses(); placeCars(); placeCyclists(); V.boxes!.update(); }, run = (dt: number) => { runTrains(dt); runCrossings(rolling, dt); runBuses(dt); runCars(dt); runCyclists(dt, crowd.all); runPeople(dt); FOUNTAIN.step(dt, WEATHER.wind()); V.boxes!.update(); };
place();
/** The loop. It runs while the traffic does. */
export const LOOP = makeLoop({ toy: TOY, stage: STAGE, world: WORLD, view: VIEW, cut: CUT, film: FILM, rays: RAYS, rain: RAIN, weather: WEATHER, day: DAY, drive: run, still: place, people: FIGURES.draw, before: () => showBikes(camera.position) });
export const { tv, draw, wake } = LOOP;
