// The Shader bench's cards: each bench module's data, apart from the code that draws it.
// The page, the frame (frame.js) and the panel (panel.js) read it; no card has code of its own there.
// name, file      what it is, and the module file in shared/.
// family          its group in the picker (FAMILIES).
// scene           'Albedo', the standard scene, or the name of the card's own scene.
// sheet           true once the card wears the shell's Dev sheet style.
// nameTips        a tip for each name of a knob in names; nameGroups splits a long list.
// figs            small diagrams by section of the front; figs.js draws them from the module.
// modes           for each mode knob, the settings it brings: the panel marks them as one block.
//                 always: the mode knob is a slider, so the block comes and goes with its settings.
// load            imports the card's file; absent, the shared shader in bench.js draws it.
// loadFor         the calls that load is for, or a test of the values; bench.js draws the rest.
// key             cards with one key share one canvas.
// share           copies a card's shared settings to its partner before leaving.
// gallery         a visual preset picker, built with the sheet's controls.
// tuning          a system's shared controls, automatic values and JSON preset.
// stage           the name of a scene with a canvas of its own, from the values; '' is the card's plain scene.
// fallback        the values that pick the plain scene when that one does not load; fallbackName names it.
// needs           what the note names when the browser cannot run the card.
// knobs           key, label, low, high, step, default, and a call at index 7.
// lab             the knobs that belong to the lab's scene; every other knob is the module's.
// dev             the card's modules in DEV_ROWS and FX_PRESETS; devKeys keeps only some of its knobs.
// wires           the module in DEV_WIRES whose toys drive the roots.
// calls, picks    the model and pickers. Loads set knobs; a pick's select adds playback cues.
// chips           rows of buttons over the knobs.
// start           values at first open that no knob holds.
// off             the effect switched off: a patch, a patch per model (v), or true for the card's clean frame.
// looks           more sides for Compare, as name and patch.
// run, autoplay   the Run row's buttons (again replays, copy takes the changed settings); autoplay starts on open.
// read            the numbers under Run.
// chain           the cards whose values the same frame also takes.
// dragsKnobs      a drag on the picture moves knobs.
// marks           values to mark on a knob.
// A knob is the module's, or the lab's when lab lists it.
import { FILM_FIGS, LENS_FIGS } from './figs.js';
import { GRADE_FIGS } from './gradefigs.js';
import { BOKEH_FIGS, GLOW_FIGS, PROBEGI_FIGS } from './lightfigs.js';
import { CRT_FIGS, GLASS_FIGS, NOISE_FIGS, OPAL_FIGS, PHOTON_FIGS, PROBE_FIGS } from './glassfigs.js';
import { FIRE_FIGS, JET_FIGS, SMOKE_FIGS } from './matterfigs.js';
import { CAUSTICS_FIGS, SEA_STATES, WATER_FIGS, WETGROUND_FIGS, seaHeight, seaName, swellRange } from './seafigs.js';
import { CLOUD_FIGS, DAYTIME_FIGS, FOG_FIGS, PRECIP_FIGS, WEATHER_FIGS, shaftSun } from './skyfigs.js';
import { SCOPES, SCOPE_NAMES } from './scopes.js';
import { CHART, LIGHT_AT } from './testchart.js';
import { PF_KINDS, PF_SNOW, PF_RAIN } from '../shared/precipfield.js';
import { FOAM_SIZES, FOAM_CELLS } from '../shared/foamfluid.js';
import { FOAMFIELD_SIZES, FOAMFIELD_CELLS } from '../shared/foamfield.js';
import { DEV_ROWS, DEV_WIRES } from '../shared/devrows.js';
import { BODY_NAMES, FILM_FX, PHOTO_FROM, filmIdle, filmTrail } from '../shared/film.js';
import { FLARE_KEYS, LENS_FX, LENS_NAMES, lensIdle } from '../shared/lens-fx.js';
import { FIRST, shareShot } from './flarelooks.js';
import { flareGallery } from './flaregallery.js';
import { LENSES } from '../shared/lens.js';
import { operatorCard } from './operatorcard.js';
import { CLOUDDECK_FX, deckTop } from '../shared/clouddeck-fx.js';
import { CLOUDS_FX, STORMBASE_FX, cloudIdle } from '../shared/clouds-fx.js';
import { GLOW_FX } from '../shared/glow-fx.js';
import { BOKEH_FX } from '../shared/bokeh-fx.js';
import { BURNIN_FX } from '../shared/burnin-fx.js';
import { BAKEDLIGHT_FX } from '../shared/bakedlight-fx.js';
import { GI_FX, SCREENLIGHT_FX, SSR_FX } from '../shared/screenlight-fx.js';
import { GOBO_FX } from '../shared/gobo-fx.js';
import { PROBEGI_FX } from '../shared/probegi-fx.js';
import { RAYGI_FX } from '../shared/raygi-fx.js';
import { CAUSTICS_FX } from '../shared/caustics-fx.js';
import { LITTER_FX, LITTER_KINDS } from '../shared/litter-fx.js';
import { POLLEN_FX } from '../shared/pollen-fx.js';
import { FARLIGHTS_FX } from '../shared/farlights-fx.js';
import { REFLECTPROBE_FX } from '../shared/reflectprobe-fx.js';
import { WETGROUND_FX } from '../shared/wetground-fx.js';
import { FLASHGUARD_FX } from '../shared/flashguard.js';
import { SMOKE_FX } from '../shared/smoke-fx.js';
import { BILLOWS_FX } from '../shared/billows-fx.js';
import { FIRE_FX } from '../shared/fire-fx.js';
import { JET_FX } from '../shared/jet-fx.js';
import { VEHICLES_FX } from '../shared/vehicles/vehicles-fx.js';
import { COMPACT_FX } from '../shared/vehicles/compact-fx.js';
import { CAR_PAINTS, VEHICLES } from '../shared/vehicles/sizes.js';
import { CUTAWAY_FX } from '../shared/diorama/cut-fx.js';
import { SKIN_FX } from '../shared/diorama/skin-fx.js';
import { BLOCKLIGHT_FX } from '../shared/diorama/light-fx.js';
import { BLOCKSHADE_FX } from '../shared/diorama/shade-fx.js';
import { PUDDLEMIRROR_FX } from '../shared/diorama/puddle-fx.js';
import { BLOCKRAIN_FX } from '../shared/diorama/rain-fx.js';
import { FOUNTAIN_FX } from '../shared/diorama/fountain-fx.js';
import { BLOCKWATER_FX } from '../shared/diorama/water-fx.js';
import { FARRIDGE_FX } from '../shared/diorama/ridge-fx.js';
import { LAMPSHADE_FX } from '../shared/diorama/lampshade-fx.js';
import { BLOCKSCREEN_FX } from '../shared/diorama/screen-fx.js';
import { FLUID3D_FX } from '../shared/fluid3d-fx.js';
import { SURFACES_FX } from '../shared/surfaces-fx.js';
import { EXPLOSION_FX, EXPLOSION_V1, kindValues } from '../shared/explosion-fx.js';
import { BURSTS, SHOTS, STUDIES } from './burstshots.js';
import { PLUMES } from './plumes.js';
import { gasGallery, pickShot } from './gasgallery.js';
import { baked } from './explosionclips.js';
import { SURGE_FX } from '../shared/surge-fx.js';
import { SEA_FX, WATERS_FX, WATER_FX, lakeIdle, seaIdle, seaSim } from '../shared/water-fx.js';
import { offshoreWind, weather } from '../shared/weather.js';
import { DAYTIME_FX } from '../shared/daytime-fx.js';
import { WEATHER_FX } from '../shared/weather-fx.js';
import { PRECIP_FX } from '../shared/precip-fx.js';
import { SKY_TUNING, skyGallery, weatherLink } from './sky-tuning.js';
import { FOGBANKS_FX, FOG_FX, RUSHBODY_FX } from '../shared/fog-fx.js';
import { ALBEDO_DECK, ALBEDO_KNOBS, LOOKS as ALBEDO_LOOKS, SUN_PATHS } from './scenes/albedo-knobs.js';
import { GAUGES, SENSORS, STOCKS, readNoise } from '../shared/stock.js';
import { HOURS } from '../shared/daytime.js';
import { CURVES, CURVE_NAMES, CURVE_POINTS, GRADE_FX, HUE_POINTS, WHEELS, gradeIdle } from '../shared/grade-fx.js';
import { ANGLES, RATES } from './filmdata.js';
import { OPAL_STONES, OPAL_STONE_IDS, opalLook } from '../shared/opal.js';
import { CRT } from '../shared/crtscreen.js';
import { FX_PRESETS } from '../shared/fx-presets.js';
import { CRT_FX } from '../shared/crt-fx.js';
import { GLASSES_FX, GLASS_FX } from '../shared/glass-fx.js';
import { OPAL_FX } from '../shared/opal-fx.js';
import { PHOTON2D_FX } from '../shared/photon2d-fx.js';
import { PROBECAM_FX, bandKey } from '../shared/probecam-fx.js';
import { VOLNOISE_FX } from '../shared/volnoise-fx.js';
import { PROBE_LOOKS, PROBE_LOOK_TIPS, PROBE_BANDS, PROBE_BAND_TIPS, probeFlat, bandFlat } from '../shared/probecam.js';

// A module's Dev rows as bench knobs, with no notes.
// A knob keeps its call at index 7, so the call switch still works.
const plain = rows => rows.map(([k, l, lo, hi, st, d, , c]) => (c ? [k, l, lo, hi, st, d, '', c] : [k, l, lo, hi, st, d]));
export const bare = mod => plain(DEV_ROWS[mod].rows);
const row = (mod, key) => bare(mod).find(([k]) => k === key);
/** A knob that shows for one call only. */
const forCall = (k, call) => [...k.slice(0, 6), '', call];
/** The Albedo scene's airplane. */
const PLANES = ['Off', 'Distant', 'Overhead'], PLANE_TIPS = ['No airplane.', 'It crosses the sky over the city.', 'It lands over the bay and passes above the terrace.'];
/** Hours as a clock: 17.17 is 17:10. */
const clockOf = x => { const m = Math.round(x * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
// What an Albedo look sets: the light, the air and the sky, not the camera.
const ALBEDO_REST = { ...Object.fromEntries(ALBEDO_KNOBS.filter(k => !['rail', 'expo', 'plane', 'wind', 'shafts'].includes(k[0])).map(k => [k[0], k[5]])), cover: ALBEDO_DECK.cover, high: ALBEDO_DECK.high, pattern: ALBEDO_DECK.pattern };
const ALBEDO_LOOK_TIPS = { afternoon: '17:10, low sun, scattered cloud.', gold: 'Vancouver, 21 June, 20:57.', red: 'Vancouver, 21 June, 21:32: the high cloud is lit from below.', afterglow: 'Vancouver, 21 June, 21:37.', smoke: 'Forest-fire smoke at 20:24.' };
// Drops at a kind's count 1; snow's 1.5 gives the card's first 6000.
export const PF_N = 4000;
// The card fields an effect's front gives: its knobs, then the lab's own, and a tip for each.
const fromFront = (fx, lab, tips = {}) => ({
  fx, dev: fx.id, names: fx.names, knobs: [...plain(fx.rows), ...lab], lab: lab.map(r => r[0]),
  tips: { ...Object.fromEntries(fx.rows.map(r => [r[0], r[6]])), ...tips },
});
/** The time of day that each kind of explosion opens at: 0 day, 1 dusk, 2 night. */
const EXPLOSION_LIGHT = { eruption: 1, giant: 1, desert: 0, ocean: 1, underwater: 0, fertilizer: 0, bomb: 0, oil: 1, gas: 2, fuelair: 0, quarry: 0, fireworks: 2, grain: 0, rocket: 0, meteor: 0, asteroid: 1, moon: 0, implosion: 0, paint: 0, frozen: 1 };
/** How near the camera stands to the small ones. */
const EXPLOSION_ZOOM = { fertilizer: 1, bomb: 1.25, oil: 1.35, gas: 1.25, fuelair: 1.6, quarry: 2.5, fireworks: 1.6, grain: 1.7, rocket: 1.35, meteor: 1.35, moon: 1.3, implosion: 2.1, paint: 2.1, frozen: 2.5 };
/** The camera's height, where it is not low. */
const EXPLOSION_PITCH = { paint: 9, moon: 2.5, meteor: 2 };
/** The moments worth looking at, by kind: a name, and the shot's own age. */
const EXPLOSION_AT = {
  ...Object.fromEntries(Object.entries(BURSTS).map(([id, shot]) => [id, [['Start', 0.3], ['Peak', shot.peak], ['Drift', 12], ['Late', 24]]])),
  giant: [['Opening', 3], ['Column', 10], ['Billows', 22], ['Spreading', 40], ['Whole sky', 70], ['Dying', 165]],
  eruption: [['Burst', 1.5], ['Column', 12], ['Billows', 35], ['Full', 80], ['Dying', 140]],
  desert: [['Flash', 0.15], ['Fireball', 2], ['Rise', 8], ['Cap', 22], ['Towers', 45], ['Late', 72]],
  ocean: [['Flash', 0.2], ['Fireball', 3], ['Rise', 9], ['Cap', 24], ['Late', 68]],
  underwater: [['Dome', 2.5], ['Column', 9], ['Crown', 14], ['Fall', 26], ['Surge', 48]],
  fertilizer: [['Fire', 4], ['Blast', 5.12], ['Dome', 6.1], ['Rise', 12], ['Cap', 26], ['Fade', 60]],
  bomb: [['Flash', 0.08], ['Fan', 0.9], ['Smoke', 5], ['Rise', 14], ['Fade', 38]],
  oil: [['Burst', 0.5], ['Fireball', 3], ['Rise', 9], ['Black smoke', 25], ['Burning', 60]],
  gas: [['Burst', 0.4], ['Fireball', 3], ['Lift', 8], ['Mushroom', 16], ['Fade', 36]],
  fuelair: [['Mist', 2.2], ['Light', 2.8], ['Fireball', 5], ['Rise', 13], ['Fade', 40]],
  fireworks: [['Burst', 0.4], ['Shells', 3], ['Thick of it', 8], ['Smoke', 18], ['Fade', 45]],
  grain: [['First silo', 0.4], ['Halfway', 2], ['Tall house', 4.1], ['Dust cloud', 9], ['Fade', 40]],
  rocket: [['Ignition', 1.8], ['Blast', 2.6], ['Trails', 5], ['Cloud', 14], ['Fade', 42]],
  meteor: [['Streak', 2.6], ['Flash', 3.7], ['Trail', 8], ['Shock lands', 14], ['Twin trail', 34]],
  asteroid: [['Fall', 0.9], ['Impact', 1.4], ['Curtain', 5], ['Rain of rock', 14], ['Glow', 45]],
  moon: [['Flash', 0.08], ['Fan', 4], ['High', 14], ['Falling', 30], ['Settled', 52]],
  implosion: [['Rush in', 2.6], ['Still', 4.6], ['Burst', 5.35], ['Rise', 9], ['Fade', 32]],
  paint: [['Burst', 0.3], ['Billows', 2.2], ['Hang', 6], ['Fall', 16], ['Splash', 34]],
  frozen: [['Flash', 0.08], ['Frozen', 2.1], ['Rise', 8], ['Fade', 32]],
  quarry: [['First holes', 0.7], ['Whole row', 2.6], ['Slide', 5], ['Dust', 13], ['Clear', 34]],
};
/** Knobs that a kind does not read. */
const EXPLOSION_IDLE = { eruption: ['nitro'], giant: ['nitro'], underwater: ['nitro', 'flame', 'flameAt', 'tongue'], quarry: ['nitro', 'flame', 'flameAt', 'tongue'], moon: ['lobe', 'depth', 'fine', 'micro', 'life', 'swell', 'buoyancy', 'turbulence', 'vorticity', 'cooling', 'fallout', 'weight', 'ceiling', 'lid', 'boil', 'moist', 'extinction', 'fade', 'dust', 'nitro', 'flame', 'flameAt', 'tongue', 'shock'], paint: ['nitro', 'flame', 'flameAt', 'tongue', 'flash', 'shock'] };
/** Knobs that stand as buttons at the top. */
const EXPLOSION_CHIPPED = new Set(['light', 'rate', 'show', 'go', 'goes', 'version']);
const explosionViews = v => { const { zoom: z, pitch } = explosionLoads(v.kind); return [['Wide', { pitch, zoom: z }, 'The starting view.'], ['Close', { pitch: 0.5, zoom: Math.min(4, z * 1.8) }, 'Low and near.'], ['High', { pitch: 16, zoom: z * 0.95 }, 'From high up.'], ['Above', { pitch: 48, zoom: z * 0.9 }, 'From far above.']]; };
/** The kinds that explosion-tsl.js draws so far; the others draw on WebGL2 (stimming-b15g). */
const EXPLOSION_GPU = ['desert', 'ocean', 'underwater', ...Object.keys(BURSTS)], onGpu = v => v.backend !== 'webgl2' && EXPLOSION_GPU.includes(v.kind);
/** What a kind sets on the card. */
const explosionModel = v => STUDIES[v.kind]?.scene.gas ?? BURSTS[v.kind]?.values ?? kindValues(v.kind, v.version);
const explosionLoads = id => ({
  power: 0.7, wind: 0.1, yaw: 25, rate: 1, show: 0, version: 2,
  light: EXPLOSION_LIGHT[id] ?? 0, zoom: EXPLOSION_ZOOM[id] ?? 1, pitch: EXPLOSION_PITCH[id] ?? 1,
  ...(STUDIES[id] && { yaw: 0, pitch: 0 }),
  ...explosionModel({ kind: id }),
});
const plumeLoads = id => PLUMES[id].values;
const gasPick = (items, load, select) => [{
  select,
  key: 'kind', label: 'Kind', tip: 'Load the source and its settings.',
  list: Object.entries(items).map(([id, k]) => [id, k.label]),
  loads: Object.fromEntries(Object.keys(items).map(id => [id, load(id)])),
}];
const explosionRates = v => ['Time scale', 'How fast time runs. 1 is real speed.', [0.25, 0.5, 1, 2, 4].map(x => pick(v, 'rate', x, `${x}\u00d7`, x === 1 ? 'Real speed.' : x < 1 ? 'Slow motion.' : 'Fast.'))];
const explosionChips = v => baked(v) ? [explosionRates(v)] : STUDIES[v.kind] ? [
  ['Jump to', 'Run the study to this moment.', Object.entries(STUDIES[v.kind].scene.marks).map(([n, go]) => [n, false, { go, goes: v.goes + 1 }, `${go} s`])],
  explosionRates(v),
] : [
  ['Jump to', 'Set it off again and run fast to this moment.', EXPLOSION_AT[v.kind].map(([n, at]) => [n, false, { go: at, goes: v.goes + 1 }, `${at} s after it goes off.`])],
  ...(v.kind in EXPLOSION_V1 ? [['Version', 'Sets it off again with the other numbers. The camera stays.', [[1, 'V1', 'Before the match with the test papers.'], [2, 'V2', 'Matched to the test papers.']].map(([n, name, tip]) => pick(v, 'version', n, name, tip, kindValues(v.kind, n)))]] : []),
  explosionRates(v),
  ['Time of day', 'The sun and the sky.', [['Day', 'The sun is high.'], ['Dusk', 'The sun is low.'], ['Night', 'No sun.']].map(([n, tip], i) => pick(v, 'light', i, n, tip))],
  ['View', 'Where the camera stands.', explosionViews(v).map(([n, at, tip]) => [n, v.pitch === at.pitch && v.zoom === at.zoom, at, tip])],
  ['Output', 'The picture, or one part of the gas.', [['Final', 'The lit picture.'], ['Smoke', 'How much smoke the ray crosses.'], ['Heat', 'The hottest gas on the ray.'], ['Dust and mist', 'Dust in orange, mist in blue.']].map(([n, tip], i) => pick(v, 'show', i, n, tip))],
];
/** Surge: three clouds to try, and the buttons at the top. */
const SURGE_LOOKS = {
  ash: { colour: 0, speed: 90, release: 300, friction: 0.24, height: 260, lobe: 130, rise: 7, growth: 1.1, life: 110, light: 0 },
  snow: { colour: 1, speed: 65, release: 120, friction: 0.34, height: 90, lobe: 55, rise: 2.5, growth: 0.7, life: 60, light: 0 },
  dust: { colour: 2, speed: 25, release: 900, friction: 0.2, height: 480, lobe: 210, rise: 4, growth: 0.5, life: 220, light: 0 },
};
const surgeChips = v => [
  ['Preset', 'Three clouds to try.', [['Ash flow', 'ash', 'Hot ash from a volcano, fast and tall.'], ['Avalanche', 'snow', 'Dry snow, low and quick to settle.'], ['Dust front', 'dust', 'A slow wall of dust.']].map(([n, id, tip]) => [n, v.colour === SURGE_LOOKS[id].colour && v.height === SURGE_LOOKS[id].height, { ...SURGE_LOOKS[id], light: v.light }, tip])],
  ['Jump to', 'Go to this moment of the run.', [['Start', 6], ['Slope', 20], ['Foot', 40], ['Plain', 70], ['Settling', 140]].map(([n, at]) => [n, false, { go: at, goes: v.goes + 1 }, `${at} s after it starts.`])],
  ['Time scale', 'How fast time runs. 1 is real speed.', [0.25, 0.5, 1, 2, 4].map(x => pick(v, 'rate', x, `${x}\u00d7`, x === 1 ? 'Real speed.' : x < 1 ? 'Slow motion.' : 'Fast.'))],
  ['Time of day', 'The sun and the sky.', [['Day', 'The sun is high.'], ['Dusk', 'The sun is low.'], ['Night', 'A glow at the summit is the only light.']].map(([n, tip], i) => pick(v, 'light', i, n, tip))],
  ['View', 'Where the camera stands.', [['Wide', { pitch: 3, zoom: 1 }, 'On the plain.'], ['Close', { pitch: 1, zoom: 2.2 }, 'At the foot, in the way.'], ['High', { pitch: 24, zoom: 1 }, 'From the air.']].map(([n, at, tip]) => [n, v.pitch === at.pitch && v.zoom === at.zoom, at, tip])],
];
/** True when the Vehicles card draws on WebGPU: only the cars have that half. */
const gpuCar = v => v.backend !== 'webgl2' && VEHICLES[v.kind].family === 'car';
/** Vehicles: the rows that only a bus or a train has, and the rows that only a car has. */
// The rows that each family leaves out.
const VEHICLE_IDLE = { car: ['inside', 'glass', 'doors', 'busRate', 'busDamp', 'busHigh'], bike: ['inside', 'glass', 'tint', 'doors', 'rate', 'damp', 'high', 'busRate', 'busDamp', 'busHigh'], bus: ['rate', 'damp', 'high'], train: ['rate', 'damp', 'high', 'busRate', 'busDamp', 'busHigh'], ship: ['rate', 'damp', 'high', 'busRate', 'busDamp', 'busHigh'] };
// The vehicles that come in two liveries or more. A row of chips shows the choice, so its own knob hides.
const LIVERIED = ['bus', 'bendy', 'tram', 'subway', 'train'];
// Cars that keep their own colour.
const OWN_PAINT = ['clown', 'compact'];
// The settings each mode brings; the panel marks them as that mode's.
const FILM_MODES = [
  { by: 'body', name: v => `${BODY_NAMES[v.body]} settings`, keys: v => (v.body === 1
    ? ['stock', 'gauge', 'push', 'print', 'grain', 'grainSize', 'hal', 'halo', 'weave', 'flicker', 'dust', 'fade']
    : ['sensor', 'iso', 'noise', 'chroma', 'hot', 'process', 'codec', 'rollShutter', 'smear']) },
];
/** The scenes of a picture card, in the order of its scene knob. */
const ON_ALBEDO = 0, ON_CHART = 1;
/** The hour each scene opens at. */
const ALBEDO_HOUR = ALBEDO_KNOBS.find(k => k[0] === 'hour')[5];
/** Film and Lens open after dusk, on the same terrace lamp. */
const LENS_HOUR = 19.2;
const OPENING = { ...FIRST, hour: LENS_HOUR, sel: 0, looks: {} };
/** A card that opens on Albedo. It names its own fallback. @param {string} by The scene knob. */
const onAlbedo = by => ({ scene: 'Albedo', stage: v => (v[by] === ON_ALBEDO ? 'Albedo' : '') });
const ALBEDO_VIEWS = ['Wide', 'Medium', 'Close'];
const ALBEDO_TIP = 'White terrace over a bay and a white city, under a physical sky with clouds.';
/** True when the open scene does not use this knob. */
const offStage = (k, at) => (at === ON_ALBEDO ? ['turns'] : ['view', 'plane', 'hour']).includes(k);
// The test chart's lights: a switch for each, and the places a drag sets.
const CHART_LIT = ['on1', 'on2', 'on3', 'on4'], CHART_AT = new Set(['x1', 'y1', 'x2', 'y2', 'x3', 'y3']);
const CHART_NAMES = ['1', '2', '3', 'Rotor'], CHART_HOME = Object.fromEntries(LIGHT_AT.flatMap(([x, y], i) => [[`x${i + 1}`, x], [`y${i + 1}`, y]]));
// Their buttons stand at the top of the panel, so the sheet hides their rows.
const offScene = (k, v) => k === 'subject' || CHART_AT.has(k) || CHART_LIT.includes(k) || offStage(k, v.subject);

// The Jet exhaust card's rows that only soot uses.
export const JET_SOOT = new Set(['sAmount', 'sDark', 'sLife', 'sSpeed', 'sLit', 'sGlow']);

const SEA_KEYS_ALL = new Set(SEA_FX.rows.map(r => r[0]));
/** True when the open sea does not read this knob of the test scene. */
const seaLabIdle = (k, v) => (k === 'expo' ? !v.engine : ['hour', 'top'].includes(k) ? !!v.engine : k === 'legs' ? !!v.engine || v.sim < 2 : k === 'legR' && (!!v.engine || v.sim < 2 || !v.legs));
// The words of a weather report (METAR), each in the middle of its eighths.
const SKY_COVER = [['Clear', 0, 'No low cloud.'], ['Few', 0.2, '1 to 2 eighths of the sky.'], ['Scattered', 0.45, '3 to 4 eighths.'], ['Broken', 0.75, '5 to 7 eighths.'], ['Overcast', 1, 'All 8 eighths.']];
// The Albedo scene's option tips, for each card on it.
const VIEW_TIPS = ['The whole bay.', 'The city and the water.', 'The skyline.'], SUMMER_TIPS = ['The sun of the equinox.', 'The sun of 21 June.'];
// The Clouds card's words for its test scene (docs/standards/shared-fx.md, Controls).
const CLOUD_LABELS = { hour: 'Time of day', expo: 'Light level', wind: 'Time lapse' };
const CLOUD_TIPS = {
  cHour: 'The sun and the sky follow the hour.', yaw: 'Turns the camera left and right.',
  gF: 'How tightly the cloud throws light forward, round the sun.', gB: 'How tightly the cloud throws light back, away from the sun.', lobe: 'The share of the light that goes back.',
  view: 'Camera position. Drag the picture to look, wheel to zoom.', move: 'Camera move while Play runs.',
  hour: 'The sun and the sky follow the hour.', expo: 'The level of all light in the scene. 1 is the scene as built.',
  haze: 'Where the haze hides 63 % of the view. It reddens the sun and whitens the horizon.',
  smoke: 'Fine grains in the air. 0.04 is a clear day, 0.2 a summer haze, 0.5 forest-fire smoke.',
  plane: 'An airplane over the bay. It flies while Play runs.', wind: 'How fast the clouds move while Play runs. 1 is real time.',
};
const cloudRead = (v, { live, inst }) => {
  if (v.call === 'light') { const s = shaftSun(v); return [['sun', signed(s.deg, 1), '\u00b0', 'The sun over the horizon'], ['shafts', s.k.toFixed(2), '', 'Shaft strength now, from the sun\u2019s height and Shaft intensity']]; }
  return [...(v.cover > 0 ? [['cloud top', deckTop(v.cover, v.base, v.top).toFixed(1), ' km', 'The tallest cloud at this cover']] : []), ...backendRead(v, { live, inst })];
};
/** Weather's presets. Fog is under 1 km of visibility, and mist 1 km or more, by the WMO's definition. */
export const CONDITIONS = [
  ['Fair', { storm: 0.05, fog: 0 }, 'Dry and nearly still, 19 % cloud.'], ['Rain', { storm: 0.45, fog: 0 }, 'Steady rain, 51 % cloud, wind 3 m/s.'], ['Storm', { storm: 1, fog: 0 }, 'The top of the storm range: 95 % cloud, wind 14 m/s.'],
  ['Mist', { storm: 0.05, fog: 0.28 }, 'Visibility 2 km.'], ['Fog', { storm: 0.05, fog: 0.6 }, 'Visibility under 400 m, in a layer 110 m high.'],
];
const weatherRead = (v, _ctx, w = weather(v.storm, { fog: v.fog })) => {
  return [['wind', w.wind.toFixed(1), ' m/s', 'Mean wind'], ['visibility', w.vis >= 1e5 ? '100' : w.vis >= 1000 ? (w.vis / 1000).toFixed(1) : w.vis.toFixed(0), w.vis >= 1000 ? ' km' : ' m', 'How far the eye sees'], ['cloud', (w.clouds * 100).toFixed(0), ' %', 'Share of the sky under cloud'], ['rain', (w.air * 100).toFixed(0), ' %', 'Rain or snow in the air, against a full storm'], ['sun', (w.sunK * 100).toFixed(0), ' %', 'Direct sun that reaches the ground']];
};
/** The switches of the Picture chain card, one for each pass. */
const PICTURE_SWITCHES = ['gradeOn', 'filmOn', 'lensOn'];
/** The Picture chain card opens with the June sun low over the bay. */
const PICTURE_HOUR = 20.5;
const pictureRead = (v, { live, inst }) => [
  ['key light', ((live.key ?? 0) * 100).toFixed(0), ' %', 'The key light that reaches the lens'], ['exposure', `${(live.ev ?? 0) > 0 ? '+' : ''}${(live.ev ?? 0).toFixed(2)}`, ' EV', 'The exposure the system gives the grade'],
  ['film', '', live.filming ? 'draws' : 'off', 'The system\u2019s filming signal'], ['joined', `${live.joined ?? 0}`, ' modules', 'Modules that take signals now'], ...backendRead(v, { live, inst }),
];
/** What the Wet pane card joins, by its Pane value. */
const WETPANE_PANES = [['None', 'No pane joins. The view is bare.'], ['Pane drops', 'The drawn pane. It takes the water, the mist and the air speed.'], ['Simulated pane', 'Drops land, merge and run. Drag the picture to wipe.']];
const wetPaneRead = (_v, { live }) => [
  ['rain', (live.rain ?? 0).toFixed(2), '', 'The rain that reaches the pane, 0 to 1.4'], ['water', (live.wet ?? 0).toFixed(2), '', 'The water the pane holds now'],
  ['air', (live.speed ?? 0).toFixed(1), ' m/s', 'The air\u2019s speed over the pane'], ['joined', `${live.joined ?? 0}`, ' modules', 'Modules that take signals now'],
];
const waterRead = (v, o) => (v.call !== 'sea' ? [['swell', swellRange(v.swell).toFixed(2), ' m', 'Height of the long waves, crest to trough'], ...(o ? backendRead(v, o) : [])] : v.engine ? [] : [
  ['waves', seaHeight(v.weather, v.waves).toFixed(1), ' m', 'Significant wave height'], ['sea state', '', seaName(seaHeight(v.weather, v.waves)).toLowerCase(), 'By WMO code table 3700'],
  ['wind', offshoreWind(v.weather).toFixed(0), ' m/s', 'Mean wind for this weather'],
]);


// The scene pick of the cards that bench.js draws: Albedo and the card's own test scene.
// hour is where Albedo opens; own names the test scene, and first opens the card on it.
/** Smoke opens at civil dusk: the plume stands out from the sky. */
const SMOKE_HOUR = 18.4;
// alone marks a card whose file also draws the other scenes.
// The card's own scene is the fallback.
const withScene = (card, { load, hour, own, tip, first = false, alone = false }) => {
  const mine = card.knobs.some(k => k[0] === 'hour'), shot = [['view', 'View', 0, 2, 1, 0], ['plane', 'Airplane', 0, 2, 1, 0]];
  return {
    ...card, ...onAlbedo('scene'), load, ...(!alone && { loadFor: v => v.scene === ON_ALBEDO }),
    fallback: { scene: ON_CHART }, fallbackName: own, needs: 'WebGL2',
    ...(first && { scene: own }),
    lab: ['scene', ...(mine ? [] : ['hour']), 'view', 'plane', ...(card.lab ?? [])],
    names: { ...card.names, scene: ['Albedo', own], view: ALBEDO_VIEWS, plane: PLANES },
    nameTips: { ...card.nameTips, view: VIEW_TIPS, plane: PLANE_TIPS },
    chips: v => [['Scene', 'The test scene.', [pick(v, 'scene', ON_ALBEDO, 'Albedo', ALBEDO_TIP, { hour }), pick(v, 'scene', ON_CHART, own, tip)]], ...(card.chips?.(v) ?? [])],
    ...(!card.sheet && { groups: [['Scene', 'hour'], ...(card.groups ?? (mine ? [] : [[card.name, card.knobs[0][0]]]))] }),
    tips: { ...card.tips, scene: 'The test scene.', hour: 'The sun and the sky follow the hour.', view: 'Camera position.', plane: 'An airplane in the sky.' },
    fmt: { ...card.fmt, hour: clockOf },
    hide: (k, v) => k === 'scene' || (k === 'hour' && !mine && v.scene === ON_CHART) || ((k === 'view' || k === 'plane') && v.scene !== ON_ALBEDO) || !!card.hide?.(k, v),
    knobs: [['scene', 'Scene', 0, 1, 1, first ? ON_CHART : ON_ALBEDO], ...(mine ? [] : [['hour', 'Time of day', 0, 24, 0.01, hour]]), ...shot, ...card.knobs],
  };
};

// Scene GI's two models share the Light rows; each has its own part after them.
const PROBE_ONLY = new Set(PROBEGI_FX.sections[1][1]), RAY_ONLY = new Set(RAYGI_FX.sections[1][1]);
const SCENEGI = {
  ...PROBEGI_FX, defaults: { ...RAYGI_FX.defaults, ...PROBEGI_FX.defaults }, units: { ...PROBEGI_FX.units, ...RAYGI_FX.units },
  rows: [...PROBEGI_FX.rows, ...RAYGI_FX.rows.filter(r => RAY_ONLY.has(r[0]))],
  sections: [...PROBEGI_FX.sections, RAYGI_FX.sections[1]],
};
const rayRead = (v, { samples, ms }) => (samples == null ? [] : [
  ['samples', `${samples}`, ` / ${v.samples}`, 'Light paths per pixel so far. At the limit the picture holds still and costs nothing'],
  ...(ms ? [['GPU', ms.toFixed(1), ' ms', 'GPU time of the light passes in one frame']] : []),
]);

// The screen-space card's rows by the model that reads them.
const SCREEN_LAB = [['show', 'Output', 0, 3, 1, 0], ['view', 'View', 0, 1, 1, 0], ['sun', 'Sun intensity', 0, 3, 0.01, 1], ['lamp', 'Lamp intensity', 0, 3, 0.01, 1], ['floorMetal', 'Floor metalness', 0, 1, 0.01, 0.6], ['floorRough', 'Floor roughness', 0, 1, 0.01, 0.08]];
const GI_KEYS = new Map(GI_FX.rows.map(r => [r[0], r[7]])), SSR_KEYS = new Map(SSR_FX.rows.map(r => [r[0], r[7]]));
/** True when neither model reads the knob. */
const screenIdle = (k, v) => {
  if (k === 'denoise') return v.gi === 'off' && v.ssr === 'off';
  if (k === 'taa') return v.gi === 'off' && v.ssr !== 'stochastic';
  if (/^(rDn|dn)/.test(k)) return !v.denoise || v[k[0] === 'r' ? 'ssr' : 'gi'] === 'off';
  if (k.startsWith('floor')) return v.ssr === 'off';
  const by = GI_KEYS.has(k) ? [GI_KEYS.get(k), v.gi] : SSR_KEYS.has(k) ? [SSR_KEYS.get(k), v.ssr] : null;
  return !!by && (by[1] === 'off' || !!by[0] && by[0] !== by[1]);
};

/** True when the card shows the Simulated pane on Albedo. */
const onSimPane = v => v.pmodel === 1 && v.scene === ON_ALBEDO;
// The Pane drops card's roots hide with the Simulated pane; its three knobs hide with Analytic.
const GLASS_ROOTS = new Set(GLASS_FX.rows.map(r => r[0]));

/** The picker's families, in order. */
export const FAMILIES = [
  ['film', 'Film and camera'], ['light', 'Light and lens'], ['post', 'Post'], ['sky', 'Sky and weather'],
  ['water', 'Water'], ['fire', 'Fire and smoke'], ['glass', 'Glass'], ['matter', 'Matter'], ['system', 'Systems'],
];
// Glow's frame also runs grade.js and output.js, at their defaults (POST in bench.js).
const CHAIN = ['glow'];
const HOUR_MARKS = Object.entries(HOURS).map(([n, h]) => [`HOURS.${n}`, h]);
/** The values to mark on a knob. @param {any} card @param {string} k @returns {[string, number][]} */
export const marksOf = (card, k) => card.marks?.[k] ?? (k === 'hour' ? HOUR_MARKS : []);

/* ---------- button rows: label, tip, and the buttons as name, lit, patch, tip ---------- */
const pick = (v, k, x, name, tip, also = {}) => [name, v[k] === x, { [k]: x, ...also }, tip];
const flip = (v, k, name, tip) => [name, !!v[k], { [k]: !v[k] }, tip];
// A fifth item names the knob whose place in the panel the row takes.
const LENS_TIPS = ['No lens: rectilinear and free of aberrations.', ...LENSES.map(l => `f/${l.fno}, ${l.blades} blades. ${l.patent}.`)];
const FILM_CHIPS = (v, hour = ALBEDO_HOUR) => [
  ['Scene', 'The test scene.', [pick(v, 'subject', ON_ALBEDO, 'Albedo', ALBEDO_TIP, { call: 'sweep', sel: 0, hour }), pick(v, 'subject', ON_CHART, 'Test chart', 'Grid, 24 colour patches, grey scale, Siemens stars, point lights and a rotor, at known sRGB values.', { call: 'still' })]],
  ...(v.subject === ON_CHART ? [
    ['Chart lights', 'Switches each light source on the chart. Drag one on the picture to move it.', CHART_LIT.map((k, i) => flip(v, k, CHART_NAMES[i], i < 3 ? 'Light source on the chart.' : 'Lamp on the rim of the rotor. It moves with the rotor.'))],
    ['Light positions', 'Where lights 1 to 3 stand.', [['Reset', false, CHART_HOME, 'Puts lights 1 to 3 back at their first positions.']]],
  ] : []),
];
// The keys that one light may hold for itself, and the light that the group edits: 0 is all of them.
const OWN = new Set([...FLARE_KEYS, 'beforeOff']);
/** The card's values as the picked light has them. A write goes to that light alone. */
const lightView = v => new Proxy(v, {
  get: (t, k) => {
    if (!t.sel || !OWN.has(k)) return t[k];
    const own = t.looks?.[t.sel];
    if (!own) return t[k];
    return k === 'flare' ? own.flare || 1 : own[k];
  },
  set(t, k, x) {
    if (t.sel && OWN.has(k)) {
      // Freeze the inherited style on the first edit.
      const own = t.looks?.[t.sel] ?? Object.fromEntries([...OWN].map(key => [key, t[key]]));
      // The renderer caches each light by object identity.
      t.looks = { ...t.looks, [t.sel]: { ...own, [k]: x } };
    } else t[k] = x;
    return true;
  },
});
const LENS_CHIPS = v => {
  if (v.subject !== ON_CHART) return FILM_CHIPS(v, LENS_HOUR);
  const own = v.looks?.[v.sel], rest = { ...v.looks };
  delete rest[v.sel];
  return [
    ...FILM_CHIPS(v, LENS_HOUR),
    ['Edit flare for', 'Select a chart light here or in the picture. A dot marks a light with its own settings.',
      ['All', ...CHART_NAMES].map((n, i) => [n + (v.looks?.[i] ? ' ·' : ''), v.sel === i, { sel: i, ...(i && { [CHART_LIT[i - 1]]: 1 }) }, i ? `${i < 4 ? `Light ${n}` : 'Rotor lamp'}: ${v.looks?.[i] ? 'has settings of its own' : 'follows All'}.` : 'Every light source with no settings of its own.'])],
    ...(own ? [[v.sel < 4 ? `Light ${v.sel}` : 'Rotor', 'This light has flare settings of its own.', [['Follow All', false, { looks: rest }, 'Removes this light\u2019s own settings.']]]] : []),
  ];
};
const MODEL = v => {
  const model = v.flare === 4 ? 1 : v.flare;
  const tips = ['Reflections follow the lens surfaces.', 'A soft wash, broad streak and warm reflections.', 'A narrow line with parallel echoes. Anamorphic glass traces the oval reflections through its surfaces.'];
  return ['Optical model', 'How the lens draws the streak, glow and reflections. Keeps your amounts and diffraction spikes.',
    ['Traced', 'Spherical', 'Anamorphic'].map((n, i) => [n, model === i + 1, { flare: i + 1, ...(v.flare === 4 && { spikes: 6 }) }, tips[i]]), 'flare'];
};
/** A number with its sign. */
const signed = (x, d) => `${x > 0 ? '+' : x < 0 ? '\u2212' : ''}${Math.abs(x).toFixed(d)}`;
/** A line for each tone curve of grade-fx.js. */
const JET_CHIPS = v => [
  ['Grid', 'The gas\'s cell size. High looks best and costs the most.', [
    pick(v, 'res', 'low', 'Low', '15 cm cells.'), pick(v, 'res', 'med', 'Medium', '10 cm cells.'), pick(v, 'res', 'high', 'High', '7.5 cm cells: the approved look.'),
  ]],
  ['Extra', 'Switches.', [
    flip(v, 'soot', 'Soot', 'The smoke the flame leaves, and the flame\'s glow with it: off leaves only a faint flame.'),
    flip(v, 'showHeat', 'Show heat', 'Paints the heat that bends the light in red, over a dimmed picture.'),
  ]],
];

/* ---------- the numbers under Run: before, number, after, tip ---------- */
const fNumber = v => (v.lens > 0 ? [['aperture', `f/${(LENSES[v.lens - 1].fno * 2 ** (v.stop / 2)).toFixed(1)}`, '', 'f-number at this aperture setting']] : []);
const drawn = (live, tip) => (live.drawn == null ? [] : [['drawn', live.drawn.toFixed(1), ' fps', tip]]);
// The shutter as a film camera has it: the angle, and the time it stays open.
const isoOf = x => Math.round(100 * 2 ** x);
const filmRead = (v, { live }) => [
  ['frame', (1000 / v.fps).toFixed(1), ' ms', 'Frame period'],
  ['trail', filmTrail(v.blend).toFixed(0), ' frames', 'Frames until the frame blend decays under 5 %'],
  ['shutter', (v.shutter * 360).toFixed(0), '°', 'Shutter angle'],
  ['exposure time', v.shutter > 0 ? `1/${(v.fps / v.shutter).toFixed(0)}` : '0', ' s', 'Shutter angle ÷ 360 ÷ frame rate'],
  ...(v.expose ? [['exposure', Math.log2(Math.max(1 / 16, v.shutter / 0.5)).toFixed(1), ' stops', 'Exposure against a 180° shutter']] : []),
  ...(v.body === 2 ? [['read noise', readNoise(SENSORS[v.sensor], isoOf(v.iso)).toFixed(1), ' e\u2212', 'Input-referred read noise per pixel at this ISO']] : []),
  ...drawn(live, 'Film frames drawn each second, measured'),
];
const lensRead = (v, { live }) => [...fNumber(v), ...drawn(live, 'Frames drawn each second, measured')];
const probeRead = (_v, { live, inst }) => [
  ...(inst?.fps ? [['camera', inst.fps.toFixed(0), ' fps'], ['', inst.lines.toFixed(0), ' lines']] : []),
  ...drawn(live),
];
const backendRead = (_v, { live, inst }) => [
  ...(inst ? [['', '', inst.backend === 'webgpu' ? 'WebGPU' : 'WebGL2 backend']] : []),
  ...drawn(live),
];

// Film and Lens share one bench: one scene, seen through one stage on either backend.
const FILMED = {
  ...onAlbedo('subject'), fallback: { subject: ON_CHART }, fallbackName: 'Test chart', load: v => (v.subject === ON_ALBEDO ? import('./albedobench.js').then(m => m.filmed) : import('./filmbench.js')), key: 'film', needs: 'WebGL2', dragsKnobs: v => v.subject === ON_CHART || v.call === 'hand', run: ['play', 'step'], autoplay: true, off: true,
  looks: [['WebGPU', { backend: 'webgpu' }], ['WebGL2', { backend: 'webgl2' }]],
  sheet: true, chips: LENS_CHIPS, edit: lightView, start: OPENING,
  gallery: ui => flareGallery({ ...ui, tips: LENS_FX.nameTips.spikes }),
  share: (id, values) => shareShot(values[id], values[id === 'lens' ? 'film' : 'lens']),
  callLabel: 'Camera', calls: [['sweep', 'Sweep'], ['pan', 'Pan'], ['track', 'Track'], ['orbit', 'Orbit'], ['still', 'Locked'], ['hand', 'Manual']],
  callTips: {
    sweep: 'Pan and track with ease in and out.', pan: 'Pan at constant angular speed: judder test.', track: 'Lateral tracking at constant speed.',
    orbit: 'Orbit round the subject.', still: 'Locked-off camera; only the wheel moves.', hand: 'Drag the picture to pan and tilt.',
  },
};
const FILMED_NAMES = { view: ALBEDO_VIEWS, plane: PLANES, ...Object.fromEntries(CHART_LIT.map(k => [k, ['Off', 'On']])) };
const FILMED_UNITS = { speed: [1, '\u00d7', 2], turns: [1, '/s', 1], lamp: [1, '\u00d7', 2] };
const FILMED_LAB = [
  ['speed', 'Camera speed', 0, 4, 0.05, 0.3], ['turns', 'Wheel speed', 0, 8, 0.1, 0.5], ['lamp', 'Lamp intensity', 0, 3, 0.05, 1],
  ['hour', 'Time of day', 0, 24, 0.01, ALBEDO_HOUR], ['view', 'View', 0, 2, 1, 0], ['plane', 'Airplane', 0, 2, 1, 1], ['subject', 'Scene', 0, 1, 1, ON_ALBEDO],
];
/** The chart's lights. @param {number} rest Light 1 is on; the others start at this. */
const chartLab = rest => [
  ...['Light 1', 'Light 2', 'Light 3', 'Rotor lamp'].map((n, i) => [CHART_LIT[i], n, 0, 1, 1, i ? rest : 1]),
  ...LIGHT_AT.flatMap(([x, y], i) => [[`x${i + 1}`, `Light ${i + 1} X`, -CHART.x, CHART.x, 0.01, x], [`y${i + 1}`, `Light ${i + 1} Y`, -CHART.y, CHART.y, 0.01, y]]),
];
const FILMED_TIPS = {
  call: 'Test camera move.', speed: 'Camera speed, 1 is 20 to 24\u00b0 per second.', turns: 'Wheel rotation in turns per second. 8 spokes: it aliases at the frame rate \u00f7 8.',
  lamp: 'Intensity of the scene\u2019s lamps: the highlights for flare, halation and persistence.',
  hour: 'The sun and the sky follow the hour.', view: 'Camera position.', plane: 'An airplane in the sky. It flies while Play runs.', subject: 'The test scene.',
};

// Water's test scenes: the lake has an hour alone.
const WATER_LAB = [forCall(['hour', 'Time of day', 0, 24, 0.01, 8.5], 'lake'), ...[
  ['hour', 'Time of day', 5, 21, 0.1, 14], ['speed', 'Speed', 0.2, 3, 0.05, 1], ['yaw', 'Camera yaw', -180, 180, 1, 0], ['pitch', 'Camera pitch', 2, 80, 1, 6], ['dist', 'Camera distance', 30, 900, 5, 45],
  ['fov', 'Field of view', 20, 90, 1, 42], ['height', 'Look at height', -5, 60, 1, 8], ['top', 'Top down', 0, 1, 1, 0], ['expo', 'Exposure', 0.3, 3, 0.05, 1],
  ['legs', 'Rig legs', 0, 1, 1, 0], ['legR', 'Leg radius', 1, 8, 0.1, 3.6],
].map(k => forCall(k, 'sea'))];
const WATER_MODELS = {
  lake: { ...WATER_FX.defaults, sets: 0.35, hour: 8.5 },
  sea: { ...SEA_FX.defaults, ...Object.fromEntries(WATER_LAB.filter(k => k[7] === 'sea').map(k => [k[0], k[5]])) },
};

// Fog's scenes: each one's numbers, and the backend it needs.
const FOG_LAB = [['wind', 'Wind speed', 0, 120, 0.5, 12], ['angle', 'Flow direction', 0, 360, 1, 166], ['gustAmp', 'Gust strength', 0, 2, 0.01, 1], ['light', 'Ambient light', 0, 4, 0.01, 1], ['lamp', 'Lamp intensity', 0, 3, 0.01, 0.6], ['height', 'Camera height', 2, 200, 1, 10], ['expo', 'Exposure', 0.2, 12, 0.01, 3]];
const FOG_SCENES = {
  whiteout: { ...FOG_FX.defaults, ...FX_PRESETS.whiteout.rushfog, wind: 12, angle: 166, light: 1, lamp: 0.6, expo: 3 },
  depanneur: { ...FOG_FX.defaults, ...FX_PRESETS.depanneur.rushfog, ...FX_PRESETS.depanneur.rushbody, wind: 8, angle: 14, light: 1, lamp: 1, expo: 1.6, backend: 'webgpu' },
  window: { ...FOG_FX.defaults, ...FX_PRESETS.window.rushfog, wind: 80, angle: 180, light: 1, lamp: 0.3, expo: 0.7, backend: 'webgl2' },
  sea: { ...FOG_FX.defaults, wind: 15, height: 10, expo: 1.1, backend: 'webgl2' },
};
const SEA_KEYS = new Set([...FOGBANKS_FX.rows.map(r => r[0]), 'height', 'wind', 'expo']), BODY_KEYS = new Set(RUSHBODY_FX.rows.map(r => r[0]));
/** True when the scene or the backend does not read the knob. */
const fogIdle = (k, v) => {
  if (k === 'backend') return v.call !== 'whiteout';
  if (k === 'play') return false;
  if (v.call === 'sea') return !SEA_KEYS.has(k);
  return k !== 'wind' && k !== 'expo' && SEA_KEYS.has(k) || BODY_KEYS.has(k) && v.backend !== 'webgpu';
};

// The diorama kit's cards draw one cut-open block (blockbench.js), on one canvas.
const BLOCK_LAB = [['hour', 'Time of day', 0, 24, 0.05, 16.13], ['storm', 'Storm', 0, 1, 0.01, 0], ['full', 'GI and ray tracing', 0, 1, 1, 1], ['yaw', 'Camera yaw', -180, 180, 1, 28], ['pitch', 'Camera pitch', 4, 80, 1, 20], ['zoom', 'Zoom', 0.6, 8, 0.05, 1], ['height', 'Look height', -5, 8, 0.1, -0.6], ['depth', 'Look depth', -20, 12, 0.1, -3]];
const BLOCK_TIPS = { hour: 'The sun, the sky and the lamps follow the hour.', storm: 'The rain, the wet ground and the clouds before the sun.', full: 'Off leaves the plain shadow map and a soft light with no rays.', yaw: 'Turns the camera. Dragging the picture turns it too.', pitch: 'The height of the camera.', zoom: 'How near the camera stands.', height: 'The height of the point the camera looks at.', depth: 'How far back the point the camera looks at lies.' };
const BLOCK_HOURS = [['Day', 16.13, 'Afternoon sun over the front.'], ['Dusk', 19.6, 'The sun is down and the lamps come on.'], ['Night', 23, 'Street lamps and a weak moon.']];
const BLOCK_SKIES = [['Dry', 0, 'No rain.'], ['Rain', 0.52, 'Steady rain and puddles.'], ['Storm', 0.85, 'Hard rain in the wind.']];
/** One card of the block. views are the places to look from, as name, patch and tip; the first is where it opens. */
const onBlock = (fx, views, start, more) => ({
  sheet: true, scene: 'Cut-open block', key: 'block', load: () => import('./blockbench.js'), run: ['play'], dragsKnobs: true, start: { ...views[0][1], ...start },
  chips: v => [['Time of day', 'The sun, the sky and the lamps.', BLOCK_HOURS.map(([n, h, tip]) => pick(v, 'hour', h, n, tip))], ['Weather', 'The rain and the wet ground.', BLOCK_SKIES.map(([n, k, tip]) => pick(v, 'storm', k, n, tip))],
    ['View', 'Where the camera stands.', views.map(([n, at, tip]) => [n, Object.keys(at).every(k => v[k] === at[k]), at, tip])]],
  read: (_v, { live }) => [['', '', 'WebGL2 only'], ...(live.calls ? [['', String(live.calls), ' draw calls'], ['', live.triangles.toLocaleString('en'), ' triangles']] : [])],
  fmt: { hour: clockOf }, units: { yaw: [1, '\u00b0', 0], pitch: [1, '\u00b0', 0], zoom: [1, '\u00d7', 2], height: [1, ' m', 1], depth: [1, ' m', 1] },
  ...fromFront(fx, BLOCK_LAB, BLOCK_TIPS), names: { full: ['Off', 'On'] }, nameTips: { full: ['The plain shadow map and a soft light.', 'Bounced light, traced shadows and reflections.'] }, ...more,
});
const BLOCK_WIDE = ['Whole block', { yaw: 28, pitch: 20, zoom: 1, height: -0.6, depth: -3 }, 'The block from its open corner.'];
const BLOCK_STREET = ['Street', { yaw: 24, pitch: 16, zoom: 2.4, height: 0.6, depth: -3 }, 'Close over the road.'];
const BLOCK_HALL = ['Hall', { yaw: 16, pitch: 8, zoom: 2, height: -3, depth: -3 }, 'Into the hall under the street.'];


export const BENCH = {
  // Glow draws the lamp test card through its toys’ post chain.
  // The post knobs are the toys' Dev rows: shared/devrows.js holds both.
  // Glow's toy calls replace the pips: the picker sets the roots each toy passes.
  glow: withScene({ name: 'Glow', file: 'glow.js',
    family: 'light', sheet: true, chain: CHAIN, off: { strength: 0 }, wires: 'glow', calls: [['roots', 'Module'], ...Object.entries(DEV_WIRES.glow).map(([k, c]) => [k, c.name]).sort((a, b) => a[1].localeCompare(b[1]))],
    figs: GLOW_FIGS, ...fromFront(GLOW_FX, []) }, { load: () => import('./albedobench.js').then(m => m.benched('glow')), hour: LENS_HOUR, own: 'Test card', tip: 'Lamps, a neon line, colour patches and a grey ramp.' }),
  // Exposure and tone mapping, the last step before the screen: shaderbench/gradebench.js draws it on either backend.
  grade: { name: 'Grade', file: 'grade-fx.js', ...onAlbedo('scene'),
    family: 'post', sheet: true, load: v => (v.scene === ON_ALBEDO ? import('./albedobench.js').then(m => m.graded) : import('./gradebench.js')), needs: 'WebGL2', off: true,
    looks: [['WebGPU', { backend: 'webgpu' }], ['WebGL2', { backend: 'webgl2' }], ...CURVE_NAMES.map((n, i) => [n, { curve: i }])],
    start: { curve: 7 },
    fallback: { scene: ON_CHART }, fallbackName: 'Grading chart',
    chips: v => [['Scene', 'The test scene.', [pick(v, 'scene', ON_ALBEDO, 'Albedo', ALBEDO_TIP, { hour: ALBEDO_HOUR }), pick(v, 'scene', ON_CHART, 'Grading chart', '24 colour patches, 10 skin tones, hues from 6 stops under white to 6 over, and grey and colour ramps of 16 stops.')]],
      ['Overlay', 'Shows levels in place of the picture.', [pick(v, 'check', 0, 'Off', 'The picture.'), pick(v, 'check', 1, 'False colour', 'A colour for each band of luma, after ARRI\u2019s chart. Green is 18 % grey, pink one stop over it.'), pick(v, 'check', 2, 'Clipping', 'Pixels with a channel at 0 or 255 on an 8-bit screen.')]]],
    hide: (k, v) => ['scene', 'check', 'scope'].includes(k) || k === 'part' && v.scene !== ON_CHART || offStage(k, v.scene) || gradeIdle(k, v),
    pinned: { k: 'scope', label: 'Scope', tip: 'Measures the graded picture.', figs: SCOPES },
    figs: GRADE_FIGS, rehide: ['offsetC', 'liftC', 'gammaC', 'gainC', 'contrast', ...CURVES, 'hueSat', 'shC', 'hiC'],
    nameTips: { ...GRADE_FX.nameTips, view: VIEW_TIPS, part: ['The whole chart.', 'The colour patches and skin tones.', 'Hues from 6 stops under white to 6 over.', 'Grey and colour ramps of 16 stops.'] },
    fmt: { ...Object.fromEntries(CURVES.flatMap(k => CURVE_POINTS.map(i => [`${k}${i}`, x => `${signed(x, 2)} EV`]))), ...Object.fromEntries(HUE_POINTS.map(i => [`hueSat${i}`, x => `${signed(x * 100, 0)} %`])), split: x => `${signed(x, 2)} EV`,
      temp: x => `${signed(x, 0)} mired`, tint: x => signed(x, 1), pivot: x => `${signed(x, 2)} EV`, vib: x => `${signed(x * 100, 0)} %`, lift: x => signed(x, 3), offset: x => signed(x, 3), agxBlack: x => `\u2212${(+x).toFixed(1)} EV`, ev: x => `${signed(x, 2)} EV`, mid: x => (x ? `${(x * 100).toFixed(1)} %` : 'Curve') },
    ...fromFront(GRADE_FX, [['scene', 'Scene', 0, 1, 1, ON_ALBEDO], ['scope', 'Scope', 0, SCOPE_NAMES.length - 1, 1, 1], ['part', 'Framing', 0, 3, 1, 0], ['hour', 'Time of day', 0, 24, 0.01, ALBEDO_HOUR], ['view', 'View', 0, 2, 1, 0], ['plane', 'Airplane', 0, 1, 1, 1]],
      { scene: 'The test scene.', scope: 'Measures the graded picture.', part: 'Part of the chart that fills the frame.', hour: 'The sun and the sky follow the hour.', view: 'Camera position.', plane: 'A distant airplane over the city.' }),
    names: { ...GRADE_FX.names, scope: SCOPE_NAMES, part: ['Full', 'Patches', 'Hue sweep', 'Exposure ramps'], view: ALBEDO_VIEWS, plane: PLANES } },
  // The lens in front of the film: faults, flare, spikes, diffusion and dirt. shared/flare.js holds the formula flares.
  lens: { ...FILMED, name: 'Lens', file: 'lens-fx.js',
    family: 'light', read: lensRead,
    ownKeys: OWN,
    chips: v => [...LENS_CHIPS(v), ...(v.flare ? [MODEL(v)] : [])],
    hide: (k, v) => k === 'flare' || offScene(k, v) || v.sel > 0 && k.startsWith('coat') || lensIdle(k, v), figs: LENS_FIGS,
    rehide: ['veil', 'streak', 'ring', 'ghost', 'star', 'smudge', 'coatNm', 'stop', 'twistK'],
    nameTips: { ...LENS_FX.nameTips, lens: LENS_TIPS, view: VIEW_TIPS, plane: PLANE_TIPS },
    units: FILMED_UNITS,
    fmt: { stop: x => (x ? `\u2212${x}` : 'Open'), blades: x => (x < 3 ? 'Lens' : `${x}`), coatNm: x => (x ? `${x} nm` : 'Lens'), warmth: x => `${x > 0 ? '+' : ''}${(+x).toFixed(2)}` },
    ...fromFront(LENS_FX, [
      ...FILMED_LAB, ...chartLab(0),
    ], FILMED_TIPS),
    names: { ...LENS_FX.names, ...FILMED_NAMES } },
  // The test card with broken pixels, through a lab blur; the call switches the guard.
  guard: withScene({ name: 'Flash guard', file: 'flashguard.js',
    family: 'light', sheet: true, off: { call: 'off' }, callLabel: 'Guard', calls: [['on', 'On'], ['off', 'Off']], callTips: { on: 'Each pixel the blur reads is made safe first.', off: 'The blur reads the broken pixels as they are.' },
    ...fromFront(FLASHGUARD_FX, [
      ['nan', 'NaN pixels', 0, 6, 1, 2], ['inf', 'Inf pixels', 0, 6, 1, 2], ['spread', 'Mip levels', 1, 6, 1, 5], ['strength', 'Blur strength', 0, 1, 0.01, 0.35],
    ], { nan: 'Pixels that hold no number.', inf: 'Pixels past the top of a half float.', spread: 'Blur steps: how far one broken pixel spreads.', strength: 'How much of the blur is added.' }), dev: undefined,
  }, { load: () => import('./albedobench.js').then(m => m.benched('guard')), hour: LENS_HOUR, own: 'Test card', tip: 'Lamps with broken pixels.', first: true }),
  // The sky is shared/atmosphere.js (Rayleigh, Mie and ozone single scatter on air.js), baked small on each hour change;
  // Clouds are the Clouds card's deck march, over the sky.
  daytime: { name: 'Daytime', file: 'daytime.js',
    family: 'sky', sheet: true, ...onAlbedo('scene'), load: () => import('./albedobench.js').then(m => m.timed), loadFor: v => v.scene === ON_ALBEDO, needs: 'WebGL2', start: { hour: ALBEDO_HOUR },
    fallback: { scene: ON_CHART }, fallbackName: 'Field', rehide: ['clouds'], figs: DAYTIME_FIGS, fmt: { hour: clockOf }, units: { cover: [100, ' %', 0], haze: [1, '\u00d7', 2] },
    chips: v => [['Scene', 'The test scene.', [pick(v, 'scene', ON_ALBEDO, 'Albedo', ALBEDO_TIP), pick(v, 'scene', ON_CHART, 'Field', 'A sky, a field and six street lamps.')]]],
    hide: (k, v) => k === 'scene' || (['view', 'plane'].includes(k) && v.scene !== ON_ALBEDO) || (k === 'cell' && v.scene !== ON_CHART) || (v.scene !== ON_CHART && ['haze', 'clouds', 'cover'].includes(k)) || (k === 'cover' && !v.clouds),
    ...fromFront(DAYTIME_FX, [
      ['scene', 'Scene', 0, 1, 1, ON_ALBEDO], ['view', 'View', 0, 2, 1, 0], ['plane', 'Airplane', 0, 2, 1, 0], ['haze', 'Haze', 0, 2, 0.05, 1], ['clouds', 'Clouds', 0, 1, 1, 0], ['cover', 'Cloud cover', 0, 1, 0.01, 0.5],
    ], { scene: 'The test scene.', view: 'Camera position.', plane: 'An airplane in the sky.', haze: 'How far the horizon haze reaches over the ground.', clouds: 'A cloud deck over the sky.', cover: 'How much of the sky the deck covers.' }),
    names: { clouds: ['Off', 'On'], view: ALBEDO_VIEWS, plane: PLANES, scene: ['Albedo', 'Field'] },
    nameTips: { view: VIEW_TIPS, plane: PLANE_TIPS, sky: ['Light scattered by the air: Rayleigh, Mie and ozone.', 'The first gradient sky.'], clouds: ['No clouds.', 'A cloud deck over the sky.'] } },
  // Cloud deck and Storm base: the same march in the Albedo scene.
  // Cloud light: clouds.js, its phase and shafts on a small deck in km; the lobes run a lab copy of clPhase().
  clouds: { name: 'Clouds', file: 'clouds.js', also: ['stormbase-tsl.js', 'stormbase.js'],
    family: 'sky', scene: 'Albedo', sheet: true, fx: CLOUDS_FX, dev: ['clouddeck', 'clouds', 'stormbase'], figs: CLOUD_FIGS, read: cloudRead, rehide: ['cover', 'high', 'gain', 'folds', 'wall'],
    load: async v => { const c = await import('./cloudsbench.js'); return { make: v.call === 'storm' ? c.makeStorm : c.make }; },
    key: v => `clouds-${v.call}`, loadFor: ['deck', 'storm'], needs: v => (v.call === 'light' ? 'WebGL2' : 'WebGPU or WebGL2'), run: ['play'],
    callLabel: 'Model', calls: [['deck', 'Cloud deck'], ['storm', 'Storm base'], ['light', 'Cloud light']],
    callTips: { deck: 'Clouds as a volume: a low deck and a thin high sheet, lit by the sky.', storm: 'A rotating wall cloud and rolling folds under the low deck.', light: 'Forward scatter and light shafts for a toy\u2019s own clouds.' },
    start: ALBEDO_DECK, loads: SUN_PATHS, presets: { deck: CLOUDDECK_FX.defaults, storm: { ...CLOUDDECK_FX.defaults, ...STORMBASE_FX.defaults, cover: 1, base: 1.35, hour: 17.5 }, light: { cover: 0.45, base: 1.5, top: 2.7 } },
    chips: v => [...(v.call === 'deck' ? [['Look', 'Sets the light, the air and the sky together.', Object.entries(ALBEDO_LOOKS).map(([n, patch]) => {
      const all = { ...ALBEDO_REST, ...patch };
      return [n[0].toUpperCase() + n.slice(1), Object.entries(all).every(([k, x]) => v[k] === x), all, ALBEDO_LOOK_TIPS[n]];
    })]] : []), ['Sky cover', 'Sets Cloud cover, by the eighths of the sky that a weather report names.', SKY_COVER.map(([n, cover, tip]) => [n, v.cover === cover, { cover }, tip]), 'cover']],
    off: v => v.call === 'storm' ? STORMBASE_FX.neutral : CLOUDDECK_FX.neutral, lab: ['cHour', 'yaw', 'gF', 'gB', 'lobe', 'view', 'move', ...ALBEDO_KNOBS.map(k => k[0])],
    names: { view: ['Wide', 'Medium', 'Close'], move: ['Still', 'Sweep', 'Pan', 'Track', 'Orbit'], summer: ['Off', 'On'], plane: PLANES },
    nameTips: { view: VIEW_TIPS, move: ['The camera holds.', 'A slow turn across the bay.', 'A turn on the spot.', 'A move along the railing.', 'A circle round the terrace.'], summer: SUMMER_TIPS, plane: PLANE_TIPS },
    hide: (k, v) => (k === 'rail' && !!v.view) || (v.call === 'light' && ['play', 'backend'].includes(k)) || cloudIdle(k, v),
    fmt: { hour: clockOf, cHour: clockOf }, units: { ext: [1, ' /km', 1], reach: [1, ' km', 2], lobe: [100, ' %', 0], yaw: [180 / Math.PI, '\u00b0', 0], rail: [1, ' m', 1], haze: [1, ' km', 1], bearing: [1, '\u00b0', 0], wind: [1, '\u00d7', 0], expo: [1, '\u00d7', 2], shafts: [100, ' %', 0] }, dragsKnobs: v => v.call !== 'light',
    tips: { ...Object.fromEntries([...CLOUDS_FX.rows, ...ALBEDO_KNOBS].map(r => [r[0], r[6]])), ...CLOUD_TIPS },
    // A shared key keeps the deck's row last: its default opens the card.
    knobs: [
      ...[['cHour', 'Time of day', 4, 21, 0.01, 6.7], ['yaw', 'Camera yaw', -1.5, 1.5, 0.01, 0],
        row('clouddeck', 'cover'), row('clouds', 'base'), row('clouds', 'top'), row('clouds', 'gain'), row('clouds', 'reach'), row('clouds', 'ext'),
        ['gF', 'Forward phase g', 0, 0.95, 0.01, 0.72], ['gB', 'Back phase g', -0.9, 0, 0.01, -0.2], ['lobe', 'Backscatter share', 0, 1, 0.01, 0.35]].map(k => forCall(k, 'light')),
      ...bare('stormbase').map(k => forCall(k, 'storm')),
      ...['storm', 'deck'].flatMap(call => [...bare('clouddeck'), ['view', 'View', 0, 2, 1, 0], ['move', 'Camera move', 0, 4, 1, 0], ...ALBEDO_KNOBS.map(([k, label, ...r]) => [k, CLOUD_LABELS[k] ?? label.replace(/, k?m$/, ''), ...r])].map(k => forCall(k, call))),
    ] },
  // A test plume lit with smLight() and smPhase(); the look knobs are SmLook's.
  smoke: withScene({ name: 'Smoke', file: 'smoke.js',
    family: 'fire', sheet: true, off: { dens: 0 }, figs: SMOKE_FIGS, units: { lightAz: [180 / Math.PI, '\u00b0', 0], lightEl: [180 / Math.PI, '\u00b0', 0], dens: [1, '\u00d7', 2] },
    ...fromFront(SMOKE_FX, [
      ['lightAz', 'Light azimuth', -3.14, 3.14, 0.01, 2.6], ['lightEl', 'Light elevation', -0.2, 1.4, 0.01, 0.35], ['dens', 'Density', 0, 3, 0.01, 1],
    ], { lightAz: 'Turns the light round the plume.', lightEl: 'How high the light stands.', dens: 'How thick the plume is.' }) }, { load: () => import('./albedobench.js').then(m => m.benched('smoke')), hour: SMOKE_HOUR, own: 'Gradient', tip: 'The plume on a dark gradient.' }),
  // One slice through the baked cube; the call picks the channel.
  // noisebench.js draws it: volnoise-tsl.ts on WebGPU, VOL_NOISE through bench.js on WebGL2.
  noise: { name: 'Volume noise', file: 'volnoise.js',
    family: 'matter', scene: 'Noise slice', sheet: true, load: () => import('./noisebench.js'), needs: 'WebGPU or WebGL2', read: backendRead, figs: NOISE_FIGS, callLabel: 'Channel', calls: [['all', 'R, G, B'], ['r', 'R'], ['g', 'G'], ['b', 'B']],
    callTips: { all: 'The three channels side by side.', r: 'Soft billows, for the large shapes.', g: 'Fine cells, to erode the edges.', b: 'Coarse cells.' },
    units: { slice: [100, ' %', 0], tiles: [1, '\u00d7', 0] },
    // Size 0 draws the noise with no texture between.
    looks: [['Not baked', { size: 0 }]],
    ...fromFront(VOLNOISE_FX, [['slice', 'Slice', 0, 1, 0.01, 0.5], ['tiles', 'Tiles', 1, 4, 1, 2]], { slice: 'How deep the cut lies in the cube.', tiles: 'How many times the cube repeats across the frame.' }) },
  // One effect, two backends: shaderbench/filmbench.js films one scene with either.
  // The panel shows only the knobs that the medium uses.
  film: { ...FILMED, name: 'Film', file: 'film.js',
    family: 'film', read: filmRead,
    hide: (k, v) => offScene(k, v) || filmIdle(k, v), figs: FILM_FIGS, modes: FILM_MODES,
    nameTips: { ...FILM_FX.nameTips, stock: STOCKS.map(x => x.hint), gauge: GAUGES.map(x => x.hint), sensor: SENSORS.map(x => x.hint), view: VIEW_TIPS, plane: PLANE_TIPS },
    nameGroups: { stock: [['Motion picture', 0], ['Still photography', PHOTO_FROM]] },
    marks: { fps: RATES.map(([x, tip]) => [`${x} fps: ${tip}`, x]), shutter: ANGLES.map(([x, tip]) => [`${x}\u00b0: ${tip}`, x / 360]) },
    units: FILMED_UNITS,
    fmt: { iso: x => `${isoOf(x)}`, push: x => (x > 0 ? `+${x}` : `${x}`), ev: x => `${x > 0 ? '+' : ''}${(+x).toFixed(1)}`, temp: x => `${x > 0 ? '+' : ''}${(+x).toFixed(2)}` },
    ...fromFront(FILM_FX, [...FILMED_LAB, ...chartLab(1)], FILMED_TIPS),
    names: { ...FILM_FX.names, ...FILMED_NAMES } },
  // Spacecraft cameras on a WebGPU canvas: shaderbench/probebench.js draws them, not this bench.
  // Camera picks a look and loads its preset; Filter picks a band and loads its rows.
  // The rows are DEV_ROWS' probe groups; band rows are keyed band.<row>, apart from the camera's.
  // The filter pick is v.filter: the camera has a row named band.
  probe: { name: 'Spacecraft camera', file: 'probecam.js',
    family: 'film', scene: 'Planet and moon', sheet: true, load: () => import('./probebench.js'), needs: 'WebGPU', run: ['play'], off: true, read: probeRead, callLabel: 'Camera',
    calls: [['off', 'Off'], ...PROBE_LOOKS.map(l => [l.id, l.name])], callTips: { off: 'The clean frame.', ...PROBE_LOOK_TIPS },
    presets: Object.fromEntries(PROBE_LOOKS.map(l => [l.id, probeFlat(l)])),
    picks: [{ key: 'filter', label: 'Filter', tip: 'The light band that the camera sees.', list: [['off', 'Off'], ...PROBE_BANDS.map(b => [b.id, b.name])], tips: { off: 'No filter.', ...PROBE_BAND_TIPS }, loads: Object.fromEntries(PROBE_BANDS.map(b => [b.id, Object.fromEntries(Object.entries(bandFlat(b)).map(([k, v]) => [bandKey(k), v]))])) }],
    // The camera's rows show with a camera; the filter's rows with a filter.
    hide: (k, v) => (k.startsWith('band.') ? v.filter === 'off' : v.call === 'off'),
    figs: PROBE_FIGS,
    ...fromFront(PROBECAM_FX, [], { call: 'The probe whose camera takes the picture. Each brings its own settings.' }),
    dev: ['probe', 'probeTone', 'probeFilm', 'probeFaults'] },
  // Intro text that takes the picture's light, blur and grain: albedobench.js draws one title and one year on Albedo.
  burnin: { name: 'Burnt-in titles', file: 'burnin-tsl.js', also: ['burnin.js'],
    family: 'film', scene: 'Albedo', sheet: true, load: () => import('./albedobench.js').then(m => m.titled), run: ['play'], off: true, read: backendRead,
    fmt: { hour: clockOf },
    ...fromFront(BURNIN_FX, [['hour', 'Time of day', 0, 24, 0.01, ALBEDO_HOUR], ['view', 'View', 0, 2, 1, 0], ['plane', 'Airplane', 0, 2, 1, 0]], { hour: 'The sun and the sky follow the hour.', view: 'Camera position; drag the picture to look, wheel to zoom.', plane: 'An airplane in the sky.' }),
    names: { view: ALBEDO_VIEWS, plane: PLANES }, nameTips: { view: VIEW_TIPS, plane: PLANE_TIPS } },
  // Bounced light from a grid of probes, on its own WebGL2 canvas.
  // Two models of one effect in one room: a probe grid, and light paths on WebGPU.
  probegi: { name: 'Scene GI', file: 'probegi.js', also: ['raygi.js'],
    family: 'light', scene: 'Plaster room', sheet: true, load: v => (v.model === 'rays' ? import('./raygibench.js') : import('./probegibench.js')), key: v => `probegi-${v.model}`, dragsKnobs: true, off: { gain: 0 }, figs: PROBEGI_FIGS,
    picks: [{ key: 'model', label: 'Model', tip: 'How the bounced light is found.', list: [['probes', 'Probes'], ['rays', 'Ray traced']], loads: {},
      tips: { probes: 'A grid of light probes, on WebGL2; soft, and free while the light holds still.', rays: 'Light paths for each pixel, on WebGPU; sharp at edges, and still after a few seconds.' } }],
    looks: [['Probes', { model: 'probes' }], ['Ray traced', { model: 'rays' }]],
    hide: (k, v) => (v.model === 'rays' ? PROBE_ONLY : RAY_ONLY).has(k), read: (v, { live }) => (v.model === 'rays' ? rayRead(v, live) : []),
    callLabel: 'Output', calls: [['lit', 'Lit'], ['gi', 'GI only'], ['probes', 'Cache']],
    callTips: { lit: 'Direct and bounced light on the room.', gi: 'The bounced light alone, on white.', probes: 'The stored light: each probe as a ball, or the ray traced light picture.' },
    units: { yaw: [1, '\u00b0', 0], sunAz: [1, '\u00b0', 0], sunEl: [1, '\u00b0', 0] },
    ...fromFront(SCENEGI, [['yaw', 'Camera yaw', -40, 40, 1, 0], ['sunAz', 'Sun azimuth', 0, 360, 1, 80], ['sunEl', 'Sun elevation', 20, 90, 1, 50], ['sunK', 'Sun intensity', 0, 24, 0.1, 7], ['lampK', 'Lamp intensity', 0, 6, 0.01, 0]], {
      yaw: 'Turns the camera, as a drag on the picture does.', sunAz: 'The compass direction of the sun over the skylight.', sunEl: 'The height of the sun.',
      sunK: 'How bright the sun is.', lampK: 'How bright the small lamp behind the partition is.',
    }), dev: ['probegi', 'raygi'] },
  // Bounce light, contact shade and reflections in a test room (lightroom.js), on three 0.186.1.
  // The two halves run together, as in a toy: each has its own model.
  screenlight: { name: 'Screen-space GI and reflections', file: 'screenlight-tsl.js',
    family: 'light', scene: 'Test room', sheet: true, load: () => import('./lightbench.js'), run: ['play'], off: true, read: backendRead,
    // A pick with loads is a model: the Default side keeps it.
    picks: [
      { key: 'gi', label: 'GI model', tip: 'Light and shade that surfaces give each other.', loads: {}, list: [['ssgi', 'SSGI'], ['gtao', 'GTAO'], ['off', 'Off']], tips: { ssgi: 'Bounce light and contact shade from the frame, in one pass.', gtao: 'Contact shade only, on indirect light. Sun and lamps still reach.', off: 'No bounce light and no contact shade.' } },
      { key: 'ssr', label: 'SSR model', tip: 'Reflections of what the frame shows.', loads: {}, list: [['mirror', 'Mirror'], ['stochastic', 'Stochastic'], ['off', 'Off']], tips: { mirror: 'One ray a pixel, blurred by roughness. Clean and fast.', stochastic: 'GGX rays that spread with roughness. Truer on glossy surfaces; smoothing removes the noise.', off: 'No screen reflections.' } },
    ],
    hide: screenIdle,
    ...fromFront(SCREENLIGHT_FX, SCREEN_LAB,
      { show: 'The lit frame, or one term alone.', view: 'Camera position; the wheel zooms, and a drag moves a ball or a box.', sun: 'Sun through the window; its patch on the floor bounces colour round the room.', lamp: 'How bright the ceiling lamp is.', floorMetal: 'Mirror reflects by metalness; Stochastic reflects stone too.', floorRough: 'Rougher floors blur the reflection.' }),
    // hide() reads the models, so no row waits for a call.
    knobs: [...SCREENLIGHT_FX.rows.map(r => r.slice(0, 6)), ...SCREEN_LAB], dev: ['gi', 'ssr'],
    names: { ...SCREENLIGHT_FX.names, show: ['Lit', 'AO', 'GI', 'SSR'], view: ['Room', 'Floor'] },
    nameTips: { ...SCREENLIGHT_FX.nameTips, show: ['The lit frame.', 'Contact shade alone.', 'Bounced light alone.', 'Reflections alone.'], view: ['High, over the whole room.', 'Low, along the floor.'] } },
  // Still parts with their light from Blender (stimming-c7n3). bakedbench.js draws a small stair: Albedo has no baked part.
  bakedlight: { name: 'Baked light', file: 'bakedlight-tsl.js',
    family: 'light', scene: 'Stair corner', sheet: true, load: () => import('./bakedbench.js'), needs: 'WebGPU or WebGL2', read: backendRead, dragsKnobs: true, off: { gain: 0 }, looks: [['Live lamps', { source: 1 }], ['No relief', { relief: 0 }]],
    hide: (k, v) => k === 'relief' && v.source === 1,
    units: { lamp: [1, '\u00d7', 2], window: [1, '\u00d7', 2], sky: [1, '\u00d7', 2], yaw: [1, '\u00b0', 0], pitch: [1, '\u00b0', 0], zoom: [1, '\u00d7', 2] },
    ...fromFront(BAKEDLIGHT_FX, [['source', 'Light source', 0, 1, 1, 0], ['lamp', 'Street lamp', 0, 2, 0.01, 1], ['window', 'Window', 0, 2, 0.01, 1], ['sky', 'Night sky', 0, 2, 0.01, 1], ['yaw', 'Yaw', -75, 75, 1, -24], ['pitch', 'Pitch', -5, 60, 1, 8], ['zoom', 'Zoom', 0.6, 4, 0.05, 1]], {
      source: 'The baked light, or the same lamps live.', lamp: 'Level of the street lamp. It changes live, with no new bake.', window: 'Level of the lit window.', sky: 'Level of the light from the whole sky.', yaw: 'Turns the camera, as a drag on the picture does.', pitch: 'Tilts the camera.', zoom: 'How near the camera stands.',
    }), names: { source: ['Baked', 'Live lamps'] }, nameTips: { source: ['Blender worked out the light, with its bounces.', 'Three lamps of three.js. The window throws no shadow.'] } },
  // Disc bokeh from depth, on three 0.186.1: albedobench.js draws it on Albedo, bokehbench.js on a plain lamp scene.
  bokeh: { name: 'Bokeh', file: 'bokeh-tsl.js',
    family: 'light', sheet: true, ...onAlbedo('scene'), load: v => (v.scene === ON_ALBEDO ? import('./albedobench.js').then(m => m.blurred) : import('./bokehbench.js')), off: true, read: backendRead,
    fallback: { scene: ON_CHART }, fallbackName: 'Lamps',
    // Albedo is the one scene. The row shows only on the fallback, as the way back.
    chips: v => (v.scene === ON_ALBEDO ? [] : [['Scene', 'The test scene.', [pick(v, 'scene', ON_ALBEDO, 'Albedo', ALBEDO_TIP)]]]),
    hide: (k, v) => k === 'scene' || offStage(k, v.scene) || k === 'lamp' && v.scene === ON_ALBEDO,
    figs: BOKEH_FIGS, fmt: { hour: clockOf, blades: x => (x < 3 ? 'Round' : `${x}`) },
    ...fromFront(BOKEH_FX, [['scene', 'Scene', 0, 1, 1, ON_ALBEDO], ['show', 'Output', 0, 1, 1, 0], ['hour', 'Time of day', 0, 24, 0.1, 21], ['lamp', 'Lamp intensity', 0, 3, 0.01, 1], ['view', 'View', 0, 2, 1, 0]],
      { scene: 'The test scene.', hour: 'Night lights the lamps, which open into discs.', lamp: 'Every lamp and lit window.', view: 'Camera position.', show: 'What the picture shows.' }),
    names: { view: ALBEDO_VIEWS, show: ['Frame', 'Blur map'] },
    nameTips: { view: VIEW_TIPS, show: ['The finished picture.', 'The blur alone: black is sharp, white is a full disc.'] } },
  // Fire's fluid on a WebGPU canvas: shaderbench/firebench.js draws it, not this bench.
  // The knobs are fire.u scalars at the module's defaults.
  // The gas solver on its own canvas, with a plain source and march of the card's own.
  // fluid3dbench.js runs it: fluid3d-tsl.ts on WebGPU, fluid3d.js on WebGL2.
  fluid3d: { name: 'Fluid 3D', file: 'fluid3d.js',
    family: 'fire', scene: 'Gas box', sheet: true, load: () => import('./fluid3dbench.js'), needs: 'WebGPU or WebGL2', read: backendRead, run: ['play', 'clear'], autoplay: true,
    looks: [['No swirl', { turbulence: 0, vorticity: 0 }]],
    ...fromFront(FLUID3D_FX, [['emit', 'Emission', 0, 4, 0.05, 1]], { emit: 'How much gas and heat the source lets out.' }) },
  // Round smoke lobes that ride a gas: WebGPU first, with a WebGL2 twin (Tom, 2026-12-24: "this is a webgpu shader first").
  billows: { name: 'Billows', file: 'billows-tsl.js',
    picks: gasPick(PLUMES, plumeLoads), gallery: gasGallery('billows', plumeLoads),
    family: 'fire', scene: 'Smoke column', sheet: true, load: () => import('./billowsbench.js'), needs: 'WebGPU', run: ['play', 'clear'], autoplay: true,
    looks: [['No billows', { depth: 0, fine: 0, micro: 0 }]], units: { sun: [1, '\u00b0', 0], wind: [100, ' %', 0] },
    ...fromFront(BILLOWS_FX, [['emit', 'Emission', 0, 1.5, 0.05, 1], ['wind', 'Wind', 0, 1, 0.05, 0.1], ['sun', 'Sun azimuth', -180, 180, 1, -70]], { emit: 'How much smoke and heat the vent lets out.', wind: 'Leans the column.', sun: 'Where the sun stands. 0 is behind the camera, 180 behind the smoke.' }) },
  // The original scenes and the manual source sequences share one gas.
  explosion: { name: 'Explosion', file: 'explosion-tsl.js',
    family: 'fire', scene: 'Dry plain', sheet: true,
    load: v => baked(v) ? import('./explosionvideo.js') : STUDIES[v.kind]
      ? import('./astrabench.js').then(m => ({ make: (canvas, ctx) => m.make(canvas, ctx, v.kind) }))
      : onGpu(v) ? import('./nukebench.js') : import('./explosionbench.js'),
    key: v => baked(v) ? 'explosion-clip' : STUDIES[v.kind] ? v.kind : EXPLOSION_GPU.includes(v.kind) ? 'explosion-nuke' : 'explosion', needs: 'WebGPU',
    start: { kind: 'desert', ...explosionLoads('desert') }, run: ['play', 'step', 'again', 'copy'], autoplay: true, dragsKnobs: true,
    picks: gasPick(SHOTS, explosionLoads, pickShot), gallery: gasGallery('explosion', explosionLoads),
    model: explosionModel, chips: explosionChips, hide: (k, v) => baked(v) ? !['play', 'step', 'again'].includes(k)
      : STUDIES[v.kind] ? !['play', 'step', 'again', 'yaw', 'pitch', 'zoom'].includes(k)
      : (k === 'backend' ? !EXPLOSION_GPU.includes(v.kind) : EXPLOSION_CHIPPED.has(k)) || !!EXPLOSION_IDLE[v.kind]?.includes(k),
    read: (v, { live }) => baked(v)
      ? live.clip !== v.kind || live.error ? [['Baked', live.error || 'Loading', '']] : [['Time', `${live.age.toFixed(1)} / ${live.duration}`, ' s'], ['', live.fps || '–', ' fps']]
      : STUDIES[v.kind] ? [['Backend', live.error || 'WebGPU', ''], ...(!live.clip && live.age >= 0 ? [['Time', live.age.toFixed(1), ' s'], ['', live.fps || '–', ' fps']] : [])]
      : (live.age >= 0 && !live.clip ? [...(EXPLOSION_GPU.includes(v.kind) ? [] : [['Backend', 'WebGL2', '']]), ['Time', live.age.toFixed(1), ' s'], ['Shock front', live.front ? (live.front / 1000).toFixed(1) : '\u2013', live.front ? ' km' : ''], ['', String(live.fps), ' fps']] : []),
    looks: [['No billows', { depth: 0, fine: 0, micro: 0 }]],
    units: { power: [100, ' %', 0], wind: [100, ' %', 0], yaw: [1, '\u00b0', 0], pitch: [1, '\u00b0', 1], zoom: [1, '\u00d7', 2] },
    ...fromFront(EXPLOSION_FX, [['power', 'Yield', 0, 1, 0.05, 0.7], ['wind', 'Wind', 0, 1, 0.05, 0.1], ['yaw', 'Camera yaw', -180, 180, 1, 25], ['pitch', 'Camera pitch', 0, 60, 0.5, 1], ['zoom', 'Zoom', 0.5, 4, 0.05, 1],
      ['light', 'Time of day', 0, 2, 1, 1], ['rate', 'Time scale', 0.1, 4, 0.05, 1], ['show', 'Output', 0, 3, 1, 0], ['go', 'Jump', 0, 200, 0.1, 0], ['goes', 'Jumps', 0, 1e6, 1, 0], ['version', 'Version', 1, 2, 1, 2]], {
      version: 'V1 is before the match with the test papers. V2 is after it.',
      power: 'How big the shot is. A new value sets it off again.', wind: 'Leans the cloud.', yaw: 'Turns the camera. Dragging the picture turns it too.', pitch: 'The height of the camera.', zoom: 'How near the camera stands.',
      step: 'A thirtieth of a second on, while paused.',
      light: 'The sun and the sky.', rate: 'How fast time runs. 1 is real speed.', show: 'The picture, or one part of the gas.', go: 'The moment to run to, after it goes off.', goes: 'Counts the jumps.',
    }) },
  // A cloud with weight: Volcano's ash flow, an avalanche, a dust front (stimming-y4rj).
  surge: { name: 'Surge', file: 'surge-tsl.js',
    family: 'fire', scene: 'Mountain', sheet: true, load: () => import('./surgebench.js'), needs: 'WebGPU', run: ['play', 'step', 'again', 'copy'], autoplay: true, dragsKnobs: true,
    start: SURGE_LOOKS.ash, chips: surgeChips,
    // The scene is WebGPU only. Volcano shows the WebGL2 twin.
    hide: k => ['backend', 'light', 'rate', 'go', 'goes'].includes(k),
    read: (_v, { live }) => (live.age >= 0 ? [['Time', live.age.toFixed(1), ' s'], ['Runout', (live.front / 1000).toFixed(1), ' km'], ['', String(live.fps), ' fps']] : []),
    looks: [['No billows', { depth: 0, fine: 0 }]],
    units: { yaw: [1, '\u00b0', 0], pitch: [1, '\u00b0', 1], zoom: [1, '\u00d7', 2] },
    ...fromFront(SURGE_FX, [['yaw', 'Camera yaw', -180, 180, 1, 12], ['pitch', 'Camera pitch', 0, 60, 0.5, 3], ['zoom', 'Zoom', 0.5, 4, 0.05, 1],
      ['light', 'Time of day', 0, 2, 1, 0], ['rate', 'Time scale', 0.1, 4, 0.05, 1], ['go', 'Jump', 0, 230, 0.1, 0], ['goes', 'Jumps', 0, 1e6, 1, 0]], {
      yaw: 'Turns the camera. Dragging the picture turns it too.', pitch: 'The height of the camera.', zoom: 'How near the camera stands.',
      step: 'A thirtieth of a second on, while paused.',
      light: 'The sun and the sky.', rate: 'How fast time runs. 1 is real speed.', go: 'The moment to go to.', goes: 'Counts the jumps.',
    }) },
  fire: { name: 'Fire', file: 'fire.js',
    family: 'fire', scene: 'Burner', sheet: true, load: () => import('./firebench.js'), needs: 'WebGPU', run: ['play', 'clear'], autoplay: true,
    off: { emitTemperature: 0, emitDensity: 0 }, figs: FIRE_FIGS, ...fromFront(FIRE_FX, []) },
  // Jet hover's exhaust on a WebGPU canvas (Tom, 2026-12-08: "can the jet hover be brought in the shared fx"):
  // shaderbench/jetbench.js draws it. The knobs are Jet hover's Dev rows for the exhaust, with the toy's ids, ranges
  // and Tom's chosen values for the jet as defaults (2026-12-06, "new defaults for jet"; 2026-12-08: "bring in the chosen values of the jet").
  // Motion is the pick (Fast is the toy's); Grid, Soot and Show heat are buttons on the card's rows.
  jet: { name: 'Jet exhaust', file: 'jet.js',
    family: 'fire', scene: 'Jet hover', sheet: true, load: () => import('./jetbench.js'), needs: 'WebGPU', run: ['play', 'clear'], autoplay: true,
    start: { res: 'high', soot: true, showHeat: false }, chips: JET_CHIPS, callLabel: 'Motion',
    calls: [['fast', 'Fast'], ['slow', 'Slow'], ['steady', 'Steady']],
    callTips: { fast: 'The toy\'s: small, quick eddies.', slow: 'Big, slow rolls.', steady: 'Barely stirs.' },
    off: { gasK: 0, occK: 0, heatK: 0 }, hide: (k, v) => !v.soot && JET_SOOT.has(k), figs: JET_FIGS,
    ...fromFront(JET_FX, [], { call: 'How the gas stirs: Fast is the toy\'s, Slow rolls in big eddies, Steady barely stirs.' }) },
  // Rain on a pane over the Daytime test scene; anim gives it the Play clock.
  // The knobs are the roots; a toy's call drives them through DEV_WIRES.
  glass: withScene({ name: 'Pane drops', file: 'glassrain.js',
    family: 'glass', sheet: true, run: ['play'], figs: GLASS_FIGS, off: { call: 'roots', wet: 0, strip: 0, dens: 0, flow: 0, fog: 0, simRain: 0, simMist: 0 }, wires: 'glass', calls: [['train', 'Train Ride'], ['window', 'Window seat'], ['roots', 'Module']],
    callTips: { train: 'A train window: the speed slants and thins the runs.', window: 'An outer pane at flight speed.', roots: 'The module\u2019s own knobs, with no toy.' },
    // Analytic is glassrain.js; Simulated is wetglass-sim.ts, from Rain on glass. Each model hides the other's rows.
    // On Albedo the Simulated pane has two backends and its own canvas. Analytic draws on WebGL2 only.
    key: v => (onSimPane(v) ? 'glass:sim' : 'glass'), read: (v, o) => (onSimPane(v) ? backendRead(v, o) : []),
    // No toy's call drives the simulated pane.
    chips: v => [['Model', 'How the drops are made.', [
      pick(v, 'pmodel', 0, 'Analytic', 'Drops drawn by a formula. Cheap, and the same every time.', { call: 'train' }),
      pick(v, 'pmodel', 1, 'Simulated', 'Drops land, merge and run, and mist wipes clear. Drag the picture to wipe.', { call: 'roots' })]]],
    hide: (k, v) => (k === 'backend' ? !onSimPane(v) : k === 'pmodel' || (v.pmodel ? GLASS_ROOTS.has(k) : k.startsWith('sim'))),
    ...fromFront(GLASSES_FX, [['pmodel', 'Pane model', 0, 1, 1, 0], ['hour', 'Time of day', 0, 24, 0.05, 19.5]], { pmodel: 'How the drops are made.' }),
    dev: ['glass', 'wetglass'] }, { load: v => import('./albedobench.js').then(m => m.paned(v.pmodel === 1)), own: 'Field', tip: 'A field with street lamps.' }),
  // Cars, buses, a tram, trains and a ferry at true size (stimming-sfh0) on a plain floor.
  // vehiclesgpu.js draws the cars on WebGPU, with traced rays (stimming-wvxe). vehiclesbench.js draws them all on WebGL2.
  vehicles: { name: 'Vehicles', file: 'vehicles/index.js', also: ['vehicles/cars-tsl.js', 'vehicles/trace-tsl.js'],
    family: 'matter', scene: 'Plain floor', sheet: true, key: v => (gpuCar(v) ? 'vehicles:gpu' : 'vehicles:gl'), load: v => (gpuCar(v) ? import('./vehiclesgpu.js') : import('./vehiclesbench.js')), needs: v => (gpuCar(v) ? 'WebGPU or WebGL2' : 'WebGL2'), start: { trace: 1 }, run: ['play'], dragsKnobs: true, off: { mirror: 0, inside: 0, lamps: 0 },
    picks: [{ key: 'kind', label: 'Vehicle', tip: 'The vehicle on the floor.', list: Object.entries(VEHICLES).map(([id, k]) => [id, k.label]), loads: {} }],
    chips: v => (LIVERIED.includes(v.kind) ? [['Livery', 'The colours of the vehicle.', v.kind === 'train' ? [pick(v, 'livery', 0, 'Belgian', 'Pale grey, with red doors.'), pick(v, 'livery', 1, 'Dutch', 'White, with a blue window band and yellow doors.')] : [pick(v, 'livery', 0, 'Flemish', v.kind === 'subway' ? 'Bare metal, with teal doors.' : 'White and black, with yellow blocks.'), pick(v, 'livery', 1, 'Brussels', 'Silver, with gold or copper.'), pick(v, 'livery', 2, 'Rotterdam', v.kind === 'tram' ? 'Silver over grey, with red and green.' : v.kind === 'subway' ? 'Silver, with grey doors and a red stripe.' : 'Silver, with blue and a red stripe.')]]]
      : VEHICLES[v.kind].family === 'car' ? [['Indicators', 'The amber lamps that blink.', [pick(v, 'signal', 0, 'Off', 'No lamp blinks.'), pick(v, 'signal', 1, 'Left', 'The left side blinks.'), pick(v, 'signal', 2, 'Right', 'The right side blinks.'), pick(v, 'signal', 3, 'Both', 'Both sides blink, as a warning.')]],
        ['Stop lamps', 'The red lamps of the brakes. Play sets them itself.', [pick(v, 'stop', 0, 'Off', 'The car does not brake.'), pick(v, 'stop', 1, 'On', 'The car brakes.')]],
        ...(gpuCar(v) ? [['Beside it', 'More cars, so there is something to mirror.', [pick(v, 'beside', 0, 'Nothing', 'The car stands alone.'), pick(v, 'beside', 1, 'Two cars', 'A white one and a yellow one.')]],
          ['Sun shadow', 'How the shadow on the floor is made.', [pick(v, 'sunray', 0, 'Shadow map', 'A picture from the sun: one soft edge.'), pick(v, 'sunray', 1, 'Traced', 'Rays to the sun: sharp near the car, softer far off.')]]] : [])] : []),
    // A car has springs. A bus, a train or a ship has seats, windows and doors.
    hide: (k, v) => ['livery', 'signal', 'stop', 'beside', 'sunray'].includes(k) || (k === 'backend' && VEHICLES[v.kind].family !== 'car') || (['trace', 'rays'].includes(k) && !gpuCar(v)) || (k === 'paint' && (VEHICLES[v.kind].family !== 'car' || OWN_PAINT.includes(v.kind))) || VEHICLE_IDLE[VEHICLES[v.kind].family].includes(k),
    read: (v, { live }) => [...(live.calls ? [['', String(live.calls), ' draw calls'], ['', live.triangles.toLocaleString('en'), ' triangles']] : []), ...(VEHICLES[v.kind].family === 'car' ? [] : [['', '', 'WebGL2 only', 'Only the cars draw on WebGPU so far']])],
    units: { yaw: [1, '\u00b0', 0], pitch: [1, '\u00b0', 0], doors: [100, ' %', 0] },
    ...fromFront(VEHICLES_FX, [['yaw', 'Yaw', -180, 180, 1, 35], ['pitch', 'Pitch', 2, 80, 1, 12], ['zoom', 'Zoom', 0.5, 6, 0.05, 1], ['doors', 'Doors open', 0, 1, 0.01, 0], ['livery', 'Livery', 0, 2, 1, 0], ['signal', 'Indicators', 0, 3, 1, 0], ['stop', 'Stop lamps', 0, 1, 1, 1], ['beside', 'Beside it', 0, 1, 1, 1], ['sunray', 'Sun shadow', 0, 1, 1, 1], ['paint', 'Colour', 0, CAR_PAINTS.length - 1, 1, CAR_PAINTS.findIndex(p => p.id === 'darkred')]], {
      yaw: 'Turns the camera. Dragging the picture turns it too.', pitch: 'The height of the camera.', zoom: 'How near the camera stands.', doors: 'Opens the doors on one side.', livery: 'The colours of the vehicle.', signal: 'Which indicators blink.', stop: 'The red lamps of the brakes.', beside: 'More cars, so there is something to mirror.', sunray: 'How the shadow on the floor is made.', paint: 'The paint of the car.',
    }), names: { ...VEHICLES_FX.names, paint: CAR_PAINTS.map(p => p.label) } },
  // The diorama kit (stimming-mgeh): blockbench.js draws one small block for its ten cards.
  // The near sedan with its paint, glass, wear and lamps (stimming-4g2k).
  compact: { name: 'Compact sedan', file: 'vehicles/compact-tsl.js',
    family: 'matter', scene: 'Lane', sheet: true, load: () => import('./compactbench.js'), needs: 'WebGPU', run: ['play'], off: COMPACT_FX.neutral, dragsKnobs: true,
    picks: [
      { key: 'view', label: 'View', tip: 'Where the camera stands.', list: [['whole', 'Whole car'], ['wheel', 'Wheel'], ['lamp', 'Headlamp'], ['tail', 'Tail lamp'], ['driver', 'Driver\u2019s seat']],
        loads: { whole: { yaw: 35, pitch: 8, zoom: 1 }, wheel: { yaw: 62, pitch: 6, zoom: 1 }, lamp: { yaw: 28, pitch: 8, zoom: 1 }, tail: { yaw: 150, pitch: 8, zoom: 1 }, driver: { yaw: 0, pitch: 8, zoom: 1 } },
        tips: { whole: 'All of the car. Drag to go round it.', wheel: 'The front wheel.', lamp: 'The headlamp behind its cover.', tail: 'The tail lamp and its ribs.', driver: 'Out of the driver\u2019s seat. Drag to look round.' } },
      { key: 'light', label: 'Light', tip: 'The light over the lane.', list: [['day', 'Day'], ['evening', 'Evening'], ['night', 'Night']],
        loads: { day: { lamps: 0 }, evening: { lamps: 0 }, night: { lamps: 1 } }, tips: { day: 'A high sun and a clear sky.', evening: 'A low sun along the lane.', night: 'One street lamp, and the car\u2019s own lamps.' } },
    ],
    chips: v => (v.view === 'whole' ? [['Side', 'Turns the camera to one side of the car.', [['Three quarters', v.yaw === 35, { yaw: 35, pitch: 8 }, 'The front corner.'], ['Front', v.yaw === 0, { yaw: 0, pitch: 5 }, 'Straight at the front.'], ['Side', v.yaw === 90, { yaw: 90, pitch: 4 }, 'The right side.'], ['Back', v.yaw === 180, { yaw: 180, pitch: 6 }, 'Straight at the back.'], ['Above', v.pitch === 60, { yaw: 35, pitch: 60 }, 'From high over the car.']]]] : []),
    looks: [['WebGPU', { backend: 'webgpu' }], ['WebGL2', { backend: 'webgl2' }], ['New car', { wear: 0, haze: 0, coat: 1 }]],
    read: (v, { live, inst }) => [...backendRead(v, { live, inst }), ...(live.calls ? [['', String(live.calls), ' draw calls'], ['', live.triangles.toLocaleString('en'), ' triangles']] : [])],
    units: { yaw: [1, '\u00b0', 0], pitch: [1, '\u00b0', 0], zoom: [1, '\u00d7', 2] },
    ...fromFront(COMPACT_FX, [['paint', 'Colour', 0, CAR_PAINTS.length, 1, 0], ['yaw', 'Yaw', -180, 180, 1, 35], ['pitch', 'Pitch', -40, 80, 1, 8], ['zoom', 'Zoom', 0.5, 6, 0.05, 1]], {
      paint: 'The paint of the car. The first one is its own green.', yaw: 'Turns the camera, as a drag on the picture does.', pitch: 'The height of the camera.', zoom: 'How near the camera stands.',
    }), names: { ...COMPACT_FX.names, paint: ['Phthalo green', ...CAR_PAINTS.map(p => p.label)] } },
  cutaway: { name: 'Cutaway', file: 'diorama/cut.js', family: 'matter',
    ...onBlock(CUTAWAY_FX, [BLOCK_WIDE, ['Back', { yaw: 205, pitch: 24, zoom: 1, height: -0.6, depth: -3 }, 'From behind: the back wall and the earth sink.'], ['From above', { yaw: 28, pitch: 62, zoom: 1, height: -0.6, depth: -3 }, 'High over the block.']], {}, { off: true, run: ['play'] }) },
  blockskin: { name: 'Block surfaces', file: 'diorama/skin.js', family: 'matter',
    ...onBlock(SKIN_FX, [['Street', { yaw: 24, pitch: 22, zoom: 2.6, height: 0.4, depth: -3 }, 'Asphalt, paint, curbs, pavers and grass.'], BLOCK_WIDE, BLOCK_HALL, ['Windows', { yaw: 16, pitch: 7, zoom: 3, height: 5, depth: -10 }, 'Lit rooms, seen best at night.']], {}, { off: { detail: 0, relief: 0, shine: 0, glow: 0 } }) },
  blocklight: { name: 'Block light', file: 'diorama/light.js', family: 'light',
    ...onBlock(BLOCKLIGHT_FX, [BLOCK_WIDE, BLOCK_HALL, BLOCK_STREET], {}, { off: { room: 0, sun: 0 }, looks: [['No GI and rays', { full: 0 }]] }) },
  blockshade: { name: 'Traced shadows', file: 'diorama/shade.js', family: 'light',
    ...onBlock(BLOCKSHADE_FX, [['Railings', { yaw: 10, pitch: 30, zoom: 4, height: 0.4, depth: 6.5 }, 'Thin bars, people and a car.'], BLOCK_STREET, BLOCK_WIDE], {}, { off: { share: 0 } }) },
  lampshade: { name: 'Lamp shadows', file: 'diorama/lampshade.js', family: 'light',
    ...onBlock(LAMPSHADE_FX, [BLOCK_STREET, ['Under a lamp', { yaw: 10, pitch: 30, zoom: 3.4, height: 0.4, depth: 5.5 }, 'People on the pavement, each with a shadow from the nearest lamps.'], BLOCK_WIDE], { hour: 23 }, { off: { strength: 0 } }) },
  // With GI and ray tracing on, only the contact shade shows: the rays give the reflections.
  blockscreen: { name: 'Block screen light', file: 'diorama/screen.js', family: 'light',
    ...onBlock(BLOCKSCREEN_FX, [BLOCK_STREET, ['Under the bus', { yaw: -20, pitch: 10, zoom: 4, height: 0.8, depth: -4.5 }, 'The shade under a bus and beside the curb.'], BLOCK_WIDE], { full: 0, storm: 0.52 }, { off: { shade: 0, mirror: 0 } }) },
  puddlemirror: { name: 'Puddle mirror', file: 'diorama/puddle.js', family: 'water',
    ...onBlock(PUDDLEMIRROR_FX, [BLOCK_STREET, ['Low', { yaw: 12, pitch: 9, zoom: 4, height: 0.7, depth: 2 }, 'Near the ground, along the puddles.'], BLOCK_WIDE], { hour: 23, storm: 0.52 }, { off: { share: 0 } }) },
  blockrain: { name: 'Block rain', file: 'diorama/rain.js', family: 'sky',
    ...onBlock(BLOCKRAIN_FX, [BLOCK_STREET, BLOCK_WIDE], { hour: 23, storm: 0.85 }, { off: { amount: 0 }, autoplay: true }) },
  // Only this card shows the jets, so the other cards' pictures stay the same.
  fountain: { name: 'Fountain', file: 'diorama/fountain.js', family: 'water',
    ...onBlock(FOUNTAIN_FX, [['Jets', { yaw: -38, pitch: 16, zoom: 3, height: 0.8, depth: 5 }, 'The two rows of jets on the pavement.'], ['Near', { yaw: -62, pitch: 9, zoom: 6.5, height: 1, depth: 8.5 }, 'Low and close, along the rows.'], BLOCK_WIDE], {}, { off: { amount: 0 }, autoplay: true }) },
  // Only this card shows the basin.
  blockwater: { name: 'Block water', file: 'diorama/water.js', family: 'water',
    ...onBlock(BLOCKWATER_FX, [['Basin', { yaw: -50, pitch: 15, zoom: 3, height: 0.8, depth: 7 }, 'The long basin in the pavement, with a model ferry in it.'], ['Near', { yaw: -64, pitch: 9, zoom: 4.6, height: 0.9, depth: 8.4 }, 'Low over the water.'], BLOCK_WIDE], {}, { off: { waves: 0, mirror: 0, glitter: 0, wake: 0, foam: 0 }, autoplay: true }) },
  // Only this card shows the mountains.
  farridge: { name: 'Far ridge', file: 'diorama/ridge.js', family: 'sky',
    ...onBlock(FARRIDGE_FX, [['Horizon', { yaw: 18, pitch: 6, zoom: 1, height: 1, depth: -3 }, 'The block before the mountains.'], ['Higher', { yaw: -30, pitch: 11, zoom: 0.8, height: 0, depth: -3 }, 'From over the roof.'], BLOCK_WIDE], {}, { off: { gain: 0 } }) },
  // Leaf shadows' shadow; anim gives it the Play clock.
  // The call shows the shadow alone, or on a plaster wall.
  // groups put a heading over each run of knobs.
  gobo: { name: 'Gobo', file: 'gobo.js',
    family: 'light', scene: 'Plaster wall', sheet: true, run: ['play', 'gust'], off: { depth: 0 }, callLabel: 'Output', calls: [['shadow', 'Mask'], ['lit', 'Lit wall']], callTips: { shadow: 'The mask alone: white is full sun.', lit: 'The mask on a plaster wall in the sun.' },
    postK: { grain: 0.004 },
    units: { span: [1, ' m', 2] },
    ...fromFront(GOBO_FX, [['span', 'Wall width', 0.6, 4.4, 0.05, 2.4]], { span: 'How much of the wall the picture shows.' }) },
  // A road to the hills: weather()'s haze, cloud and fog, by the hour.
  weather: { name: 'Weather', file: 'weather.js',
    gallery: weatherLink,
    family: 'sky', sheet: true, ...onAlbedo('scene'), load: () => import('./albedobench.js').then(m => m.weathered), loadFor: v => v.scene === ON_ALBEDO,
    fallback: { scene: ON_CHART }, fallbackName: 'Road', needs: 'WebGL2',
    start: FX_PRESETS.albedo.weather, off: { storm: 0, fog: 0 }, figs: WEATHER_FIGS, fmt: { hour: clockOf, wHour: clockOf }, units: { yaw: [180 / Math.PI, '\u00b0', 0] },
    chips: v => [['Scene', 'The test scene.', [pick(v, 'scene', ON_ALBEDO, 'Albedo', 'Cloud cover, haze, fog and light over a calm bay.'), pick(v, 'scene', ON_CHART, 'Road', 'Visibility along a road to the hills.')]],
      ['Conditions', 'Sets Storm and Fog together.', CONDITIONS.map(([n, patch, tip]) => [n, v.storm === patch.storm && v.fog === patch.fog, patch, tip])]],
    read: weatherRead,
    hide: (k, v) => k === 'scene' || (v.scene === ON_ALBEDO ? ['yaw', 'wHour'] : ['hour', 'view', 'summer']).includes(k),
    ...fromFront(WEATHER_FX, [['scene', 'Scene', 0, 1, 1, ON_ALBEDO], ['view', 'View', 0, 2, 1, 0], ['hour', 'Time of day', 0, 24, 0.01, ALBEDO_HOUR], ['summer', 'Vancouver June sun', 0, 1, 1, 0],
      ['wHour', 'Time of day', 4, 21, 0.01, 8.5], ['yaw', 'Camera yaw', -1.5, 1.5, 0.01, 0]],
    { scene: 'The test scene.', hour: 'The sun and the sky follow the hour.', summer: 'The sun follows 21 June in Vancouver.', view: 'Camera position.', wHour: 'The sun and the sky follow the hour.', yaw: 'Turns the camera left and right.' }),
    names: { scene: ['Albedo', 'Road'], view: ALBEDO_VIEWS, summer: ['Off', 'On'] }, nameTips: { view: VIEW_TIPS, summer: SUMMER_TIPS } },
  // The Sky and weather system on Albedo: its roots, and a switch for each module that joins it.
  skyweather: { name: 'Sky and weather', file: 'system-skyweather.js',
    family: 'system', scene: 'Albedo', sheet: true, load: () => import('./albedobench.js').then(m => m.skyWeather), needs: 'WebGL2', run: ['play', 'copy'], autoplay: true,
    tuning: SKY_TUNING, gallery: skyGallery, start: SKY_TUNING.load({ storm: 0.45, fog: 0 }), off: { rainOn: 0, paneOn: 0 }, fmt: { hour: clockOf }, read: v => weatherRead(v, null, SKY_TUNING.air(v)),
    chips: v => [['Conditions', 'Sets Storm and Fog together.', CONDITIONS.map(([n, patch, tip]) => [n, v.storm === patch.storm && v.fog === patch.fog, patch, tip])],
      ['Modules', 'Switch each layer on or off.', [flip(v, 'rainOn', 'Precipitation', 'Show the fall over the terrace. Wet ground and the pane keep their weather.'), flip(v, 'paneOn', 'Pane drops', 'Show the wet pane and its controls.')]]],
    hide: (k, v) => k === 'rainOn' || k === 'paneOn' || (!v.paneOn && k.startsWith('glass_')) || (!v.rainOn && (k === 'kind' || k.startsWith('precip_'))),
    ...fromFront(SKY_TUNING.front, [['hour', 'Time of day', 0, 24, 0.01, ALBEDO_HOUR], ['summer', 'Vancouver June sun', 0, 1, 1, 0], ['view', 'View', 0, 2, 1, 0], ['rainOn', 'Precipitation', 0, 1, 1, 1], ['paneOn', 'Pane drops', 0, 1, 1, 0]],
      { hour: 'The sun and the sky follow the hour.', summer: 'The sun follows 21 June in Vancouver.', view: 'Camera position.', rainOn: 'Rain over the terrace.', paneOn: 'A wet pane in front of the view.' }),
    names: { ...SKY_TUNING.front.names, view: ALBEDO_VIEWS, summer: ['Off', 'On'], rainOn: ['Off', 'On'], paneOn: ['Off', 'On'] }, nameTips: { view: VIEW_TIPS, summer: SUMMER_TIPS, rainOn: ['The module is not joined.', 'The module takes the system\u2019s rain.'], paneOn: ['The module is not joined.', 'The module takes the system\u2019s pane rain and mist.'] },
    // The roots are Weather's rows; their Dev group stays with the Weather card.
    dev: [] },
  // The Wet pane system on Albedo: the weather's roots, and the pane that joins it.
  wetpane: { name: 'Wet pane', file: 'system-wetpane.js',
    family: 'system', scene: 'Albedo', sheet: true, load: () => import('./albedobench.js').then(m => m.wetPaned), needs: 'WebGL2', run: ['play'], autoplay: true,
    start: { ...FX_PRESETS.albedo.weather, storm: 0.6, fog: 0.2, hour: 19.5 }, off: { pane: 0 }, fmt: { hour: clockOf, ride: x => `${x.toFixed(1)} m/s` }, read: wetPaneRead,
    chips: v => [['Conditions', 'Sets Storm and Fog together.', CONDITIONS.map(([n, patch, tip]) => [n, v.storm === patch.storm && v.fog === patch.fog, patch, tip])],
      ['Modules', 'One pane joins the system at a time. Its files load then.', WETPANE_PANES.map(([n, tip], i) => pick(v, 'pane', i, n, tip))]],
    hide: k => k === 'pane',
    ...fromFront(WEATHER_FX, [['hour', 'Time of day', 0, 24, 0.01, 19.5], ['summer', 'Vancouver June sun', 0, 1, 1, 0], ['view', 'View', 0, 2, 1, 0], ['pane', 'Pane', 0, 2, 1, 1], ['ride', 'Vehicle speed', 0, 40, 0.5, 0], ['shelter', 'Shelter', 0, 1, 0.01, 0]],
      { hour: 'The sun and the sky follow the hour.', summer: 'The sun follows 21 June in Vancouver.', view: 'Camera position.', pane: 'The pane that joins the system.', ride: 'The air\u2019s speed over the pane on a vehicle. At 0 the wind sets it.', shelter: 'The share of the rain that a roof or a tunnel stops. The pane dries slowly.' }),
    names: { view: ALBEDO_VIEWS, summer: ['Off', 'On'], pane: WETPANE_PANES.map(p => p[0]) }, nameTips: { view: VIEW_TIPS, summer: SUMMER_TIPS, pane: WETPANE_PANES.map(p => p[1]) },
    // The roots are Weather's rows; their Dev group stays with the Weather card.
    dev: [] },
  // The Picture chain system on Albedo: its roots, and a switch for each pass that joins it.
  picture: { name: 'Picture chain', file: 'system-picture.js',
    family: 'system', scene: 'Albedo', sheet: true, load: () => import('./albedobench.js').then(m => m.pictured), run: ['play'], autoplay: true,
    start: { ...FX_PRESETS.albedo.weather, storm: 0.05, fog: 0, hour: PICTURE_HOUR, summer: 1 }, off: Object.fromEntries(PICTURE_SWITCHES.map(k => [k, 0])), fmt: { hour: clockOf, nightEv: x => `${signed(x, 2)} EV` }, read: pictureRead,
    chips: v => [['Conditions', 'Sets Storm and Fog together.', CONDITIONS.map(([n, patch, tip]) => [n, v.storm === patch.storm && v.fog === patch.fog, patch, tip])],
      ['Modules', 'A module joins the system when its switch is on. Its files load then.', [flip(v, 'gradeOn', 'Grade', 'The grade takes the system\u2019s exposure, in stops.'), flip(v, 'filmOn', 'Film', 'Film draws the frame. The system says so to the other passes.'), flip(v, 'lensOn', 'Lens', 'The lens flares on the key light. Storm and Fog dim it.')]]],
    hide: (k, v) => PICTURE_SWITCHES.includes(k) || k === 'nightEv' && !v.gradeOn,
    ...fromFront(WEATHER_FX, [['hour', 'Time of day', 0, 24, 0.01, PICTURE_HOUR], ['summer', 'Vancouver June sun', 0, 1, 1, 1], ['view', 'View', 0, 2, 1, 0], ['nightEv', 'Night exposure', 0, 4, 0.05, 1.5], ['gradeOn', 'Grade', 0, 1, 1, 1], ['filmOn', 'Film', 0, 1, 1, 1], ['lensOn', 'Lens', 0, 1, 1, 1]],
      { hour: 'The sun and the sky follow the hour.', summer: 'The sun follows 21 June in Vancouver.', view: 'Camera position.', nightEv: 'The card\u2019s own recipe: this many stops at night, none by day.', gradeOn: 'The grade, with the system\u2019s exposure.', filmOn: 'Film, with its shutter and grain.', lensOn: 'A flare on the key light.' }),
    names: { view: ALBEDO_VIEWS, summer: ['Off', 'On'], ...Object.fromEntries(PICTURE_SWITCHES.map(k => [k, ['Off', 'On']])) }, nameTips: { view: VIEW_TIPS, summer: SUMMER_TIPS, gradeOn: ['The module is not joined.', 'The module takes the system\u2019s exposure.'], filmOn: ['The module is not joined.', 'The system reads if Film draws.'], lensOn: ['The module is not joined.', 'The module takes the system\u2019s key light.'] },
    // The roots are Weather's rows; their Dev group stays with the Weather card.
    dev: [] },
  // Two models. Lake is water.js on raw WebGL2. Sea is waterscape.ts, with Flare stack's own layers.
  water: { name: 'Water', file: 'water.js', also: ['ocean.js'],
    family: 'water', scene: 'Lake and open sea', sheet: true, run: ['play'],
    load: v => (v.call === 'sea' ? import('./oceanbench.js') : import('./waterbench.js')), key: v => `water-${v.call}`, dragsKnobs: v => v.call === 'sea',
    callLabel: 'Model', calls: [['lake', 'Lake'], ['sea', 'Sea']],
    callTips: { lake: 'Calm water from 2 m up: swell, chop and rain rings.', sea: 'The open sea: rollers, waves from a spectrum, foam and spray.' },
    presets: WATER_MODELS, start: WATER_MODELS.lake, read: waterRead,
    chips: v => (v.call === 'sea' && !v.engine ? [['Sea state', 'Sets Weather, with Roller height at 1. Wave heights by WMO code table 3700.', SEA_STATES.map(([n, w]) => [n, v.weather === w && v.waves === 1, { weather: w, waves: 1 }, `${seaHeight(w).toFixed(1)} m significant wave height.`]), 'weather']] : []),
    modes: [{ by: 'engine', name: () => 'Storm Passage settings', keys: () => ['rogue'] }, { by: 'sim', name: v => `${SEA_FX.names.sim[v.sim]} settings`, keys: v => seaSim(v.sim) }],
    off: { swell: 0, chop: 0, rain: 0, foam: 0, spray: 0, sim: 0 }, figs: WATER_FIGS,
    rehide: ['engine', 'legs', 'sim', 'foam', 'foamCrest', 'foamLull', 'weather', 'rain'],
    // The lake draws on WebGPU or WebGL2. The sea draws on WebGL2 only.
    needs: v => (v.call === 'sea' || v.backend === 'webgl2' ? 'WebGL2' : 'WebGPU or WebGL2'),
    hide: (k, v) => (k === 'backend' ? v.call === 'sea' : v.call === 'sea' ? (SEA_KEYS_ALL.has(k) ? seaIdle(k, v) : seaLabIdle(k, v)) : lakeIdle(k, v)),
    fmt: { hour: clockOf }, units: { legR: [1, ' m', 1], dist: [1, ' m', 0], height: [1, ' m', 0], fov: [1, '\u00b0', 0], yaw: [1, '\u00b0', 0], pitch: [1, '\u00b0', 0], speed: [1, '\u00d7', 2], expo: [1, '\u00d7', 2] },
    nameTips: { top: ['The camera\u2019s own view.', 'A map view from above.'], legs: ['Open water.', 'Four posts stand in the sea.'] },
    ...fromFront(WATERS_FX, [], {
      hour: 'The sun and the sky follow the hour.', speed: 'How fast the sea runs while Play runs.', yaw: 'Turns the camera round the rig. Drag the picture to turn; a double click resets the view.', pitch: 'How high the camera stands above the water, as an angle.', dist: 'How far the camera stands from the rig. The wheel moves it too.', fov: 'The lens: low is long and flat, high is wide and steep.', height: 'The height of the point the camera looks at.', top: 'Looks straight down, as a map. Camera distance sets the height.', legs: 'Four posts in the sea. It parts round them, breaks white on them and sheds eddies downwind.', legR: 'The radius of each leg.', expo: 'Storm Passage only. Scales the light before the grade.' }),
    dev: ['water', 'sea'], lab: [...new Set(WATER_LAB.map(r => r[0]))],
    names: { ...WATERS_FX.names, legs: ['Off', 'On'], top: ['Off', 'On'], simSize: FOAMFIELD_SIZES.map(m => `${m} m`), simCells: FOAMFIELD_CELLS.map(c => `${c} cells`), domain: FOAM_SIZES.map(m => `${m} m`), grid: FOAM_CELLS.map(c => `${c} cells`) },
    knobs: [...bare('water').map(k => forCall(k, 'lake')), ...bare('sea').map(k => forCall(k, 'sea')), ...WATER_LAB] },
  // Light that moving water gathers on a floor, in a tiled basin of its own.
  caustics: { name: 'Caustics', file: 'caustics.js',
    family: 'water', scene: 'Tiled basin', sheet: true, load: () => import('./causticsbench.js'), run: ['play'], dragsKnobs: v => v.call !== 'map', off: { gain: 0 }, figs: CAUSTICS_FIGS,
    callLabel: 'Output', calls: [['lit', 'Lit'], ['map', 'Light map']],
    callTips: { lit: 'The light on the tiles, seen through the water.', map: 'The module\u2019s map alone; mid grey is the light under flat water.' },
    units: { depth: [1, ' m', 2], len: [1, ' m', 2], rain: [100, ' %', 0], sunAz: [1, '\u00b0', 0], sunEl: [1, '\u00b0', 0], yaw: [1, '\u00b0', 0] },
    ...fromFront(CAUSTICS_FX, [['depth', 'Water depth', 0.3, 3, 0.01, 1.5], ['slope', 'Wave slope', 0, 0.3, 0.005, 0.2], ['len', 'Wavelength', 0.4, 4, 0.01, 0.75], ['rain', 'Rain', 0, 1, 0.01, 0], ['disc', 'Floating disc', 0, 1, 1, 0], ['sunAz', 'Sun azimuth', 0, 360, 1, 300], ['sunEl', 'Sun elevation', 25, 90, 1, 62], ['yaw', 'Camera yaw', -180, 180, 1, 0]], {
      depth: 'The depth of the basin.', slope: 'The steepness of the test waves.', len: 'The length of the test waves.', rain: 'Rain rings on the water.',
      disc: 'A red disc on the water that stops the light, as a floater does.', sunAz: 'The compass direction of the sun.', sunEl: 'The height of the sun.', yaw: 'Turns the camera, as a drag on the picture does.',
    }),
    names: { disc: ['Off', 'On'] }, nameTips: { disc: ['Open water.', 'A red disc floats on the water.'] } },
  // Yellow dust that floats on water and rides its flow (stimming-867q).
  pollen: { name: 'Pollen film', file: 'pollen-tsl.js',
    family: 'water', scene: 'Still pond', sheet: true, load: () => import('./pollenbench.js'), needs: 'WebGPU', run: ['play', 'clear'], off: { cover: 0 }, read: backendRead,
    looks: [['WebGPU', { backend: 'webgpu' }], ['WebGL2', { backend: 'webgl2' }]],
    units: { drops: [1, ' /s', 1], zoom: [1, '\u00d7', 2] },
    ...fromFront(POLLEN_FX, [['drops', 'Drops', 0, 3, 0.1, 0.7], ['zoom', 'Zoom', 1, 8, 0.05, 1]], {
      drops: 'How often a drop falls on the pond while it plays.', zoom: 'How near the camera stands. Drag the picture to stir the water.',
    }) },
  // Rain on the ground: puddles, a wet film, rings and the mirrored street, on a street of its own.
  wetground: { name: 'Wet ground', file: 'wetground.js',
    family: 'water', scene: 'Night street', sheet: true, load: () => import('./wetgroundbench.js'), run: ['play'], dragsKnobs: true, off: { puddles: 0, dark: 0, film: 1, mirror: 0, rings: 0 }, figs: WETGROUND_FIGS,
    callLabel: 'Output', calls: [['lit', 'Lit'], ['map', 'Puddle map']],
    callTips: { lit: 'The wet street under its lamps.', map: 'Where the puddles lie, in blue.' },
    units: { wet: [100, ' %', 0], rain: [100, ' %', 0], light: [1, '\u00d7', 2], height: [1, ' m', 1], yaw: [1, '\u00b0', 0] },
    ...fromFront(WETGROUND_FX, [['wet', 'Wetness', 0, 1, 0.01, 1], ['rain', 'Rain', 0, 1, 0.01, 0.6], ['light', 'Intensity', 0, 2, 0.01, 1], ['height', 'Camera height', 0.4, 8, 0.1, 1.7], ['yaw', 'Yaw', -40, 40, 1, 0]], {
      wet: 'How far the rain has soaked the ground; the puddles fill last.', rain: 'How many drops fall into the puddles.', light: 'How bright the lamps, the windows and the signs are.', height: 'How high the eye stands over the street.', yaw: 'Turns the camera, as a drag on the picture does.',
    }) },
  // Far lamps as points that twinkle, over a town of its own (stimming-snn8).
  farlights: { name: 'Far lights', file: 'farlights-tsl.js',
    family: 'light', scene: 'Night town', sheet: true, load: () => import('./farlightsbench.js'), needs: 'WebGPU', run: ['play'], off: { intensity: 0 }, read: backendRead, dragsKnobs: true,
    looks: [['WebGPU', { backend: 'webgpu' }], ['WebGL2', { backend: 'webgl2' }]],
    units: { up: [100, ' %', 0], yaw: [1, '\u00b0', 1], zoom: [1, '\u00d7', 2] },
    ...fromFront(FARLIGHTS_FX, [['up', 'Lamps', 0, 1, 0.01, 1], ['yaw', 'Yaw', -20, 20, 0.1, 0], ['zoom', 'Zoom', 0.5, 8, 0.05, 1]], {
      up: 'How far the lamps are up. At dusk they come on one after another.', yaw: 'Turns the camera, as a drag on the picture does.', zoom: 'How near the camera brings the lights.',
    }) },
  // Chosen things mirror the scene round them, from a capture in six directions (stimming-779c).
  reflectprobe: { name: 'Reflection probe', file: 'reflectprobe-tsl.js',
    family: 'light', scene: 'Test room', sheet: true, load: () => import('./reflectprobebench.js'), needs: 'WebGPU', run: ['play'], off: { amount: 0 }, read: backendRead, dragsKnobs: true,
    looks: [['WebGPU', { backend: 'webgpu' }], ['WebGL2', { backend: 'webgl2' }]],
    units: { sun: [1, '\u00d7', 2], lamp: [1, '\u00d7', 2], zoom: [1, '\u00d7', 2] },
    ...fromFront(REFLECTPROBE_FX, [['rough', 'Roughness', 0, 1, 0.01, 0.04], ['sun', 'Sun', 0, 2, 0.01, 1], ['lamp', 'Lamp', 0, 8, 0.05, 4], ['zoom', 'Zoom', 0.7, 2, 0.05, 1]], {
      rough: 'How matt the ball is. A matt ball mirrors a softer picture.', sun: 'How bright the sun through the window is.', lamp: 'How bright the lamp at the ceiling is.', zoom: 'How near the camera stands.',
    }) },
  // What things are made of: concrete, wood, brick, asphalt, leaves, tower walls (stimming-tcaj).
  surfaces: { name: 'Surfaces', file: 'surfaces.js',
    family: 'matter', scene: 'Sample', sheet: true, load: () => import('./surfacesbench.js'), dragsKnobs: true, off: { ...SURFACES_FX.neutral, fade: 0 }, looks: [['Heavy wear', { wear: 2 }]],
    callLabel: 'Surface', calls: [['siding', 'Siding'], ['shakes', 'Cedar shingles'], ['roof', 'Asphalt shingles'], ['brick', 'Brick'], ['planks', 'Planks'], ['pole', 'Pole wood'], ['timber', 'Pole, close up'], ['zinc', 'Zinc steel'], ['enamel', 'Transformer paint'], ['paint', 'Worn paint'], ['concrete', 'Painted concrete'], ['metal', 'Painted metal'], ['steel', 'Satin steel'],
      ['asphalt', 'Asphalt'], ['pavers', 'Pavers'], ['gravel', 'Gravel'], ['turf', 'Turf'], ['leaves', 'Leaves'], ['leafCard', 'Leaf cards'], ['leafCrown', 'Leaf crown'], ['tower', 'Tower wall']],
    callTips: { siding: 'Painted boards, or roof shingles.', shakes: 'Cedar shingles on a wall.', roof: 'An old three-tab roof, with moss in the joints.', brick: 'Brick with pale mortar.', planks: 'Upright boards with long grain.', pole: 'A treated utility pole.', timber: 'Pole wood with knots, checks and old oil.', zinc: 'Galvanised steel with a faint spangle.', enamel: 'Grey paint with rain streaks and a little rust.', paint: 'One colour that darkens in patches.', concrete: 'White paint on cast concrete.', metal: 'Gloss paint on steel, with chips.', steel: 'Bare steel with hand marks.',
      asphalt: 'An old lane, with cracks and rain.', pavers: 'Cast slabs, each with its own tone.', gravel: 'Loose crushed stone.', turf: 'Earth and moss under grass.', leaves: 'Thin leaves that glow against the sun.', leafCard: 'Cutout twigs with bright edges in backlight.', leafCrown: 'Cards of four sprigs that take the light as one round crown.', tower: 'Rooms with lamps and blinds. Far off, points of light.' },
    // Each knob shows on the surfaces it changes.
    hide: (k, v) => (k === 'leafCrown' ? v.call !== 'leafCrown' : k === 'leafRim' || k === 'leafDensity' ? !['leafCard', 'leafCrown'].includes(v.call) : k === 'cracks' || k === 'fade' || k === 'pools' ? v.call !== 'asphalt' : k === 'lit' || k === 'glint' || k === 'haze' ? v.call !== 'tower' : k === 'relief' ? ['brick', 'turf', 'leaves', 'leafCard', 'leafCrown', 'zinc'].includes(v.call) : k === 'wear' ? ['shakes', 'brick', 'leaves', 'leafCard', 'leafCrown', 'tower'].includes(v.call) : k === 'colour' && ['concrete', 'steel', 'pole', 'timber', 'zinc', 'enamel', 'roof', 'asphalt', 'pavers', 'gravel', 'turf', 'leafCard', 'leafCrown'].includes(v.call)),
    units: { sun: [1, '\u00b0', 0], turn: [1, '\u00b0', 0], yaw: [1, '\u00b0', 0], pitch: [1, '\u00b0', 0], zoom: [1, '\u00d7', 2] },
    ...fromFront(SURFACES_FX, [['colour', 'Colour', 0, 4, 1, 0], ['sun', 'Sun height', 1, 85, 1, 32], ['turn', 'Sun direction', -180, 180, 1, 48], ['yaw', 'Yaw', -180, 180, 1, 24], ['pitch', 'Pitch', -20, 60, 1, 0], ['zoom', 'Zoom', 0.5, 6, 0.05, 1]], {
      colour: 'The colour of the sample.', sun: 'How high the sun stands.', turn: 'Where the sun stands round the sample.', yaw: 'Turns the camera, as a drag on the picture does.', pitch: 'Tilts the camera.', zoom: 'How near the camera stands.',
    }), names: { colour: ['Red', 'Teal', 'Cream', 'Brown', 'Slate'] } },
  // Fog as a marched volume, near and far. The call is the scene: banks on a night sea, or fog that rushes past.
  // Whiteout is one scene on both backends, number for number.
  fog: { name: 'Fog', file: 'fogvolume.js',
    family: 'sky', scene: 'Toy scenes', sheet: true, load: () => import('./fogcard.js'), run: ['play', 'gust'], callLabel: 'Scene', read: backendRead,
    calls: [['whiteout', 'Whiteout'], ['depanneur', 'D\u00e9panneur'], ['window', 'Window seat'], ['sea', 'Night sea']],
    callTips: { whiteout: 'A storm over a field, with poles.', depanneur: 'A street at night, on WebGPU only.', window: 'A wing in cloud, on WebGL2 only.', sea: 'Fog banks on water, on WebGL2 only.' },
    presets: FOG_SCENES, start: FOG_SCENES.whiteout,
    off: { density: 0, flash: 0, puff: 0, drift: 0, curtain: 0, bank: 0, gustAmp: 0 },
    hide: fogIdle, figs: FOG_FIGS,
    units: { wind: [1, ' m/s', 1], angle: [1, '\u00b0', 0], height: [1, ' m', 0], expo: [1, '\u00d7', 2] },
    ...fromFront(FOG_FX, FOG_LAB, {
      wind: 'How fast the air moves while Play runs.', angle: 'The way the air moves, round the vertical.', gustAmp: 'How strong a gust front is; Gust sends one across.',
      light: 'The scene\u2019s ambient light, which the fog takes.', lamp: 'How bright the lamps, the lit windows or the nav light are.', height: 'The camera\u2019s height over the sea.', expo: 'Exposure into the ACES output curve.' }),
    dev: ['fogbanks', 'rushfog', 'rushbody'] },
  // Light as waves: shared/photon2d.js on its own WebGL2 canvas. The call is the scene.
  photon2d: { name: 'Photon2D', file: 'photon2d.js',
    family: 'matter', scene: 'Optics table', sheet: true, load: () => import('./photonbench.js'), figs: PHOTON_FIGS, callLabel: 'Setup',
    calls: [['prism', 'Prism'], ['slit', 'Slit'], ['double', 'Double slit']],
    callTips: { prism: 'A beam through a glass prism.', slit: 'A wave through one gap in a wall.', double: 'A wave through two gaps, with fringes behind.' },
    chips: v => [['Light', 'White light or one colour.', [pick(v, 'light', 0, 'White', 'Nine wavelengths.'), pick(v, 'light', 1, 'One colour', 'One wavelength.')]]],
    hide: (k, v) => k === 'light' || (k === 'nm' && !v.light) || (k === 'pulseLen' && !v.pulse), rehide: ['pulse'],
    units: { nm: [1, ' nm', 0] },
    ...fromFront(PHOTON2D_FX, [['light', 'Light', 0, 1, 1, 0], ['nm', 'Wavelength', 400, 700, 1, 550]], { light: 'White light or one colour.', nm: 'The one wavelength that runs.' }) },
  // The CRT tube face on its own WebGL2 canvas. The call is the toy: its look and phosphor.
  crt: { name: 'CRT screen', file: 'crtscreen.js',
    family: 'film', scene: 'Tube face', sheet: true, load: () => import('./crtbench.js'), run: ['play'], figs: CRT_FIGS, callLabel: 'Tube',
    off: { warp: 0, fill: 0, fringe: 0, mask: 0, scan: 0, haloNear: 0, haloWide: 0, echo: 0, mono: 0, vig: 0, sheen: 0, roll: 0, dust: 0, smudge: 0, ghost: 0 },
    calls: [['scope', 'Oscilloscope'], ['sonar', 'Sonar']], callTips: { scope: 'The default tube.', sonar: 'A flatter tube in one colour, with brighter labels.' },
    presets: { scope: { ...CRT }, sonar: { ...CRT, ...FX_PRESETS.sonar.crt } },
    ...fromFront(CRT_FX, [], { call: 'The toy whose phosphor and settings the tube takes.' }) },
  // Play of colour on a cabochon: shared/opal.js on its own WebGL2 canvas. A stone loads its numbers into the roots.
  // Fallen leaves and twigs up close (stimming-zgev).
  litter: { name: 'Leaf litter', file: 'litter-tsl.js',
    family: 'matter', scene: 'Stone slab', sheet: true, load: () => import('./litterbench.js'), needs: 'WebGPU', dragsKnobs: true, read: backendRead,
    chips: v => [['State', 'Settings to try.', [
      ['Fresh', v.age < 0.2 && !v.wet, { age: 0, vary: 0.2, curl: 0.25, rough: 0.38, wet: 0, beads: LITTER_FX.defaults.beads, spots: 0.2, sunAz: 300 }, 'Green leaves, just fallen.'],
      ['Autumn', v.age === LITTER_FX.defaults.age && !v.wet, { ...LITTER_FX.defaults, sunAz: 300 }, 'The module\u2019s own settings.'],
      ['Dry', v.age > 0.8, { age: 0.92, vary: 0.4, curl: 0.85, rough: 0.75, wet: 0, spots: 0.6, sunAz: 300 }, 'Brown leaves that curl.'],
      ['Rain', v.wet > 0.5, { ...LITTER_FX.defaults, wet: 1, beads: 0.8, curl: 0.3, sunAz: 205 }, 'A film of water, with beads on it.'],
    ]]],
    looks: [['WebGPU', { backend: 'webgpu' }], ['WebGL2', { backend: 'webgl2' }], ['Dry', { wet: 0 }], ['Wet', { wet: 1 }]],
    units: { yaw: [1, '\u00b0', 0], pitch: [1, '\u00b0', 0], sunAz: [1, '\u00b0', 0], sunEl: [1, '\u00b0', 0], zoom: [1, '\u00d7', 2] },
    ...fromFront(LITTER_FX, [['kind', 'Piece', 0, 8, 1, 0], ['sunAz', 'Sun azimuth', 0, 360, 1, 300], ['sunEl', 'Sun elevation', 8, 85, 1, 40], ['yaw', 'Camera yaw', -180, 180, 1, 0], ['pitch', 'Camera pitch', 8, 89, 1, 52], ['zoom', 'Zoom', 0.6, 5, 0.05, 1]], {
      kind: 'Which pieces lie on the slab.', sunAz: 'The compass direction of the sun.', sunEl: 'The height of the sun.', yaw: 'Turns the camera, as a drag on the picture does.', pitch: 'The height of the camera; 89 looks straight down.', zoom: 'How near the camera stands.',
    }),
    names: { kind: ['All', ...LITTER_KINDS] }, nameTips: { kind: ['Every kind, mixed.', 'An oval leaf with straight side veins.', 'A long, narrow leaf.', 'A leaf with five lobes.', 'A forked twig with bark and buds.', 'A blossom petal with a notched tip.', 'Two maple seeds on one stalk, each with a wing.', 'A thick piece of rough bark.', 'A dead bee on its back.'] } },
  opal: { name: 'Opal', file: 'opal.js',
    family: 'matter', scene: 'Cabochon', sheet: true, load: () => import('./opalbench.js'), dragsKnobs: true, off: { play: 0 }, figs: OPAL_FIGS,
    picks: [{ key: 'stone', label: 'Stone', tip: 'The kind of opal; each brings its own settings.',
      tips: { black: 'A dark body, with the strongest flashes.', boulder: 'Brown ironstone with opal in veins.', fire: 'An orange, clear body that flashes little.', crystal: 'A clear, pale body with bright flashes.', ethiopian: 'A honey body with large cells and pastel flashes.' },
      list: OPAL_STONE_IDS.map(id => [id, OPAL_STONES[id].label]), loads: Object.fromEntries(OPAL_STONE_IDS.map(id => [id, opalLook(id)])) }],
    ...fromFront(OPAL_FX, [['tiltX', 'Tilt x', -0.45, 0.45, 0.01, 0.1], ['tiltY', 'Tilt y', -0.45, 0.45, 0.01, -0.15], ['lamp', 'Lamp', 0, 1, 0.01, 0.4]], {
      tiltX: 'Tilts the stone toward or away from you, as a drag on the picture does.', tiltY: 'Tilts the stone sideways.',
      lamp: 'Moves the soft box from behind left to behind right.',
    }) },
  // Instanced drops cross one lamp's beam; the knobs are PfPreset's.
  // A kind loads its PF_KINDS preset; Drops and Light take its count and gain.
  precip: withScene({ name: 'World precipitation', file: 'precipfield.js',
    family: 'sky', sheet: true, run: ['play'], start: { call: 'snow' }, off: { gain: 0 }, figs: PRECIP_FIGS,
    // The Night street draws on WebGL2 only, so it shows no Backend row.
    hide: (k, v) => k === 'backend' && v.scene !== ON_ALBEDO, read: backendRead,
    marks: Object.fromEntries(Object.keys(PF_SNOW).map(k => [k, [['PF_SNOW', PF_SNOW[k]], ['PF_RAIN', PF_RAIN[k]]]])), callLabel: 'Kind',
    calls: Object.keys(PF_KINDS).filter(k => k !== 'none').map(k => [k, k[0].toUpperCase() + k.slice(1)]),
    presets: Object.fromEntries(Object.entries(PF_KINDS).map(([k, p]) => [k, { ...p, count: Math.round(PF_N * p.count) }])),
    // The crowd and its light are the toy's own: the module takes them per call.
    ...fromFront(PRECIP_FX, [
      ['count', 'Particle count', 500, 20000, 100, PF_N * PF_KINDS.snow.count], ['gain', 'Light gain', 0, 3, 0.01, PF_KINDS.snow.gain],
      ['focus', 'Focus distance', 1, 12, 0.1, 4], ['aper', 'Aperture', 0, 0.03, 0.0005, 0.008],
    ], { count: 'How many drops the air holds.', gain: 'The lamp\u2019s light on the drops. Each kind sets it.', focus: 'The distance where drops are sharp.', aper: 'How fast a drop blurs away from the focus distance.' }),
    units: { focus: [1, ' m', 1], gain: [1, '\u00d7', 2] } }, { load: () => import('./albedobench.js').then(m => m.rained), hour: LENS_HOUR, own: 'Night street', tip: 'One lamp on a dark street.' }),
};
// The operator films the Albedo scene through the whole Lens and the whole Film.
Object.assign(BENCH, { operator: operatorCard(BENCH.lens, BENCH.film, bare) });
