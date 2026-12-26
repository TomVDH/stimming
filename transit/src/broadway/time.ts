// The time of day and the frame loop, on the shared diorama kit.
import { makeConditions } from '../../../shared/conditions.js';
import { fxValues } from '../../../shared/fxrows.js';
import { DAYTIME_FX } from '../../../shared/daytime-fx.js';
import { makeDay } from '../../../shared/diorama/day.js';
import { makeLoop } from '../../../shared/diorama/loop.js';
import { makeWeather } from '../../../shared/diorama/weather.js';
import { FILM } from './film.ts';
import { CUT, PUDDLE } from './scene/grey.ts';
import { placeBuses } from './scene/buses.ts';
import { placeCars, runCars } from './scene/cars.ts';
import { dimSignals } from './scene/corner.ts';
import { LAMPS } from './scene/lamps.ts';
import { GI, LIGHTS, LIT, RAIN, RAYS, V } from './scene/light.ts';
import { placeFreight, runFreight } from './scene/freight.ts';
import { FIGURES, runPeople } from './scene/people.ts';
import { placeTrains, runTrains } from './scene/trains.ts';
import { SUN, WORLD } from './scene/world.ts';
import { renderer, STAGE, TOY } from './setup.ts';
import { VIEW } from './view.ts';
import { savedSky, SKIES } from '../skies.ts';

/** The hours to pick from. The dusk is that of the Classic place. */
export const HOURS = { noon: 12.5, afternoon: 16.13, golden: 17.6, dusk: 19.6 } as const;
export type Hour = keyof typeof HOURS;
let first: Hour = 'afternoon';
try { const v = localStorage.getItem(`stimming.${TOY}.hour`); if (v && v in HOURS) first = v as Hour; } catch { /* storage is off */ }
export const chosen = () => first;
export const HOUR = fxValues(DAYTIME_FX, TOY);
export const FIRST_SKY = savedSky(TOY);
/** The weather. The rain here comes with a wind from the south-east, along the trench. */
export const WEATHER = makeWeather({ conditions: makeConditions({ storm: SKIES[FIRST_SKY], direction: { x: -0.94, z: 0.34 } }), uWet: PUDDLE.uniforms.uWet });
export const DAY = makeDay({
  renderer, world: WORLD, lit: LIT, gi: GI, lights: LIGHTS, rays: RAYS, cut: CUT, weather: WEATHER,
  hour: HOURS[first], tau: HOUR.tau, runs: false, front: { hour: HOURS.afternoon, way: SUN }, pace: () => 0, streets: () => {},
  tell({ lamps, exposure, day }) { LAMPS.shine(lamps); dimSignals(1 / exposure); FIGURES.dim(0.3 + 0.7 * day); },
});
// The rays take the vehicles once all of them stand.
const place = () => { placeTrains(); placeFreight(); placeCars(); placeBuses(); V.boxes!.update(); }, run = (dt: number) => { runTrains(dt); runFreight(dt); runCars(dt); placeBuses(dt); runPeople(dt); V.boxes!.update(); };
place();
/** The loop. It runs while the traffic does. */
export const LOOP = makeLoop({ toy: TOY, stage: STAGE, world: WORLD, view: VIEW, cut: CUT, film: FILM, rays: RAYS, rain: RAIN, weather: WEATHER, day: DAY, drive: run, still: place, people: FIGURES.draw });
export const { tv, draw, wake } = LOOP;
