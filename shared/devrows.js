// @ts-check
// Shared Dev rows: one group per shared module, the same in every toy.
// Each row sets one module argument. shaderbench/bench.js reads the same table.
// Lab-only knobs stay in bench.js.
// Wires is the reference.
// DEV_ROWS lists each module's roots: its arguments, once.
// DEV_WIRES lists each toy's semantic controls and the roots they drive.
// A wire is root, semantic key, then its maths as text.
// A root that takes the row as it is has no maths.
//
// Use:
//   const post = { threshold: 0.8, vig: 0.5, exposure: 1 };
//   dev: [...toyRows, ...moduleRows('glow', post, repaint, { only: ['threshold'] })]
//   after initPage: readRows(ui, 'glow', post);
// Toy rows come first, in groups named for the toy. Module groups follow.

import { FILM, FILM_FX, FILM_RANGE } from './film.js';
import { GRADE_FX } from './grade-fx.js';
import { LENS_FX } from './lens-fx.js';
import { GLOW_FX } from './glow-fx.js';
import { BOKEH_FX } from './bokeh-fx.js';
import { GI_FX, SSR_FX } from './screenlight-fx.js';
import { GOBO_FX } from './gobo-fx.js';
import { PROBEGI_FX } from './probegi-fx.js';
import { RAYGI_FX } from './raygi-fx.js';
import { CAUSTICS_FX } from './caustics-fx.js';
import { LITTER_FX } from './litter-fx.js';
import { POLLEN_FX } from './pollen-fx.js';
import { FARLIGHTS_FX } from './farlights-fx.js';
import { REFLECTPROBE_FX } from './reflectprobe-fx.js';
import { COMPACT_FX } from './vehicles/compact-fx.js';
import { WETGROUND_FX } from './wetground-fx.js';
import { CUTAWAY_FX } from './diorama/cut-fx.js';
import { SKIN_FX } from './diorama/skin-fx.js';
import { BLOCKLIGHT_FX } from './diorama/light-fx.js';
import { DAYLIGHT_FX } from './diorama/day-fx.js';
import { FOLK_FX } from './diorama/folk-fx.js';
import { LAMPSHADE_FX } from './diorama/lampshade-fx.js';
import { BLOCKSHADE_FX } from './diorama/shade-fx.js';
import { PUDDLEMIRROR_FX } from './diorama/puddle-fx.js';
import { BLOCKRAIN_FX } from './diorama/rain-fx.js';
import { FOUNTAIN_FX } from './diorama/fountain-fx.js';
import { BLOCKWATER_FX } from './diorama/water-fx.js';
import { FARRIDGE_FX } from './diorama/ridge-fx.js';
import { BLOCKSCREEN_FX } from './diorama/screen-fx.js';
import { THREEPOST_FX } from './threepost-fx.js';
import { SMOKE_FX } from './smoke-fx.js';
import { FLUID3D_FX } from './fluid3d-fx.js';
import { BILLOWS_FX } from './billows-fx.js';
import { EXPLOSION_FX } from './explosion-fx.js';
import { SURFACES_FX } from './surfaces-fx.js';
import { SURGE_FX } from './surge-fx.js';
import { FIRE_FX } from './fire-fx.js';
import { JET_FX } from './jet-fx.js';
import { VEHICLES_FX } from './vehicles/vehicles-fx.js';
import { CLOUDLIGHT_FX, STORMBASE_FX } from './clouds-fx.js';
import { SEA_FX, WATER_FX } from './water-fx.js';
import { GLASS_FX, WETGLASS_FX } from './glass-fx.js';
import { OPAL_FX } from './opal-fx.js';
import { PHOTON2D_FX, PHOTON_VIEWS } from './photon2d-fx.js';
import { CRT_FX } from './crt-fx.js';
import { BURNIN_FX } from './burnin-fx.js';
import { BAKEDLIGHT_FX } from './bakedlight-fx.js';
import { VOLNOISE_FX } from './volnoise-fx.js';
import { PROBE_FX, PROBEBAND_FX, PROBEFAULTS_FX, PROBEFILM_FX, PROBETONE_FX } from './probecam-fx.js';
import { DAYTIME_FX } from './daytime-fx.js';
import { WEATHER_FX } from './weather-fx.js';
import { PF_SNOW, PRECIP_FX } from './precip-fx.js';
import { FOGBANKS_FX, RUSH, RUSHBODY_FX, RUSHFOG_FX } from './fog-fx.js';
import { CLOUDDECK_FX } from './clouddeck-fx.js';
import { OPERATOR_FX } from './operatorcam.js';
import { weather } from './weather.js';
import { fxRows } from './fxrows.js';

/**
 * One argument: key, label, low, high, step, module default, hint, call.
 * call names the one call a key belongs to, where a module has two.
 * @typedef {[string, string, number, number, number, number, string?, string?]} DevArg
 */

/**
 * One module's rows. A front (fx-spec.ts) adds its sections and the names of its choices.
 * @typedef {{ group: string, rows: DevArg[], sections?: import('./fx-spec.js').FxSpec['sections'], names?: import('./fx-spec.js').FxSpec['names'] }} DevGroup
 */

export { PHOTON_VIEWS };
/** @type {Record<string, DevGroup>} */
export const DEV_ROWS = {
  glow: /** @type {DevGroup} */ (/** @type {unknown} */ (GLOW_FX)),
  grade: { group: 'Grade', rows: [
    ['tintR', 'Lift R', 0, 0.01, 0.0001, 0, 'Lifts the red in the blacks.'],
    ['tintG', 'Lift G', 0, 0.01, 0.0001, 0, 'Lifts the green in the blacks.'],
    ['tintB', 'Lift B', 0, 0.01, 0.0001, 0, 'Lifts the blue in the blacks.'],
    ['vig', 'Vignette', 0, 1, 0.01, 0.5, 'Darkens the corners.'],
    ['vigIn', 'Vignette start', 0, 1, 0.01, 0.4, 'Where the vignette starts.'],
    ['grain', 'Grain', 0, 0.3, 0.001, 0.03, 'Film grain. It eases off in the shadows.'],
  ] },
  output: { group: 'Output', rows: [
    ['exposure', 'Exposure', 0.2, 3, 0.01, 1, 'Scales the light before the tone curve.'],
  ] },
  opal: /** @type {DevGroup} */ (/** @type {unknown} */ (OPAL_FX)),
  // flFlare(size, vec3(veil, streak, ghost)); flBuoy(size, vec3(orb, streak, ghost), vec4(thin, len, orbFall, spread), warmth).
  flare: { group: 'Flare', rows: [
    ['size', 'Size', 0.1, 3, 0.01, 1, 'flFlare: the whole flare. flBuoy: the orb only.'],
    ['veil', 'Veiling glare', 0, 2, 0.01, 0.4, 'The haze round the light.', 'flare'],
    ['orb', 'Core', 0, 3, 0.01, 0.5, 'The bright orb on the light.', 'buoy'],
    ['streak', 'Streak', 0, 2, 0.01, 0.6, 'The flat line through the light.'],
    ['ghost', 'Ghosts', 0, 1.5, 0.01, 0.4, 'The rings across the frame.'],
    ['warmth', 'Temperature', -1, 1, 0.01, 0, 'Above 0 pulls to orange; below 0, to cream.', 'buoy'],
    ['thin', 'Streak sharpness', 20, 400, 1, 209, 'FL_BB.x: the streak line.', 'buoy'],
    ['len', 'Streak length', 0.05, 1, 0.01, 0.22, 'FL_BB.y: the streak length.', 'buoy'],
    ['orbFall', 'Core falloff', 2, 60, 0.1, 20, 'FL_BB.z: low is a wide orb.', 'buoy'],
    ['spread', 'Ghost spacing', 0, 2, 0.01, 1, 'FL_BB.w: ghosts along the line.', 'buoy'],
  ] },
  // dayAt(hour), dayClock({ tau }), photocell(dark, mark, cell).
  weather: /** @type {DevGroup} */ (/** @type {unknown} */ (WEATHER_FX)),
  daytime: /** @type {DevGroup} */ (/** @type {unknown} */ (DAYTIME_FX)),
  // clShaftLook k = clShaftGate() × gain; clShaftsField(base, top, ext, reach).
  clouds: /** @type {DevGroup} */ (/** @type {unknown} */ (CLOUDLIGHT_FX)),
  stormbase: /** @type {DevGroup} */ (/** @type {unknown} */ (STORMBASE_FX)),
  smoke: /** @type {DevGroup} */ (/** @type {unknown} */ (SMOKE_FX)),
  fire: /** @type {DevGroup} */ (/** @type {unknown} */ (FIRE_FX)),
  // createFluid3D(THREE, renderer, o): set(values) takes the knobs.
  fluid3d: /** @type {DevGroup} */ (/** @type {unknown} */ (FLUID3D_FX)),
  // createExplosion(THREE, renderer, o): set(values) takes the knobs.
  explosion: /** @type {DevGroup} */ (/** @type {unknown} */ (EXPLOSION_FX)),
  billows: /** @type {DevGroup} */ (/** @type {unknown} */ (BILLOWS_FX)),
  // makeSurfaces() and makeOutdoor(): set(values) takes the knobs.
  surfaces: /** @type {DevGroup} */ (/** @type {unknown} */ (SURFACES_FX)),
  // createSurge(): set(values) takes the knobs.
  surge: /** @type {DevGroup} */ (/** @type {unknown} */ (SURGE_FX)),
  jet: /** @type {DevGroup} */ (/** @type {unknown} */ (JET_FX)),
  // makeVehicles() in vehicles/index.ts: values, then tune().
  vehicles: /** @type {DevGroup} */ (/** @type {unknown} */ (VEHICLES_FX)),
  precip: /** @type {DevGroup} */ (/** @type {unknown} */ (PRECIP_FX)),
  // skyAt(skHour), skClouds(cover), skHaze(hazeD, hazeH), skSky(stars).
  sky: { group: 'Sky', rows: [
    ['skHour', 'Hour', 0, 24, 0.01, 21.5, 'The hour skyAt() colours the sky for.'],
    ['skCover', 'Cloud cover', 0, 1, 0.01, 0.4, '0 is clear; 1 is overcast.'],
    ['stars', 'Stars', 0, 2, 0.01, 1, 'How bright the stars are.'],
    ['hazeD', 'Haze density', 0, 0.01, 0.00001, 0.0008, 'Haze per metre at sea level, in the toy\u2019s units.'],
    ['hazeH', 'Haze scale height', 1, 500, 1, 150, 'Where the haze thins to a third.'],
  ] },
  // wtWaves(swell, chop, sets); wtRings(rain, size).
  water: /** @type {DevGroup} */ (/** @type {unknown} */ (WATER_FX)),
  sea: /** @type {DevGroup} */ (/** @type {unknown} */ (SEA_FX)),
  glass: /** @type {DevGroup} */ (/** @type {unknown} */ (GLASS_FX)),
  wetglass: /** @type {DevGroup} */ (/** @type {unknown} */ (WETGLASS_FX)),
  volnoise: /** @type {DevGroup} */ (/** @type {unknown} */ (VOLNOISE_FX)),
  // Lens has its front in lens-fx.ts, Film in film.ts. filmRows() in film-dev.js wires both.
  lens: /** @type {DevGroup} */ (/** @type {unknown} */ (LENS_FX)),
  film: /** @type {DevGroup} */ (/** @type {unknown} */ (FILM_FX)),
  // Tone mapping on either backend: grade-fx.ts. grade and output above belong to grade.js and output.js.
  colour: /** @type {DevGroup} */ (/** @type {unknown} */ (GRADE_FX)),
  clouddeck: /** @type {DevGroup} */ (/** @type {unknown} */ (CLOUDDECK_FX)),
  operatorcam: /** @type {DevGroup} */ (/** @type {unknown} */ (OPERATOR_FX)),
  photon2d: /** @type {DevGroup} */ (/** @type {unknown} */ (PHOTON2D_FX)),
  // Probe GI: bounced light in a still scene, raw WebGL2.
  probegi: /** @type {DevGroup} */ (/** @type {unknown} */ (PROBEGI_FX)),
  // Ray-traced GI: bounced light on WebGPU compute.
  raygi: /** @type {DevGroup} */ (/** @type {unknown} */ (RAYGI_FX)),
  // Caustics: the light under moving water, raw WebGL2.
  caustics: /** @type {DevGroup} */ (/** @type {unknown} */ (CAUSTICS_FX)),
  litter: /** @type {DevGroup} */ (/** @type {unknown} */ (LITTER_FX)),
  pollen: /** @type {DevGroup} */ (/** @type {unknown} */ (POLLEN_FX)),
  farlights: /** @type {DevGroup} */ (/** @type {unknown} */ (FARLIGHTS_FX)),
  compact: /** @type {DevGroup} */ (/** @type {unknown} */ (COMPACT_FX)),
  reflectprobe: /** @type {DevGroup} */ (/** @type {unknown} */ (REFLECTPROBE_FX)),
  // Wet ground: rain on a street, WebGL2.
  wetground: /** @type {DevGroup} */ (/** @type {unknown} */ (WETGROUND_FX)),
  cutaway: /** @type {DevGroup} */ (/** @type {unknown} */ (CUTAWAY_FX)),
  blockskin: /** @type {DevGroup} */ (/** @type {unknown} */ (SKIN_FX)),
  blocklight: /** @type {DevGroup} */ (/** @type {unknown} */ (BLOCKLIGHT_FX)),
  daylight: /** @type {DevGroup} */ (/** @type {unknown} */ (DAYLIGHT_FX)),
  folk: /** @type {DevGroup} */ (/** @type {unknown} */ (FOLK_FX)),
  blockshade: /** @type {DevGroup} */ (/** @type {unknown} */ (BLOCKSHADE_FX)),
  lampshade: /** @type {DevGroup} */ (/** @type {unknown} */ (LAMPSHADE_FX)),
  puddlemirror: /** @type {DevGroup} */ (/** @type {unknown} */ (PUDDLEMIRROR_FX)),
  blockrain: /** @type {DevGroup} */ (/** @type {unknown} */ (BLOCKRAIN_FX)),
  blockscreen: /** @type {DevGroup} */ (/** @type {unknown} */ (BLOCKSCREEN_FX)),
  fountain: /** @type {DevGroup} */ (/** @type {unknown} */ (FOUNTAIN_FX)),
  blockwater: /** @type {DevGroup} */ (/** @type {unknown} */ (BLOCKWATER_FX)),
  farridge: /** @type {DevGroup} */ (/** @type {unknown} */ (FARRIDGE_FX)),
  // slowTV() in slowtv.ts. Copy FX writes these to FX_PRESETS.
  slowtv: { group: 'Slow TV', rows: [
    ['calm', 'Calm after (s)', 0, 120, 1, 20, 'Time without input before calm. 0 gives no calm phase.'],
    ['sleep', 'Sleep after (min)', 0.5, 60, 0.5, 10, 'Time without input before the run-out.'],
    ['settle', 'Run-out (s)', 0, 60, 1, 20, 'Time for the motion to end before sleep.'],
    ['gain', 'Calm sound', 0, 1, 0.05, 0.2, 'The sound factor in calm.'],
    ['notice', 'Notice', 0, 1, 1, 1, '1 shows the line at first calm.'],
  ] },
  crt: /** @type {DevGroup} */ (/** @type {unknown} */ (CRT_FX)),
  burnin: /** @type {DevGroup} */ (/** @type {unknown} */ (BURNIN_FX)),
  // makeBakedLight(): set(values) takes the knobs.
  bakedlight: /** @type {DevGroup} */ (/** @type {unknown} */ (BAKEDLIGHT_FX)),
  // Rushing fog (fogvolume.js RUSH_FOG): gains per layer, then the march.
  fogbanks: /** @type {DevGroup} */ (/** @type {unknown} */ (FOGBANKS_FX)),
  rushfog: /** @type {DevGroup} */ (/** @type {unknown} */ (RUSHFOG_FX)),
  // The fog's bodies: the WebGPU twin alone (fogvolume-tsl.ts).
  rushbody: /** @type {DevGroup} */ (/** @type {unknown} */ (RUSHBODY_FX)),
  probe: /** @type {DevGroup} */ (/** @type {unknown} */ (PROBE_FX)),
  probeTone: /** @type {DevGroup} */ (/** @type {unknown} */ (PROBETONE_FX)),
  probeFilm: /** @type {DevGroup} */ (/** @type {unknown} */ (PROBEFILM_FX)),
  probeFaults: /** @type {DevGroup} */ (/** @type {unknown} */ (PROBEFAULTS_FX)),
  probeBand: /** @type {DevGroup} */ (/** @type {unknown} */ (PROBEBAND_FX)),
  // shared/screenlight-tsl.ts: the call is the GI model, SSGI or GTAO.
  gi: /** @type {DevGroup} */ (/** @type {unknown} */ (GI_FX)),
  // GLASS in megacity/near/rooms.js; call glassSync() after a change. Defaults are GLASS's own.
  rooms: { group: 'Rooms behind glass', rows: [
    ['light', 'Window light', 0, 3, 0.01, 1, 'How bright the rooms behind the windows are.'],
    ['shine', 'Shine', 0, 4, 0.01, 1, 'How strongly the glass mirrors the night.'],
    ['city', 'Mirrored windows', 0, 3, 0.01, 1.2, 'The light of the far windows that the glass mirrors.'],
    ['ghost', 'Double pane', 0, 1, 0.01, 0.2, 'The faint second reflection of a double pane.'],
    ['lean', 'Pane lean', 0, 4, 0.01, 1, 'How far each pane tilts, so reflections break between panes.'],
    ['wave', 'Uneven glass', 0, 3, 0.01, 0.12, 'How far old glass bends the room behind it.'],
    ['fuzz', 'Fuzziness', 0, 1, 0.01, 0.12, 'How soft the mirrored picture is.'],
    ['dust', 'Dust', 0, 1, 0.01, 0.2, 'Dull spots on the glass.'],
    ['fog', 'Fogged panes', 0, 1, 0.01, 0.22, 'Breath and steam on the inside of the glass.'],
    ['teal', 'Teal glass', 0, 1, 0.01, 0, 'Tints the light through the glass, as coated glass does.'],
    ['bounce', 'Light bounce', 0, 3, 0.01, 1, 'Light that bounces inside a full room.'],
    ['porch', 'Balcony light', 0, 3, 0.01, 1, 'Light from the rooms and lamps on the balconies.'],
    ['far', 'Far window light', 0, 3, 0.01, 1, 'The far towers\u2019 windows against the near rooms.'],
  ] },
  // shared/screenlight-tsl.ts: the call is the SSR model, Mirror or Stochastic.
  ssr: /** @type {DevGroup} */ (/** @type {unknown} */ (SSR_FX)),
  bokeh: /** @type {DevGroup} */ (/** @type {unknown} */ (BOKEH_FX)),
  post3: /** @type {DevGroup} */ (/** @type {unknown} */ (THREEPOST_FX)),
  gobo: /** @type {DevGroup} */ (/** @type {unknown} */ (GOBO_FX)),
};

/**
 * A toy's semantic controls for one module: its rows, the roots it fixes, and its wires.
 * A wire is root, the semantic key that drives it, and its formula as text.
 * An empty formula shares the line above it.
 * drive() returns the driven roots; mem keeps eased and integrated state.
 * @typedef {object} DevCall
 * @property {string} name The toy.
 * @property {DevArg[]} rows Semantic rows, in the toy's units.
 * @property {Record<string, number>} fixed Roots the toy passes as constants.
 * @property {Record<string, [number, string, number]>} [units] A row's unit: scale, suffix and decimals.
 * @property {[string, string, string][]} wires Root, semantic key, formula.
 * @property {Record<string, string>} [free] Roots the toy sets in a way not mapped yet, with the reason.
 * @property {(s: Record<string, number>, dt: number, mem: Record<string, number>) => Record<string, number>} drive
 */

const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Glow calls: each toy's bloom.render() arguments.
// Sources: shaderbench/data.json, each toy's levels line, its bloomChain max.
/** @typedef {{ row: DevArg, wires: [string, string, string][], drive: (s: Record<string, number>) => Record<string, number> }} GlowPart */
/** @type {Record<string, DevArg>} */
const GLOW_ROW = {
  level: ['level', 'Quality', 0, 2, 1, 1],
  rung: ['rung', 'Slow-frame step', 0, 3, 1, 0],
};
/** Quality sets the levels. @param {(l: number) => number} f @param {string} text @returns {GlowPart} */
const gQ = (f, text) => ({ row: GLOW_ROW.level, wires: [['levels', 'level', text]], drive: s => ({ levels: f(s.level) }) });
/** glowDetail(): 3 levels on Low, 5 above. */
const gDetail = gQ(l => (l > 0 ? 5 : 3), 'levels = Low ? 3 : 5');
/** The slow-frame step sets the levels. @param {number} n @param {number} lo @param {number} hi @returns {GlowPart} */
const gRung = (n, lo, hi) => ({ row: GLOW_ROW.rung, wires: [['levels', 'rung', `levels = step ≥ ${n} ? ${lo} : ${hi}`]], drive: s => ({ levels: s.rung >= n ? lo : hi }) });
// Each toy mixes the bloom by its own amount; not mapped yet.
const STRENGTH = { strength: 'not mapped' };
/**
 * One toy's Glow call.
 * @param {string} name
 * @param {number} max The toy's bloomChain max: render() never runs more levels.
 * @param {Record<string, number>} fixed
 * @param {GlowPart[]} parts
 * @returns {DevCall}
 */
const glowCall = (name, max, fixed, parts = []) => {
  const wires = parts.flatMap(p => p.wires), driven = new Set(wires.map(w => w[0]));
  // render() defaults: cap 6, levels the chain's max, falloff and knee 0.
  const all = { cap: 6, levels: max, falloff: 0, knee: 0, ...fixed };
  return {
  name,
  rows: parts.map(p => p.row).filter((r, i, a) => a.indexOf(r) === i),
  fixed: Object.fromEntries(Object.entries(all).filter(([k]) => !driven.has(k))),
  wires,
  free: STRENGTH,
  drive(s) {
    const o = Object.assign({}, ...parts.map(p => p.drive(s)));
    if ('levels' in o) o.levels = Math.min(max, o.levels);
    return o;
  },
  };
};
const R23 = gRung(2, 3, 5), R246 = gRung(2, 4, 6);

/** @type {Record<string, Record<string, DevCall>>} Semantic controls per module, per toy. */
export const DEV_WIRES = {
  // Main shelf and Slate toys only.
  glow: {
    bowl: glowCall('Singing bowl', 5, { threshold: 1.1 }, [gDetail]),
    bz: glowCall('BZ reaction', 5, { threshold: 0.9, cap: 6 }, [R23]),
    carwash: glowCall('Car wash', 5, { threshold: 0 }, [gDetail]),
    cloudbottle: glowCall('Cloud in a bottle', 5, { threshold: 0.7, cap: 6 }, [R23]),
    desirepaths: glowCall('Desire paths', 5, { threshold: 1.4, cap: 12 }, [R23]),
    eclipse: glowCall('Desert eclipse', 6, {}, [{
      row: ['expo', 'Exposure', 0.2, 3, 0.01, 0.8],
      wires: [['threshold', 'expo', 'threshold = 1.2 / exposure'], ['cap', 'expo', 'cap = 40 / exposure']],
      drive: s => ({ threshold: 1.2 / s.expo, cap: 40 / s.expo }),
    }, R246]),
    dichroic: glowCall('Dichroic glass', 6, { threshold: 1.2, cap: 12 }, [R23]),
    doubleslit: glowCall('Double slit', 5, { threshold: 0.55, cap: 8 }, [R23]),
    epicycles: glowCall('Epicycles', 6, { threshold: 0.35, cap: 10 }, [R246]),
    eventhorizon: glowCall('Event horizon', 5, { threshold: 0.7, cap: 8 }, [gRung(2, 4, 5)]),
    fireflies: glowCall('Firefly sync', 5, { threshold: 0.9, cap: 24 }),
    gasgiant: glowCall('Gas giant dive', 5, { threshold: 1.1, cap: 8 }, [gDetail]),
    glowworm: glowCall('Glowworm cave', 5, { threshold: 0.35, cap: 8 }, [R23]),
    honey: glowCall('Honey coil', 5, { threshold: 1.4 }, [gQ(l => (l > 1 ? 5 : 4), 'levels = High ? 5 : 4')]),
    hurricane: glowCall('Hurricane eye', 5, { threshold: 1.2, cap: 8 }, [R23]),
    interchange: glowCall('Interchange trails', 6, { threshold: 0.9, cap: 8 }, [R246]),
    ladder: glowCall("Jacob's ladder", 5, { threshold: 2.2, cap: 30 }, [gQ(l => Math.min(4, l > 0 ? 5 : 3), 'levels = Low ? 3 : 4')]),
    lavacoast: glowCall('Lava coast', 6, { threshold: 1.1, cap: 40 }, [R246]),
    leafshadows: glowCall('Leaf shadows', 6, { threshold: 1.6, cap: 20 }, [gRung(3, 3, 5)]),
    meshball: glowCall('Mesh ball', 5, {}, [{
      row: ['hdr', 'Float targets', 0, 1, 1, 1],
      wires: [['threshold', 'hdr', 'threshold = float ? 1 : 0.8']],
      drive: s => ({ threshold: s.hdr ? 1 : 0.8 }),
    }, gDetail]),
    milkcrown: glowCall('Milk crown', 5, { threshold: 1.1, cap: 8 }, [R23]),
    moire: glowCall('Moire veils', 5, { threshold: 1, cap: 8 }),
    neon: glowCall('Neon Hum', 6, { threshold: 0, cap: 64, falloff: 0.2 }),
    opal: glowCall('Opal turn', 6, { threshold: 1.1, cap: 14 }, [R23]),
    piwalk: glowCall('Pi walk', 6, { threshold: 0.6, cap: 6 }, [R246]),
    purr: glowCall('Purr', 5, { threshold: 0.85 }, [gDetail]),
    rosewindow: glowCall('Rose window', 6, { threshold: 1.1, cap: 24 }, [gRung(3, 4, 6)]),
    rupert: glowCall("Rupert's drop", 5, { threshold: 1 }, [gDetail]),
    sorting: glowCall('Sorting sounds', 6, { threshold: 0.5, cap: 10 }, [{
      row: GLOW_ROW.rung, wires: [['levels', 'rung', 'levels = step ≥ 2 or narrow ? 4 : 6']], drive: () => ({}),
    }, {
      row: ['narrow', 'Narrow screen', 0, 1, 1, 0],
      wires: [['levels', 'narrow', '']],
      drive: s => ({ levels: s.rung >= 2 || s.narrow ? 4 : 6 }),
    }]),
    spectrogram: glowCall('Spectrogram', 5, { threshold: 0.32, cap: 8 }, [R23]),
    spillway: glowCall('Spillway', 5, { threshold: 1.1, cap: 8 }, [R23]),
    // Its knee lifts the threshold: 0.9 x (1 + 0.12 x knee).
    starchart: glowCall('Star Chart', 5, { threshold: 0.954, cap: 6, falloff: 0.4, knee: 0.5 }, [R23]),
    steelline: glowCall('Steel line', 5, { threshold: 1, cap: 14 }, [R23]),
    steelwool: glowCall('Steel wool', 5, { threshold: 1, cap: 16 }, [gDetail]),
    stirbar: glowCall('Stir vortex', 5, { threshold: 0.75, cap: 6 }, [R23]),
    tide: glowCall('Glowing tide', 5, { threshold: 0.45, cap: 6 }, [R23]),
    traffic: glowCall('Traffic wave', 6, { threshold: 1, cap: 8 }, [R246]),
    washer: glowCall('Pressure washer', 5, { threshold: 0.95, cap: 8 }, [gDetail]),
    waterwheel: glowCall('Water wheel', 5, { threshold: 1, cap: 10 }, [R23]),
    wheat: glowCall('Wheat storm', 6, { threshold: 1.4, cap: 60 }, [R246]),
    whiteout: glowCall('Whiteout', 5, { threshold: 0.9, cap: 10 }, [R23]),
    // Its own Dev rows can move these; the values are its defaults.
    wires: glowCall('East Van Alley', 5, { threshold: 0.001, cap: 64 }, [gDetail]),
  },
  glass: {
    // trainride/src/cabin/window.ts and runFlow() in trainride/src/ride/ride.ts.
    train: {
      name: 'Train Ride',
      rows: [
        ['speed', 'Train speed', 0, 45, 0.5, 27],
        ['wet', 'Wet', 0, 1.2, 0.01, 1],
        ['fog', 'Fog', 0, 0.4, 0.01, 0.15],
        ['rainT', 'Time in rain', 0, 120, 1, 30],
      ],
      units: { speed: [1, ' m/s', 1], rainT: [1, ' s', 0] },
      fixed: { dens: 0.4, scale: 0.45 },
      wires: [
        ['wet', 'wet', ''],
        ['strip', 'speed', 'strip = 1 \u2212 0.5 \u00d7 smoothstep(5, 40, speed)'],
        ['tl0', 'speed', 'tl0 = 1 + speed / 18'],
        ['stick', 'speed', 'stick = 1 \u2212 smoothstep(4, 18, speed)'],
        ['mx', 'speed', 'm = normalize(\u2212runS / 6, \u22121); runS eases to speed over 0.3 s'],
        ['my', 'speed', ''],
        ['flow', 'speed', 'flow += dt \u00d7 (0.25 + runS / 14)'],
        ['fog', 'fog', ''],
        ['grow', 'rainT', 'grow = smoothstep(18, 75, time in rain)'],
      ],
      drive(s, dt, mem) {
        mem.runS = dt > 0 && mem.runS !== undefined ? mem.runS + (s.speed - mem.runS) * (1 - Math.exp(-dt / 0.3)) : s.speed;
        mem.flow = (mem.flow ?? 0) + dt * (0.25 + mem.runS / 14);
        const mx = -mem.runS / 6, l = Math.hypot(mx, 1);
        return {
          wet: s.wet, strip: 1 - 0.5 * smooth(5, 40, s.speed), tl0: 1 + s.speed / 18, stick: 1 - smooth(4, 18, s.speed),
          mx: mx / l, my: -1 / l, flow: mem.flow, fog: s.fog, grow: smooth(18, 75, s.rainT),
        };
      },
    },
    // window/shader.js: the outer pane at flight speed.
    window: {
      name: 'Window seat',
      rows: [
        ['rain', 'Rain', 0, 1, 0.01, 0.8],
        ['storm', 'Storm', 0, 1, 0.01, 0],
      ],
      fixed: { dens: 1, tl0: 1, stick: 0, mx: -0.9928, my: -0.1191, fog: 0, grow: 0, scale: 0.818 },
      wires: [
        ['wet', 'rain', ''],
        ['strip', 'storm', 'strip = 0.15 \u00d7 (1 \u2212 0.6 \u00d7 storm)'],
        ['flow', 'rain', 'flow = 0.9 \u00d7 time'],
      ],
      drive(s, dt, mem) {
        mem.t = (mem.t ?? 0) + dt;
        return { wet: s.rain, strip: 0.15 * (1 - 0.6 * s.storm), flow: 0.9 * mem.t };
      },
    },
  },
  // Dépanneur runs its links from this table: depanneur/src/snow/weather.ts.
  sky: {
    depanneur: {
      name: 'Dépanneur',
      rows: [
        ['storm', 'Storm', 0, 1, 0.01, 0.4],
        ['fog', 'Fog', 0, 1, 0.01, 0.3],
      ],
      fixed: { hazeH: 150 },
      wires: [
        ['skCover', 'storm', 'skCover = min(1, max(clouds, 3 \u00d7 air))'],
        ['hazeD', 'storm', 'hazeD = 0.0008 \u00d7 haze + 0.02 \u00d7 air'],
        ['hazeD', 'fog', ''],
      ],
      free: { skHour: 'its own row', stars: 'its own row' },
      drive(s) {
        const w = weather(s.storm, { fog: s.fog });
        // Snow falls from cloud, and hides the far houses.
        return { skCover: Math.min(1, Math.max(w.clouds, 3 * w.air)), hazeD: 0.0008 * w.haze + 0.02 * w.air };
      },
    },
  },
  precip: {
    depanneur: {
      name: 'Dépanneur',
      rows: [
        ['film', 'Look Film', 0, 1, 1, 1],
        ['fps', 'Frame rate', ...FILM_RANGE.fps, 1, FILM.fps],
        ['shutter', 'Motion blur', ...FILM_RANGE.shutter, 0.01, FILM.shutter],
        ['still', 'Exposure, Look Lively (s)', 0, 0.1, 0.001, 0.008],
      ],
      fixed: Object.fromEntries(Object.entries(PF_SNOW).filter(([k]) => k !== 'expo')),
      wires: [
        ['expo', 'film', 'expo = Film ? shutter / frame rate : exposure'],
        ['expo', 'shutter', ''],
        ['expo', 'fps', ''],
        ['expo', 'still', ''],
      ],
      drive: s => ({ expo: s.film ? s.shutter / s.fps : s.still }),
    },
  },
  rushfog: {
    depanneur: {
      name: 'Dépanneur',
      rows: [
        ['storm', 'Storm', 0, 1, 0.01, 0.4],
        ['fog', 'Fog', 0, 1, 0.01, 0.3],
        ['puff', 'Puffs, full storm', 0, 0.08, 0.0005, 0.008],
        ['curtain', 'Curtains, full storm', 0, 0.6, 0.005, 0.3],
        ['bank', 'Banks, full storm', 0, 0.6, 0.005, 0],
        ['drift', 'Ground drift, full storm', 0, 1.5, 0.01, 0.6],
      ],
      fixed: {},
      wires: [
        ['puff', 'storm', 'puff = air \u00d7 its row'],
        ['puff', 'puff', ''],
        ['curtain', 'storm', 'curtain = air \u00d7 its row'],
        ['curtain', 'curtain', ''],
        ['bank', 'storm', 'bank = air \u00d7 its row'],
        ['bank', 'bank', ''],
        ['drift', 'storm', 'drift = its row, from 2 m/s of wind to 10 m/s'],
        ['drift', 'fog', ''],
        ['drift', 'drift', ''],
      ],
      free: Object.fromEntries(Object.keys(RUSH).filter(k => !['puff', 'curtain', 'bank', 'drift'].includes(k)).map(k => [k, 'its own row'])),
      drive(s) {
        const w = weather(s.storm, { fog: s.fog }), x = Math.min(1, Math.max(0, (w.wind - 2) / 8));
        // The wind lifts snow off the ground; still air lifts none.
        return { puff: s.puff * w.air, curtain: s.curtain * w.air, bank: s.bank * w.air, drift: s.drift * x * x * (3 - 2 * x) };
      },
    },
  },
};

/**
 * Dev rows for one module, in the table's order.
 * @param {keyof typeof DEV_ROWS} mod The module: a key of DEV_ROWS.
 * @param {Record<string, number>} values The toy's values; a row writes its key here.
 * @param {(key: string, value: number) => void} onChange Runs after a row writes.
 * @param {{ only?: string[], call?: string, range?: Record<string, [number, number, number]>, persist?: boolean, start?: Readonly<Record<string, number | (() => number)>> }} [opts]
 *   only: the keys the toy uses. call: drops keys of the other call.
 *   range: low, high, step for a key in the toy's own scale.
 * @returns {object[]} Rows for the shell's dev list.
 */
export function moduleRows(mod, values, onChange, opts = {}) {
  return fxRows({ defaults: {}, ...DEV_ROWS[mod], id: String(mod) }, values, onChange, opts);
}

/**
 * Copies restored row values back into the toy's values.
 * Call it once after initPage.
 * @param {{ setting: (id: string) => ({ value: unknown } | null | undefined) }} ui
 * @param {keyof typeof DEV_ROWS} mod
 * @param {Record<string, number>} values
 */
export function readRows(ui, mod, values) {
  for (const [k] of DEV_ROWS[mod].rows) {
    const h = ui.setting(`${mod}.${k}`);
    if (h) values[k] = Number(h.value);
  }
}
