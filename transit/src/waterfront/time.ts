// The time of day, the water's state and the frame loop, on the shared diorama kit. The water, a ferry, the trains, the traffic and the people move.
import { makeConditions } from '../../../shared/conditions.js';
import { fxValues } from '../../../shared/fxrows.js';
import { DAYTIME_FX } from '../../../shared/daytime-fx.js';
import { makeDay } from '../../../shared/diorama/day.js';
import { makeLoop } from '../../../shared/diorama/loop.js';
import { makeWeather } from '../../../shared/diorama/weather.js';
import { makeSea } from '../../../shared/system-seastate.js';
import { HOURS, paceAt } from '../hours.ts';
import { savedSky, SKIES } from '../skies.ts';
import { carsAt, peopleAt } from './busy.ts';
import { FILM } from './film.ts';
import { FIRST_HOUR, OPENS } from './hour.ts';
import { CUT, PUDDLE } from './scene/grey.ts';
import { placeCars, road, runCars } from './scene/cars.ts';
import { dimSignals } from './scene/corner.ts';
import { placeFerries, runFerries } from './scene/ferry.ts';
import { LAMPS } from './scene/lamps.ts';
import { GI, LIGHTS, LIT, RAIN, RAYS, V } from './scene/light.ts';
import { busyPeople, FIGURES, runPeople } from './scene/people.ts';
import { placeTrains, runTrains, TRAINS } from './scene/trains.ts';
import { HARBOUR, redrawWith } from './scene/water.ts';
import { SUN, WORLD } from './scene/world.ts';
import { renderer, STAGE, TOY } from './setup.ts';
import { VIEW } from './view.ts';

export const HOUR = fxValues(DAYTIME_FX, TOY);
export const FIRST_SKY = savedSky(TOY);
/** The weather. The rain comes with a wind from the south-east, along the tracks. */
export const WEATHER = makeWeather({ conditions: makeConditions({ storm: SKIES[FIRST_SKY], direction: { x: -0.94, z: 0.34 } }), uWet: PUDDLE.uniforms.uWet });
export const DAY = makeDay({
  renderer, world: WORLD, lit: LIT, gi: GI, lights: LIGHTS, rays: RAYS, cut: CUT, weather: WEATHER,
  // The sun is true in the afternoon: it stands over the city.
  hour: OPENS, tau: HOUR.tau, runs: FIRST_HOUR === 'day', front: { hour: HOURS.afternoon, way: SUN }, pace: paceAt, streets(hour, how) { TRAINS.set(hour); road.want = carsAt(hour); busyPeople(peopleAt(hour), how); },
  tell({ lamps, exposure, day }) { LAMPS.shine(lamps); dimSignals(1 / exposure); FIGURES.dim(0.3 + 0.7 * day); },
});
// The loop moves the weather's own clock, so the sea only reads the weather.
const SEA = makeSea({ weather: Object.create(WEATHER.conditions, { to: { value: () => {} } }) as typeof WEATHER.conditions }).join({ blockwater: HARBOUR });
let clock = 0;
// The rays take the ferries, the trains and the traffic once all of them stand.
const place = () => { V.damp.value = PUDDLE.uniforms.uWet.value.x; placeFerries(); placeTrains(); placeCars(); V.boxes!.update(); };
place();
/** The loop. It runs while the water does. */
export const LOOP = makeLoop({ toy: TOY, stage: STAGE, world: WORLD, view: VIEW, cut: CUT, film: FILM, rays: RAYS, rain: RAIN, weather: WEATHER, day: DAY, drive(dt) { SEA.to(clock += dt); V.damp.value = PUDDLE.uniforms.uWet.value.x; runFerries(dt, SEA.now.seaState ?? 0); runTrains(dt); runCars(dt); runPeople(dt); V.boxes!.update(); }, still: place, people: FIGURES.draw });
export const { tv, draw, wake } = LOOP;
redrawWith(draw);
