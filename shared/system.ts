// The core of every system: it reads the drivers, then gives each joined module its signals.
// It draws nothing and it imports no effect.
// Standard: docs/standards/shared-fx.md, Systems. A system file adds its own modules and adapters.
import type { FxSpec, FxSystem } from './fx-spec.js';
import { fxRows, type FxRowOptions } from './fxrows.js';
import type { CloudTravel, Flat, Signals, Triple } from './signals.js';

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
  readonly air: { clouds: number; air: number; rain: number; fog: number; rings: number; haze: number; fogD: number; fogH: number; vis: number; sunK: number; swell?: number; chop?: number; sets?: number };
  /** Absent on a driver that keeps no ground. */
  readonly wet?: number;
  to(t: number): void; wind(gain?: number): Flat; steady(gain?: number): Flat;
};
/** A module with no instance joins as a function. */
export type Taker = (now: Signals, dt: number) => void;
/** A new module takes its signals itself (docs/standards/shared-fx.md, Module shape). */
type SelfTaker = { take: Taker };
/** One adapter for each module whose calls differ from take(). */
export type Adapters = { [id: string]: (m: never, now: Signals, dt: number) => void };
/** from: another system of the same scene. Its signals are read as they are, and its drivers move once. */
export type Drivers = { day?: DayDriver; weather?: WeatherDriver; from?: { readonly now: Signals } };

/**
 * Joins the drivers a toy made to the modules it made.
 * @param drivers Each is optional: a missing driver gives no signals, and no module gets a call for them.
 * @param after Adds the system's own signals, after the drivers' ones.
 */
export function makeSystem<J extends { [id: string]: object | Taker | undefined }>(system: FxSystem, adapters: Adapters, { day, weather, from }: Drivers, after?: (now: Signals) => void) {
  const now: Signals = {}, joined = new Map<string, object | Taker>();
  let last: number | undefined;
  const read = (dt: number) => {
    if (from) Object.assign(now, from.now);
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
        cover: a.clouds, cloudTravel: weather.travel, rain: a.air, wet: weather.wet, paneRain: a.rain, paneMist: a.fog, rings: a.rings, lakeSwell: a.swell, lakeChop: a.chop, lakeSets: a.sets,
        haze: a.haze, fogDensity: a.fogD, fogHeight: a.fogH, visibility: a.vis, sunShare: a.sunK,
      });
    }
    after?.(now);
  };
  const give = (id: string, m: object | Taker, dt: number) => {
    if (typeof m === 'function') m(now, dt);
    else if ('take' in m) (m as SelfTaker).take(now, dt);
    else (adapters[id] as (m: object, now: Signals, dt: number) => void)(m, now, dt);
  };
  read(0);
  return {
    /** This frame's signals. The object stays the same; its values change in to(). */
    now,
    /** Adds modules by front id. It throws on an id the system does not hold. */
    join(modules: J) {
      for (const [id, m] of Object.entries(modules)) {
        if (!m) continue;
        if (!system.modules.includes(id)) throw new Error(`${system.id}: ${id} is no module of this system`);
        if (typeof m !== 'function' && !('take' in m) && !adapters[id]) throw new Error(`${system.id}: ${id} joins as a function (now, dt) => void`);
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
