// The time of day and the frame loop, on the shared diorama kit.
import { makeConditions } from '../../../shared/conditions.js';
import { fxValues } from '../../../shared/fxrows.js';
import { DAYTIME_FX } from '../../../shared/daytime-fx.js';
import { makeDay } from '../../../shared/diorama/day.js';
import { makeLoop } from '../../../shared/diorama/loop.js';
import { makeWeather } from '../../../shared/diorama/weather.js';
import { day, HOURS, paceAt } from '../hours.ts';
import { savedSky, SKIES } from '../skies.ts';
import { peopleAt, trafficAt } from './busy.ts';
import { FILM } from './film.ts';
import { FIRST_HOUR, OPENS } from './hour.ts';
import { CUT, PUDDLE } from './scene/grey.ts';
import { GI, LIGHTS, LIT, RAIN, RAYS, V } from './scene/light.ts';
import { placeBuses } from './scene/buses.ts';
import { placeCars, runCars, traffic } from './scene/cars.ts';
import { shine } from './scene/lamps.ts';
import { busyMarket } from './scene/market.ts';
import { busyPeople, FIGURES, runPeople } from './scene/people.ts';
import { placeTrains, runTrains, trains } from './scene/trains.ts';
import { SUN, WORLD } from './scene/world.ts';
import { renderer, STAGE, TOY } from './setup.ts';
import { VIEW } from './view.ts';

export const HOUR = fxValues(DAYTIME_FX, TOY);
export const FIRST_SKY = savedSky(TOY);
/** The weather. The wind blows along avenue Fonsny, to the right end. */
export const WEATHER = makeWeather({ conditions: makeConditions({ storm: SKIES[FIRST_SKY], direction: { x: 0.97, z: 0.24 } }), uWet: PUDDLE.uniforms.uWet });
export const DAY = makeDay({
  renderer, world: WORLD, lit: LIT, gi: GI, lights: LIGHTS, rays: RAYS, cut: CUT, weather: WEATHER,
  // The sun is true at noon. The shared sun moves the other way on this map, so it stays on the open side all day.
  hour: OPENS, tau: HOUR.tau, runs: FIRST_HOUR === 'day', front: { hour: HOURS.noon, way: SUN }, pace: paceAt,
  streets(hour, how) { trains.busy = trafficAt(hour); traffic.busy(trafficAt(hour)); busyPeople(peopleAt(hour), how); busyMarket(day(hour)); },
  tell({ lamps, exposure, day }) { shine(lamps, exposure); FIGURES.dim(0.3 + 0.7 * day); },
});
// The rays take the vehicles once all of them stand.
const place = () => { placeCars(); placeBuses(); placeTrains(); V.boxes!.update(); }, run = (dt: number) => { const step = Math.min(dt, 0.1); runCars(step); placeBuses(step); runTrains(dt); runPeople(step); V.boxes!.update(); };
place();
/** The loop. It runs while the trains and the cars do. */
export const LOOP = makeLoop({ toy: TOY, stage: STAGE, world: WORLD, view: VIEW, cut: CUT, film: FILM, rays: RAYS, rain: RAIN, weather: WEATHER, day: DAY, drive: run, still: place, people: FIGURES.draw });
export const { tv, draw, wake } = LOOP;
