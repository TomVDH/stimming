// Sky and weather: one system for the time of day, the weather and the modules that follow them.
// It draws nothing and it imports no effect: a toy joins only the modules it made.
// Standard: docs/standards/shared-fx.md, Systems. Guide: docs/guides/weather.md.
//
//   const env = makeSkyWeather({ day: dayClock({ hour: 18.3 }), weather: makeConditions({ storm: 0.2 }) });
//   env.join({ clouddeck: deck, sea });                 // any subset of SKYWEATHER.modules
//   env.join({ precip: (now, dt) => move(dt, now.wind, pfRain(now.rain)) });   // a module with no instance joins as a function
//   env.to(seconds);                                    // each frame, before anything draws
//   env.now.sun;                                        // the same signals, for the toy's own shaders
import type { FxSystem } from './fx-spec.js';
import { makeSystem, type Adapters, type DayDriver, type Taker, type WeatherDriver } from './system.js';
import type { CloudLight, CloudTravel, Signals } from './signals.js';

export { systemRows, type DayDriver, type DayState, type Taker, type WeatherDriver } from './system.js';

export const SKYWEATHER = {
  id: 'skyweather', name: 'Sky and weather',
  drivers: ['daytime', 'weather'],
  modules: ['daytime', 'weather', 'clouddeck', 'sea', 'precip', 'glass', 'wetground', 'fog'],
  roots: ['daytime.hour', 'weather.storm', 'weather.fog'],
  use: {
    // A driver: its import, then its option of makeSkyWeather().
    daytime: ["import { dayClock } from '../shared/daytime.js';", 'day: dayClock({ hour: 18.3 })'],
    weather: ["import { makeConditions } from '../shared/conditions.js';", 'weather: makeConditions({ storm: 0.2, fog: 0 })'],
    clouddeck: [
      "import { makeCloudDeckTSL } from '../shared/clouddeck-tsl.js';",
      "import { makeStormBase } from '../shared/stormbase-tsl.js';",
      "import { STORMBASE_FX } from '../shared/clouds-fx.js';",
      "import { fxValues } from '../shared/fxrows.js';",
      '// Optional storm base. The updraft centre and radius are in km.',
      'const stormBase = makeStormBase(TSL, { centre: [0, -4], radius: 1.8 });',
      'const deck = makeCloudDeckTSL(THREE, TSL, renderer, { sky, skyAt, stormBase });',
      "deck.set(fxValues(STORMBASE_FX, 'mytoy'));",
      'env.join({ clouddeck: deck });',
    ],
    sea: ['env.join({ sea });'],
    precip: ['env.join({ precip: (now, dt) => { rain = move(dt, now.wind, pfRain(now.rain)); } });'],
    wetground: ['env.join({ wetground: now => { uWet.value = now.wet; uRain.value = now.rain; uTime.value = now.time; } });'],
    fog: ['env.join({ fog: (now, dt) => { sunDir = now.key; sunColour = now.keyColour; fogColour = now.ambient; drift.x += now.wind.x * dt; drift.z += now.wind.z * dt; } });'],
    glass: ['env.join({ glass: (now, dt) => { pane.step(dt, Math.hypot(now.wind.x, now.wind.z)); wet = now.paneRain; mist = now.paneMist; } });'],
  },
} as const satisfies FxSystem;

/** A toy's own light on the clouds, for a physical sky. */
export type LightRecipe = (now: Signals) => CloudLight;
type Deck = { set(v: { cover: number }): void; move(t: number, travel: CloudTravel): void; light(l: CloudLight): void };
type Sea = { set(v: { weather: number }): void };
export type Joined = { clouddeck?: Deck | Taker; sea?: Sea | Taker; precip?: Taker; glass?: Taker; wetground?: Taker; fog?: Taker } & { [id: string]: object | Taker | undefined };

// One adapter for each module whose calls differ from take().
const ADAPTERS: Adapters = {
  clouddeck(m: Deck, now) {
    if (now.cover !== undefined) m.set({ cover: now.cover });
    if (now.time !== undefined && now.cloudTravel) m.move(now.time, now.cloudTravel);
    if (now.cloudLight) m.light(now.cloudLight);
  },
  sea(m: Sea, now) { if (now.storm !== undefined) m.set({ weather: now.storm }); },
};

/** The staged light: the key light of daytime.js, less the sun that fog and cloud hold back. */
const staged: LightRecipe = now => ({
  dir: now.key ?? [0, 1, 0], gain: (now.keyLevel ?? 1) * (now.sunShare ?? 1),
  night: (now.ambient ?? [0, 0, 0]).map(c => c * (now.night ?? 0)),
});

/**
 * Joins the drivers a toy made to the modules it made.
 * @param o day and weather are both optional: a missing driver gives no signals, and no module gets a call for them.
 */
export function makeSkyWeather({ day, weather, light = staged }: { day?: DayDriver; weather?: WeatherDriver; light?: LightRecipe } = {}) {
  return makeSystem<Joined>(SKYWEATHER, ADAPTERS, { day, weather }, now => { if (day) now.cloudLight = light(now); });
}
export type SkyWeather = ReturnType<typeof makeSkyWeather>;
