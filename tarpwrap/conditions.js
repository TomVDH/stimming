// Tarp wrap's weather state: one fog, wind and clock for the tarps, the rain and the clouds. It is always a storm.
import { makeConditions } from '../shared/conditions.js';
import { weather } from '../shared/weather.js';
import { STORM, swellAt } from './sim.js';

/** The street channels the wind: along the face, and a little toward the wall. */
const DOWN = Object.freeze({ x: 0.9897, z: -0.1434 });
/** The scud crosses at 6.1 m/s in the full storm. */
const SCUD = 6.1 / STORM;
const DRY = weather(1).wind;
/** The middle of swellAt(). */
const SWELL = 0.72;

/** look holds the Dev rows Wind and Cloud speed, read live. */
export const tarpConditions = (look = { wind: 1, cloud: 1 }, fog = 0) => makeConditions({
  storm: 1, fog, direction: DOWN,
  mean: (_storm, air) => STORM * look.wind * air.wind / DRY,
  aloft: mean => mean * SCUD * look.cloud,
  // The rain swells with the sheet: the same slow swell, round its own mean.
  gust: t => swellAt(t) / SWELL,
});
/** The share of the storm that the falling rain takes, down in the street. */
export const RAIN_SHARE = 5.5 / STORM;
