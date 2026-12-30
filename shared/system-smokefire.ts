// Smoke, gas and fire: one system for the light and the wind on a fire, a jet, a smoke column and an explosion.
// It draws nothing and it imports no effect: a toy joins only the modules it made.
// Standard: docs/standards/shared-fx.md, Systems. Guide: docs/reference/shader-bench.md.
//
//   const air = makeSmokeFire({ day: dayClock({ hour: 18.3 }), weather: makeConditions({ storm: 0.2 }) });
//   air.join({ explosion: ex });                        // any subset of SMOKEFIRE.modules
//   air.to(seconds);                                    // each frame, before anything draws
//
// A scene that has Sky and weather too gives that system: makeSmokeFire({ from: env }). Call env.to() first.
//
// The toy still steps each module: a gas runs on its own fixed clock.
import type { FxSystem } from './fx-spec.js';
import { makeSystem, type Adapters, type Drivers, type Taker } from './system.js';
import type { Flat, Signals, Triple } from './signals.js';

export const SMOKEFIRE = {
  id: 'smokefire', name: 'Smoke, gas and fire',
  drivers: ['daytime', 'weather'],
  modules: ['daytime', 'weather', 'fire', 'jet', 'billows', 'explosion'],
  roots: ['daytime.hour', 'weather.storm'],
  use: {
    // A driver: its import, then its option of makeSmokeFire().
    daytime: ["import { dayClock } from '../shared/daytime.js';", 'day: dayClock({ hour: 18.3 })'],
    weather: ["import { makeConditions } from '../shared/conditions.js';", 'weather: makeConditions({ storm: 0.2, fog: 0 })'],
    fire: ['env.join({ fire });'],
    jet: ['env.join({ jet });'],
    billows: ['env.join({ billows });'],
    explosion: ['env.join({ explosion: ex });'],
  },
} as const satisfies FxSystem;

/** The light of the place on smoke: where it comes from, the sun's light and the sky's light. */
export type PlaceLight = { readonly dir: Triple; readonly sun: Triple; readonly sky: Triple };
/** A toy's own light on the smoke. Each module has its own scale of brightness. */
export type PlaceRecipe = (now: Signals) => PlaceLight;

type Vec = { set(...v: number[]): unknown };
type Colour = { setRGB(r: number, g: number, b: number): unknown };
type Gas = { u: { wind: { value: Vec } } };
type Billows = { u: { sunDir: { value: Vec }; sun: { value: Colour }; sky: { value: Colour } }; light(): void };
type Explosion = { sunDir: Vec; sun: Vec; sky: Vec; wind: Vec; relight(): void };
export type Joined = { fire?: Gas | Taker; jet?: Gas | Taker; billows?: Billows | Taker; explosion?: Explosion | Taker } & { [id: string]: object | Taker | undefined };

/** The staged light: the key light of daytime.js, less the sun that fog and cloud hold back. */
const staged: PlaceRecipe = now => {
  const k = (now.keyLevel ?? 1) * (now.sunShare ?? 1);
  return { dir: now.key ?? [0, 1, 0], sun: (now.keyColour ?? [1, 1, 1]).map(c => c * k), sky: now.ambient ?? [0, 0, 0] };
};

/**
 * Joins the drivers a toy made to the fire and smoke modules it made.
 * @param o light: the toy's own light on the smoke. windGain: the wind's push on a fire or a jet, for each m/s.
 */
export function makeSmokeFire({ day, weather, from, light = staged, windGain = 1 }: Drivers & { light?: PlaceRecipe; windGain?: number } = {}) {
  // A module works out its shade again only after the light moved by a visible step.
  const seen = new Map<object, string>();
  const moved = (m: object, l: PlaceLight) => {
    const key = [...l.dir, ...l.sun, ...l.sky].map(v => v.toFixed(2)).join();
    if (seen.get(m) === key) return false;
    seen.set(m, key);
    return true;
  };
  const push = (m: Gas, wind?: Flat) => { if (wind) m.u.wind.value.set(wind.x * windGain, 0, wind.z * windGain); };
  const adapters: Adapters = {
    fire: (m: Gas, now) => push(m, now.wind),
    jet: (m: Gas, now) => push(m, now.wind),
    billows(m: Billows, now) {
      if (!now.key) return;
      const l = light(now);
      if (!moved(m, l)) return;
      m.u.sunDir.value.set(...l.dir); m.u.sun.value.setRGB(l.sun[0], l.sun[1], l.sun[2]); m.u.sky.value.setRGB(l.sky[0], l.sky[1], l.sky[2]);
      m.light();
    },
    explosion(m: Explosion, now) {
      if (now.wind) m.wind.set(now.wind.x, now.wind.z);
      if (!now.key) return;
      const l = light(now);
      if (!moved(m, l)) return;
      m.sunDir.set(...l.dir); m.sun.set(...l.sun); m.sky.set(...l.sky);
      m.relight();
    },
  };
  return makeSystem<Joined>(SMOKEFIRE, adapters, { day, weather, from });
}
export type SmokeFire = ReturnType<typeof makeSmokeFire>;
