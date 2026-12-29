// Wet pane: one system for the water on a window.
// It draws nothing and it imports no effect: a toy joins only the panes it made.
// Standard: docs/standards/shared-fx.md, Systems. Guide: docs/reference/shader-bench.md.
//
//   const pane = makeWetPane({ from: env, speed: () => train.speed });   // env: the scene's Sky and weather. Or weather.
//   pane.join({ glass: motion });                        // motion: what wetGlassMotion() returns
//   pane.join({ wetglass: sim });                        // sim: what createWetGlassSim() returns
//   pane.to(seconds);                                    // each frame, after env.to() and before anything draws
//   pane.now.paneWet; pane.now.paneMist;                 // the drops and the mist, for the pane's shader
//
// The toy still draws the pane, and the blurred scene behind it.
import type { FxSystem } from './fx-spec.js';
import { makeSystem, type Adapters, type Drivers, type Taker } from './system.js';
import type { Signals } from './signals.js';

export const WETPANE = {
  id: 'wetpane', name: 'Wet pane',
  drivers: ['weather'],
  modules: ['weather', 'glass', 'wetglass'],
  roots: ['weather.storm', 'weather.fog'],
  // The system adds these itself.
  gives: ['paneWet', 'paneSpeed'],
  use: {
    // A driver: its import, then its option of makeWetPane().
    weather: ["import { makeConditions } from '../shared/conditions.js';", 'weather: makeConditions({ storm: 0.45, fog: 0 })'],
    glass: ['env.join({ glass: motion });                // motion: what wetGlassMotion() returns; the shader reads env.now.paneWet and paneMist'],
    wetglass: ['env.join({ wetglass: sim });               // sim: what createWetGlassSim() returns'],
  },
} as const satisfies FxSystem;

/** A toy's own value for the moment: the rain that reaches the pane, or the air's speed over it. */
export type PaneRecipe = (now: Signals) => number;
/** The simulated pane's rates at a pane rain of 1, in drops a second. */
export type SimRates = { rain: number; mist: number };
type Motion = { step(dt: number, speed: number, snap?: boolean): unknown };
type Sim = { advance(dt: number, drive: { rain: number; mist: number; wind: number; reduce: boolean; fog: number; side: number }): void };
export type Joined = { glass?: Motion | Taker; wetglass?: Sim | Taker } & { [id: string]: object | Taker | undefined };

/** Rain on glass's Rain weather: wetRates() in glass-fx.ts holds the same two numbers. */
export const SIM_RATES: SimRates = { rain: 30, mist: 260 };
/** The air speed in m/s at a simulated wind of 1, and the most the simulated pane takes. */
export const SIM_WIND = 15, SIM_WIND_MAX = 1.6;

/**
 * Joins the weather a toy made to the panes it made.
 * @param o rain: the rain that reaches this pane, 0 to 1.4; absent, the weather's pane rain.
 * speed: the air's speed over the pane in m/s; absent, the wind's.
 * wetIn and dryOut: seconds for the pane to wet and to dry. side: -1, the air comes from the right; 1, from the left.
 */
export function makeWetPane({ weather, from, rain, speed, wetIn = 1.2, dryOut = 4, side = -1, rates = SIM_RATES, reduce }: Omit<Drivers, 'day'> & {
  rain?: PaneRecipe; speed?: PaneRecipe; wetIn?: number; dryOut?: number; side?: -1 | 1; rates?: SimRates; reduce?: () => boolean;
} = {}) {
  let wet = 0, first = true;
  const adapters: Adapters = {
    // The first step has no speed to ease from.
    glass(m: Motion, now, dt) { m.step(dt, now.paneSpeed ?? 0, dt === 0); },
    wetglass(m: Sim, now, dt) {
      if (!(dt > 0)) return;
      const w = now.paneWet ?? 0;
      m.advance(dt, { rain: rates.rain * w, mist: rates.mist * w, wind: Math.min(SIM_WIND_MAX, (now.paneSpeed ?? 0) / SIM_WIND), reduce: reduce?.() ?? false, fog: now.paneMist ?? 0, side });
    },
  };
  return makeSystem<Joined>(WETPANE, adapters, { weather, from }, now => {
    const aim = Math.max(0, rain ? rain(now) : now.paneRain ?? 0), dt = now.dt ?? 0;
    // A pane wets fast and dries slowly.
    wet = first ? aim : wet + (aim - wet) * (1 - Math.exp(-dt / (aim > wet ? wetIn : dryOut)));
    first = false;
    now.paneWet = wet;
    now.paneSpeed = speed ? speed(now) : Math.hypot(now.wind?.x ?? 0, now.wind?.z ?? 0);
  });
}
export type WetPane = ReturnType<typeof makeWetPane>;
