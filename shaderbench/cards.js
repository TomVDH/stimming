// The Shader bench's cards: each bench module's data, apart from the code that draws it.
// The page, the frame (frame.js) and the panel (panel.js) read it; no card has code of its own there.
// name, file      what it is, and the module file in shared/.
// family          its group in the picker (FAMILIES).
// scene           'dockyard', the standard stage, or the name of the card's own scene.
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
// stage           the name of a scene with a canvas of its own, from the values; '' is the card's plain scene.
// fallback        the values that pick the plain scene when that one does not load; fallbackName names it.
// needs           what the note names when the browser cannot run the card.
// knobs           key, label, low, high, step, default, and a call at index 7.
// lab             the knobs that belong to the lab's scene; every other knob is the module's.
// dev             the card's modules in DEV_ROWS and FX_PRESETS; devKeys keeps only some of its knobs.
// wires           the module in DEV_WIRES whose toys drive the roots.
// calls, picks    the model, and more pickers; presets and loads set knobs with a pick.
// chips           rows of buttons over the knobs.
// start           values at first open that no knob holds.
// off             the effect switched off: a patch, or true when the card draws its own clean frame.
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
import { CAUSTICS_FIGS, SEA_STATES, WATER_FIGS, seaHeight, seaName, swellRange } from './seafigs.js';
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
import { CLOUDS_FX, cloudIdle } from '../shared/clouds-fx.js';
import { GLOW_FX } from '../shared/glow-fx.js';
import { BOKEH_FX } from '../shared/bokeh-fx.js';
import { BURNIN_FX } from '../shared/burnin-fx.js';
import { GI_FX, SCREENLIGHT_FX, SSR_FX } from '../shared/screenlight-fx.js';
import { GOBO_FX } from '../shared/gobo-fx.js';
import { PROBEGI_FX } from '../shared/probegi-fx.js';
import { RAYGI_FX } from '../shared/raygi-fx.js';
import { CAUSTICS_FX } from '../shared/caustics-fx.js';
import { THREEPOST_FX } from '../shared/threepost-fx.js';
import { FLASHGUARD_FX } from '../shared/flashguard.js';
import { SMOKE_FX } from '../shared/smoke-fx.js';
import { BILLOWS_FX } from '../shared/billows-fx.js';
import { FIRE_FX } from '../shared/fire-fx.js';
import { JET_FX } from '../shared/jet-fx.js';
import { VEHICLES_FX } from '../shared/vehicles/vehicles-fx.js';
import { VEHICLES } from '../shared/vehicles/sizes.js';
import { FLUID3D_FX } from '../shared/fluid3d-fx.js';
import { EXPLOSION_FX, EXPLOSION_KINDS, kindValues } from '../shared/explosion-fx.js';
import { SEA_FX, WATERS_FX, WATER_FX, lakeIdle, seaIdle, seaSim } from '../shared/water-fx.js';
import { offshoreWind, weather } from '../shared/weather.js';
import { DAYTIME_FX } from '../shared/daytime-fx.js';
import { WEATHER_FX } from '../shared/weather-fx.js';
import { PRECIP_FX } from '../shared/precip-fx.js';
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
import { PROBE_LOOKS, PROBE_BANDS, probeFlat, bandFlat } from '../shared/probecam.js';

// A module's Dev rows as bench knobs, with no notes.
// A knob keeps its call at index 7, so the call switch still works.
const plain = rows => rows.map(([k, l, lo, hi, st, d, , c]) => (c ? [k, l, lo, hi, st, d, '', c] : [k, l, lo, hi, st, d]));
export const bare = mod => plain(DEV_ROWS[mod].rows);
const row = (mod, key) => bare(mod).find(([k]) => k === key);
/** A knob that shows for one call only. */
const forCall = (k, call) => [...k.slice(0, 6), '', call];
/** The Albedo scene's airplane. */
const PLANES = ['Off', 'Distant', 'Overhead'];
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
const EXPLOSION_LIGHT = { eruption: 1, desert: 0, ocean: 1, underwater: 0, fertilizer: 0, bomb: 0, oil: 1, gas: 2, fuelair: 0, quarry: 0, fireworks: 2, grain: 0, rocket: 0, meteor: 0, asteroid: 1, moon: 0, implosion: 0, paint: 0, frozen: 1 };
/** How near the camera stands to the small ones. */
const EXPLOSION_ZOOM = { fertilizer: 1.35, bomb: 2.3, oil: 1.35, gas: 1.25, fuelair: 1.6, quarry: 2.5, fireworks: 1.6, grain: 1.7, rocket: 1.35, meteor: 1.35, moon: 1.3, implosion: 2.1, paint: 2.1, frozen: 2.5 };
/** The camera's height, where it is not low. */
const EXPLOSION_PITCH = { paint: 9, moon: 2.5, meteor: 2 };
/** The moments worth looking at, by kind: a name, and the shot's own age. */
const EXPLOSION_AT = {
  eruption: [['Burst', 1.5], ['Column', 12], ['Billows', 35], ['Full', 80], ['Dying', 140]],
  desert: [['Flash', 0.15], ['Fireball', 2], ['Rise', 8], ['Cap', 22], ['Towers', 45], ['Late', 72]],
  ocean: [['Flash', 0.2], ['Fireball', 3], ['Rise', 9], ['Cap', 24], ['Fade', 68]],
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
const EXPLOSION_IDLE = { eruption: ['nitro', 'shock'], underwater: ['nitro', 'flame', 'flameAt', 'tongue'], quarry: ['nitro', 'flame', 'flameAt', 'tongue'], moon: ['lobe', 'depth', 'fine', 'micro', 'life', 'swell', 'buoyancy', 'turbulence', 'vorticity', 'cooling', 'fallout', 'weight', 'ceiling', 'lid', 'boil', 'moist', 'extinction', 'fade', 'dust', 'nitro', 'flame', 'flameAt', 'tongue', 'shock'], paint: ['nitro', 'flame', 'flameAt', 'tongue', 'flash', 'shock'] };
/** Knobs that stand as buttons at the top. */
const EXPLOSION_CHIPPED = new Set(['light', 'rate', 'show', 'go', 'goes']);
const explosionViews = v => { const z = EXPLOSION_ZOOM[v.kind] ?? 1; return [['Wide', { pitch: EXPLOSION_PITCH[v.kind] ?? 1, zoom: z }], ['Close', { pitch: 0.5, zoom: Math.min(4, z * 1.8) }], ['High', { pitch: 16, zoom: z * 0.95 }], ['Above', { pitch: 48, zoom: z * 0.9 }]]; };
/** The kinds that explosion-tsl.js draws so far; the others draw on WebGL2 (stimming-b15g). */
const EXPLOSION_GPU = ['desert', 'ocean', 'underwater'], onGpu = v => v.backend !== 'webgl2' && EXPLOSION_GPU.includes(v.kind);
/** What a kind sets on the card. */
const explosionLoads = id => ({ ...kindValues(id), light: EXPLOSION_LIGHT[id], zoom: EXPLOSION_ZOOM[id] ?? 1, pitch: EXPLOSION_PITCH[id] ?? 1 });
const explosionChips = v => [
  ['Jump to', 'Set it off again and run fast to this moment.', EXPLOSION_AT[v.kind].map(([n, at]) => [n, false, { go: at, goes: v.goes + 1 }, `${at} s after it goes off.`])],
  ['Time scale', 'How fast time runs. 1 is real speed.', [0.25, 0.5, 1, 2, 4].map(x => pick(v, 'rate', x, `${x}\u00d7`, x === 1 ? 'Real speed.' : x < 1 ? 'Slow motion.' : 'Fast.'))],
  ['Time of day', 'The sun and the sky.', ['Day', 'Dusk', 'Night'].map((n, i) => pick(v, 'light', i, n))],
  ['View', 'Where the camera stands.', explosionViews(v).map(([n, at]) => [n, v.pitch === at.pitch && v.zoom === at.zoom, at])],
  ['Output', 'The picture, or one part of the gas.', [['Final', 'The lit picture.'], ['Smoke', 'How much smoke the ray crosses.'], ['Heat', 'The hottest gas on the ray.'], ['Dust and mist', 'Dust in orange, mist in blue.']].map(([n, tip], i) => pick(v, 'show', i, n, tip))],
];
/** Vehicles: the rows that only a bus or a train has, and the rows that only a car has. */
// The rows that each family leaves out.
const VEHICLE_IDLE = { car: ['inside', 'glass', 'doors', 'busRate', 'busDamp', 'busHigh'], bus: ['rate', 'damp', 'high'], train: ['rate', 'damp', 'high', 'busRate', 'busDamp', 'busHigh'] };
// The settings each mode brings; the panel marks them as that mode's.
const FILM_MODES = [
  { by: 'body', name: v => `${BODY_NAMES[v.body]} settings`, keys: v => (v.body === 1
    ? ['stock', 'gauge', 'push', 'print', 'grain', 'grainSize', 'hal', 'halo', 'weave', 'flicker', 'dust', 'fade']
    : ['sensor', 'iso', 'noise', 'chroma', 'hot', 'process', 'codec', 'rollShutter', 'smear']) },
];
/** The scenes of a picture card, in the order of its scene knob. */
const ON_ALBEDO = 0, ON_CHART = 1, ON_DOCK = 2;
/** The hour each scene opens at. */
const ALBEDO_HOUR = ALBEDO_KNOBS.find(k => k[0] === 'hour')[5], DOCK_HOUR = 21;
/** Film and Lens open after dusk, on the same terrace lamp. */
const LENS_HOUR = 19.2;
const OPENING = { ...FIRST, hour: LENS_HOUR, sel: 0, looks: {} };
/** A card that opens on Albedo, and on the dockyard when Albedo does not load. @param {string} by The scene knob. */
const onAlbedo = by => ({ scene: 'Albedo', stage: v => (v[by] === ON_ALBEDO ? 'Albedo' : ''), fallback: { [by]: ON_DOCK, hour: DOCK_HOUR }, fallbackName: 'Dockyard' });
const ALBEDO_VIEWS = ['Wide', 'Medium', 'Close'];
const ALBEDO_TIP = 'White terrace over a bay and a white city, under a physical sky with clouds.';
/** True when the open scene does not use this knob. */
const offStage = (k, at) => (at === ON_ALBEDO ? ['kind', 'dock', 'turns'] : at === ON_CHART ? ['kind', 'dock', 'view', 'plane', 'hour'] : ['view', 'plane']).includes(k);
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
const CLOUD_SCENES = [['Standard', 'The deck over the street-corner stage.'], ['Own', 'The first sky of this card.']];
const CLOUD_LABELS = { hour: 'Time of day', expo: 'Light level', wind: 'Time lapse' };
const CLOUD_TIPS = {
  scene: 'The test scene.', cHour: 'The sun and the sky follow the hour.', yaw: 'Turns the camera left and right.',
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
const weatherRead = v => {
  const w = weather(v.storm, { fog: v.fog });
  return [['wind', w.wind.toFixed(1), ' m/s', 'Mean wind'], ['visibility', w.vis >= 1e5 ? '100' : w.vis >= 1000 ? (w.vis / 1000).toFixed(1) : w.vis.toFixed(0), w.vis >= 1000 ? ' km' : ' m', 'How far the eye sees'], ['cloud', (w.clouds * 100).toFixed(0), ' %', 'Share of the sky under cloud'], ['rain', (w.air * 100).toFixed(0), ' %', 'Rain or snow in the air, against a full storm'], ['sun', (w.sunK * 100).toFixed(0), ' %', 'Direct sun that reaches the ground']];
};
const waterRead = v => (v.call !== 'sea' ? [['swell', swellRange(v.swell).toFixed(2), ' m', 'Height of the long waves, crest to trough']] : v.engine ? [] : [
  ['waves', seaHeight(v.weather, v.waves).toFixed(1), ' m', 'Significant wave height'], ['sea state', '', seaName(seaHeight(v.weather, v.waves)).toLowerCase(), 'By WMO code table 3700'],
  ['wind', offshoreWind(v.weather).toFixed(0), ' m/s', 'Mean wind for this weather'],
]);


// The scene pick of the cards that bench.js or postbench.js draws: Albedo, the first test scene, the dockyard.
// hour is where Albedo opens; own names the test scene, and first opens the card on it.
// The dockyard's last light.
const DOCK_DUSK = 18.2;
/** Smoke opens at civil dusk: the plume stands out from the sky. */
const SMOKE_HOUR = 18.4;
// alone marks a card whose file also draws the other scenes.
const withScene = (card, { load, hour, own, tip, first = false, alone = false }) => {
  const mine = card.knobs.some(k => k[0] === 'hour'), shot = [['view', 'View', 0, 2, 1, 0], ['plane', 'Airplane', 0, 2, 1, 0]];
  return {
    ...card, ...onAlbedo('scene'), load, ...(!alone && { loadFor: v => v.scene === ON_ALBEDO }),
    fallback: { scene: ON_DOCK, hour: DOCK_DUSK }, needs: 'WebGL2',
    ...(first && { scene: own }),
    lab: ['scene', ...(mine ? [] : ['hour']), 'view', 'plane', ...(card.lab ?? [])],
    names: { ...card.names, scene: ['Albedo', own, 'Dockyard'], view: ALBEDO_VIEWS, plane: PLANES },
    chips: v => [['Scene', 'What the effect draws on.', [pick(v, 'scene', ON_ALBEDO, 'Albedo', ALBEDO_TIP, { hour }), pick(v, 'scene', ON_CHART, own, tip), pick(v, 'scene', ON_DOCK, 'Dockyard', 'The harbour, with lamps.', { hour: DOCK_DUSK })]], ...(card.chips?.(v) ?? [])],
    ...(!card.sheet && { groups: [['Scene', 'hour'], ...(card.groups ?? (mine ? [] : [[card.name, card.knobs[0][0]]]))] }),
    tips: { ...card.tips, hour: 'Time of day.', view: 'Camera position. Drag the picture to look, wheel to zoom.', plane: 'An airplane over the bay.' },
    fmt: { ...card.fmt, hour: clockOf },
    hide: (k, v) => k === 'scene' || (k === 'hour' && !mine && v.scene === ON_CHART) || ((k === 'view' || k === 'plane') && v.scene !== ON_ALBEDO) || !!card.hide?.(k, v),
    knobs: [['scene', 'Scene', 0, 2, 1, first ? ON_CHART : ON_ALBEDO], ...(mine ? [] : [['hour', 'Time of day', 0, 24, 0.01, hour]]), ...shot, ...card.knobs],
  };
};

// Scene GI's two models share the Light rows; each has its own part after them.
const PROBE_ONLY = new Set(PROBEGI_FX.sections[1][1]), RAY_ONLY = new Set(RAYGI_FX.sections[1][1]);
const SCENEGI = {
  ...PROBEGI_FX, defaults: { ...RAYGI_FX.defaults, ...PROBEGI_FX.defaults },
  rows: [...PROBEGI_FX.rows, ...RAYGI_FX.rows.filter(r => RAY_ONLY.has(r[0]))],
  sections: [...PROBEGI_FX.sections, RAYGI_FX.sections[1]],
};
const rayRead = (v, { samples, ms }) => (samples == null ? [] : [
  ['samples', `${samples}`, ` / ${v.samples}`, 'Light paths per pixel so far. At the limit the picture holds still and costs nothing'],
  ...(ms ? [['GPU', ms.toFixed(1), ' ms', 'GPU time of the light passes in one frame']] : []),
]);

// The screen-space card's rows by the model that reads them.
const SCREEN_LAB = [['show', 'Output', 0, 3, 1, 0], ['view', 'View', 0, 1, 1, 0], ['sun', 'Sun', 0, 3, 0.01, 1], ['lamp', 'Lamp', 0, 3, 0.01, 1], ['floorMetal', 'Floor metalness', 0, 1, 0.01, 0.6], ['floorRough', 'Floor roughness', 0, 1, 0.01, 0.08]];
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

// The Pane drops card's roots hide with the Simulated pane; its three knobs hide with Analytic.
const GLASS_ROOTS = new Set(GLASS_FX.rows.map(r => r[0]));

/** The picker's families, in order. */
export const FAMILIES = [
  ['film', 'Film and camera'], ['light', 'Light and lens'], ['post', 'Post'], ['sky', 'Sky and weather'],
  ['water', 'Water'], ['fire', 'Fire and smoke'], ['glass', 'Glass'], ['matter', 'Matter'],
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
const SPIKE_TIPS = ['The aperture\u2019s blades. An odd count gives two spikes a blade.', 'Filter with two sets of grooves: 4 points.', 'Filter with three sets of grooves: 6 points.', 'Filter with four sets of grooves: 8 points.', 'The vanes of a reflecting telescope: 4 points.', 'Segmented hexagonal mirror: 6 long points and 2 short.', 'Two layers of sheer cloth: a cross for each, in spectral orders, as in Moire veils.'];
const BODY_TIPS = ['Display image, no recording medium.', 'Photochemical film: tone curve, granularity, halation.', 'Digital sensor: shot noise, read noise, ISO, readout.'];
const FILM_CHIPS = (v, hour = ALBEDO_HOUR) => [
  ['Scene', 'What the camera films.', [pick(v, 'subject', ON_ALBEDO, 'Albedo', ALBEDO_TIP, { call: 'sweep', sel: 0, hour }), pick(v, 'subject', ON_CHART, 'Test chart', 'Grid, 24 colour patches, grey scale, Siemens stars, point lights and a rotor, at known sRGB values.', { call: 'still' }), pick(v, 'subject', ON_DOCK, 'Dockyard', 'A lit night scene with moving highlights.', { call: 'sweep', sel: 0, hour: DOCK_HOUR })]],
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
const CURVE_TIPS = [
  'No curve: light over 1 clips.', 'Linear to the shoulder, then an exponential roll-off. ouKnee() in shared/output.js.', 'Extended Reinhard, per channel. Reinhard and others, 2002.',
  'Filmic curve with toe and shoulder, per channel. John Hable, 2010.', 'Fit of the ACES 1.0 curve, per channel. Krzysztof Narkowicz, 2015. ouAces() in shared/output.js.',
  'Fit of the ACES 1.0 RRT and ODT with their matrices. Stephen Hill. The ACES Filmic of three.js.', 'Academy output transform for SDR Rec.709 at 100 nits. Tone and chroma compress apart; hue holds.',
  'Troy Sobotka. Log curve per channel in an inset gamut: bright colours desaturate toward white.', 'Khronos. Colours under the compression start keep their value; highlights desaturate.',
];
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
  ...onAlbedo('subject'), load: v => (v.subject === ON_ALBEDO ? import('./albedobench.js').then(m => m.filmed) : import('./filmbench.js')), key: 'film', needs: 'WebGL2', dragsKnobs: v => v.subject === ON_CHART || v.call === 'hand', run: ['play', 'step'], autoplay: true, off: true,
  looks: [['WebGPU', { backend: 'webgpu' }], ['WebGL2', { backend: 'webgl2' }]],
  sheet: true, chips: LENS_CHIPS, edit: lightView, start: OPENING,
  gallery: ui => flareGallery({ ...ui, tips: SPIKE_TIPS }),
  share: (id, values) => shareShot(values[id], values[id === 'lens' ? 'film' : 'lens']),
  callLabel: 'Camera', calls: [['sweep', 'Sweep'], ['pan', 'Pan'], ['track', 'Track'], ['orbit', 'Orbit'], ['still', 'Locked'], ['hand', 'Manual']],
  callTips: {
    sweep: 'Pan and track with ease in and out.', pan: 'Pan at constant angular speed: judder test.', track: 'Lateral tracking at constant speed.',
    orbit: 'Orbit round the subject.', still: 'Locked-off camera; only the wheel moves.', hand: 'Drag the picture to pan and tilt.',
  },
};
const FILMED_NAMES = { view: ALBEDO_VIEWS, dock: ['Quay', 'Water', 'Wide'], plane: PLANES, ...Object.fromEntries(CHART_LIT.map(k => [k, ['Off', 'On']])) };
const FILMED_UNITS = { speed: [1, '\u00d7', 2], turns: [1, '/s', 1], lamp: [1, '\u00d7', 2] };
const FILMED_LAB = [
  ['speed', 'Camera speed', 0, 4, 0.05, 0.3], ['turns', 'Wheel speed', 0, 8, 0.1, 0.5], ['lamp', 'Lamp intensity', 0, 3, 0.05, 1],
  ['hour', 'Time of day', 0, 24, 0.01, ALBEDO_HOUR], ['view', 'View', 0, 2, 1, 0], ['dock', 'View', 0, 2, 1, 0], ['plane', 'Airplane', 0, 2, 1, 1], ['subject', 'Scene', 0, 2, 1, ON_ALBEDO],
];
/** The chart's lights. @param {number} rest Light 1 is on; the others start at this. */
const chartLab = rest => [
  ...['Light 1', 'Light 2', 'Light 3', 'Rotor lamp'].map((n, i) => [CHART_LIT[i], n, 0, 1, 1, i ? rest : 1]),
  ...LIGHT_AT.flatMap(([x, y], i) => [[`x${i + 1}`, `Light ${i + 1} X`, -CHART.x, CHART.x, 0.01, x], [`y${i + 1}`, `Light ${i + 1} Y`, -CHART.y, CHART.y, 0.01, y]]),
];
const FILMED_TIPS = {
  call: 'Test camera move.', speed: 'Camera speed, 1 is 20 to 24\u00b0 per second.', turns: 'Wheel rotation in turns per second. 8 spokes: it aliases at the frame rate \u00f7 8.',
  lamp: 'Intensity of the scene\u2019s lamps: the highlights for flare, halation and persistence.',
  hour: 'Time of day.', view: 'Camera position. Drag the picture to look, wheel to zoom.', dock: 'Camera position.', plane: 'It flies while Play runs.', subject: 'What the camera films.',
};

// Water's test scenes: the lake has an hour alone.
const WATER_LAB = [forCall(['hour', 'Time of day', 0, 24, 0.01, 8.5], 'lake'), ...[
  ['hour', 'Time of day', 5, 21, 0.1, 14], ['speed', 'Speed', 0.2, 3, 0.05, 1], ['yaw', 'Yaw', -180, 180, 1, 0], ['pitch', 'Pitch', 2, 80, 1, 6], ['dist', 'Distance', 30, 900, 5, 45],
  ['fov', 'Field of view', 20, 90, 1, 42], ['height', 'Look at height', -5, 60, 1, 8], ['top', 'Top down', 0, 1, 1, 0], ['expo', 'Exposure', 0.3, 3, 0.05, 1],
  ['legs', 'Rig legs', 0, 1, 1, 0], ['legR', 'Leg radius', 1, 8, 0.1, 3.6],
].map(k => forCall(k, 'sea'))];
const WATER_MODELS = {
  lake: { ...WATER_FX.defaults, sets: 0.35, hour: 8.5 },
  sea: { ...SEA_FX.defaults, ...Object.fromEntries(WATER_LAB.filter(k => k[7] === 'sea').map(k => [k[0], k[5]])) },
};

// Fog's scenes: each one's numbers, and the backend it needs.
const FOG_LAB = [['wind', 'Wind speed', 0, 120, 0.5, 12], ['angle', 'Flow direction', 0, 360, 1, 166], ['gustAmp', 'Gust strength', 0, 2, 0.01, 1], ['light', 'Ambient light', 0, 4, 0.01, 1], ['lamp', 'Lamp', 0, 3, 0.01, 0.6], ['height', 'Camera height', 2, 200, 1, 10], ['expo', 'Exposure', 0.2, 12, 0.01, 3]];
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

export const BENCH = {
  // Glow draws the lamp test card through its toys’ post chain.
  // The post knobs are the toys' Dev rows: shared/devrows.js holds both.
  // Glow's toy calls replace the pips: the picker sets the roots each toy passes.
  glow: withScene({ name: 'Glow', file: 'glow.js',
    family: 'light', sheet: true, chain: CHAIN, off: { strength: 0 }, wires: 'glow', calls: [['roots', 'Module'], ...Object.entries(DEV_WIRES.glow).map(([k, c]) => [k, c.name]).sort((a, b) => a[1].localeCompare(b[1]))],
    figs: GLOW_FIGS, units: { falloff: [100, ' %', 0], knee: [100, ' %', 0] }, ...fromFront(GLOW_FX, []) }, { load: () => import('./albedobench.js').then(m => m.benched('glow')), hour: LENS_HOUR, own: 'Test card', tip: 'Lamps, a neon line, colour patches and a grey ramp.' }),
  // Exposure and tone mapping, the last step before the screen: shaderbench/gradebench.js draws it on either backend.
  grade: { name: 'Grade', file: 'grade-fx.js', ...onAlbedo('scene'),
    family: 'post', sheet: true, load: v => (v.scene === ON_ALBEDO ? import('./albedobench.js').then(m => m.graded) : import('./gradebench.js')), needs: 'WebGL2', off: true,
    looks: [['WebGPU', { backend: 'webgpu' }], ['WebGL2', { backend: 'webgl2' }], ...CURVE_NAMES.map((n, i) => [n, { curve: i }])],
    start: { curve: 7 },
    chips: v => [['Scene', 'What the grade draws on.', [pick(v, 'scene', ON_ALBEDO, 'Albedo', ALBEDO_TIP, { hour: ALBEDO_HOUR }), pick(v, 'scene', ON_CHART, 'Grading chart', '24 colour patches, 10 skin tones, hues from 6 stops under white to 6 over, and grey and colour ramps of 16 stops.'), pick(v, 'scene', ON_DOCK, 'Dockyard', 'The harbour at night, lit.', { hour: DOCK_HOUR })]],
      ['Overlay', 'Shows levels in place of the picture.', [pick(v, 'check', 0, 'Off', 'The picture.'), pick(v, 'check', 1, 'False colour', 'A colour for each band of luma, after ARRI\u2019s chart. Green is 18 % grey, pink one stop over it.'), pick(v, 'check', 2, 'Clipping', 'Pixels with a channel at 0 or 255 on an 8-bit screen.')]]],
    hide: (k, v) => ['scene', 'check', 'scope'].includes(k) || k === 'part' && v.scene !== ON_CHART || offStage(k, v.scene) || gradeIdle(k, v),
    pinned: { k: 'scope', label: 'Scope', tip: 'Measures the graded picture.', figs: SCOPES },
    figs: GRADE_FIGS, rehide: ['offsetC', 'liftC', 'gammaC', 'gainC', 'contrast', ...CURVES, 'hueSat', 'shC', 'hiC'],
    nameTips: { curve: CURVE_TIPS },
    units: { white: [1, '\u00d7', 1], habWhite: [1, '\u00d7', 1], agxWhite: [1, ' EV', 1], dither: [1, ' LSB', 2], sat: [100, ' %', 0],
      ...Object.fromEntries(WHEELS.flatMap(k => [[`${k}C`, [100, ' %', 0]], [`${k}H`, [1, '\u00b0', 0]]])),
      ...Object.fromEntries([...CURVES, 'hueSat', 'shC', 'hiC'].map(k => [k, [100, ' %', 0]])), shH: [1, '\u00b0', 0], hiH: [1, '\u00b0', 0] },
    fmt: { ...Object.fromEntries(CURVES.flatMap(k => CURVE_POINTS.map(i => [`${k}${i}`, x => `${signed(x, 2)} EV`]))), ...Object.fromEntries(HUE_POINTS.map(i => [`hueSat${i}`, x => `${signed(x * 100, 0)} %`])), split: x => `${signed(x, 2)} EV`,
      temp: x => `${signed(x, 0)} mired`, tint: x => signed(x, 1), pivot: x => `${signed(x, 2)} EV`, vib: x => `${signed(x * 100, 0)} %`, lift: x => signed(x, 3), offset: x => signed(x, 3), agxBlack: x => `\u2212${(+x).toFixed(1)} EV`, ev: x => `${signed(x, 2)} EV`, mid: x => (x ? `${(x * 100).toFixed(1)} %` : 'Curve') },
    ...fromFront(GRADE_FX, [['scene', 'Scene', 0, 2, 1, ON_ALBEDO], ['scope', 'Scope', 0, SCOPE_NAMES.length - 1, 1, 1], ['part', 'Framing', 0, 3, 1, 0], ['hour', 'Time of day', 0, 24, 0.01, ALBEDO_HOUR], ['view', 'View', 0, 2, 1, 0], ['dock', 'View', 0, 2, 1, 0], ['plane', 'Airplane', 0, 1, 1, 1]],
      { scene: 'What the grade draws on.', scope: 'Measures the graded picture.', part: 'Part of the chart that fills the frame.', hour: 'Time of day.', view: 'Camera position. Drag the picture to look, wheel to zoom.', dock: 'Camera position.', plane: 'A distant airplane over the city.' }),
    names: { ...GRADE_FX.names, scope: SCOPE_NAMES, part: ['Full', 'Patches', 'Hue sweep', 'Exposure ramps'], view: ALBEDO_VIEWS, dock: ['Quay', 'Water', 'Wide'], plane: PLANES } },
  // The lens in front of the film: faults, flare, spikes, diffusion and dirt. shared/flare.js holds the formula flares.
  lens: { ...FILMED, name: 'Lens', file: 'lens-fx.js',
    family: 'light', read: lensRead,
    ownKeys: OWN,
    chips: v => [...LENS_CHIPS(v), ...(v.flare ? [MODEL(v)] : [])],
    hide: (k, v) => k === 'flare' || offScene(k, v) || v.sel > 0 && k.startsWith('coat') || lensIdle(k, v), figs: LENS_FIGS,
    rehide: ['veil', 'streak', 'ring', 'ghost', 'star', 'smudge', 'coatNm', 'stop', 'twistK'],
    nameTips: { lens: LENS_TIPS, spikes: SPIKE_TIPS },
    units: { lensK: [1, '\u00d7', 2], size: [1, '\u00d7', 2], streakLen: [1, '\u00d7', 2], streakW: [1, '\u00d7', 2], streakTint: [100, '%', 0],
      ghostSize: [1, '\u00d7', 2], ghostGap: [1, '\u00d7', 2], ghostCa: [100, '%', 0], ghostBack: [100, '%', 0], coatVar: [1, ' nm', 0], coatSat: [100, '%', 0],
      spikeLen: [1, '\u00d7', 2], spikeTurn: [1, '\u00b0', 0], spikeCa: [100, '%', 0], spikeTwist: [1, '\u00b0', 1], spikeW: [1, '\u00d7', 2], spikeGap: [1, '\u00d7', 2], twistLen: [1, '\u00d7', 2], twistGap: [1, '\u00d7', 2], twistCa: [100, '%', 0], dirtScale: [1, '\u00d7', 2], dirtArea: [1, '\u00d7', 2], ...FILMED_UNITS },
    fmt: { stop: x => (x ? `\u2212${x}` : 'Open'), blades: x => (x < 3 ? 'Lens' : `${x}`), coatNm: x => (x ? `${x} nm` : 'Lens'), warmth: x => `${x > 0 ? '+' : ''}${(+x).toFixed(2)}` },
    ...fromFront(LENS_FX, [
      ...FILMED_LAB.slice(0, 3), ['kind', 'Light source', 0, 3, 1, 0], ...FILMED_LAB.slice(3), ...chartLab(0),
    ], { ...FILMED_TIPS, kind: 'Shape of the lamp on the wheel. Pair is two navigation lamps, red and green.' }),
    names: { ...LENS_FX.names, ...FILMED_NAMES, kind: ['Point', 'Disc', 'Strip', 'Pair'] } },
  // The test card with broken pixels, through a lab blur; the call switches the guard.
  guard: withScene({ name: 'Flash guard', file: 'flashguard.js',
    family: 'light', sheet: true, off: { call: 'off' }, callLabel: 'Guard', calls: [['on', 'On'], ['off', 'Off']], callTips: { on: 'fgSafe() on each texel the blur reads.', off: 'The blur reads the broken pixels as they are.' },
    ...fromFront(FLASHGUARD_FX, [
      ['nan', 'NaN pixels', 0, 6, 1, 2], ['inf', 'Inf pixels', 0, 6, 1, 2], ['spread', 'Mip levels', 1, 6, 1, 5], ['strength', 'Blur strength', 0, 1, 0.01, 0.35],
    ], { nan: 'Pixels that hold no number.', inf: 'Pixels past the top of a half float.', spread: 'Blur steps: how far one broken pixel spreads.', strength: 'How much of the blur is added.' }), dev: undefined,
  }, { load: () => import('./albedobench.js').then(m => m.benched('guard')), hour: LENS_HOUR, own: 'Test card', tip: 'Lamps with broken pixels.', first: true }),
  // The sky is shared/atmosphere.js (Rayleigh, Mie and ozone single scatter on air.js), baked small on each hour change;
  // Classic is the card's first gradient sky. Clouds are the Clouds card's deck march, over the sky.
  daytime: { name: 'Daytime', file: 'daytime.js',
    family: 'sky', sheet: true, ...onAlbedo('scene'), load: () => import('./albedobench.js').then(m => m.timed), loadFor: v => v.scene === ON_ALBEDO, needs: 'WebGL2', start: { hour: ALBEDO_HOUR },
    rehide: ['sky', 'clouds'], figs: DAYTIME_FIGS, fmt: { hour: clockOf }, units: { tau: [1, ' s', 2] },
    chips: v => [['Scene', 'What the light falls on.', [pick(v, 'scene', ON_ALBEDO, 'Albedo', ALBEDO_TIP), pick(v, 'scene', ON_CHART, 'Field', 'A sky, a field and six street lamps.'), pick(v, 'scene', ON_DOCK, 'Dockyard', 'The harbour, with lamps.')]]],
    hide: (k, v) => k === 'scene' || (['view', 'plane'].includes(k) && v.scene !== ON_ALBEDO) || (k === 'cell' && v.scene !== ON_CHART) || (v.scene !== ON_CHART && ['sky', 'haze', 'clouds', 'cover'].includes(k)) || (v.sky === 1 && (k === 'haze' || k === 'clouds' || k === 'cover')) || (k === 'cover' && !v.clouds),
    ...fromFront(DAYTIME_FX, [
      ['scene', 'Scene', 0, 2, 1, ON_ALBEDO], ['view', 'View', 0, 2, 1, 0], ['plane', 'Airplane', 0, 2, 1, 0], ['sky', 'Sky', 0, 1, 1, 0], ['haze', 'Haze', 0, 2, 0.05, 1], ['clouds', 'Clouds', 0, 1, 1, 0], ['cover', 'Cloud cover', 0, 1, 0.01, 0.5],
    ], { view: 'Camera position. Drag the picture to look, wheel to zoom.', plane: 'An airplane over the bay.', sky: 'Scattering lights the air by physics: Rayleigh, Mie and ozone (atmosphere.js). Classic is the first gradient sky.', haze: 'How far the horizon haze reaches over the ground. Scattering only.', clouds: 'A cloud deck over the sky, the Clouds card\'s march. Scattering only.', cover: 'How much of the sky the deck covers.' }),
    names: { sky: ['Scattering', 'Classic'], clouds: ['Off', 'On'], view: ALBEDO_VIEWS, plane: PLANES, scene: ['Albedo', 'Field', 'Dockyard'] } },
  // Two models. Cloud deck: the volume of clouddeck-tsl.ts, in the Albedo scene.
  // Cloud light: clouds.js, its phase and shafts on a small deck in km; the lobes run a lab copy of clPhase().
  clouds: { name: 'Clouds', file: 'clouds.js',
    family: 'sky', scene: 'Albedo', sheet: true, fx: CLOUDS_FX, dev: ['clouddeck', 'clouds'], figs: CLOUD_FIGS, read: cloudRead, rehide: ['cover', 'high', 'gain'], load: () => import('./cloudsbench.js'), loadFor: ['deck'], needs: 'WebGL2', run: ['play'],
    callLabel: 'Model', calls: [['deck', 'Cloud deck'], ['light', 'Cloud light']],
    callTips: { deck: 'Clouds as a volume: a low deck and a thin high sheet, lit by the sky.', light: 'Forward scatter and light shafts for a toy\u2019s own clouds.' },
    start: ALBEDO_DECK, loads: SUN_PATHS, presets: { deck: CLOUDDECK_FX.defaults, light: { cover: 0.45, base: 1.5, top: 2.7 } },
    chips: v => [...(v.call === 'light' ? [['Scene', 'The test scene.', CLOUD_SCENES.map(([n, tip], i) => [n, v.scene === i, { scene: i }, tip])]] : []), ...(v.call === 'deck' ? [['Look', 'Sets the light, the air and the sky together.', Object.entries(ALBEDO_LOOKS).map(([n, patch]) => {
      const all = { ...ALBEDO_REST, ...patch };
      return [n[0].toUpperCase() + n.slice(1), Object.entries(all).every(([k, x]) => v[k] === x), all, ALBEDO_LOOK_TIPS[n]];
    })]] : []), ['Sky cover', 'Sets Cloud cover, by the eighths of the sky that a weather report names.', SKY_COVER.map(([n, cover, tip]) => [n, v.cover === cover, { cover }, tip]), 'cover']],
    off: { cover: 0, high: 0 }, lab: ['scene', 'cHour', 'yaw', 'gF', 'gB', 'lobe', 'view', 'move', ...ALBEDO_KNOBS.map(k => k[0])],
    names: { scene: CLOUD_SCENES.map(s => s[0]), view: ['Wide', 'Medium', 'Close'], move: ['Still', 'Sweep', 'Pan', 'Track', 'Orbit'], summer: ['Off', 'On'], plane: PLANES },
    nameTips: { view: VIEW_TIPS, move: ['The camera holds.', 'A slow turn across the bay.', 'A turn on the spot.', 'A move along the railing.', 'A circle round the terrace.'], summer: SUMMER_TIPS, plane: ['No airplane.', 'It crosses the sky over the city.', 'It lands over the bay and passes above the terrace.'] },
    hide: (k, v) => k === 'scene' || (k === 'rail' && !!v.view) || (v.call === 'light' && ['play', 'backend'].includes(k)) || cloudIdle(k, v),
    fmt: { hour: clockOf, cHour: clockOf }, units: { cover: [100, ' %', 1], high: [100, ' %', 0], base: [1, ' km', 2], top: [1, ' km', 2], sheet: [1, ' km', 1], dens: [1, ' /km', 1], ext: [1, ' /km', 1], reach: [1, ' km', 2], lobe: [100, ' %', 0], yaw: [180 / Math.PI, '\u00b0', 0], rail: [1, ' m', 1], haze: [1, ' km', 1], bearing: [1, '\u00b0', 0], wind: [1, '\u00d7', 0], expo: [1, '\u00d7', 2], shafts: [100, ' %', 0] }, dragsKnobs: v => v.call === 'deck',
    tips: { ...Object.fromEntries([...CLOUDS_FX.rows, ...ALBEDO_KNOBS].map(r => [r[0], r[6]])), ...CLOUD_TIPS },
    // A key that both models have keeps the deck's row last: its default opens the card.
    knobs: [
      ...[['scene', 'Scene', 0, 1, 1, 0], ['cHour', 'Time of day', 4, 21, 0.01, 6.7], ['yaw', 'Camera yaw', -1.5, 1.5, 0.01, 0],
        row('clouddeck', 'cover'), row('clouds', 'base'), row('clouds', 'top'), row('clouds', 'gain'), row('clouds', 'reach'), row('clouds', 'ext'),
        ['gF', 'Forward phase g', 0, 0.95, 0.01, 0.72], ['gB', 'Back phase g', -0.9, 0, 0.01, -0.2], ['lobe', 'Backscatter share', 0, 1, 0.01, 0.35]].map(k => forCall(k, 'light')),
      ...[...bare('clouddeck'), ['view', 'View', 0, 2, 1, 0], ['move', 'Camera move', 0, 4, 1, 0], ...ALBEDO_KNOBS.map(([k, label, ...r]) => [k, CLOUD_LABELS[k] ?? label.replace(/, k?m$/, ''), ...r])].map(k => forCall(k, 'deck')),
    ] },
  // A test plume lit with smLight() and smPhase(); the look knobs are SmLook's.
  smoke: withScene({ name: 'Smoke', file: 'smoke.js',
    family: 'fire', sheet: true, off: { dens: 0 }, figs: SMOKE_FIGS,
    ...fromFront(SMOKE_FX, [
      ['lightAz', 'Light azimuth', -3.14, 3.14, 0.01, 2.6], ['lightEl', 'Light elevation', -0.2, 1.4, 0.01, 0.35], ['dens', 'Density', 0, 3, 0.01, 1],
    ], { lightAz: 'Turns the light round the plume.', lightEl: 'How high the light stands.', dens: 'How thick the plume is.' }) }, { load: () => import('./albedobench.js').then(m => m.benched('smoke')), hour: SMOKE_HOUR, own: 'Gradient', tip: 'the plume on a dark gradient.' }),
  // One slice through the baked cube, live from VOL_NOISE; the call picks the channel.
  noise: { name: 'Volume noise', file: 'volnoise.js',
    family: 'matter', scene: 'noise slice', sheet: true, figs: NOISE_FIGS, callLabel: 'Channel', calls: [['all', 'R, G, B'], ['r', 'R'], ['g', 'G'], ['b', 'B']],
    callTips: { all: 'The three channels side by side.', r: 'Perlin-Worley billows.', g: 'Fine Worley, for erosion.', b: 'Worley.' },
    // Size 0 draws the noise with no texture between.
    looks: [['Not baked', { size: 0 }]],
    units: { size: [1, '\u00b3', 0] },
    ...fromFront(VOLNOISE_FX, [['slice', 'Slice', 0, 1, 0.01, 0.5], ['tiles', 'Tiles', 1, 4, 1, 2]], { slice: 'The depth of the cut through the cube.', tiles: 'How many times the cube repeats across the frame.' }) },
  // Bloom, film grade and depth of field on a three.js 0.170 canvas: shaderbench/postbench.js draws it.
  // The defaults are Observatory's chain; a lens blur of 0 turns the depth of field off.
  post3: withScene({ name: 'Bloom, grade and depth of field', file: 'three-post.js',
    family: 'post', sheet: true, off: { strength: 0, dirt: 0, vig: 0, grain: 0, aperture: 0 }, units: { focus: [1, ' m', 1], exposure: [1, '\u00d7', 2] },
    ...fromFront(THREEPOST_FX, []) }, { load: v => (v.scene === ON_ALBEDO ? import('./albedobench.js').then(m => m.posted) : import('./postbench.js')), hour: LENS_HOUR, own: 'Night yard', tip: 'Rows of lamps on wet ground.', alone: true }),
  // One effect, two backends: shaderbench/filmbench.js films one scene with either.
  // The panel shows only the knobs that the medium uses.
  film: { ...FILMED, name: 'Film', file: 'film.js',
    family: 'film', read: filmRead,
    hide: (k, v) => offScene(k, v) || filmIdle(k, v), figs: FILM_FIGS, modes: FILM_MODES,
    nameTips: { body: BODY_TIPS, stock: STOCKS.map(x => x.hint), gauge: GAUGES.map(x => x.hint), sensor: SENSORS.map(x => x.hint) },
    nameGroups: { stock: [['Motion picture', 0], ['Still photography', PHOTO_FROM]] },
    marks: { fps: RATES.map(([x, tip]) => [`${x} fps: ${tip}`, x]), shutter: ANGLES.map(([x, tip]) => [`${x}\u00b0: ${tip}`, x / 360]) },
    units: { fps: [1, ' fps', 0], shutter: [360, '\u00b0', 0], blend: [100, '%', 0], bulb: [1, ' s', 1], grainSize: [1, '\u00d7', 2], weave: [1, ' px', 1], flicker: [100, '%', 0],
      noise: [1, '\u00d7', 2], chroma: [100, '%', 0], smear: [100, '%', 0], rollShutter: [1, ' ms', 1], ...FILMED_UNITS },
    fmt: { iso: x => `${isoOf(x)}`, push: x => (x > 0 ? `+${x}` : `${x}`), ev: x => `${x > 0 ? '+' : ''}${(+x).toFixed(1)}`, temp: x => `${x > 0 ? '+' : ''}${(+x).toFixed(2)}` },
    ...fromFront(FILM_FX, [...FILMED_LAB, ...chartLab(1)], FILMED_TIPS),
    names: { ...FILM_FX.names, ...FILMED_NAMES } },
  // Spacecraft cameras on a WebGPU canvas: shaderbench/probebench.js draws them, not this bench.
  // Camera picks a look and loads its preset; Filter picks a band and loads its rows.
  // The rows are DEV_ROWS' probe groups; band rows are keyed band.<row>, apart from the camera's.
  // The filter pick is v.filter: the camera has a row named band.
  probe: { name: 'Spacecraft camera', file: 'probecam.js',
    family: 'film', scene: 'planet and moon', sheet: true, load: () => import('./probebench.js'), needs: 'WebGPU', run: ['play'], off: true, read: probeRead, callLabel: 'Camera',
    calls: [['off', 'Off'], ...PROBE_LOOKS.map(l => [l.id, l.name])],
    presets: Object.fromEntries(PROBE_LOOKS.map(l => [l.id, probeFlat(l)])),
    picks: [{ key: 'filter', label: 'Filter', tip: 'The light band that the camera sees.', list: [['off', 'Off'], ...PROBE_BANDS.map(b => [b.id, b.name])], loads: Object.fromEntries(PROBE_BANDS.map(b => [b.id, Object.fromEntries(Object.entries(bandFlat(b)).map(([k, v]) => [bandKey(k), v]))])) }],
    // The camera's rows show with a camera; the filter's rows with a filter.
    hide: (k, v) => (k.startsWith('band.') ? v.filter === 'off' : v.call === 'off'),
    figs: PROBE_FIGS,
    units: { fps: [1, ' fps', 0], expo: [1, ' s', 2], fade: [1, ' s', 2], ...Object.fromEntries(['lost', 'errors', 'hits'].map(k => [k, [1, ' %', 2]])), hot: [1, ' %', 3], ...Object.fromEntries(['regRx', 'regRy', 'regBx', 'regBy', 'blur', 'grainSize', 'jitter', 'slip', 'wobble'].map(k => [k, [1, ' px', 2]])), ...Object.fromEntries(['streakLen', 'stripeW', 'hitLen'].map(k => [k, [1, ' px', 0]])) },
    ...fromFront(PROBECAM_FX, [], { call: 'The probe whose camera takes the picture. Each brings its own settings.' }),
    dev: ['probe', 'probeTone', 'probeFilm', 'probeFaults'] },
  // Intro text that takes the picture's light, blur and grain: albedobench.js draws one title and one year on Albedo.
  burnin: { name: 'Burnt-in titles', file: 'burnin-tsl.js', also: ['burnin.js'],
    family: 'film', scene: 'Albedo', sheet: true, load: () => import('./albedobench.js').then(m => m.titled), run: ['play'], off: true, read: backendRead,
    fmt: { hour: clockOf }, units: { fps: [1, ' fps', 0], tint: [100, ' %', 0], reach: [100, ' %', 0], pool: [100, ' %', 0], through: [100, ' %', 0] },
    ...fromFront(BURNIN_FX, [['hour', 'Time of day', 0, 24, 0.01, ALBEDO_HOUR], ['view', 'View', 0, 2, 1, 0], ['plane', 'Airplane', 0, 2, 1, 0]], { hour: 'The time of day.', view: 'Camera position. Drag the picture to look, wheel to zoom.' }),
    names: { view: ALBEDO_VIEWS, plane: PLANES } },
  // Bounced light from a grid of probes, on its own WebGL2 canvas.
  // Two models of one effect in one room: a probe grid, and light paths on WebGPU.
  probegi: { name: 'Scene GI', file: 'probegi.js', also: ['raygi.js'],
    family: 'light', scene: 'Plaster room', sheet: true, load: v => (v.model === 'rays' ? import('./raygibench.js') : import('./probegibench.js')), key: v => `probegi-${v.model}`, dragsKnobs: true, off: { gain: 0 }, figs: PROBEGI_FIGS,
    picks: [{ key: 'model', label: 'Model', tip: 'How the bounced light is found.', list: [['probes', 'Probes'], ['rays', 'Ray traced']], loads: {},
      tips: { probes: 'A grid of light probes, on WebGL2. Soft, and free while the light holds still.', rays: 'Light paths for each pixel, on WebGPU. Sharp near walls and edges. It gathers light for a few seconds, then holds still.' } }],
    looks: [['Probes', { model: 'probes' }], ['Ray traced', { model: 'rays' }]],
    hide: (k, v) => (v.model === 'rays' ? PROBE_ONLY : RAY_ONLY).has(k), read: (v, { live }) => (v.model === 'rays' ? rayRead(v, live) : []),
    callLabel: 'Output', calls: [['lit', 'Lit'], ['gi', 'GI only'], ['probes', 'Cache']],
    callTips: { lit: 'Direct and bounced light on the room.', gi: 'The bounced light alone, on white.', probes: 'The stored light. Probes: each probe as a ball. Ray traced: the light picture, pixel by pixel.' },
    units: { bias: [1, ' m', 2], vis: [100, ' %', 0], soft: [100, ' %', 0], res: [100, ' %', 0], yaw: [1, '\u00b0', 0], sunAz: [1, '\u00b0', 0], sunEl: [1, '\u00b0', 0] },
    ...fromFront(SCENEGI, [['yaw', 'Yaw', -40, 40, 1, 0], ['sunAz', 'Sun azimuth', 0, 360, 1, 80], ['sunEl', 'Sun elevation', 20, 90, 1, 50], ['sunK', 'Sun', 0, 24, 0.1, 7], ['lampK', 'Lamp', 0, 6, 0.01, 0]], {
      yaw: 'Turns the camera. Dragging the picture turns it too.', sunAz: 'The compass direction of the sun over the skylight.', sunEl: 'The height of the sun.',
      sunK: 'The strength of the sun.', lampK: 'A small lamp behind the partition.',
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
    units: { radius: [1, ' m', 1], gRadius: [1, ' m', 2], thick: [1, ' m', 2], gThick: [1, ' m', 2], rThick: [1, ' m', 3], reach: [1, ' m', 1], dnRadius: [1, ' px', 1], rDnRadius: [1, ' px', 1], gRes: [100, ' %', 0], res: [100, ' %', 0], edge: [100, ' %', 0] },
    ...fromFront(SCREENLIGHT_FX, SCREEN_LAB,
      { show: 'The lit frame, or one term alone.', view: 'Camera position. The wheel zooms; drag a ball or a box to move it.', sun: 'Sun through the window. Its patch on the floor bounces colour round the room.', lamp: 'The ceiling lamp.', floorMetal: 'Mirror reflects by metalness. Stochastic reflects stone too.', floorRough: 'Rougher floors blur the reflection.' }),
    // hide() reads the models, so no row waits for a call.
    knobs: [...SCREENLIGHT_FX.rows.map(r => r.slice(0, 6)), ...SCREEN_LAB], dev: ['gi', 'ssr'],
    names: { ...SCREENLIGHT_FX.names, show: ['Lit', 'AO', 'GI', 'SSR'], view: ['Room', 'Floor'] } },
  // Disc bokeh from depth, on three 0.186.1: albedobench.js draws it on Albedo, bokehbench.js on the dockyard.
  bokeh: { name: 'Bokeh', file: 'bokeh-tsl.js',
    family: 'light', sheet: true, ...onAlbedo('scene'), load: v => (v.scene === ON_ALBEDO ? import('./albedobench.js').then(m => m.blurred) : import('./bokehbench.js')), off: true, read: backendRead,
    chips: v => [['Scene', 'What the lens looks at.', [pick(v, 'scene', ON_ALBEDO, 'Albedo', ALBEDO_TIP), pick(v, 'scene', ON_DOCK, 'Dockyard', 'The harbour at night, with lamps near and far.')]]],
    hide: (k, v) => k === 'scene' || offStage(k, v.scene) || k === 'lamp' && v.scene === ON_ALBEDO,
    figs: BOKEH_FIGS, fmt: { hour: clockOf, blades: x => (x < 3 ? 'Round' : `${x}`) }, units: { radius: [100, ' %', 2], focus: [1, ' m', 1], range: [1, ' m', 1], res: [100, ' %', 0] },
    ...fromFront(BOKEH_FX, [['scene', 'Scene', 0, 2, 1, ON_ALBEDO], ['show', 'Output', 0, 1, 1, 0], ['hour', 'Time of day', 0, 24, 0.1, 21], ['lamp', 'Lamp intensity', 0, 3, 0.01, 1], ['view', 'View', 0, 2, 1, 0], ['dock', 'View', 0, 2, 1, 0]],
      { hour: 'The time of day. Night lights the lamps, which open into discs.', lamp: 'Every lamp and lit window.', view: 'Camera position. Drag the picture to look, wheel to zoom.', dock: 'Camera position.', show: 'The frame, or the blur map: black is sharp, white is a full disc.' }),
    names: { view: ALBEDO_VIEWS, dock: ['Water', 'Street', 'Quay'], show: ['Frame', 'Blur map'] } },
  // Fire's fluid on a WebGPU canvas: shaderbench/firebench.js draws it, not this bench.
  // The knobs are fire.u scalars at the module's defaults.
  // The WebGL2 gas solver on its own canvas, with a plain source and march of the card's own.
  fluid3d: { name: 'Fluid 3D', file: 'fluid3d.js',
    family: 'fire', scene: 'gas box', sheet: true, load: () => import('./fluid3dbench.js'), needs: 'WebGL2', run: ['play', 'clear'], autoplay: true,
    looks: [['No swirl', { turbulence: 0, vorticity: 0 }]],
    ...fromFront(FLUID3D_FX, [['emit', 'Emission', 0, 4, 0.05, 1]], { emit: 'How much gas and heat the source lets out.' }) },
  // Round smoke lobes that ride a gas: WebGPU first, with a WebGL2 twin (Tom, 2026-12-24: "this is a webgpu shader first").
  billows: { name: 'Billows', file: 'billows-tsl.js',
    family: 'fire', scene: 'smoke column', sheet: true, load: () => import('./billowsbench.js'), needs: 'WebGPU', run: ['play', 'clear'], autoplay: true,
    looks: [['No billows', { depth: 0, fine: 0, micro: 0 }]], units: { life: [1, ' s', 0], lobe: [1, ' units', 1], sun: [1, '\u00b0', 0], wind: [100, ' %', 0] },
    ...fromFront(BILLOWS_FX, [['emit', 'Emission', 0, 1.5, 0.05, 1], ['wind', 'Wind', 0, 1, 0.05, 0.1], ['sun', 'Sun azimuth', -180, 180, 1, -70]], { emit: 'How much smoke and heat the vent lets out.', wind: 'Leans the column.', sun: 'Where the sun stands. 0 is behind the camera, 180 behind the smoke.' }) },
  // Volcano's column, three nuclear blasts and fifteen others on one gas (stimming-fdso, stimming-09mp, stimming-cx80, stimming-r3ci); each kind brings its own numbers and its light.
  explosion: { name: 'Explosion', file: 'explosion-tsl.js',
    family: 'fire', scene: 'Dry plain', sheet: true, load: v => (onGpu(v) ? import('./nukebench.js') : import('./explosionbench.js')), key: v => (EXPLOSION_GPU.includes(v.kind) ? 'explosion-nuke' : 'explosion'), needs: 'WebGPU',
    start: { kind: 'desert', ...explosionLoads('desert') }, run: ['play', 'step', 'again', 'copy'], autoplay: true, dragsKnobs: true,
    picks: [{ key: 'kind', label: 'Kind', tip: 'What goes off. Each kind brings its own numbers.', list: Object.entries(EXPLOSION_KINDS).map(([id, k]) => [id, k.label]), loads: Object.fromEntries(Object.keys(EXPLOSION_KINDS).map(id => [id, explosionLoads(id)])) }],
    chips: explosionChips, hide: (k, v) => (k === 'backend' ? !EXPLOSION_GPU.includes(v.kind) : EXPLOSION_CHIPPED.has(k)) || !!EXPLOSION_IDLE[v.kind]?.includes(k),
    read: (v, { live }) => (live.age >= 0 ? [...(EXPLOSION_GPU.includes(v.kind) ? [] : [['Backend', 'WebGL2', '']]), ['Time', live.age.toFixed(1), ' s'], ['Shock front', live.front ? (live.front / 1000).toFixed(1) : '\u2013', live.front ? ' km' : ''], ['', String(live.fps), ' fps']] : []),
    looks: [['No billows', { depth: 0, fine: 0, micro: 0 }]],
    units: { life: [1, ' s', 0], lobe: [1, ' units', 1], ceiling: [1, ' units', 0], power: [100, ' %', 0], wind: [100, ' %', 0], yaw: [1, '\u00b0', 0], pitch: [1, '\u00b0', 1], zoom: [1, '\u00d7', 2] },
    ...fromFront(EXPLOSION_FX, [['power', 'Yield', 0, 1, 0.05, 0.7], ['wind', 'Wind', 0, 1, 0.05, 0.1], ['yaw', 'Yaw', -180, 180, 1, 25], ['pitch', 'Pitch', 0, 60, 0.5, 1], ['zoom', 'Zoom', 0.5, 4, 0.05, 1],
      ['light', 'Time of day', 0, 2, 1, 1], ['rate', 'Time scale', 0.1, 4, 0.05, 1], ['show', 'Output', 0, 3, 1, 0], ['go', 'Jump', 0, 200, 0.1, 0], ['goes', 'Jumps', 0, 1e6, 1, 0]], {
      power: 'How big the shot is. A new value sets it off again.', wind: 'Leans the cloud.', yaw: 'Turns the camera. Dragging the picture turns it too.', pitch: 'The height of the camera.', zoom: 'How near the camera stands.',
      step: 'A thirtieth of a second on, while paused.',
    }) },
  fire: { name: 'Fire', file: 'fire.js',
    family: 'fire', scene: 'burner', sheet: true, load: () => import('./firebench.js'), needs: 'WebGPU', run: ['play', 'clear'], autoplay: true,
    off: { emitTemperature: 0, emitDensity: 0 }, figs: FIRE_FIGS, ...fromFront(FIRE_FX, []) },
  // Jet hover's exhaust on a WebGPU canvas (Tom, 2026-12-08: "can the jet hover be brought in the shared fx"):
  // shaderbench/jetbench.js draws it. The knobs are Jet hover's Dev rows for the exhaust, with the toy's ids, ranges
  // and Tom's chosen values for the jet as defaults (2026-12-06, "new defaults for jet"; 2026-12-08: "bring in the chosen values of the jet").
  // Motion is the pick (Fast is the toy's); Grid, Soot and Show heat are buttons on the card's rows.
  jet: { name: 'Jet exhaust', file: 'jet.js',
    family: 'fire', scene: 'jet hover', sheet: true, load: () => import('./jetbench.js'), needs: 'WebGPU', run: ['play', 'clear'], autoplay: true,
    start: { res: 'high', soot: true, showHeat: false }, chips: JET_CHIPS, callLabel: 'Motion',
    calls: [['fast', 'Fast'], ['slow', 'Slow'], ['steady', 'Steady']],
    callTips: { fast: 'The toy\'s: small, quick eddies.', slow: 'Big, slow rolls.', steady: 'Barely stirs.' },
    off: { gasK: 0, occK: 0, heatK: 0 }, hide: (k, v) => !v.soot && JET_SOOT.has(k), figs: JET_FIGS,
    units: { thr: [100, '%', 0], len: [1, ' m', 1], r0: [1, ' m', 2], feather: [100, '%', 0], sLife: [1, ' s', 2] },
    ...fromFront(JET_FX, [], { call: 'How the gas stirs: Fast is the toy\'s, Slow rolls in big eddies, Steady barely stirs.' }) },
  // Rain on a pane over the Daytime test scene; anim gives it the Play clock.
  // The knobs are the roots; a toy's call drives them through DEV_WIRES.
  glass: withScene({ name: 'Pane drops', file: 'glassrain.js',
    family: 'glass', sheet: true, run: ['play'], figs: GLASS_FIGS, off: { call: 'roots', wet: 0, strip: 0, dens: 0, flow: 0, fog: 0, simRain: 0, simMist: 0 }, wires: 'glass', calls: [['train', 'Train Ride'], ['window', 'Window seat'], ['roots', 'Module']],
    // Analytic is glassrain.js; Simulated is wetglass-sim.ts, from Rain on glass. Each model hides the other's rows.
    // No toy's call drives the simulated pane.
    chips: v => [['Model', 'How the drops are made.', [
      pick(v, 'pmodel', 0, 'Analytic', 'The glassrain.js shader.', { call: 'train' }),
      pick(v, 'pmodel', 1, 'Simulated', 'The drop model from Rain on glass: drops land, merge and run, and fog wipes clear. Drag the picture to wipe.', { call: 'roots' })]]],
    hide: (k, v) => k === 'pmodel' || (v.pmodel ? GLASS_ROOTS.has(k) : k.startsWith('sim')),
    units: { simDir: [1, '\u00b0', 0] },
    ...fromFront(GLASSES_FX, [['pmodel', 'Pane model', 0, 1, 1, 0], ['hour', 'Time of day', 0, 24, 0.05, 19.5]], { pmodel: 'How the drops are made.' }),
    dev: ['glass', 'wetglass'] }, { load: () => import('./albedobench.js').then(m => m.benched('glass')), own: 'Field', tip: 'a field with street lamps.' }),
  // Cars, buses, a tram and trains at true size (stimming-sfh0): vehiclesbench.js puts one on a plain floor.
  vehicles: { name: 'Vehicles', file: 'vehicles/index.js',
    family: 'matter', scene: 'Plain floor', sheet: true, load: () => import('./vehiclesbench.js'), run: ['play'], dragsKnobs: true, off: { mirror: 0, inside: 0, lamps: 0 },
    picks: [{ key: 'kind', label: 'Vehicle', tip: 'The vehicle on the floor.', list: Object.entries(VEHICLES).map(([id, k]) => [id, k.label]), loads: {} }],
    // A car has springs. A bus or a train has seats, windows and doors.
    hide: (k, v) => VEHICLE_IDLE[VEHICLES[v.kind].family].includes(k),
    read: (_v, { live }) => (live.calls ? [['', String(live.calls), ' draw calls'], ['', live.triangles.toLocaleString('en'), ' triangles']] : []),
    units: { yaw: [1, '\u00b0', 0], pitch: [1, '\u00b0', 0], doors: [100, ' %', 0] },
    ...fromFront(VEHICLES_FX, [['yaw', 'Yaw', -180, 180, 1, 35], ['pitch', 'Pitch', 2, 80, 1, 12], ['zoom', 'Zoom', 0.5, 6, 0.05, 1], ['doors', 'Doors open', 0, 1, 0.01, 0]], {
      yaw: 'Turns the camera. Dragging the picture turns it too.', pitch: 'The height of the camera.', zoom: 'How near the camera stands.', doors: 'Opens the doors on one side.',
    }) },
  // Leaf shadows' shadow; anim gives it the Play clock.
  // The call shows the shadow alone, or on a plaster wall.
  // groups put a heading over each run of knobs.
  gobo: { name: 'Gobo', file: 'gobo.js',
    family: 'light', scene: 'Plaster wall', sheet: true, run: ['play', 'gust'], off: { depth: 0 }, callLabel: 'Output', calls: [['shadow', 'Mask'], ['lit', 'Lit wall']], callTips: { shadow: 'The mask alone: white is full sun.', lit: 'The mask on a plaster wall in the sun.' },
    // The card draws the clean filter; Compare puts the toy's own on the left.
    looks: [['Original filter', { filter: 'v1' }]], postK: { grain: 0.004 },
    units: { size: [1, '\u00d7', 2], az: [1, '\u00b0', 1], el: [1, '\u00b0', 1], taps: [100, ' %', 0], span: [1, ' m', 2] },
    ...fromFront(GOBO_FX, [['span', 'Wall width', 0.6, 4.4, 0.05, 2.4]], { span: 'How much of the wall the picture shows.' }) },
  // A road to the hills: weather()'s haze, cloud and fog, by the hour.
  weather: { name: 'Weather', file: 'weather.js',
    family: 'sky', sheet: true, ...onAlbedo('scene'), load: () => import('./albedobench.js').then(m => m.weathered), loadFor: v => v.scene === ON_ALBEDO,
    fallback: { scene: ON_CHART }, fallbackName: 'Road', needs: 'WebGL2',
    start: FX_PRESETS.albedo.weather, off: { storm: 0, fog: 0 }, figs: WEATHER_FIGS, fmt: { hour: clockOf, wHour: clockOf }, units: { storm: [100, ' %', 0], fog: [100, ' %', 0], yaw: [180 / Math.PI, '\u00b0', 0] },
    chips: v => [['Scene', 'The test scene.', [pick(v, 'scene', ON_ALBEDO, 'Albedo', 'Cloud cover, haze, fog and light over a calm bay.'), pick(v, 'scene', ON_CHART, 'Road', 'Visibility along a road to the hills.')]],
      ['Conditions', 'Sets Storm and Fog together.', CONDITIONS.map(([n, patch, tip]) => [n, v.storm === patch.storm && v.fog === patch.fog, patch, tip])]],
    read: weatherRead,
    hide: (k, v) => k === 'scene' || (v.scene === ON_ALBEDO ? ['yaw', 'wHour'] : ['hour', 'view', 'summer']).includes(k),
    ...fromFront(WEATHER_FX, [['scene', 'Scene', 0, 1, 1, ON_ALBEDO], ['view', 'View', 0, 2, 1, 0], ['hour', 'Time of day', 0, 24, 0.01, ALBEDO_HOUR], ['summer', 'Vancouver June sun', 0, 1, 1, 0],
      ['wHour', 'Time of day', 4, 21, 0.01, 8.5], ['yaw', 'Camera yaw', -1.5, 1.5, 0.01, 0]],
    { scene: 'The test scene.', hour: 'The sun and the sky follow the hour.', summer: 'The sun follows 21 June in Vancouver.', view: 'Camera position.', wHour: 'The sun and the sky follow the hour.', yaw: 'Turns the camera left and right.' }),
    names: { scene: ['Albedo', 'Road'], view: ALBEDO_VIEWS, summer: ['Off', 'On'] }, nameTips: { view: VIEW_TIPS, summer: SUMMER_TIPS } },
  // Two models. Lake is water.js on raw WebGL2. Sea is waterscape.ts, with Flare stack's own layers.
  water: { name: 'Water', file: 'water.js', also: ['ocean.js'],
    family: 'water', scene: 'lake and open sea', sheet: true, run: ['play'],
    load: v => (v.call === 'sea' ? import('./oceanbench.js') : import('./waterbench.js')), key: v => `water-${v.call}`, dragsKnobs: v => v.call === 'sea',
    callLabel: 'Model', calls: [['lake', 'Lake'], ['sea', 'Sea']],
    callTips: { lake: 'Calm water from 2 m up: swell, chop and rain rings.', sea: 'The open sea: rollers, waves from a spectrum, foam and spray.' },
    presets: WATER_MODELS, start: WATER_MODELS.lake, read: waterRead,
    chips: v => (v.call === 'sea' && !v.engine ? [['Sea state', 'Sets Weather, with Roller height at 1. Wave heights by WMO code table 3700.', SEA_STATES.map(([n, w]) => [n, v.weather === w && v.waves === 1, { weather: w, waves: 1 }, `${seaHeight(w).toFixed(1)} m significant wave height.`]), 'weather']] : []),
    modes: [{ by: 'engine', name: () => 'Storm Passage settings', keys: () => ['rogue'] }, { by: 'sim', name: v => `${SEA_FX.names.sim[v.sim]} settings`, keys: v => seaSim(v.sim) }],
    off: { swell: 0, chop: 0, rain: 0, foam: 0, spray: 0, sim: 0 }, figs: WATER_FIGS,
    rehide: ['engine', 'legs', 'sim', 'foam', 'foamCrest', 'foamLull', 'weather', 'rain'],
    hide: (k, v) => (v.call === 'sea' ? (SEA_KEYS_ALL.has(k) ? seaIdle(k, v) : seaLabIdle(k, v)) : lakeIdle(k, v)),
    fmt: { hour: clockOf }, units: { ringSize: [1, '\u00d7', 2], waves: [1, '\u00d7', 2], seaChop: [1, '\u00d7', 2], foamLod: [1, '\u00d7', 2], drift: [1, '\u00d7', 2], deep: [1, '\u00d7', 2], clear: [100, ' %', 0], legR: [1, ' m', 1], simLife: [1, ' s', 1], life: [1, ' s', 0], dist: [1, ' m', 0], height: [1, ' m', 0], fov: [1, '\u00b0', 0], yaw: [1, '\u00b0', 0], pitch: [1, '\u00b0', 0] },
    ...fromFront(WATERS_FX, [], {
      hour: 'The time of day.', speed: 'How fast the sea runs while Play runs.', yaw: 'Turn round the rig. Dragging the picture turns it too; a double click resets the view.', pitch: 'How high the eye stands above the water, as an angle.', dist: 'How far the eye stands from the rig. The wheel moves it too.', fov: 'The lens: low is long and flat, high is wide and steep.', height: 'The height of the point the eye looks at.', top: 'Looks straight down, as a map; Distance sets the height. The foam and wave patterns show flat.', legs: 'Four posts stand in the fluid: it parts round them, breaks white on them and sheds eddies downwind.', legR: 'The legs\' radius in metres: the posts and the water they part.', expo: 'Storm Passage only. Scales the light before the grade; 1 is the source.' }),
    dev: ['water', 'sea'], lab: [...new Set(WATER_LAB.map(r => r[0]))],
    names: { ...WATERS_FX.names, legs: ['Off', 'On'], top: ['Off', 'On'], simSize: FOAMFIELD_SIZES.map(m => `${m} m`), simCells: FOAMFIELD_CELLS.map(c => `${c} cells`), domain: FOAM_SIZES.map(m => `${m} m`), grid: FOAM_CELLS.map(c => `${c} cells`) },
    knobs: [...bare('water').map(k => forCall(k, 'lake')), ...bare('sea').map(k => forCall(k, 'sea')), ...WATER_LAB] },
  // Light that moving water gathers on a floor, in a tiled basin of its own.
  caustics: { name: 'Caustics', file: 'caustics.js',
    family: 'water', scene: 'Tiled basin', sheet: true, load: () => import('./causticsbench.js'), run: ['play'], dragsKnobs: v => v.call !== 'map', off: { gain: 0 }, figs: CAUSTICS_FIGS,
    callLabel: 'Output', calls: [['lit', 'Lit'], ['map', 'Light map']],
    callTips: { lit: 'The light on the tiles, seen through the water.', map: 'The module\u2019s map alone. Mid grey is the light under flat water.' },
    units: { ior: [1, '', 3], disp: [1, '', 3], cap: [1, '\u00d7', 0], depth: [1, ' m', 2], len: [1, ' m', 2], rain: [100, ' %', 0], sunAz: [1, '\u00b0', 0], sunEl: [1, '\u00b0', 0], yaw: [1, '\u00b0', 0] },
    ...fromFront(CAUSTICS_FX, [['depth', 'Water depth', 0.3, 3, 0.01, 1.5], ['slope', 'Wave slope', 0, 0.3, 0.005, 0.2], ['len', 'Wavelength', 0.4, 4, 0.01, 0.75], ['rain', 'Rain', 0, 1, 0.01, 0], ['disc', 'Floating disc', 0, 1, 1, 0], ['sunAz', 'Sun azimuth', 0, 360, 1, 300], ['sunEl', 'Sun elevation', 25, 90, 1, 62], ['yaw', 'Yaw', -180, 180, 1, 0]], {
      depth: 'The depth of the basin.', slope: 'The steepness of the test waves.', len: 'The length of the test waves.', rain: 'Rain rings on the water, from the Water module.',
      disc: 'A red disc on the water. It stops the light, and shows the shadow that a floater casts.', sunAz: 'The compass direction of the sun.', sunEl: 'The height of the sun.', yaw: 'Turns the camera. Dragging the picture turns it too.',
    }),
    names: { disc: ['Off', 'On'] } },
  // Fog as a marched volume, near and far. The call is the scene: banks on a night sea, or fog that rushes past.
  // Whiteout is one scene on both backends, number for number.
  fog: { name: 'Fog', file: 'fogvolume.js',
    family: 'sky', scene: 'toy scenes', sheet: true, load: () => import('./fogcard.js'), run: ['play', 'gust'], callLabel: 'Scene', read: backendRead,
    calls: [['whiteout', 'Whiteout'], ['depanneur', 'D\u00e9panneur'], ['window', 'Window seat'], ['sea', 'Night sea']],
    callTips: { whiteout: 'A storm over a field, with poles.', depanneur: 'A street at night, with that toy\u2019s values. WebGPU only.', window: 'A wing in cloud. WebGL2 only.', sea: 'Fog banks on water, after Wind farm. WebGL2 only.' },
    presets: FOG_SCENES, start: FOG_SCENES.whiteout,
    off: { density: 0, flash: 0, puff: 0, drift: 0, curtain: 0, bank: 0, gustAmp: 0 },
    hide: fogIdle, figs: FOG_FIGS,
    units: { top: [1, ' m', 0], driftH: [1, ' m', 2], near: [1, ' m', 2], far: [1, ' m', 1], tail: [1, ' m', 0], wind: [1, ' m/s', 1], angle: [1, '\u00b0', 0], height: [1, ' m', 0] },
    ...fromFront(FOG_FX, FOG_LAB, {
      wind: 'How fast the air moves while Play runs.', angle: 'The way the air moves, round the vertical.', gustAmp: 'The strength of a gust front. Gust sends one across.',
      light: 'The scene\u2019s ambient light, which the fog takes.', lamp: 'The lamps and lit windows, or the wing\u2019s nav light.', height: 'The camera\u2019s height over the sea.', expo: 'Exposure into the ACES output curve.' }),
    dev: ['fogbanks', 'rushfog', 'rushbody'] },
  // Light as waves: shared/photon2d.js on its own WebGL2 canvas. The call is the scene.
  photon2d: { name: 'Photon2D', file: 'photon2d.js',
    family: 'matter', scene: 'optics table', sheet: true, load: () => import('./photonbench.js'), figs: PHOTON_FIGS, callLabel: 'Setup',
    calls: [['prism', 'Prism'], ['slit', 'Slit'], ['double', 'Double slit']],
    chips: v => [['Light', 'White combines nine wavelengths in three steps.', [pick(v, 'light', 0, 'White', 'Nine wavelengths.'), pick(v, 'light', 1, 'One colour', 'One wavelength.')]]],
    hide: (k, v) => k === 'light' || (k === 'nm' && !v.light) || (k === 'pulseLen' && !v.pulse), rehide: ['pulse'],
    units: { nm: [1, ' nm', 0], pulseLen: [1, ' waves', 1], sponge: [1, ' cells', 0] },
    ...fromFront(PHOTON2D_FX, [['light', 'Light', 0, 1, 1, 0], ['nm', 'Wavelength', 400, 700, 1, 550]], { light: 'White combines nine wavelengths in three steps.', nm: 'The one wavelength that runs.' }) },
  // The CRT tube face on its own WebGL2 canvas. The call is the toy: its look and phosphor.
  crt: { name: 'CRT screen', file: 'crtscreen.js',
    family: 'film', scene: 'tube face', sheet: true, load: () => import('./crtbench.js'), run: ['play'], figs: CRT_FIGS, callLabel: 'Tube',
    off: { warp: 0, fill: 0, fringe: 0, mask: 0, scan: 0, haloNear: 0, haloWide: 0, echo: 0, mono: 0, vig: 0, sheen: 0, roll: 0, dust: 0, smudge: 0, ghost: 0 },
    calls: [['scope', 'Oscilloscope'], ['sonar', 'Sonar']],
    presets: { scope: { ...CRT }, sonar: { ...CRT, ...FX_PRESETS.sonar.crt } },
    ...fromFront(CRT_FX, [], { call: 'The toy whose phosphor and settings the tube takes.' }) },
  // Play of colour on a cabochon: shared/opal.js on its own WebGL2 canvas. A stone loads its numbers into the roots.
  opal: { name: 'Opal', file: 'opal.js',
    family: 'matter', scene: 'cabochon', sheet: true, load: () => import('./opalbench.js'), dragsKnobs: true, off: { play: 0 }, figs: OPAL_FIGS,
    picks: [{ key: 'stone', label: 'Stone', tip: 'Five kinds of opal. Each brings its own settings.', list: OPAL_STONE_IDS.map(id => [id, OPAL_STONES[id].label]), loads: Object.fromEntries(OPAL_STONE_IDS.map(id => [id, opalLook(id)])) }],
    ...fromFront(OPAL_FX, [['tiltX', 'Tilt x', -0.45, 0.45, 0.01, 0.1], ['tiltY', 'Tilt y', -0.45, 0.45, 0.01, -0.15], ['lamp', 'Lamp', 0, 1, 0.01, 0.4]], {
      tiltX: 'Tilts the stone toward or away from you. Dragging the picture tilts it too.', tiltY: 'Tilts the stone sideways.',
      lamp: 'Moves the soft box from behind left to behind right.',
    }) },
  // Instanced drops cross one lamp's beam; the knobs are PfPreset's.
  // A kind loads its PF_KINDS preset; Drops and Light take its count and gain.
  precip: withScene({ name: 'World precipitation', file: 'precipfield.js',
    family: 'sky', sheet: true, run: ['play'], start: { call: 'snow' }, off: { gain: 0 }, figs: PRECIP_FIGS,
    marks: Object.fromEntries(Object.keys(PF_SNOW).map(k => [k, [['PF_SNOW', PF_SNOW[k]], ['PF_RAIN', PF_RAIN[k]]]])), callLabel: 'Kind',
    calls: Object.keys(PF_KINDS).filter(k => k !== 'none').map(k => [k, k[0].toUpperCase() + k.slice(1)]),
    presets: Object.fromEntries(Object.entries(PF_KINDS).map(([k, p]) => [k, { ...p, count: Math.round(PF_N * p.count) }])),
    // The crowd and its light are the toy's own: the module takes them per call.
    ...fromFront(PRECIP_FX, [
      ['count', 'Particle count', 500, 20000, 100, PF_N * PF_KINDS.snow.count], ['gain', 'Light gain', 0, 3, 0.01, PF_KINDS.snow.gain],
      ['focus', 'Focus', 1, 12, 0.1, 4], ['aper', 'Aperture', 0, 0.03, 0.0005, 0.008],
    ], { count: 'How many drops the air holds.', gain: 'The lamp\u2019s light on the drops. A kind sets it.', focus: 'The sharp distance.', aper: 'How fast a drop blurs off focus.' }),
    units: { focus: [1, ' m', 1] } }, { load: () => import('./albedobench.js').then(m => m.benched('precip')), hour: LENS_HOUR, own: 'Night street', tip: 'One lamp on a dark street.' }),
};
// The operator films the Albedo scene through the whole Lens and the whole Film.
Object.assign(BENCH, { operator: operatorCard(BENCH.lens, BENCH.film, bare) });
