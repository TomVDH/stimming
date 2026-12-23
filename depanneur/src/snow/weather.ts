// The weather: the shared storm and fog drive the sky, the air, the rushing fog, the flakes and the settling snow.
// The links live in DEV_WIRES (shared/devrows.js); this file runs them.
import { Vector2 } from 'three/webgpu';
import { weather } from '../../../shared/weather.js';
import { DEV_WIRES } from '../../../shared/devrows.js';
import { fxPreset } from '../../../shared/fx-presets.js';
import { fall, type Snow } from './grid.ts';
import { FALL, type Flakes } from './flakes.ts';
import type { Surface } from './surface.ts';
import type { Sky } from '../sky.ts';
import { RUSHV, type Fog } from '../fog.ts';
import { createSpells } from './spells.ts';

/** The shared weather's inputs for this toy, each 0 to 1. storm is the strongest that a storm gets: see spells.ts. */
export const WX: Record<string, number> = { fog: 0, ...fxPreset('depanneur', 'weather'), storm: .85 };
/** Metres of new snow an hour at full fall. */
export const SETTLE = { rate: 3 };
// The snowfall reaches all rows once in this many frames.
const SWEEP = 32;
const SKY = DEV_WIRES.sky.depanneur, FLAKE = DEV_WIRES.precip.depanneur, RUSHES = DEV_WIRES.rushfog.depanneur, NONE = {};
// The wind blows from the front street across the crossing.
export const WAY = [0.86, -0.5] as const;

/** Film, as the flakes need it: while it is on, its shutter sets their streak. */
export interface Shutter { readonly on: boolean; readonly look: { fps: number; shutter: number } }

/** A gust's strength for the fog: 0 under the mean wind, about 1 at its peak. */
const front = (gust: number) => { const x = Math.min(1, Math.max(0, (gust - 0.9) / 0.75)); return x * x * (3 - 2 * x); };

export function createWeather(snow: Snow, surface: Surface, flakes: Flakes, sky: Sky, fog: Fog, film: Shutter, still: boolean) {
  const wind = new Vector2(), spells = createSpells();
  let t = 0, row = 0, due = 0, sweep = 0, age = 0, secs = 0;
  return {
    wind, spells,
    step(dt: number) {
      t += dt;
      // With reduced motion no gust comes by.
      const at = still ? 0 : t, now: typeof WX = { ...WX, storm: still ? WX.storm : spells.step(dt, WX.storm) };
      const w = weather(now.storm, { fog: now.fog, t: at }), root = SKY.drive(now, dt, NONE);
      sky.set(still ? 0 : dt, { skCover: root.skCover, hazeD: root.hazeD, hazeH: SKY.fixed.hazeH, fogD: w.fogD, fogH: w.fogH });
      wind.set(...WAY).multiplyScalar(still ? 0 : w.wind * w.gust);
      fog.set({ ...RUSHV, ...RUSHES.drive({ ...now, puff: RUSHV.puff, curtain: RUSHV.curtain, bank: RUSHV.bank, drift: RUSHV.drift }, dt, NONE) });
      fog.flow(...WAY);
      fog.move(still ? 0 : dt * w.wind * w.gust);
      // A gust reaches the lens, then the houses downwind at the wind's own pace.
      const pace = Math.max(4, w.wind);
      const gustAt = (u: number) => front(weather(now.storm, { fog: now.fog, t: at - u / pace }).gust);
      fog.gusts(gustAt);
      const { expo } = FLAKE.drive({ film: Number(film.on), fps: film.look.fps, shutter: film.look.shutter, still: FALL.expo }, dt, NONE);
      flakes.step(still ? 0 : dt, wind, w.air, expo, still ? 0 : front(w.gust), gustAt);
      const drop = dt * w.air * SETTLE.rate / 3600;
      due += drop; age += dt;
      surface.fall(drop);
      const rows = Math.ceil(snow.nz / SWEEP), j1 = Math.min(snow.nz, row + rows);
      // Every row of one sweep takes the same depth.
      if (!row) { sweep = due; due = 0; secs = age; age = 0; }
      fall(snow, sweep, row, j1, secs);
      surface.settle(row, j1);
      row = j1 === snow.nz ? 0 : j1;
    },
  };
}
