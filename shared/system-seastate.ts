// Sea: one system for the state of the water, open sea or lake.
// It draws nothing and it imports no effect: a toy joins only the water it made.
// Standard: docs/standards/shared-fx.md, Systems. Guide: docs/guides/shader-bench.md.
//
//   const water = makeSea({ from: env, pace: 0.6 });     // env: the scene's Sky and weather. Or weather.
//   water.join({ sea });                                 // sea: what createWaterscape() returns
//   water.join({ water: now => { ... } });               // the lake: wtWaves() and wtRings() take now's values
//   water.to(seconds);                                   // each frame, after env.to() and before anything draws
//   sea.step(dt * 0.6, camera);                          // the toy still steps and draws the sea
//
// A sea joins one system. In Sky and weather it takes the storm; here it takes the sea state.
import type { FxSystem } from './fx-spec.js';
import { makeSystem, type Adapters, type Drivers, type Taker } from './system.js';
import type { Signals } from './signals.js';

export const SEASTATE = {
  id: 'seastate', name: 'Sea',
  drivers: ['weather'],
  modules: ['weather', 'sea', 'water', 'blockwater'],
  roots: ['weather.storm', 'weather.fog'],
  // The system adds these itself.
  gives: ['seaState', 'seaTime'],
  use: {
    // A driver: its import, then its option of makeSea().
    weather: ["import { makeConditions } from '../shared/conditions.js';", 'weather: makeConditions({ storm: 0.6, fog: 0 })'],
    sea: ['env.join({ sea });                           // sea: what createWaterscape() returns; the toy still steps it',
      '// Optional v35b: sea.set({ windWaves: 1, windGain: 1, windTurn: 0, gusts: 1 });'],
    water: ['env.join({ water: now => { time = now.seaTime; swell = now.lakeSwell; chop = now.lakeChop; sets = now.lakeSets; rings = now.rings; } });'],
    blockwater: ['env.join({ blockwater: harbour });                 // harbour: what makeWater() of the diorama kit returns'],
  },
} as const satisfies FxSystem;

/** A toy's own sea state for the moment, 0 to 1: a sheltered bay, or a sea that follows a wind knob. */
export type SeaRecipe = (now: Signals) => number;
type Sea = { set(v: { weather: number }): void };
export type Joined = { sea?: Sea | Taker; water?: Taker; blockwater?: { take: Taker } } & { [id: string]: object | Taker | undefined };

/** The least change of sea state that reaches the sea: each set() builds its spectra again. */
export const SEA_GRAIN = 0.01;

/**
 * Joins the weather a toy made to the water it made.
 * @param o state: the toy's own sea state, 0 to 1; absent, the storm.
 * pace: the sea's clock against the scene's; a big sea reads right a little slow.
 * grain: the least change of sea state that reaches the sea.
 */
export function makeSea({ weather, from, state, pace = 1, grain = SEA_GRAIN }: Omit<Drivers, 'day'> & { state?: SeaRecipe; pace?: number; grain?: number } = {}) {
  let time = 0;
  // The state each sea has now.
  const has = new WeakMap<object, number>();
  const adapters: Adapters = {
    sea(m: Sea, now) {
      const s = now.seaState ?? 0, was = has.get(m);
      if (was !== undefined && Math.abs(s - was) < grain) return;
      has.set(m, s);
      m.set({ weather: s });
    },
  };
  return makeSystem<Joined>(SEASTATE, adapters, { weather, from }, now => {
    time += (now.dt ?? 0) * pace;
    now.seaTime = time;
    now.seaState = Math.min(1, Math.max(0, state ? state(now) : now.storm ?? 0));
  });
}
export type SeaSystem = ReturnType<typeof makeSea>;
