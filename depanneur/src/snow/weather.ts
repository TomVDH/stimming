// The weather: one storm value drives the wind, the flakes and the snow that settles.
import { Vector2 } from 'three/webgpu';
import { weather } from '../../../shared/weather.js';
import { fall, type Snow } from './grid.ts';
import type { Flakes } from './flakes.ts';
import type { Surface } from './surface.ts';

/** The storm, 0 to 1; metres of new snow an hour at full fall. */
export const SKY = { storm: 0.4, settle: 3 };
// The houses keep a quarter of the wind off the street.
const LEE = 0.75;
// The snowfall reaches all rows once in this many frames.
const SWEEP = 32;

export function createWeather(snow: Snow, surface: Surface, flakes: Flakes, still: boolean) {
  const wind = new Vector2();
  let t = 0, row = 0, due = 0, sweep = 0;
  return {
    wind,
    step(dt: number) {
      t += dt;
      const w = weather(SKY.storm, { t });
      wind.set(0.86, -0.5).multiplyScalar(still ? 0 : w.wind * w.gust * LEE);
      flakes.step(still ? 0 : dt, wind, w.air);
      due += dt * w.air * SKY.settle / 3600;
      const rows = Math.ceil(snow.nz / SWEEP), j1 = Math.min(snow.nz, row + rows);
      // Every row of one sweep takes the same depth.
      if (!row) { sweep = due; due = 0; surface.fall(sweep); }
      fall(snow, sweep, row, j1);
      const last = j1 === snow.nz;
      surface.upload({ i0: 0, j0: row, i1: snow.nx, j1 }, last);
      row = last ? 0 : j1;
    },
  };
}
