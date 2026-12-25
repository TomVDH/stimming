// Sky and weather: one system for the time of day, the weather and the modules that follow them.
// It draws nothing and it imports no effect: a toy joins only the modules it made.
// Standard: docs/standards/shared-fx.md, Systems. Guide: docs/guides/weather.md.
//
//   const env = makeSkyWeather({ day: dayClock({ hour: 18.3 }), weather: makeConditions({ storm: 0.2 }) });
//   env.join({ clouddeck: deck, sea });                 // any subset of SKYWEATHER.modules
//   env.join({ precip: (now, dt) => move(dt, now.wind, pfRain(now.rain)) });   // a module with no instance joins as a function
//   env.to(seconds);                                    // each frame, before anything draws
//   env.now.sun;                                        // the same signals, for the toy's own shaders
import type { FxSpec, FxSystem } from './fx-spec.js';
import { fxRows, type FxRowOptions } from './fxrows.js';
import type { CloudLight, CloudTravel, Flat, Signals, Triple } from './signals.js';

export const SKYWEATHER = {
  id: 'skyweather', name: 'Sky and weather',
  drivers: ['daytime', 'weather'],
  modules: ['daytime', 'weather', 'clouddeck', 'sea', 'precip', 'glass'],
  roots: ['daytime.hour', 'weather.storm', 'weather.fog'],
  use: {
    // A driver: its import, then its option of makeSkyWeather().
    daytime: ["import { dayClock } from '../shared/daytime.js';", 'day: dayClock({ hour: 18.3 })'],
    weather: ["import { makeConditions } from '../shared/conditions.js';", 'weather: makeConditions({ storm: 0.2, fog: 0 })'],
    clouddeck: ['env.join({ clouddeck: deck });'],
    sea: ['env.join({ sea });'],
    precip: ['env.join({ precip: (now, dt) => { rain = move(dt, now.wind, pfRain(now.rain)); } });'],
    glass: ['env.join({ glass: (now, dt) => { pane.step(dt, Math.hypot(now.wind.x, now.wind.z)); wet = now.paneRain; mist = now.paneMist; } });'],
  },
} as const satisfies FxSystem;

/** The time of day at one moment: dayAt() in daytime.js gives it. */
export type DayState = {
  hour: number; sun: Triple; moon: Triple; key: Triple; light: Triple; level: number; ambient: Triple;
  day: number; night: number; stars: number; lamps: number;
};
/** A day driver: a fixed moment, or a clock such as dayClock() in daytime.js. */
export type DayDriver = DayState | { at(): DayState; step?(dt: number): unknown };
/** A weather driver: makeConditions() in conditions.ts gives it. */
export type WeatherDriver = {
  readonly storm: number; readonly fog: number; readonly time: number; readonly direction: Flat;
  readonly travel: CloudTravel;
  readonly air: { clouds: number; air: number; rain: number; fog: number; rings: number; haze: number; fogD: number; fogH: number; vis: number; sunK: number };
  to(t: number): void; wind(gain?: number): Flat; steady(gain?: number): Flat;
};
/** A toy's own light on the clouds, for a physical sky. */
export type LightRecipe = (now: Signals) => CloudLight;
/** A module with no instance joins as a function. */
export type Taker = (now: Signals, dt: number) => void;

type Deck = { set(v: { cover: number }): void; move(t: number, travel: CloudTravel): void; light(l: CloudLight): void };
type Sea = { set(v: { weather: number }): void };
/** A new module takes its signals itself (docs/standards/shared-fx.md, Module shape). */
type SelfTaker = { take: Taker };
export type Joined = { clouddeck?: Deck | Taker; sea?: Sea | Taker; precip?: Taker; glass?: Taker } & { [id: string]: object | Taker | undefined };

// One adapter for each module whose calls differ from take().
const ADAPTERS: { [id: string]: (m: never, now: Signals) => void } = {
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
  const now: Signals = {}, joined = new Map<string, object | Taker>();
  let last: number | undefined;
  const read = (dt: number) => {
    now.dt = dt;
    if (day) {
      if ('at' in day) day.step?.(dt);
      const d = 'at' in day ? day.at() : day;
      Object.assign(now, { hour: d.hour, sun: d.sun, moon: d.moon, key: d.key, keyColour: d.light, keyLevel: d.level, ambient: d.ambient, day: d.day, night: d.night, stars: d.stars, lamps: d.lamps });
    }
    if (weather) {
      const a = weather.air;
      Object.assign(now, {
        time: weather.time, storm: weather.storm, fog: weather.fog, wind: weather.wind(), windSteady: weather.steady(), windDirection: weather.direction,
        cover: a.clouds, cloudTravel: weather.travel, rain: a.air, paneRain: a.rain, paneMist: a.fog, rings: a.rings,
        haze: a.haze, fogDensity: a.fogD, fogHeight: a.fogH, visibility: a.vis, sunShare: a.sunK,
      });
    }
    if (day) now.cloudLight = light(now);
  };
  const give = (id: string, m: object | Taker, dt: number) => {
    if (typeof m === 'function') m(now, dt);
    else if ('take' in m) (m as SelfTaker).take(now, dt);
    else (ADAPTERS[id] as (m: object, now: Signals) => void)(m, now);
  };
  read(0);
  return {
    /** This frame's signals. The object stays the same; its values change in to(). */
    now,
    /** Adds modules by front id. It throws on an id the system does not hold. */
    join(modules: Joined) {
      for (const [id, m] of Object.entries(modules)) {
        if (!m) continue;
        if (!(SKYWEATHER.modules as readonly string[]).includes(id)) throw new Error(`skyweather: ${id} is no module of this system`);
        if (typeof m !== 'function' && !('take' in m) && !ADAPTERS[id]) throw new Error(`skyweather: ${id} joins as a function (now, dt) => void`);
        joined.set(id, m);
        give(id, m, 0);
      }
      return this;
    },
    /** Takes a module out. Its last values stay as they are. */
    leave(id: string) { joined.delete(id); },
    /** The ids that take signals now. */
    get joined() { return [...joined.keys()]; },
    /** Moves the scene to t seconds, then gives each joined module its signals. */
    to(t: number) {
      const dt = last === undefined ? 0 : t - last;
      last = t;
      weather?.to(t);
      read(dt);
      for (const [id, m] of joined) give(id, m, dt);
    },
  };
}
export type SkyWeather = ReturnType<typeof makeSkyWeather>;

/**
 * The Dev rows of a system for one toy: the roots first, then a group for each front the toy joined.
 * @param fronts The fronts of the modules the toy made, by id. A front that is absent gives no rows.
 */
export function systemRows(system: FxSystem, fronts: Readonly<Record<string, FxSpec>>, values: Record<string, Record<string, number>>, onChange: (id: string, key: string, value: number) => void, options: Readonly<Record<string, FxRowOptions>> = {}) {
  const roots = new Map<string, string[]>();
  for (const r of system.roots) { const [id, key] = r.split('.'); roots.set(id, [...(roots.get(id) ?? []), key]); }
  const rows = (id: string, only?: readonly string[]) => {
    const fx = fronts[id];
    if (!fx) return [];
    const keys = only ?? fx.rows.map(r => r[0]).filter(k => !roots.get(id)?.includes(k));
    return keys.length ? fxRows(fx, values[id] ??= { ...fx.defaults }, (k, v) => onChange(id, k, v), { ...options[id], only: keys }) : [];
  };
  return [...[...roots].flatMap(([id, keys]) => rows(id, keys)), ...system.modules.flatMap(id => rows(id))];
}
