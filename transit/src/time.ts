// The hub's time of day, on the shared diorama kit.
import { fxValues } from '../../shared/fxrows.js';
import { DAYTIME_FX } from '../../shared/daytime-fx.js';
import { makeDay } from '../../shared/diorama/day.js';
import { carsAt, cyclistsAt, peopleAt } from './busy.ts';
import { FIRST_HOUR, OPENS } from './hour.ts';
import { HOURS, paceAt } from './hours.ts';
import { renderer, TOY } from './setup.ts';
import { WEATHER } from './weather.ts';
import { cyclists } from './scene/cyclists.ts';
import { CUT } from './scene/grey.ts';
import { LAMPS } from './scene/lamps.ts';
import { LIGHTS, RAYS } from './scene/light.ts';
import { GI, LIT } from './scene/lit.ts';
import { busyPeople, FIGURES } from './scene/people.ts';
import { setHands } from './scene/platform.ts';
import { dimSignals } from './scene/signals.ts';
import { road } from './scene/traffic.ts';
import { WORLD } from './scene/world.ts';

export const HOUR = fxValues(DAYTIME_FX, TOY);
export const DAY = makeDay({
  renderer, world: WORLD, lit: LIT, gi: GI, lights: LIGHTS, rays: RAYS, cut: CUT, weather: WEATHER,
  // The afternoon sun comes over the front.
  hour: OPENS, tau: HOUR.tau, runs: FIRST_HOUR === 'day', front: { hour: HOURS.afternoon, way: [-36, 47, 86] },
  pace: paceAt,
  streets(hour, how) { road.want = carsAt(hour); cyclists.want = cyclistsAt(hour); busyPeople(peopleAt(hour), how); },
  tell({ hour, lamps, exposure, day }) { setHands(hour); LAMPS.shine(lamps); dimSignals(1 / exposure); FIGURES.dim(0.3 + 0.7 * day); },
});
