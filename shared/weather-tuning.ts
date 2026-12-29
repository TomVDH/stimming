// Sky and weather's controls. The host supplies only the fronts it draws.
import { aloft, makeWeatherSequence, soak, tuneAir, type Air } from './conditions.js';
import { SEA_WIND, weather } from './weather.js';
import { WEATHER_FX } from './weather-fx.js';
import { fxRows } from './fxrows.js';
import type { FxRow, FxSpec, FxUnit } from './fx-spec.js';

type Values = Record<string, number>;
type Recipe = (storm: number, fog: number) => Air & { high?: number };
type Part = { fx: FxSpec; only?: string[]; defaults?: Values; ranges?: Record<string, [number, number, number]> };
type Options = {
  air?: Recipe;
  profile?: (amount: number, tune: Values) => Values;
  fog?: (fog: number) => Values;
  atmosphere?: boolean;
  transition?: boolean;
  sequence?: boolean;
  ground?: boolean;
  switches?: string[];
};
const percent = [100, ' %', 0] as const, speed = [1, ' m/s', 1] as const, seconds = [1, ' s', 1] as const;
const bearing = Math.round((Math.atan2(SEA_WIND.x, -SEA_WIND.z) * 180 / Math.PI + 360) % 360);
const kindNames = ['Auto', 'Rain', 'Drizzle', 'Downpour', 'Sleet', 'Snow', 'Hail'];

// The indices travel in JSON. Append new stops at the end.
const skies = [
  { name: 'Clear', storm: 0, fog: 0 },
  { name: 'Clouds', storm: 0.3, fog: 0 },
  { name: 'Mist', storm: 0.05, fog: 0.28 },
  { name: 'Fog', storm: 0.05, fog: 0.7 },
  { name: 'Drizzle', storm: 0.5, fog: 0.16 },
  { name: 'Rain', storm: 0.74, fog: 0.12 },
  { name: 'Squall', storm: 0.92, fog: 0.13 },
  { name: 'Downpour', storm: 1, fog: 0.21 },
] as const;
const targets = skies.map(({ storm, fog }) => ({ storm, fog }));

/** Keep one clock per scene, including each side of a comparison. */
function sequence() {
  const clock = makeWeatherSequence();
  let mode = 0, first = -1, second = -1;
  return (v: Values, dt: number) => {
    if (!v.sequence) { mode = 0; return null; }
    const restart = mode !== v.sequence && mode !== 3 && v.sequence !== 3;
    if (!mode || restart || first !== v.firstSky || second !== v.secondSky) clock.reset();
    mode = v.sequence;
    first = v.firstSky;
    second = v.secondSky;
    const start = { storm: v.storm, fog: v.fog };
    return clock.step(mode === 3 ? 0 : dt, [start, targets[first], targets[second]], v.fadeTime, v.holdTime, mode === 2);
  };
}

/** A preset replaces the previous overrides. A change to Storm or Fog keeps them. */
export const WEATHER_LOOKS: Record<string, Values> = {
  'Clear summer': { storm: 0, fog: 0, clouddeck_cover: 0, clouddeck_high: 0 },
  'Fair weather cumulus': { storm: 0.2, fog: 0, amount: 0, speed: 2.4, clouddeck_cover: 0.36, clouddeck_base: 1.35, clouddeck_top: 3.8, clouddeck_high: 0.06 },
  'High cirrus': { storm: 0.02, fog: 0, clouddeck_cover: 0, clouddeck_high: 0.75, clouddeck_sheet: 10 },
  'Dry haze': { storm: 0.04, fog: 0.1, hazeLevel: 0.95, amount: 0 },
  'Dry outflow wind': { storm: 0.12, fog: 0, amount: 0, speed: 11, bearing: 265, gustStrength: 0.6, hazeLevel: 0.08, clouddeck_cover: 0.06, clouddeck_high: 0.15 },
  'Marine layer': { storm: 0.3, fog: 0.32, amount: 0, clouddeck_cover: 0.93, clouddeck_base: 0.35, clouddeck_top: 0.9 },
  'Morning inversion': { storm: 0.04, fog: 0.57, speed: 0, height: 48, amount: 0 },
  'Shallow ground fog': { storm: 0, fog: 0.22, speed: 0.2, mist: 0.009, height: 9, clouddeck_cover: 0, clouddeck_high: 0, sunShare: 0.85 },
  'Thick sea fog': { storm: 0.15, fog: 0.91, amount: 0, speed: 1.8, bearing: 95, mist: 0.014, height: 145, sunShare: 0.08, clouddeck_cover: 1 },
  'Windswept overcast': { storm: 0.44, fog: 0, speed: 13, upper: 38, amount: 0, clouddeck_cover: 1 },
  'Sunshower': { storm: 0.3, fog: 0, kind: 1, amount: 0.32, clouddeck_cover: 0.29, clouddeck_high: 0, sunShare: 1, wets: 9 },
  'Coastal drizzle': { storm: 0.46, fog: 0.16, kind: 2, amount: 0.25, clouddeck_cover: 0.88 },
  'Steady rain': { storm: 0.63, fog: 0.12, kind: 1, amount: 0.57, speed: 1.2, gustStrength: 0.08, clouddeck_cover: 0.98, clouddeck_base: 0.65 },
  'Driving rain': { storm: 0.84, fog: 0.09, kind: 1, amount: 0.86, speed: 14, bearing: 170, gustStrength: 0.48, gustRate: 1.7, clouddeck_cover: 0.95 },
  'Approaching storm': { storm: 0.68, fog: 0.04, speed: 9, amount: 0, clouddeck_cover: 0.86 },
  'Squall': { storm: 0.92, fog: 0.13, speed: 16, gustStrength: 0.75, gustRate: 2 },
  'Heavy downpour': { storm: 1, fog: 0.21, kind: 3, amount: 1 },
  'Hail shower': { storm: 0.74, fog: 0.04, kind: 6, amount: 0.8, speed: 5, gustStrength: 0.65, clouddeck_cover: 0.73, clouddeck_top: 7.5, water_rain: 0.35 },
  'Breaking storm': { storm: 0.55, fog: 0, amount: 0.15, wet: 1, clouddeck_cover: 0.38 },
  'Wet after rain': { storm: 0.12, fog: 0, amount: 0, speed: 0, wet: 0.9, clouddeck_cover: 0.42 },
  'Freezing fog': { storm: 0, fog: 0.82, speed: 0, height: 65 },
  'Sleet': { storm: 0.7, fog: 0.12, kind: 4, amount: 0.75 },
  'Dry flurries': { storm: 0.18, fog: 0.02, kind: 5, amount: 0.13, speed: 2.2, clouddeck_cover: 0.54, wet: 0, water_rain: 0, glass_wet: 0 },
  'Light snowfall': { storm: 0.4, fog: 0.18, kind: 5, amount: 0.42, speed: 0.6 },
  'Windblown snow': { storm: 0.8, fog: 0.48, kind: 5, amount: 0.92, speed: 8, bearing: 220, gustStrength: 0.58, mist: 0.005, height: 85, clouddeck_cover: 1, wet: 0, water_rain: 0, glass_wet: 0 },
  'Passing shower': { storm: 0, fog: 0, sequence: 2, firstSky: 1, secondSky: 5 },
  'Fog rolls in': { storm: 0.04, fog: 0, sequence: 2, firstSky: 2, secondSky: 3, fadeTime: 10, holdTime: 4 },
  'Squall line': { storm: 0.28, fog: 0, sequence: 2, firstSky: 6, secondSky: 4, fadeTime: 4, holdTime: 3 },
};

export function weatherTuning(parts: Part[], options: Options = {}) {
  const read = options.air ?? ((storm, fog) => weather(storm, { fog }));
  const rows: FxRow[] = [], units: Record<string, FxUnit> = {}, names: Record<string, string[]> = {};
  const groups = new Map<string, string[]>(), driven = new Set<string>(), ids = new Map<string, string>();
  const defaults: Values = {}, switches = options.switches ?? [];
  function add(group: string, row: FxRow, unit?: FxUnit, auto = false, id = `weather.${row[0]}`) {
    const k = row[0];
    rows.push(row);
    defaults[k] = row[5];
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group)!.push(k);
    ids.set(k, id);
    if (unit) units[k] = unit;
    if (auto) driven.add(k);
  }
  for (const row of WEATHER_FX.rows) add('Weather', row, WEATHER_FX.units[row[0]]);
  if (options.transition) add('Weather', ['ease', 'Transition time', 0, 10, 0.1, 0.9, 'Seconds to move 63 % of the way to a new sky. Zero changes it at once.'], seconds);
  if (options.sequence) {
    const group = 'Weather sequence';
    names.sequence = ['Off', 'Once', 'Loop', 'Pause'];
    names.firstSky = names.secondSky = skies.map(s => s.name);
    add(group, ['sequence', 'Playback', 0, 3, 1, 0, 'Visit both skies and return to Storm and Fog. Off rewinds.']);
    add(group, ['firstSky', 'First sky', 0, skies.length - 1, 1, 1, 'First target for Storm and Fog. Manual settings stay fixed.']);
    add(group, ['secondSky', 'Second sky', 0, skies.length - 1, 1, 5, 'Last target before the starting sky returns.']);
    add(group, ['fadeTime', 'Fade time', 1, 120, 1, 7, 'Time to move from one sky to the next.'], [1, ' s', 0]);
    add(group, ['holdTime', 'Hold time', 0, 120, 1, 3, 'Time at each sky before the next change.'], [1, ' s', 0]);
  }
  add('Wind', ['speed', 'Wind speed', 0, 40, 0.1, 0, 'Mean wind near the ground.'], speed, true);
  add('Wind', ['bearing', 'Direction', 0, 360, 1, bearing, 'Downwind, clockwise from north.'], [1, '°', 0], true);
  add('Wind', ['gustStrength', 'Gust strength', 0, 1, 0.01, 0.35, 'How much the wind varies. Zero holds it steady.'], percent, true);
  add('Wind', ['gustRate', 'Gust frequency', 0.1, 5, 0.1, 1, 'How fast gusts come and go.'], [1, '×', 1], true);
  if (parts.some(p => p.fx.id === 'clouddeck')) add('Wind', ['upper', 'Cloud speed', 0, 80, 0.1, 14, 'Wind at the low cloud layer.'], speed, true);
  if (options.atmosphere) {
    add('Atmosphere', ['hazeLevel', 'Haze', 0, 1, 0.01, 0.25, 'How much haze scatters the light.'], percent, true);
    add('Atmosphere', ['mist', 'Fog density', 0, 0.05, 0.00001, 0, 'Ground density. Visibility in km is about 3 divided by this number.'], [1000, ' /km', 2], true);
    add('Atmosphere', ['height', 'Fog height', 1, 500, 1, 200, 'Height where fog density falls to 37 % of its ground value.'], [1, ' m', 0], true);
    add('Atmosphere', ['sunShare', 'Direct sunlight', 0, 1, 0.01, 1, 'Share of direct light that crosses the fog.'], percent, true);
  }
  if (options.ground) {
    add('Ground', ['wet', 'Wetness', 0, 1, 0.01, 0, 'Water on the ground. Auto follows rainfall over time.'], percent, true);
    add('Ground', ['wets', 'Wetting time', 0.1, 120, 0.1, 5, 'Seconds to gain 63 % of the water still to accumulate.'], seconds);
    add('Ground', ['dries', 'Drying time', 0.1, 300, 0.1, 12, 'Seconds to lose 63 % of the excess water.'], seconds);
  }
  const high = parts.find(p => p.fx.id === 'clouddeck')?.defaults?.high ?? 0.3;
  for (const { fx, only, ranges, defaults: own } of parts) {
    if (fx.id === 'precip') {
      add(fx.group, ['kind', 'Type', 0, kindNames.length - 1, 1, 0, 'Auto blends drizzle, rain and downpour as intensity rises.']);
      names.kind = kindNames;
      add(fx.group, ['amount', 'Fall intensity', 0, 1, 0.01, 0, 'How much rain, snow or ice falls. Zero stops the fall.'], percent, true);
    }
    for (const [key, label, lo, hi, step, def, hint] of fx.rows) {
      if (only && !only.includes(key)) continue;
      const k = `${fx.id}_${key}`, range = ranges?.[key] ?? [lo, hi, step] as const;
      const auto = fx.id === 'precip' || fx.id === 'fog' || ['clouddeck_cover', 'clouddeck_high', 'glass_wet', 'glass_fog', 'water_rain', 'water_swell', 'water_chop', 'water_sets'].includes(k);
      add(fx.group, [k, label, ...range, own?.[key] ?? def, hint], fx.units?.[key], auto, `${fx.id}.${key}`);
    }
  }
  const front: FxSpec = { id: 'skyweather', role: 'bundle', group: 'Sky and weather', rows, defaults, units, names, sections: [...groups],
    example: { name: 'Weather controls for a cloud deck', code: `import { CLOUDDECK_FX } from '../shared/clouddeck-fx.js';
import { makeConditions } from '../shared/conditions.js';
import { makeSkyWeather } from '../shared/system-skyweather.js';
import { weatherSheet, weatherTuning } from '../shared/weather-tuning.js';

const controls = weatherTuning([{ fx: CLOUDDECK_FX }], { sequence: true });
const v = controls.load({ storm: 0, fog: 0, sequence: 2 });
const sample = controls.sequence();
const weather = makeConditions();
const env = makeSkyWeather({ weather });
env.join({ clouddeck: deck });
function apply() {
  const sky = sample(v, 0) ?? v;
  weather.set({ storm: sky.storm, fog: sky.fog, tune: controls.tune(v) });
  deck.set(controls.part(v, 'clouddeck'));
  env.to(weather.time);
}
const sheet = weatherSheet(controls, v, apply);
// Include sheet.rows in bar.dev, then call sheet.connect(ui).
apply();
function frame(seconds, dt) {
  const sky = sample(v, dt);
  if (sky) weather.set(sky);
  env.to(seconds);
}` },
  };
  const manual = (v: Values, k: string) => !!v[`hold_${k}`];
  const keys = [...Object.keys(defaults), ...switches];
  const tune = (v: Values): Values => Object.fromEntries(keys.filter(k => (!driven.has(k) || manual(v, k)) && Number.isFinite(v[k])).map(k => [k, v[k]]));
  const air = (v: Values) => tuneAir(read(v.storm, v.fog), tune(v));
  /** Drive the readouts from the same recipe as the picture. Never write a sampled value to a preset. */
  function follow(v: Values, wet?: number, { storm, fog } = v) {
    const t = tune(v), w = tuneAir(read(storm, fog), t);
    const values: Values = {
      speed: w.wind, bearing, upper: aloft(w.wind), gustRate: 1, gustStrength: 0.35, wet: wet ?? soak(w.air),
      amount: w.air, hazeLevel: w.haze, mist: w.fogD, height: w.fogH, sunShare: w.sunK,
      clouddeck_cover: w.clouds, clouddeck_high: 'high' in w ? Number(w.high) : high,
      water_rain: w.rings, water_chop: w.chop, water_swell: w.swell, water_sets: w.sets,
      glass_wet: w.rain, glass_fog: w.fog,
    };
    for (const [key, x] of Object.entries(options.profile?.(w.air, t) ?? {})) values[`precip_${key}`] = x;
    for (const [key, x] of Object.entries(options.fog?.(fog) ?? {})) values[`fog_${key}`] = x;
    for (const k of driven) if (!manual(v, k)) v[k] = values[k] ?? defaults[k];
    return v;
  }
  function load(patch: Values) {
    const v: Values = { ...defaults };
    for (const k of driven) v[`hold_${k}`] = 0;
    for (const [k, , lo, hi, step] of rows) {
      if (!Object.hasOwn(patch, k)) continue;
      const x = patch[k];
      if (!Number.isFinite(x) || x < lo || x > hi || (step === 1 && !Number.isInteger(x))) throw new RangeError(k);
      v[k] = x;
      if (driven.has(k)) v[`hold_${k}`] = 1;
    }
    for (const k of switches) if (patch[k] === 0 || patch[k] === 1) v[k] = patch[k];
    return follow(v);
  }
  const json = (v: Values) => JSON.stringify({ skyweather: tune(v) }, null, 2);
  function parse(text: string) {
    const { skyweather } = JSON.parse(text);
    if (!Number.isFinite(skyweather?.storm) || !Number.isFinite(skyweather?.fog)) throw new Error('Expected a Sky and weather preset');
    return load(skyweather);
  }
  /** Resolve one module's own keys. A sparse tune leaves the caller's automatic values intact. */
  function part(v: Values, mod: string) {
    const out: Values = {};
    for (const [k, id] of ids) if (id.startsWith(`${mod}.`) && v[k] != null) out[id.slice(mod.length + 1)] = v[k];
    return out;
  }
  return { front, ids, driven, manual, follow, air, load, tune, part, parse, json, sequence, copy: (v: Values) => copyWeather(json(v)) };
}

/** The toy's sheet uses the same controls as the bench. Its handles round the displayed values only. */
export function weatherSheet(model: ReturnType<typeof weatherTuning>, v: Values, changed: () => void) {
  type Handle = { value: unknown; set(value: unknown): void };
  let ui: { setting(id: string): Handle | undefined } | undefined;
  const sync = (wet?: number, sky?: Values) => {
    model.follow(v, wet, sky);
    for (const [k, id] of model.ids) {
      const h = ui?.setting(id);
      if (h?.set && Number(h.value) !== v[k]) h.set(model.front.names?.[k] ? String(v[k]) : v[k]);
    }
  };
  const edit = () => { sync(); changed(); };
  const apply = (patch: Values) => { Object.assign(v, patch); edit(); };
  const controls = fxRows(model.front, v, k => {
    if (model.driven.has(k)) v[`hold_${k}`] = 1;
    edit();
  }, { persist: false }).map(row => {
    const k = row.id.split('.')[1];
    const auto = model.driven.has(k) ? {
      manual: () => model.manual(v, k),
      toggle: () => { v[`hold_${k}`] = +!model.manual(v, k); edit(); },
    } : undefined;
    return { ...row, id: model.ids.get(k)!, group: row.group.slice(model.front.group.length + 2), auto, fxExport: false as const,
      persist: !auto && !model.ids.get(k)!.startsWith('weather.') };
  });
  const group = 'Weather';
  const rows = [
    { id: 'sky-look', type: 'choice' as const, label: 'Load preset', group, persist: false, value: '',
      options: ['', ...Object.keys(WEATHER_LOOKS).filter(name => model.ids.has('sequence') || !WEATHER_LOOKS[name].sequence)].map(value => ({ value, label: value || 'Choose…' })),
      onPick: (name: string) => { if (name) apply(model.load(WEATHER_LOOKS[name])); } },
    ...controls,
    { id: 'sky-copy', type: 'button' as const, label: 'Weather JSON', text: 'Copy', group, onClick: () => copyWeather(model.json(v)), fxExport: () => ({ skyweather: model.tune(v) }) },
    { id: 'sky-load', type: 'button' as const, label: 'Weather JSON', text: 'Load', group, onClick: () => pasteWeather(text => { apply(model.parse(text)); ui?.setting('sky-look')?.set(''); }) },
  ];
  return { rows, sync, wet(x: number) { v.wet = x; ui?.setting('weather.wet')?.set(x); }, connect(handles: typeof ui) {
    ui = handles;
    for (const [k, id] of model.ids) {
      const x = ui?.setting(id)?.value;
      if (x != null && !model.driven.has(k) && !id.startsWith('weather.')) v[k] = Number(x);
    }
    sync();
  } };
}

export async function copyWeather(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { weatherDialog(text); return false; }
}
export function pasteWeather(apply: (text: string) => void) {
  weatherDialog('', apply);
}

// Keep malformed JSON in view for correction. The embedded browser can suppress native prompts.
function weatherDialog(value: string, apply?: (text: string) => void) {
  const box = document.createElement('dialog'), title = apply ? 'Paste weather JSON' : 'Copy weather JSON';
  box.className = 'sg-weather-json';
  box.setAttribute('aria-label', title);
  const area = Object.assign(document.createElement('textarea'), { value, readOnly: !apply, spellcheck: false });
  area.setAttribute('aria-label', 'Weather JSON');
  const error = document.createElement('div');
  error.setAttribute('role', 'alert');
  const button = (textContent: string, onclick: () => void) => Object.assign(document.createElement('button'), { type: 'button', className: 'sg-btn', textContent, onclick });
  box.append(title, area, error, button(apply ? 'Cancel' : 'Close', () => box.close()));
  if (apply) box.append(button('Load', () => {
    try { apply(area.value); box.close(); }
    catch (e) { error.textContent = e instanceof RangeError ? `Check the value of ${e.message}.` : 'Paste a Sky and weather preset.'; area.focus(); }
  }));
  box.addEventListener('keydown', e => e.stopPropagation());
  box.addEventListener('close', () => box.remove(), { once: true });
  (document.querySelector('.sg-ui') ?? document.body).append(box);
  box.showModal();
  area.focus();
  area.select();
}
