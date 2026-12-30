// @ts-check
// The central table of per-toy shared-effect values (Tom, 2026-12-13).
// One file for every toy and every shared module.
// A shared module's Dev rows show its values; Copy FX gives the JSON to paste here.
// A toy never keeps its own copy of these numbers.
// Order of precedence: module default, then this table, then the Dev row (Dev only).
//
// Use:
//   const film = makeFilm(gl, { toy: 'window' });   // starts from FX_PRESETS.window.film
//   fxPreset('window', 'film');                      // { fps: 24 } or {}

// What every place of Transit hub starts from: one light, one tone curve, one film, so that all places look like one toy.
// Its pale paving fills the frame, so the film's glow and warm white stay low. Tinted windows and traced reflections: Tom, 2026-12-24.
// ACES (Hill) with 1 / 0.6 of light is the ACES of three.js, the toy's look from the start.
const HUB = { film: { grain: 0.7, split: 0.6, hal: 0.15, roll: 0.3, dirt: 0 }, probegi: { bounces: 3, bias: 0.6 }, daytime: { hour: 16.13, tau: 0.9 }, wetground: { mirror: 1.6 }, vehicles: { tint: 0.6, trace: 1 }, colour: { curve: 5, ev: 0.737 } };

/**
 * Overrides per toy, per module. A key a toy omits keeps the module's default.
 * Module names are the keys of DEV_ROWS in devrows.js; a row's key is the module's.
 * flares is the exception: one entry for each light that flares (lenslights.ts).
 * @typedef {{ style?: string, size?: number, star?: number, veil?: number, streak?: number, ghost?: number, ring?: number, wash?: number }} LightPreset
 * @typedef {{ flares?: Record<string, LightPreset>, [module: string]: any }} ToyPreset
 * @type {Record<string, ToyPreset>}
 */
export const FX_PRESETS = {
  tornado: { stormbase: { grazing: 0.24, updraftRim: 0.82 } },
  // bay-light.test.mjs checks the Clouds comparison against the opening storm.
  albedo: { weather: { storm: 0.13, fog: 0 }, daytime: { hour: 17 + 1 / 6 }, clouddeck: { cover: 0.254 } },
  // Volcano: a broken deck at the height of the toy's own, over the 2.2 km summit.
  volcano: { weather: { storm: 0.15, fog: 0 }, surge: { speed: 95, release: 400, friction: 0.225, height: 330, lobe: 170, growth: 1.3, life: 90 }, clouddeck: { cover: 0.6, base: 3.9, top: 5.2, high: 0.2, sheet: 8 }, post3: { strength: 0.75, radius: 0.55, threshold: 0.82, dirt: 0.5 }, smoke: { absorb: 1.6, ambient: 0.06, powder: 0.35, g: 0.35 }, explosion: { moist: 0.25 } },
  // East Van's alley: old, dry asphalt, as in the lanes off the Drive.
  // Film, bloom and flares stay low: the picture is a photo first.
  eastvan: {
    surfaces: { fade: 0.9, pools: 0 }, film: { fps: 30, blend: 0.08, shutter: 0.25, grain: 0.38, split: 0.2, hal: 0.2, dirt: 0.3, roll: 0.5 }, post3: { strength: 0.17, radius: 0.62, threshold: 1.5, dirt: 0.35 },
    flares: { sun: { style: 'coated-prime', size: 0.7, star: 0.25, veil: 0.25, streak: 0, ghost: 0.3 }, lamp: { style: 'coated-prime', size: 0.35, star: 0.5, veil: 0.3, streak: 0, ghost: 0 } },
  },
  // The five Film trials: Star Chart's values are the defaults.
  // Lens: anamorphic glass without aberrations, so only the flares show.
  // Dirt is 0: the pilot flame is a named light, and it would light the dirt in Film.
  flarestack: {
    film: { dirt: 0 }, weather: { storm: 0.35, fog: 0 },
    lens: { lens: 5, lensK: 0, stop: 0.5, coatNm: 350, coatVar: 60 },
    flares: { pilot: { style: 'subtle-scope', size: 0.25, veil: 0.1, streak: 0, ghost: 1.25 }, blast: { style: 'blue-scope', veil: 1, streak: 1.4, wash: 2.33 } },
  },
  tarpwrap: { film: {} },
  // Steelworks: the iron blooms, the lit hall does not.
  steelworks: { post3: { strength: 0.45, threshold: 1.1, dirt: 0.5, vig: 0.4, grain: 0.04, exposure: 1.3 } },
  // Sonder: Tom, 2026-12-14.
  sonder: { slowtv: { calm: 20, sleep: 10, settle: 20, gain: 0.2, notice: 1 }, sky: { stars: 1.6, hazeD: 0.0006, hazeH: 253 }, film: { fps: 60, blend: 0, shutter: 0.43, grain: 0.67, split: 0.79, hal: 0, dirt: 0, roll: 0 } },
  // Rushing fog: Whiteout is the module default.
  whiteout: { film: { fps: 30, blend: 0.1, shutter: 0, grain: 0.81, split: 0.76, hal: 0.21, dirt: 4, roll: 2.59 }, rushfog: {} },
  // Tom, 2026-12-13.
  // Rushing fog: Window seat's wing fog (nearFog in window/src/shader.ts).
  window: { film: { fps: 30, blend: 0.08, shutter: 0.16, grain: 0.47, split: 0.71, hal: 1.13, dirt: 0, roll: 0 }, rushfog: { puff: 0, drift: 0, curtain: 0.22, bank: 0.22, cover: 0.5, gust: 0, near: 0.5, far: 32, steps: 16, tail: 0, tailSteps: 0 } },
  railgun: { film: {} },
  // Boomerang: a late afternoon; the sky's cover is the module default.
  boomerang: { daytime: { hour: 17 }, sky: {} },
  // Tom, 2026-12-23: Film on the car park.
  carpark: { film: {} },
  // Parcel sorter: Tom, 2026-12-23.
  // Only the hall's lamps feed the bloom, so the threshold is 0.
  // Smoke: the dust where the giant box lands.
  sorter: { post3: { strength: 0.25, radius: 0.2, threshold: 0, dirt: 0 }, film: {}, smoke: { ambient: 0.12, powder: 0.3, g: 0.2 } },
  // The space three: Star Chart's values are the defaults.
  // The card's name lies on the finished picture: Gas giant dive's values for such text (Tom, 2026-12-28).
  // Pale letters with a halation in the star's own colour (Tom, 2026-12-28: "not that foul flat yellow").
  starchart: { film: { hal: 1.3 }, burnin: { light: 0.66, tint: 0.42, soft: 1.5, glow: 1.7, halo: 1, grain: 0.55, grainSize: 2.4, through: 0.75 } },
  planetarium: { film: {} },
  deepfield: { film: {} },
  // Dépanneur: a steady snowfall; flakes a little shorter than Whiteout's.
  depanneur: { gi: {}, weather: { storm: 0.4, fog: 0 }, sky: { skHour: 23, stars: 1 }, precip: { fall: 3.86, radius: 0.0009, radiusVar: 0.0017, flutter: 0.8, rate: 2.07, rateVar: 2.42, lobe: 0.8, expo: 0 }, film: { fps: 30, blend: 0.07, shutter: 0.23, grain: 1, split: 0, hal: 1, dirt: 2.49, roll: 3.68 }, rushfog: { puff: 0.0265, drift: 0.6, driftH: 0.5, driftRun: 0.6, curtain: 0.3, bank: 0.28, cover: 0.8, gust: 2.8, size: 0.3, near: 3, far: 30, steps: 36, tail: 90, tailSteps: 6 }, rushbody: { part: 1, body: 6, low: 4, swell: 1.2, swellSize: 18, lift: 0.3, aloft: 0.06 }, rooms: { light: 0.8, city: 0 } },
  // Keep the colours visible after the prism spreads the beam.
  // Caustic pool: floating leaves lie flatter than dry ones, and wet.
  // The pollen stays thin, so the light on the floor shows.
  pool: { litter: { curl: 0.35, bend: 0.25, ripple: 0.3, wet: 0.6 }, pollen: { cover: 0.32, patch: 0.45, opacity: 0.6 } },
  // Rose window: twice the true bounce, so the coloured patches read on the dark stone.
  rosewindow: { probegi: { gain: 2 }, raygi: { gain: 2, rays: 1, samples: 256, res: 0.35 } },
  prism: { photon2d: { cellsPerWave: 8, average: 240, warm: 1.75, sponge: 48, exposure: 4.4, view: 0, live: 0.3, show: 0, pulse: 0, pulseLen: 3, pol: 0 } },
  // Sonar's red console: flat glass, a soft mask, one colour, a cable echo.
  sonar: { crt: { warp: 0.016, fill: 1, fringe: 0.006, edge: 0.75, mask: 0.6, hud: 1.7, haloNear: 0.4, haloWide: 0.24, echo: 0.07, mono: 1, vig: 0.2, vigIn: 0.35, vigOut: 1.2, sheen: 0.006, ghost: 0.55 } },
  // Rain keeps its full sound in calm.
  // Film and slow TV values: Tom, 2026-12-14.
  rain: { slowtv: { calm: 20, sleep: 10, settle: 20, gain: 1, notice: 1 }, film: { fps: 30, blend: 0.05, shutter: 0.55, grain: 0.63, split: 2.11, hal: 2.03, dirt: 4, roll: 3.99 } },
  // Fireworks has no calm sound change.
  fireworks: { slowtv: { gain: 1 } },
  // Transit hub, Classic.
  transit: HUB,
  // Commercial–Broadway: a dark night, with bright pools of light under the lamps.
  broadway: { ...HUB, daylight: { moon: 0.06, lamps: 2.2, expose: 0.7 }, blockskin: { glow: 0.2 }, puddlemirror: { sky: 0.3 }, lampshade: { strength: 1.4 }, vehicles: { tint: 0.5, trace: 1 } },
  brussels: HUB,
  mechelen: HUB,
  waterfront: HUB,
  drive: HUB,
  rotterdam: HUB,
  antwerp: HUB,
  cologne: HUB,
  montreal: HUB,
  berri: HUB,
  // Terrarium: the jar's rest fog and drop size, a soft bloom, a light grain.
  terrarium: { glass: { fog: 0.14, grow: 0.15, scale: 0.5 }, glow: { threshold: 0.8, strength: 0.55 }, grade: { vig: 0.55, grain: 0.035 }, output: { exposure: 1.2 } },
};

/**
 * One toy's overrides for one module.
 * @param {string} toy
 * @param {string} mod
 * @returns {Record<string, number>} A copy; {} when the toy has none.
 */
export function fxPreset(toy, mod) {
  return { ...(FX_PRESETS[toy]?.[mod] ?? {}) };
}

/**
 * One light's preset: its style by name, then its own values.
 * @param {string} toy
 * @param {string} light
 * @returns {LightPreset} A copy; {} when the toy has none.
 */
export const fxFlare = (toy, light) => ({ ...(FX_PRESETS[toy]?.flares?.[light] ?? {}) });

/** True when the page runs in Dev mode. */
export const fxDev = () => typeof location !== 'undefined' && new URLSearchParams(location.search).has('dev');

/** The rows whose stored value fxStored() gave: `<module>.<key>`. */
const read = new Set();
/** True when a toy took this row's stored value, so its values may not be its own start. @param {string} id */
export const fxRead = id => read.has(id);

/**
 * The Dev rows' stored values for one module; empty outside Dev.
 * The shell stores a row at stimming.<toy>.<module>.<key>.
 * @param {string} toy
 * @param {string} mod
 * @param {string[]} keys
 * @returns {Record<string, number>}
 */
export function fxStored(toy, mod, keys) {
  /** @type {Record<string, number>} */
  const out = {};
  if (!fxDev()) return out;
  try {
    for (const k of keys) {
      const raw = localStorage.getItem(`stimming.${toy}.${mod}.${k}`);
      if (raw != null && raw !== '' && Number.isFinite(Number(raw))) { out[k] = Number(raw); read.add(`${mod}.${k}`); }
    }
  } catch { /* storage is off */ }
  return out;
}

/**
 * One light's stored Dev rows; empty outside Dev.
 * The shell stores a row at stimming.<toy>.flares.<light>.<key>.
 * @param {string} toy
 * @param {string} light
 * @param {string[]} keys The number keys; style is a name.
 * @returns {LightPreset}
 */
export function fxStoredFlare(toy, light, keys) {
  /** @type {LightPreset} */
  const out = fxStored(toy, `flares.${light}`, keys);
  if (!fxDev()) return out;
  try { const style = localStorage.getItem(`stimming.${toy}.flares.${light}.style`); if (style) out.style = style; } catch { /* storage is off */ }
  return out;
}

/** A row's value at the decimals of its step. @param {{ value: unknown, step?: number }} r */
const rounded = r => Number(Number(r.value).toFixed(Math.min(8, (String(r.step ?? 0.01).split('.')[1] || '').length)));

/**
 * The JSON that goes into FX_PRESETS for one toy.
 * A row counts when its id is <module>.<key> and the module is one of mods.
 * A flare's row is flares.<light>.<key>; its style stays a name.
 * Each value rounds to the decimals of its step.
 * @param {string} toy
 * @param {{ id: string, value: unknown, step?: number }[]} rows
 * @param {string[]} mods
 * @param {Record<string, Record<string, number>>[]} systems
 * @returns {string} Pretty JSON: { "<toy>": { "<module>": { key: value } } }.
 */
export function fxJson(toy, rows, mods, systems = []) {
  /** @type {ToyPreset} */
  const out = {};
  for (const r of rows) {
    const lamp = r.id.match(/^flares\.([^.]+)\.([^.]+)$/);
    if (lamp) {
      const x = lamp[2] === 'style' ? String(r.value) : rounded(r);
      if (typeof x === 'string' || Number.isFinite(x)) /** @type {any} */ ((out.flares ??= {})[lamp[1]] ??= {})[lamp[2]] = x;
      continue;
    }
    const dot = r.id.indexOf('.');
    if (dot < 1) continue;
    const mod = r.id.slice(0, dot), key = r.id.slice(dot + 1);
    const v = rounded(r);
    if (!mods.includes(mod) || !key || !Number.isFinite(v)) continue;
    (out[mod] ??= {})[key] = v;
  }
  return JSON.stringify({ [toy]: Object.assign(out, ...systems) }, null, 2);
}
