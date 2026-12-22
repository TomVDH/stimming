// FX lab's cards: each bench module's data, apart from the code that draws it.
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
// run, autoplay   the Run row's buttons; autoplay starts on open.
// read            the numbers under Run.
// chain           the cards whose values the same frame also takes.
// dragsKnobs      a drag on the picture moves knobs.
// marks           values to mark on a knob.
// A knob is the module's, or the lab's when lab lists it.
import { FILM_FIGS, LENS_FIGS } from './figs.js';
import { GRADE_FIGS } from './gradefigs.js';
import { BOKEH_FIGS, GLOW_FIGS } from './lightfigs.js';
import { SCOPES, SCOPE_NAMES } from './scopes.js';
import { CHART, LIGHT_AT } from './testchart.js';
import { PF_KINDS, PF_SNOW, PF_RAIN } from '../shared/precipfield.js';
import { FOAM_SIZES, FOAM_CELLS } from '../shared/foamfluid.js';
import { FOAMFIELD_SIZES, FOAMFIELD_CELLS } from '../shared/foamfield.js';
import { DEV_ROWS, DEV_WIRES, PHOTON_VIEWS } from '../shared/devrows.js';
import { BODY_NAMES, FILM_FX, PHOTO_FROM, filmIdle, filmTrail } from '../shared/film.js';
import { FLARE_KEYS, LENS_FX, LENS_NAMES, lensIdle } from '../shared/lens-fx.js';
import { LENSES } from '../shared/lens.js';
import { operatorCard } from './operatorcard.js';
import { CLOUDDECK_FX } from '../shared/clouddeck-fx.js';
import { GLOW_FX } from '../shared/glow-fx.js';
import { BOKEH_FX } from '../shared/bokeh-fx.js';
import { GI_FX, SCREENLIGHT_FX, SSR_FX } from '../shared/screenlight-fx.js';
import { GOBO_FX } from '../shared/gobo-fx.js';
import { THREEPOST_FX } from '../shared/threepost-fx.js';
import { FLASHGUARD_FX } from '../shared/flashguard.js';
import { ALBEDO_KNOBS, LOOKS as ALBEDO_LOOKS } from './scenes/albedo-knobs.js';
import { GAUGES, SENSORS, STOCKS, readNoise } from '../shared/stock.js';
import { HOURS } from '../shared/daytime.js';
import { CURVES, CURVE_NAMES, CURVE_POINTS, GRADE_FX, HUE_POINTS, WHEELS, gradeIdle } from '../shared/grade-fx.js';
import { ANGLES, RATES } from './filmdata.js';
import { OPAL_STONES, OPAL_STONE_IDS, opalLook } from '../shared/opal.js';
import { CRT } from '../shared/crtscreen.js';
import { FX_PRESETS } from '../shared/fx-presets.js';
import { BODY, RUSH } from '../shared/fogvolume.js';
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
const ALBEDO_REST = { ...Object.fromEntries(ALBEDO_KNOBS.filter(k => !['rail', 'expo', 'plane', 'wind', 'shafts'].includes(k[0])).map(k => [k[0], k[5]])), cover: CLOUDDECK_FX.defaults.cover, high: CLOUDDECK_FX.defaults.high, pattern: CLOUDDECK_FX.defaults.pattern };
const ALBEDO_LOOK_TIPS = { afternoon: '17:10, low sun, scattered cloud.', gold: 'Vancouver, 21 June, 20:57.', red: 'Vancouver, 21 June, 21:32: the high cloud is lit from below.', afterglow: 'Vancouver, 21 June, 21:37.', smoke: 'Forest-fire smoke at 20:24.' };
// Drops at a kind's count 1; snow's 1.5 gives the card's first 6000.
export const PF_N = 4000;
// The card fields an effect's front gives: its knobs, then the lab's own, and a tip for each.
const fromFront = (fx, lab, tips = {}) => ({
  fx, dev: fx.id, names: fx.names, knobs: [...plain(fx.rows), ...lab], lab: lab.map(r => r[0]),
  tips: { ...Object.fromEntries(fx.rows.map(r => [r[0], r[6]])), ...tips },
});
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
/** Lens opens after dusk: the terrace lamp flares. */
const LENS_HOUR = 19.2;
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

// The Ocean card's rows that belong to the foam fluid: they show with Foam model on Fluid.
export const FOAM_ROWS = new Set(['legs', 'domain', 'grid', 'jacobi', 'eps', 'life', 'drift']);
// The rows that belong to the foam field: they show with Foam model on Field or Fluid.
export const SIM_ROWS = new Set(['simSize', 'simCells', 'simLife']);
// The Ocean card's rows that the Storm Passage engine reads.
const STORM_ROWS = new Set(['engine', 'rogue', 'expo', 'speed', 'yaw', 'pitch', 'dist', 'fov', 'height', 'spray']);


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

// Screen light's rows by the model that reads them.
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

// The Glass rain card's roots hide with the Simulated pane; its three knobs hide with Analytic.
const GLASS_ROOTS = new Set(DEV_ROWS.glass.rows.map(r => r[0]));
const GLASS_ROOT_FIRST = DEV_ROWS.glass.rows[0][0];
const GLASS_SIM = new Set(['simRain', 'simMist', 'simWind', 'simDir', 'simRes', 'simTrail', 'simFork']);
// Rain on glass's Rain weather: drops and spray per second at 1.
export const GLASS_SIM_BASE = { rain: 30, mist: 260 };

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
const FLARE_TIPS = [
  'Every highlight in the frame flares. Ghosts are ray-traced through the lens.',
  'Only the lights the toy names flare. Ghosts are ray-traced through the lens and take the shape of the aperture.',
  'A formula at each light the toy names: veil, cool three-band streak, orange ghosts. flFlare() in shared/flare.js.',
  'A formula at each light the toy names: bright core, thin streak, soft ghosts. flBuoy() in shared/flare.js.',
  'The flare of Moire veils at each light the toy names: light through two layers of woven mesh. Diffraction spikes sets its intensity.',
];
const BODY_TIPS = ['Display image, no recording medium.', 'Photochemical film: tone curve, granularity, halation.', 'Digital sensor: shot noise, read noise, ISO, readout.'];
const FILM_CHIPS = (v, hour = ALBEDO_HOUR) => [
  ['Scene', 'What the camera films.', [pick(v, 'subject', ON_ALBEDO, 'Albedo', ALBEDO_TIP, { call: 'sweep', sel: 0, hour }), pick(v, 'subject', ON_CHART, 'Test chart', 'Grid, 24 colour patches, grey scale, Siemens stars, point lights and a rotor, at known sRGB values.', { call: 'still' }), pick(v, 'subject', ON_DOCK, 'Dockyard', 'A lit night scene with moving highlights.', { call: 'sweep', sel: 0, hour: DOCK_HOUR })]],
  ...(v.subject === ON_CHART ? [
    ['Chart lights', 'Switches each light source on the chart. Drag one on the picture to move it.', CHART_LIT.map((k, i) => flip(v, k, CHART_NAMES[i], i < 3 ? 'Light source on the chart.' : 'Lamp on the rim of the rotor. It moves with the rotor.'))],
    ['Light positions', 'Where lights 1 to 3 stand.', [['Reset', false, CHART_HOME, 'Puts lights 1 to 3 back at their first positions.']]],
  ] : []),
];
// The keys that one light may hold for itself, and the light that the group edits: 0 is all of them.
const OWN = new Set(FLARE_KEYS);
/** The card's values as the picked light has them. A write goes to that light alone. */
const lightView = v => new Proxy(v, {
  get: (t, k) => (t.sel && OWN.has(k) ? t.looks?.[t.sel]?.[k] ?? t[k] : t[k]),
  set(t, k, x) {
    // A new object for each change: the renderer keeps a flare by its object.
    if (t.sel && OWN.has(k)) t.looks = { ...t.looks, [t.sel]: { ...t.looks?.[t.sel], [k]: x } };
    else t[k] = x;
    return true;
  },
});
const LENS_CHIPS = v => {
  if (v.subject !== ON_CHART) return FILM_CHIPS(v, LENS_HOUR);
  const own = v.looks?.[v.sel], rest = { ...v.looks };
  delete rest[v.sel];
  return [
    ...FILM_CHIPS(v, LENS_HOUR),
    ['Flare of', 'Which light source the settings below belong to. All is the default; a light with settings of its own keeps them. A click on a light in the picture picks it.',
      ['All', ...CHART_NAMES].map((n, i) => [n, v.sel === i, { sel: i, ...(i && { [CHART_LIT[i - 1]]: 1 }) }, i ? `${i < 4 ? `Light ${n}` : 'Rotor lamp'}: ${v.looks?.[i] ? 'has settings of its own' : 'follows All'}.` : 'Every light source with no settings of its own.']), 'flare'],
    ...(own ? [[v.sel < 4 ? `Light ${v.sel}` : 'Rotor', 'This light has flare settings of its own.', [['Follow All', false, { looks: rest }, 'Removes this light\u2019s own settings.']], 'flare']] : []),
  ];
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
  sheet: true, chips: FILM_CHIPS,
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

export const BENCH = {
  // Glow draws the lamp test card through its toys’ post chain.
  // The post knobs are the toys' Dev rows: shared/devrows.js holds both.
  // Glow's toy calls replace the pips: the picker sets the roots each toy passes.
  glow: withScene({ name: 'Glow', file: 'glow.js',
    family: 'light', sheet: true, chain: CHAIN, off: { strength: 0 }, wires: 'glow', calls: [['roots', 'Module'], ...Object.entries(DEV_WIRES.glow).map(([k, c]) => [k, c.name]).sort((a, b) => a[1].localeCompare(b[1]))],
    figs: GLOW_FIGS, units: { falloff: [100, ' %', 0], knee: [100, ' %', 0] }, ...fromFront(GLOW_FX, []) }, { load: () => import('./albedobench.js').then(m => m.benched('glow')), hour: LENS_HOUR, own: 'Test card', tip: 'Lamps, a neon line, colour patches and a grey ramp.' }),
  // Exposure and tone mapping, the last step before the screen: fxlab/gradebench.js draws it on either backend.
  grade: { name: 'Grade', file: 'grade-fx.js', ...onAlbedo('scene'),
    family: 'post', sheet: true, load: v => (v.scene === ON_ALBEDO ? import('./albedobench.js').then(m => m.graded) : import('./gradebench.js')), needs: 'WebGL2', off: true,
    looks: [['WebGPU', { backend: 'webgpu' }], ['WebGL2', { backend: 'webgl2' }], ...CURVE_NAMES.map((n, i) => [n, { curve: i }])],
    start: { curve: 7 },
    chips: v => [['Scene', 'What the grade draws on.', [pick(v, 'scene', ON_ALBEDO, 'Albedo', ALBEDO_TIP, { hour: ALBEDO_HOUR }), pick(v, 'scene', ON_CHART, 'Grading chart', '24 colour patches, 10 skin tones, hues from 6 stops under white to 6 over, and grey and colour ramps of 16 stops.'), pick(v, 'scene', ON_DOCK, 'Dockyard', 'The harbour at night, lit.', { hour: DOCK_HOUR })]],
      ['Overlay', 'Shows levels in place of the picture.', [pick(v, 'check', 0, 'Off', 'The picture.'), pick(v, 'check', 1, 'False colour', 'A colour for each band of luma, after ARRI\u2019s chart. Green is 18 % grey, pink one stop over it.'), pick(v, 'check', 2, 'Clipping', 'Pixels with a channel at 0 or 255 on an 8-bit screen.')]]],
    hide: (k, v) => ['scene', 'check', 'scope'].includes(k) || k === 'part' && v.scene !== ON_CHART || offStage(k, v.scene) || gradeIdle(k, v),
    pinned: { k: 'scope', label: 'Scope', tip: 'Measures the graded picture.', figs: SCOPES },
    figs: GRADE_FIGS, rehide: ['offsetC', 'liftC', 'gammaC', 'gainC', 'contrast', ...CURVES, 'hueSat', 'shC', 'hiC'],
    names: { ...GRADE_FX.names, scope: SCOPE_NAMES, part: ['Full', 'Patches', 'Hue sweep', 'Exposure ramps'], view: ALBEDO_VIEWS, dock: ['Quay', 'Water', 'Wide'], plane: PLANES },
    nameTips: { curve: CURVE_TIPS },
    units: { white: [1, '\u00d7', 1], habWhite: [1, '\u00d7', 1], agxWhite: [1, ' EV', 1], dither: [1, ' LSB', 2], sat: [100, ' %', 0],
      ...Object.fromEntries(WHEELS.flatMap(k => [[`${k}C`, [100, ' %', 0]], [`${k}H`, [1, '\u00b0', 0]]])),
      ...Object.fromEntries([...CURVES, 'hueSat', 'shC', 'hiC'].map(k => [k, [100, ' %', 0]])), shH: [1, '\u00b0', 0], hiH: [1, '\u00b0', 0] },
    fmt: { ...Object.fromEntries(CURVES.flatMap(k => CURVE_POINTS.map(i => [`${k}${i}`, x => `${signed(x, 2)} EV`]))), ...Object.fromEntries(HUE_POINTS.map(i => [`hueSat${i}`, x => `${signed(x * 100, 0)} %`])), split: x => `${signed(x, 2)} EV`,
      temp: x => `${signed(x, 0)} mired`, tint: x => signed(x, 1), pivot: x => `${signed(x, 2)} EV`, vib: x => `${signed(x * 100, 0)} %`, lift: x => signed(x, 3), offset: x => signed(x, 3), agxBlack: x => `\u2212${(+x).toFixed(1)} EV`, ev: x => `${signed(x, 2)} EV`, mid: x => (x ? `${(x * 100).toFixed(1)} %` : 'Curve') },
    ...fromFront(GRADE_FX, [['scene', 'Scene', 0, 2, 1, ON_ALBEDO], ['scope', 'Scope', 0, SCOPE_NAMES.length - 1, 1, 1], ['part', 'Framing', 0, 3, 1, 0], ['hour', 'Time of day', 0, 24, 0.01, ALBEDO_HOUR], ['view', 'View', 0, 2, 1, 0], ['dock', 'View', 0, 2, 1, 0], ['plane', 'Airplane', 0, 1, 1, 1]],
      { scene: 'What the grade draws on.', scope: 'Measures the graded picture.', part: 'Part of the chart that fills the frame.', hour: 'Time of day.', view: 'Camera position. Drag the picture to look, wheel to zoom.', dock: 'Camera position.', plane: 'A distant airplane over the city.' }) },
  // The lens in front of the film: faults, flare, spikes, diffusion and dirt. shared/flare.js holds the formula flares.
  // It opens on the test chart with one light that flares, so the first picture has one.
  lens: { ...FILMED, name: 'Lens', file: 'lens-fx.js',
    family: 'light', read: lensRead,
    start: { flare: 1, veil: 0.4, star: 1, ghost: 0.8, sel: 0, hour: LENS_HOUR, looks: {} },
    chips: LENS_CHIPS, edit: lightView, ownKeys: OWN,
    hide: (k, v) => offScene(k, v) || v.sel > 0 && k.startsWith('coat') || lensIdle(k, v), figs: LENS_FIGS,
    rehide: ['veil', 'streak', 'ring', 'ghost', 'star', 'smudge', 'coatNm', 'stop', 'twistK'],
    // A flare type starts from its own numbers, and each sets every amount: none stays behind from the last.
    loads: {
      flare: {
        0: { star: 0, veil: 0.15, streak: 0.15, ghost: 1, ghostBack: 1, streakTint: 1, ring: 0 }, 1: { star: 1, veil: 0.4, streak: 0, ghost: 0.8, ghostBack: 1, streakTint: 1, ring: 0 },
        2: { star: 0, veil: 0.4, streak: 0.6, ghost: 0.6, ghostBack: 1, streakTint: 0, ring: 0 }, 3: { star: 0, veil: 0.4, streak: 0.5, ghost: 0.4, ghostBack: 0, streakTint: 0.85, warmth: 0.3, ring: 0 },
        4: { star: 1, veil: 0.4, streak: 0, ghost: 0, ring: 0 },
      },
    },
    names: { ...LENS_FX.names, ...FILMED_NAMES, kind: ['Point', 'Disc', 'Strip', 'Pair'] },
    nameTips: { lens: LENS_TIPS, flare: FLARE_TIPS, spikes: SPIKE_TIPS },
    units: { lensK: [1, '\u00d7', 2], size: [1, '\u00d7', 2], streakLen: [1, '\u00d7', 2], streakW: [1, '\u00d7', 2], streakTint: [100, '%', 0],
      ghostSize: [1, '\u00d7', 2], ghostGap: [1, '\u00d7', 2], ghostCa: [100, '%', 0], ghostBack: [100, '%', 0], coatVar: [1, ' nm', 0], coatSat: [100, '%', 0],
      spikeLen: [1, '\u00d7', 2], spikeTurn: [1, '\u00b0', 0], spikeCa: [100, '%', 0], spikeTwist: [1, '\u00b0', 1], spikeW: [1, '\u00d7', 2], spikeGap: [1, '\u00d7', 2], twistLen: [1, '\u00d7', 2], twistGap: [1, '\u00d7', 2], twistCa: [100, '%', 0], dirtScale: [1, '\u00d7', 2], dirtArea: [1, '\u00d7', 2], ...FILMED_UNITS },
    fmt: { stop: x => (x ? `\u2212${x}` : 'Open'), blades: x => (x < 3 ? 'Lens' : `${x}`), coatNm: x => (x ? `${x} nm` : 'Lens'), warmth: x => `${x > 0 ? '+' : ''}${(+x).toFixed(2)}` },
    ...fromFront(LENS_FX, [
      ...FILMED_LAB.slice(0, 3), ['kind', 'Light source', 0, 3, 1, 0], ...FILMED_LAB.slice(3), ...chartLab(0),
    ], { ...FILMED_TIPS, kind: 'Shape of the lamp on the wheel. Pair is two navigation lamps, red and green.' }) },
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
    family: 'sky', ...onAlbedo('scene'), load: () => import('./albedobench.js').then(m => m.timed), loadFor: v => v.scene === ON_ALBEDO, needs: 'WebGL2', start: { hour: ALBEDO_HOUR },
    dev: 'daytime', lab: ['scene', 'view', 'plane', 'sky', 'haze', 'clouds', 'cover'], names: { sky: ['Scattering', 'Classic'], clouds: ['Off', 'On'], scene: ['Albedo', 'Field', 'Dockyard'], view: ALBEDO_VIEWS, plane: PLANES },
    rehide: ['sky', 'clouds'],
    fmt: { hour: clockOf },
    chips: v => [['Scene', 'What the light falls on.', [pick(v, 'scene', ON_ALBEDO, 'Albedo', ALBEDO_TIP), pick(v, 'scene', ON_CHART, 'Field', 'A sky, a field and six street lamps.'), pick(v, 'scene', ON_DOCK, 'Dockyard', 'The harbour, with lamps.')]]],
    hide: (k, v) => k === 'scene' || (['view', 'plane'].includes(k) && v.scene !== ON_ALBEDO) || (k === 'cell' && v.scene !== ON_CHART) || (v.scene !== ON_CHART && ['sky', 'haze', 'clouds', 'cover'].includes(k)) || (v.sky === 1 && (k === 'haze' || k === 'clouds' || k === 'cover')) || (k === 'cover' && !v.clouds),
    groups: [['Time', 'hour'], ['Scene', ['view', 'cell']], ['Sky', 'sky'], ['Clouds', 'clouds']],
    tips: { view: 'Camera position. Drag the picture to look, wheel to zoom.', plane: 'An airplane over the bay.', sky: 'Scattering lights the air by physics: Rayleigh, Mie and ozone (atmosphere.js). Classic is the first gradient sky.', haze: 'How far the horizon haze reaches over the ground. Scattering only.', clouds: 'A cloud deck over the sky, the Clouds card\'s march. Scattering only.', cover: 'How much of the sky the deck covers.' },
    knobs: [...bare('daytime'),
      ['scene', 'Scene', 0, 2, 1, ON_ALBEDO], ['view', 'View', 0, 2, 1, 0], ['plane', 'Airplane', 0, 2, 1, 0], ['sky', 'Sky', 0, 1, 1, 0], ['haze', 'Haze', 0, 2, 0.05, 1], ['clouds', 'Clouds', 0, 1, 1, 0], ['cover', 'Cloud cover', 0, 1, 0.01, 0.5]] },
  // Two models. Cloud deck: the volume of clouddeck-tsl.ts, in the Albedo scene.
  // Cloud light: clouds.js, its phase and shafts on a small deck in km; the lobes run a lab copy of clPhase().
  clouds: { name: 'Clouds', file: 'clouds.js',
    family: 'sky', scene: 'Albedo', sheet: true, fx: CLOUDDECK_FX, dev: ['clouddeck', 'clouds'], load: () => import('./cloudsbench.js'), loadFor: ['deck'], needs: 'WebGL2', run: ['play'],
    callLabel: 'Model', calls: [['deck', 'Cloud deck'], ['light', 'Cloud light']],
    callTips: { deck: 'Clouds as a volume: a low deck and a thin high sheet, lit by the sky.', light: 'Forward scatter and light shafts for a toy\u2019s own clouds.' },
    presets: { deck: CLOUDDECK_FX.defaults, light: { cover: 0.45, base: 1.5, top: 2.7 } },
    chips: v => (v.call === 'deck' ? [['Look', 'Sets the light, the air and the sky together.', Object.entries(ALBEDO_LOOKS).map(([n, patch]) => {
      const all = { ...ALBEDO_REST, ...patch };
      return [n[0].toUpperCase() + n.slice(1), Object.entries(all).every(([k, x]) => v[k] === x), all, ALBEDO_LOOK_TIPS[n]];
    })]] : []),
    off: { cover: 0, high: 0 }, lab: ['scene', 'cHour', 'yaw', 'gF', 'gB', 'lobe', 'view', 'move', ...ALBEDO_KNOBS.map(k => k[0])],
    names: { scene: ['Standard', 'Own'], view: ['Wide', 'Medium', 'Close'], move: ['Still', 'Sweep', 'Pan', 'Track', 'Orbit'], summer: ['Off', 'On'], plane: PLANES },
    hide: (k, v) => (k === 'rail' && !!v.view) || (v.call === 'light' && ['play', 'backend'].includes(k)),
    fmt: { hour: clockOf, cHour: clockOf }, dragsKnobs: v => v.call === 'deck',
    tips: { ...Object.fromEntries([...CLOUDDECK_FX.rows, ...ALBEDO_KNOBS].map(r => [r[0], r[6]])), view: 'Camera position. Drag the picture to look, wheel to zoom.', move: 'Camera move while Play runs.',
      scene: 'Standard: the deck over the street-corner stage; the march fills only the open sky. Own: the first sky, kept frame for frame.' },
    // A key that both models have keeps the deck's row last: its default opens the card.
    knobs: [
      ...[['scene', 'Scene', 0, 1, 1, 0], ['cHour', 'Hour', 4, 21, 0.01, 6.7], ['yaw', 'Yaw', -1.5, 1.5, 0.01, 0],
        row('clouds', 'gain'), row('clouds', 'ext'), row('clouds', 'reach'), row('clouds', 'base'), row('clouds', 'top'), row('clouddeck', 'cover'),
        ['gF', 'Phase g, forward', 0, 0.95, 0.01, 0.72], ['gB', 'Phase g, back', -0.9, 0, 0.01, -0.2], ['lobe', 'Backscatter share', 0, 1, 0.01, 0.35]].map(k => forCall(k, 'light')),
      ...[...bare('clouddeck'), ['view', 'View', 0, 2, 1, 0], ['move', 'Camera move', 0, 4, 1, 0], ...ALBEDO_KNOBS].map(k => forCall(k, 'deck')),
    ] },
  // A test plume lit with smLight() and smPhase(); the look knobs are SmLook's.
  smoke: withScene({ name: 'Smoke', file: 'smoke.js',
    family: 'fire', dev: 'smoke', lab: ['lightAz', 'lightEl', 'dens'], off: { dens: 0 }, knobs: [
    ...bare('smoke'),
    ['lightAz', 'Light azimuth', -3.14, 3.14, 0.01, 2.6],
    ['lightEl', 'Light elevation', -0.2, 1.4, 0.01, 0.35], ['dens', 'Density', 0, 3, 0.01, 1],
  ] }, { load: () => import('./albedobench.js').then(m => m.benched('smoke')), hour: SMOKE_HOUR, own: 'Gradient', tip: 'the plume on a dark gradient.' }),
  // One slice through the baked cube, live from VOL_NOISE; the call picks the channel.
  noise: { name: 'Volume noise', file: 'volnoise.js',
    family: 'matter', scene: 'noise slice', lab: ['slice', 'tiles'], calls: [['all', 'R, G, B'], ['r', 'R billows'], ['g', 'G fine'], ['b', 'B Worley']], knobs: [
    ['slice', 'Slice', 0, 1, 0.01, 0.5],
    ['tiles', 'Tiles', 1, 4, 1, 2],
  ] },
  // Bloom, film grade and depth of field on a three.js 0.170 canvas: fxlab/postbench.js draws it.
  // The defaults are Observatory's chain; a lens blur of 0 turns the depth of field off.
  post3: withScene({ name: 'Three post', file: 'three-post.js',
    family: 'post', sheet: true, off: { strength: 0, dirt: 0, vig: 0, grain: 0, aperture: 0 }, units: { focus: [1, ' m', 1], exposure: [1, '\u00d7', 2] },
    ...fromFront(THREEPOST_FX, []) }, { load: v => (v.scene === ON_ALBEDO ? import('./albedobench.js').then(m => m.posted) : import('./postbench.js')), hour: LENS_HOUR, own: 'Night yard', tip: 'Rows of lamps on wet ground.', alone: true }),
  // One effect, two backends: fxlab/filmbench.js films one scene with either.
  // The panel shows only the knobs that the medium uses.
  film: { ...FILMED, name: 'Film', file: 'film.js',
    family: 'film', read: filmRead,
    hide: (k, v) => offScene(k, v) || filmIdle(k, v), figs: FILM_FIGS, modes: FILM_MODES,
    names: { ...FILM_FX.names, ...FILMED_NAMES },
    nameTips: { body: BODY_TIPS, stock: STOCKS.map(x => x.hint), gauge: GAUGES.map(x => x.hint), sensor: SENSORS.map(x => x.hint) },
    nameGroups: { stock: [['Motion picture', 0], ['Still photography', PHOTO_FROM]] },
    marks: { fps: RATES.map(([x, tip]) => [`${x} fps: ${tip}`, x]), shutter: ANGLES.map(([x, tip]) => [`${x}\u00b0: ${tip}`, x / 360]) },
    units: { fps: [1, ' fps', 0], shutter: [360, '\u00b0', 0], blend: [100, '%', 0], bulb: [1, ' s', 1], grainSize: [1, '\u00d7', 2], weave: [1, ' px', 1], flicker: [100, '%', 0],
      noise: [1, '\u00d7', 2], chroma: [100, '%', 0], smear: [100, '%', 0], rollShutter: [1, ' ms', 1], ...FILMED_UNITS },
    fmt: { iso: x => `${isoOf(x)}`, push: x => (x > 0 ? `+${x}` : `${x}`), ev: x => `${x > 0 ? '+' : ''}${(+x).toFixed(1)}`, temp: x => `${x > 0 ? '+' : ''}${(+x).toFixed(2)}` },
    ...fromFront(FILM_FX, [...FILMED_LAB, ...chartLab(1)], FILMED_TIPS) },
  // Probe cameras on a WebGPU canvas: fxlab/probebench.js draws them, not this bench.
  // Camera picks a look and loads its preset; Filter picks a band and loads its rows.
  // The rows are DEV_ROWS' probe groups; band rows are keyed band.<row>, apart from the camera's.
  // The filter pick is v.filter: the camera has a row named band.
  probe: { name: 'Probe camera', file: 'probecam.js',
    family: 'film', scene: 'planet and moon', dev: ['probe', 'probeTone', 'probeFilm', 'probeFaults'], load: () => import('./probebench.js'), needs: 'WebGPU', run: ['play'], off: true, read: probeRead, callLabel: 'Camera',
    calls: [['off', 'Off'], ...PROBE_LOOKS.map(l => [l.id, l.name])],
    presets: Object.fromEntries(PROBE_LOOKS.map(l => [l.id, probeFlat(l)])),
    picks: [{ key: 'filter', label: 'Filter', list: [['off', 'Off'], ...PROBE_BANDS.map(b => [b.id, b.name])], loads: Object.fromEntries(PROBE_BANDS.map(b => [b.id, Object.fromEntries(Object.entries(bandFlat(b)).map(([k, v]) => ['band.' + k, v]))])) }],
    // The camera's rows show with a camera; the filter's rows with a filter.
    hide: (k, v) => (k.startsWith('band.') ? v.filter === 'off' : v.call === 'off'),
    groups: [['Camera', 'mix'], ['Tone', 'gamma'], ['Film and scan', 'grain'], ['Faults', 'lost'], ['Filter', 'band.rR']],
    knobs: [...['probe', 'probeTone', 'probeFilm', 'probeFaults'].flatMap(m => bare(m)), ...bare('probeBand').map(([k, ...r]) => ['band.' + k, ...r])] },
  // Bounce light, contact shade and reflections in a test room (lightroom.js), on three 0.186.1.
  // The two halves run together, as in a toy: each has its own model.
  screenlight: { name: 'Screen light', file: 'screenlight-tsl.js',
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
  // Fire's fluid on a WebGPU canvas: fxlab/firebench.js draws it, not this bench.
  // The knobs are fire.u scalars at the module's defaults.
  fire: { name: 'Fire', file: 'fire.js',
    family: 'fire', scene: 'burner', load: () => import('./firebench.js'), needs: 'WebGPU', run: ['play', 'clear'], autoplay: true, knobs: [
    ['emitTemperature', 'Temperature', 0, 12, 0.1, 5.5], ['emitDensity', 'Smoke emission', 0, 16, 0.1, 7],
    ['buoyancy', 'Buoyancy', 0, 8, 0.05, 3], ['weight', 'Smoke weight', 0, 1, 0.01, 0.15],
    ['turbulence', 'Turbulence', 0, 10, 0.1, 3.2], ['vorticity', 'Vorticity', 0, 10, 0.1, 3], ['swirl', 'Swirl', 0, 4, 0.05, 0],
    ['cooling', 'Cooling', 0, 3, 0.01, 0.77], ['dissipation', 'Smoke dissipation', 0, 2, 0.01, 0.42], ['velDamping', 'Velocity damping', 0, 2, 0.01, 0.25],
    ['intensity', 'Brightness', 0, 100, 1, 40], ['glowSpread', 'Glow radius', 1, 10, 0.1, 5],
    ['shadowAbsorption', 'Shadow absorption', 0, 6, 0.05, 2], ['shadowAmbient', 'Ambient light', 0, 1, 0.01, 0.5],
    ['asymmetry', 'Phase g', -0.9, 0.9, 0.01, 0], ['powder', 'Powder effect', 0, 1, 0.01, 0.59], ['multiScattering', 'Multi-scatter', 0, 1, 0.01, 1],
    ['steps', 'March steps', 8, 48, 1, 22],
  ] },
  // Jet hover's exhaust on a WebGPU canvas (Tom, 2026-12-08: "can the jet hover be brought in the shared fx"):
  // fxlab/jetbench.js draws it. The knobs are Jet hover's Dev rows for the exhaust, with the toy's ids, ranges
  // and Tom's chosen values for the jet as defaults (2026-12-06, "new defaults for jet"; 2026-12-08: "bring in the chosen values of the jet").
  // Motion is the pick (Fast is the toy's); Grid, Soot and Show heat are buttons on the card's rows.
  jet: { name: 'Jet exhaust', file: 'jet.js',
    family: 'fire', scene: 'jet hover', load: () => import('./jetbench.js'), needs: 'WebGPU', run: ['play', 'clear'], autoplay: true,
    start: { res: 'high', soot: true, showHeat: false }, chips: JET_CHIPS, callLabel: 'Motion',
    calls: [['fast', 'Fast'], ['slow', 'Slow'], ['steady', 'Steady']],
    hide: (k, v) => !v.soot && JET_SOOT.has(k),
    units: { thr: [100, '%', 0], len: [1, ' m', 1], r0: [1, ' m', 2], spread: [1, ' m/m', 3], feather: [100, '%', 0], sLife: [1, ' s', 2] },
    tips: {
      call: 'How the gas stirs: Fast is the toy\'s, Slow rolls in big eddies, Steady barely stirs.',
      thr: 'Engine power. 45% is the toy\'s hover. The engine spools up in about 0.4 s and down in about 0.8 s.',
      len: 'How far the jet drives the gas before it runs free.',
      r0: 'The nozzle\'s radius: the width of the hot core.',
      spread: 'How fast the jet widens, in metres per metre down it.',
      feather: 'How softly the flame ends: long fades early, short holds, then cuts.',
      bright: 'The flame\'s glow.',
      heat: 'Heat fed into the jet\'s core: a hotter, longer flame.',
      speed: 'How fast the gas leaves the nozzle. Past 40 m/s it is held, or the gas breaks into puffs.',
      turb: 'How much the gas stirs.',
      dia: 'Shock diamonds: bright cells on the jet\'s axis, where the exhaust leaves faster than sound. More throttle spaces them wider.',
      sAmount: 'Soot made in the jet: the flame cools to it on the way down.',
      sDark: 'From pale steam to black soot; darker soot also hides more of what lies behind it.',
      sLife: 'About how long soot lasts before it thins away.',
      sSpeed: 'The gas\'s own clock: under 1 it rolls slower, over 1 faster.',
      sLit: 'How much the lamp under the nozzle lights the soot.',
      sGlow: 'How much young, hot gas glows.',
      gasK: 'How bright the gas draws over the scene.',
      gasBlur: 'Softens the gas, which draws at half size.',
      occK: 'How much smoke dims what lies behind it.',
      heatK: 'How much the jet\'s heat makes the air shimmer.',
      bendK: 'How far the shimmer bends what lies behind it.',
      capK: 'The most it may bend, so a long path through hot gas never tears the picture.',
      heatBlur: 'Softens the shimmer. Under 0.5 it turns to grain.',
      hFlow: 'How fast the shimmer rides the gas. 0: it stands still and only flickers.',
      shimSize: 'The size of the shimmer\'s cells.',
      flute: 'Ribs in the hot core: it bends like fluted glass.',
      fluteW: 'How wide each rib is.',
      fluteLen: 'How far down the jet the ribs reach.',
    },
    groupTips: { Jet: 'The engine.', Shape: 'The jet\'s shape.', Flame: 'How the flame looks and moves.', Soot: 'The smoke the flame leaves.', Gas: 'How the gas draws over the scene.', 'Heat haze': 'Hot air bends the light through it.' },
    callTips: { fast: 'The toy\'s: small, quick eddies.', slow: 'Big, slow rolls.', steady: 'Barely stirs.' },
    groups: [['Jet', 'thr'], ['Shape', 'len'], ['Flame', 'bright'], ['Soot', 'sAmount'], ['Gas', 'gasK'], ['Heat haze', 'heatK']], knobs: [
    ['thr', 'Throttle', 0, 1, 0.01, 0.45],
    ['len', 'Length', 0.5, 10, 0.1, 3], ['r0', 'Nozzle radius', 0.1, 1, 0.01, 0.53],
    ['spread', 'Spread', 0, 0.5, 0.005, 0], ['feather', 'Tail falloff', 0, 1, 0.01, 1],
    ['bright', 'Brightness', 0, 10, 0.05, 1], ['heat', 'Heat', 0, 10, 0.05, 1], ['speed', 'Flow speed', 0, 6, 0.05, 6],
    ['turb', 'Turbulence', 0, 6, 0.05, 0.5], ['dia', 'Shock diamonds', 0, 20, 0.05, 5],
    ['sAmount', 'Soot density', 0, 10, 0.05, 1.4], ['sDark', 'Soot absorption', 0, 4, 0.01, 0.4], ['sLife', 'Soot lifetime', 0.1, 10, 0.05, 4.2],
    ['sSpeed', 'Time scale', 0.1, 4, 0.05, 1.45], ['sLit', 'Lamp light', 0, 10, 0.05, 1], ['sGlow', 'Soot emission', 0, 10, 0.05, 4.3],
    ['gasK', 'Gas brightness', 0, 6, 0.05, 1], ['gasBlur', 'Gas blur', 0, 8, 0.05, 1], ['occK', 'Smoke occlusion', 0, 10, 0.05, 1],
    ['heatK', 'Haze density', 0, 10, 0.05, 5.65], ['bendK', 'Refraction strength', 0, 12, 0.05, 2.75], ['capK', 'Refraction limit', 0.1, 20, 0.05, 20],
    ['heatBlur', 'Haze blur', 0.5, 8, 0.05, 0.9], ['hFlow', 'Haze speed', 0, 3, 0.05, 1], ['shimSize', 'Haze cell size', 0.1, 10, 0.05, 0.1],
    ['flute', 'Flute depth', 0, 5, 0.05, 3.2], ['fluteW', 'Flute width', 0.3, 4, 0.05, 1], ['fluteLen', 'Flute length', 0.1, 1, 0.05, 0.65],
  ] },
  // Rain on a pane over the Daytime test scene; anim gives it the Play clock.
  // The knobs are the roots; a toy's call drives them through DEV_WIRES.
  glass: withScene({ name: 'Glass rain', file: 'glassrain.js',
    family: 'glass', dev: 'glass', run: ['play'], lab: ['hour'], off: { call: 'roots', wet: 0, strip: 0, dens: 0, flow: 0, fog: 0, simRain: 0, simMist: 0 }, wires: 'glass', calls: [['train', 'Train Ride'], ['window', 'Window seat'], ['roots', 'Module']],
    // Analytic is glassrain.js; Simulated is wetglass-sim.ts, from Rain on glass. Each model hides the other's rows.
    names: { pmodel: ['Analytic', 'Simulated'] },
    rehide: ['pmodel'],
    hide: (k, v) => v.pmodel ? GLASS_ROOTS.has(k) : GLASS_SIM.has(k),
    groups: [['Model', 'pmodel'], ['Pane', GLASS_ROOT_FIRST], ['Simulated pane', 'simRain']],
    tips: {
      pmodel: 'Analytic is the glassrain.js shader. Simulated is the drop model from Rain on glass: drops land, merge and run, and fog wipes clear. Drag the picture to wipe.',
      simRain: 'How fast drops land. 1 is Rain on glass\'s Rain weather.', simMist: 'How much fine spray lands. 1 is Rain on glass\'s Rain weather.', simWind: 'Wind across the pane: 0 is still air, 1 is a side window at speed.',
      simDir: 'Where the air blows, in degrees: 0 is toward the right, 90 is down, -90 is up.',
      simRes: 'How much the glass grips: clean lanes, greasy smears and dirty specks.',
      simTrail: 'How much a run lowers the grip, and how much later drops follow it.',
      simFork: 'How often a drop splits on grippy glass. More wind, wider splits.',
    },
    knobs: [
      ['pmodel', 'Pane model', 0, 1, 1, 0],
      ...bare('glass'),
      ['hour', 'Hour', 0, 24, 0.05, 19.5],
      ['simRain', 'Rain', 0, 2, 0.01, 1], ['simMist', 'Condensation', 0, 2, 0.01, 1], ['simWind', 'Wind', 0, 1, 0.01, 0],
      ['simDir', 'Wind direction', -180, 180, 1, 0], ['simRes', 'Resistance', 0, 2, 0.01, 1], ['simTrail', 'Trails', 0, 2, 0.01, 1], ['simFork', 'Trail forking', 0, 2, 0.01, 1],
    ] }, { load: () => import('./albedobench.js').then(m => m.benched('glass')), own: 'Field', tip: 'a field with street lamps.' }),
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
    family: 'sky', scene: 'road to the hills', lab: ['yaw'], off: { storm: 0, fog: 0 }, knobs: [
    ['storm', 'Storm intensity', 0, 1, 0.01, 0.2], ['fog', 'Fog', 0, 1, 0.01, 0.6],
    ['wHour', 'Hour', 4, 21, 0.01, 8.5], ['yaw', 'Yaw', -1.5, 1.5, 0.01, 0],
  ] },
  // A lake 2 m down: shared/water.js on its own WebGL2 canvas, sky from shared/sky.js.
  // The four knobs are the module's own gains, as in the All together card.
  // A live FFT ocean from shared/ocean.ts; the card's own three.js canvas.
  ocean: { name: 'Ocean', file: 'ocean.js',
    family: 'water', scene: 'open sea', load: () => import('./oceanbench.js'), run: ['play'], dragsKnobs: true, lab: ['speed', 'yaw', 'pitch', 'dist', 'fov', 'height', 'top'], knobs: [
    ['engine', 'Engine', 0, 1, 1, 0],
    ['rogue', 'Rogue waves', 0, 1, 1, 1],
    ['expo', 'Exposure', 0.3, 3, 0.05, 1],
    ['weather', 'Weather', 0, 1, 0.01, 0.85],
    ['waves', 'Wave height', 0.2, 2, 0.05, 1],
    ['chop', 'Chop', 0.2, 2, 0.05, 1],
    ['lean', 'Crest lean', 0, 1, 1, 0],
    ['lulls', 'Roller lulls', 0, 1, 1, 1],
    ['foam', 'Foam', 0, 2, 0.05, 0.8],
    ['foamCrest', 'Crest foam', 0, 2, 0.05, 1],
    ['foamLull', 'Lull foam', 0, 2, 0.05, 1],
    ['foamLod', 'Foam detail', 0.25, 3, 0.05, 1],
    ['speed', 'Speed', 0.2, 3, 0.05, 1],
    ['hour', 'Hour', 5, 21, 0.1, 14],
    ['clear', 'Clear sky', 0, 1, 0.01, 0],
    ['deep', 'Water depth', 0.3, 3, 0.05, 1],
    ['palette', 'Palette', 0, 6, 1, 0],
    ['yaw', 'Yaw', -180, 180, 1, 0],
    ['pitch', 'Pitch', 2, 80, 1, 6],
    ['dist', 'Distance', 30, 900, 5, 45],
    ['fov', 'Field of view', 20, 90, 1, 42],
    ['height', 'Look at height', -5, 60, 1, 8],
    ['top', 'Top down', 0, 1, 1, 0],
    ['mesh', 'Sea mesh', 0, 1, 1, 0],
    ['curve', 'Horizon curve', 0, 1, 1, 0],
    ['sim', 'Foam model', 0, 2, 1, 0],
    ['simSize', 'Sim reach', 0, 3, 1, 1],
    ['simCells', 'Sim detail', 0, 3, 1, 1],
    ['simLife', 'Sim life', 1, 20, 0.5, 4],
    ['spray', 'Spindrift', 0, 1, 1, 1],
    ['fp_rollerCaps', 'Roller caps', 0, 2, 0.05, 0],
    ['fp_foldWash', 'Fold wash', 0, 2, 0.05, 1],
    ['fp_oldFoam', 'Old foam', 0, 2, 0.05, 1],
    ['fp_fieldFoam', 'Field foam', 0, 2, 0.05, 1],
    ['fp_spume', 'Spume', 0, 2, 0.05, 0],
    ['fp_headCaps', 'Head caps', 0, 2, 0.05, 1],
    ['fp_headFroth', 'Head froth', 0, 2, 0.05, 1],
    ['fp_headOld', 'Head old foam', 0, 2, 0.05, 0],
    ['fp_laceHoles', 'Lace holes', 0, 1, 0.05, 0],
    ['fp_veil', 'Milky veil', 0, 2, 0.05, 1],
    ['legs', 'Rig legs', 0, 1, 1, 0],
    ['domain', 'Domain', 0, 4, 1, 3],
    ['grid', 'Grid', 0, 4, 1, 3],
    ['jacobi', 'Solver steps', 4, 40, 2, 16],
    ['eps', 'Eddies', 0, 6, 0.1, 2],
    ['life', 'Foam life', 2, 40, 1, 10],
    ['drift', 'Drift', 0, 3, 0.05, 1],
    ['legR', 'Leg radius', 1, 8, 0.1, 3.6],
  ],
  // The sea is shared/waterscape.ts; its optional layers are Flare stack's own modules.
  names: { engine: ['Ours', 'Storm Passage'], mesh: ['Disc', 'Square'], lean: ['Off', 'On'], palette: ['Lab', 'Channel', 'North Sea', 'Atlantic', 'Mediterranean', 'Arctic', 'Tropical'], sim: ['Analytic', 'Field', 'Fluid'], simSize: FOAMFIELD_SIZES.map(m => `${m} m`), simCells: FOAMFIELD_CELLS.map(c => `${c} cells`), legs: ['Off', 'On'], spray: ['Off', 'On'], domain: FOAM_SIZES.map(m => `${m} m`), grid: FOAM_CELLS.map(c => `${c} cells`) },
  units: { hour: [1, ' h', 1] },
  checks: ['rogue', 'lean', 'lulls', 'spray', 'legs', 'curve', 'top'],
  rehide: ['engine', 'legs', 'sim'],
  hide: (k, v) => (v.engine ? !STORM_ROWS.has(k) : (k === 'rogue' || k === 'expo')) || (FOAM_ROWS.has(k) && v.sim < 2) || (k === 'legR' && (v.sim < 2 || !v.legs)) || (SIM_ROWS.has(k) && !v.sim),
  groups: [['Sea', 'engine'], ['Sky and light', 'hour'], ['View', 'yaw'], ['Foam model', 'sim'], ['Foam layers', 'spray'], ['Foam parts: brightness, 0 is off', 'fp_rollerCaps'], ['Foam fluid', 'legs']],
  tips: {
    engine: 'Ours: the sea built here (rollers, FFT, foam models). Storm Passage: Heldeneye\'s sea, ported as it is (shared/stormsea.ts): three wave bands, a rogue wave train, its own sky and spray.',
    rogue: 'Storm Passage only. A train of rogue fronts, each over 100 m tall, every 5 to 8 km.',
    expo: 'Storm Passage only. Scales the light before the grade; 1 is the source.',
    weather: 'Dry to storm: it sets the wind, the swell, the breaking and the cloud. The top quarter turns the sea brutal.', waves: 'Scales the big rollers, as a multiple of the weather\'s own height.', chop: 'Scales the short, steep waves on top.', lean: 'Crests lean ahead by their height, more on a steep sea. After Buoy Business.', foam: 'How much white water the breaking and the folds lay.', speed: 'How fast sea time runs while Play runs.',
    hour: 'The hour: the sun\'s height and bearing, and the sky\'s colour. The water\'s light follows.', clear: 'Clears the cloud: 1 is a blue sky, 0 is the weather\'s own cover.', deep: 'How bright the water is under the surface: low is ink, high is a lagoon.',
    foamCrest: 'Foam where water breaks: the big rollers\' caps, the small whitecaps and the crest heads.',
    foamLull: 'Foam that stays behind: the rollers\' trails, the Field\'s laid foam, old whitecap foam and spume. 0 clears the water between the crests.',
    foamLod: 'How far the foam keeps its detail: lace, fine bubbles, crest heads and breaking rollers. 2 reaches twice as far; 0.5 half as far and cheaper.',
    lulls: 'The big rollers dip and rise along their crests. Off: every roller stands full height along its whole crest.',
    top: 'Looks straight down, as a map; Distance sets the height. The foam and wave patterns show flat.',
    mesh: 'Disc: rings round the centre of the card. Square: nested squares that follow the eye, each twice as coarse.',
    curve: 'Drops the far water by the earth\'s curve, so the horizon sits below the eye.',
    fp_rollerCaps: 'The big rollers\' breaking caps, where the sea\'s own peaks ride their crests. Crest foam.',
    fp_foldWash: 'The soft, milky wash where the small waves fold. Lull foam.',
    fp_oldFoam: 'The soft foam the folds leave behind, from the foam memory (2.6 m pixels). Lull foam.',
    fp_fieldFoam: 'The foam the Field model lays where crests break. Field only. Lull foam.',
    fp_spume: 'Long streaks the wind tears off, top quarter of Weather only. Lull foam.',
    fp_headCaps: 'The crisp white tops where the small waves crowd. Crest foam.',
    fp_headFroth: 'The lacy froth on the crest tops. Crest foam.',
    fp_headOld: 'Old foam that drains into a net round the heads. Crest foam.',
    fp_laceHoles: 'Dark water holes that break the near foam into a net. Not a source: it takes foam away.',
    fp_veil: 'The pale tint under the surface round any foam. Not foam itself.',
    palette: 'The sea\'s colours, after Buoy Business: deep water and the light through the waves. Lab is the card\'s own.',
    yaw: 'Turn round the rig. Dragging the picture turns it too; a double click resets the view.', pitch: 'How high the eye stands above the water, as an angle.', dist: 'How far the eye stands from the rig. The wheel moves it too.', fov: 'The lens: low is long and flat, high is wide and steep.', height: 'The height of the point the eye looks at.',
    sim: 'Analytic draws the roller foam as a fixed pattern. Field lays it where a crest breaks, in squares round the eye, and lets it stay, drift and fade (shared/foamfield.ts). Fluid adds a flow: in its square round the rig the foam swirls, gathers and streams downwind (shared/foamfluid.ts), and the field carries on beyond it.',
    simSize: 'The finest square round the eye, in metres. Two wider squares, four times each, reach further out.',
    simCells: 'Cells along one side of every square. More cells make finer foam and cost more.',
    simLife: 'Seconds the foam takes to fade: the length of a trail. A crest runs about 15 m a second, so 4 s leaves 60 m.',
    legs: 'Four posts stand in the fluid: it parts round them, breaks white on them and sheds eddies downwind.',
    spray: 'Breaking crests near the eye throw spray, and in a gale the wind tears spindrift off them (shared/seasplash.ts). It runs while Play runs. Rig legs throw their own impact spray, with Spindrift on or off.',
    domain: 'The square of sea the fluid covers, round the rig. Smaller is finer water: a cell is the domain divided by the grid.',
    grid: 'Cells along one side of the fluid. More cells cost more, four times for each doubling; 1024 is heavy.',
    jacobi: 'Pressure solver steps each frame. Fewer is faster and lets the flow squeeze; more keeps it clean round the legs. Always even.',
    eps: 'How hard the eddies are kept spinning: 0 is smooth flow, high is churned.', life: 'Seconds of sea time the foam takes to fade.',
    drift: 'How fast the surface carries the foam down the wind, as a multiple of the weather\'s own.', legR: 'The legs\' radius in metres: the posts and the water they part.',
  } },
  water: { name: 'Water', file: 'water.js',
    family: 'water', scene: 'lake', load: () => import('./waterbench.js'), run: ['play'], lab: ['hour'], knobs: [
    ['swell', 'Swell slope', 0, 0.04, 0.001, 0.012],
    ['chop', 'Chop slope', 0, 0.4, 0.01, 0.16],
    ['sets', 'Wave grouping', 0, 1, 0.05, 0.35],
    ['rings', 'Rain ripples', 0, 1, 0.05, 0],
    ['hour', 'Hour', 0, 24, 0.01, 8.5],
  ] },
  // Wind farm's fog march on a night sea; the knobs scale fvSea() and feed fvMarch() and fvLight().
  fog: { name: 'Fog volume', file: 'fogvolume.js',
    family: 'sky', scene: 'night sea', load: () => import('./fogbench.js'), run: ['play'], off: { fog: 0, flash: 0 }, lab: ['height', 'expo'], knobs: [
    ['fog', 'Density', 0, 4, 0.01, 1],
    ['top', 'Fog top', 20, 600, 1, 320],
    ['steps', 'Steps', 2, 16, 1, 16],
    ['sun', 'Sun in-scatter', 0, 4, 0.01, 1],
    ['flash', 'Flash', 0, 1, 0.01, 0],
    ['wind', 'Wind speed', 0, 60, 0.5, 15],
    ['height', 'Camera height', 2, 200, 1, 10],
    ['expo', 'Exposure', 0.2, 6, 0.01, 1.1],
  ], units: { top: [1, ' m', 0], wind: [1, ' m/s', 1], height: [1, ' m', 0] },
  tips: {
    fog: 'Scales the extinction from fvSea(): banks a few km wide, and mist on the water.',
    top: 'The height where the fog stops. Above it the march skips ahead.',
    steps: 'March steps per ray, at most 16. Fewer is cheaper and grainier.',
    sun: 'The glow round the low sun ahead, through the fog.',
    flash: 'Light from inside the fog, as from a flash or a lamp.',
    wind: 'How fast the banks drift while Play runs.',
    height: 'The camera\'s height over the sea.',
    expo: 'Exposure into the ACES output curve. 1.1 matches Wind farm\'s sea shot.',
  } },
  // Rushing fog: RUSH_FOG from fogvolume.js on its own WebGL2 canvas. The call is the toy: its scene, light and values.
  rushfog: { name: 'Rushing fog', file: 'fogvolume.js',
    family: 'sky', scene: 'toy scenes', dev: 'rushfog', load: () => import('./rushbench.js'), run: ['play', 'gust'],
    off: { puff: 0, drift: 0, curtain: 0, bank: 0, gustAmp: 0 }, lab: ['wind', 'angle', 'gustAmp', 'light', 'lamp', 'expo'],
    calls: [['whiteout', 'Whiteout'], ['window', 'Window seat']],
    presets: {
      whiteout: { ...RUSH, ...FX_PRESETS.whiteout.rushfog, wind: 12, angle: 166, light: 1, lamp: 0.6, expo: 3 },
      window: { ...RUSH, ...FX_PRESETS.window.rushfog, wind: 80, angle: 180, light: 1, lamp: 0.3, expo: 0.7 },
    },
    groups: [['Air', 'wind'], ['Light', 'light'], ['Layers', 'puff'], ['March', 'size']],
    knobs: [
      ['wind', 'Wind speed', 0, 120, 0.5, 12], ['angle', 'Flow direction', 0, 360, 1, 166], ['gustAmp', 'Gust strength', 0, 2, 0.01, 1],
      ['light', 'Ambient light', 0, 4, 0.01, 1], ['lamp', 'Lamp', 0, 3, 0.01, 0.6], ['expo', 'Exposure', 0.2, 12, 0.01, 3],
      ...bare('rushfog'),
    ],
    units: { wind: [1, ' m/s', 1], angle: [1, '\u00b0', 0] },
    tips: {
      wind: 'How fast the air passes the eye while Play runs.', angle: 'The way the air moves, round the vertical.',
      gustAmp: 'The strength of a gust front. Gust sends one across.',
      light: 'The scene\u2019s ambient light, which the fog takes.', lamp: 'The pole lamp, or the wing\u2019s nav light.',
      expo: 'Exposure into the ACES output curve.',
      ...Object.fromEntries(DEV_ROWS.rushfog.rows.map(r => [r[0], r[6]])),
    } },
  // Its WebGPU twin: makeRushFog() on three 0.186.1, with the fog's own depth, half-size march and blend.
  // Whiteout is the card above, number for number; Depanneur is a street at night with that toy's values.
  rushgpu: { name: 'Rushing fog WebGPU', file: 'fogvolume-tsl.js',
    family: 'sky', scene: 'toy scenes', dev: ['rushfog', 'rushbody'], load: () => import('./rushgpubench.js'), run: ['play', 'gust'],
    off: true, lab: ['wind', 'angle', 'gustAmp', 'light', 'lamp', 'expo'], read: backendRead,
    calls: [['depanneur', 'D\u00e9panneur'], ['whiteout', 'Whiteout']],
    presets: {
      depanneur: { ...RUSH, ...BODY, ...FX_PRESETS.depanneur.rushfog, ...FX_PRESETS.depanneur.rushbody, wind: 8, angle: 14, light: 1, lamp: 1, expo: 1.6 },
      whiteout: { ...RUSH, ...BODY, ...FX_PRESETS.whiteout.rushfog, wind: 12, angle: 166, light: 1, lamp: 0.6, expo: 3 },
    },
    groups: [['Air', 'wind'], ['Light', 'light'], ['Layers', 'puff'], ['March', 'size'], ['Bodies', 'part']],
    knobs: [
      ['wind', 'Wind speed', 0, 120, 0.5, 8], ['angle', 'Flow direction', 0, 360, 1, 14], ['gustAmp', 'Gust strength', 0, 2, 0.01, 1],
      ['light', 'Ambient light', 0, 4, 0.01, 1], ['lamp', 'Lamp', 0, 3, 0.01, 1], ['expo', 'Exposure', 0.2, 12, 0.01, 1.6],
      ...bare('rushfog'), ...bare('rushbody'),
    ],
    units: { wind: [1, ' m/s', 1], angle: [1, '\u00b0', 0] },
    tips: {
      wind: 'How fast the air passes the eye while Play runs.', angle: 'The way the air moves, round the vertical.',
      gustAmp: 'The strength of a gust front. Gust sends one across.',
      light: 'The scene\u2019s ambient light, which the fog takes.', lamp: 'The lamps and the lit window.',
      expo: 'Exposure into the ACES output curve.',
      ...Object.fromEntries([...DEV_ROWS.rushfog.rows, ...DEV_ROWS.rushbody.rows].map(r => [r[0], r[6]])),
    } },
  // Light as waves: shared/photon2d.js on its own WebGL2 canvas. The call is the scene.
  photon2d: { name: 'Photon2D', file: 'photon2d.js',
    family: 'matter', scene: 'optics table', dev: 'photon2d', load: () => import('./photonbench.js'), lab: ['light', 'nm'],
    calls: [['prism', 'Prism'], ['slit', 'Slit'], ['double', 'Double slit']],
    names: { light: ['White', 'One wavelength'], view: PHOTON_VIEWS }, units: { nm: [1, ' nm', 0] },
    hide: (k, v) => k === 'nm' && !v.light, rehide: ['light'],
    groups: [['Light', 'light'], ['Solver', 'cellsPerWave']],
    knobs: [['light', 'Light', 0, 1, 1, 0], ['nm', 'Wavelength', 400, 700, 1, 550], ...bare('photon2d')],
    tips: {
      light: 'White combines nine wavelengths in three steps.',
      nm: 'The one wavelength that runs.',
      ...Object.fromEntries(DEV_ROWS.photon2d.rows.map(r => [r[0], r[6]])),
    } },
  // The CRT tube face on its own WebGL2 canvas. The call is the toy: its look and phosphor.
  crt: { name: 'CRT screen', file: 'crtscreen.js',
    family: 'film', scene: 'tube face', dev: 'crt', load: () => import('./crtbench.js'), run: ['play'],
    off: { warp: 0, fill: 0, fringe: 0, mask: 0, scan: 0, haloNear: 0, haloWide: 0, echo: 0, mono: 0, vig: 0, sheen: 0, roll: 0, dust: 0, smudge: 0, ghost: 0 },
    calls: [['scope', 'Oscilloscope'], ['sonar', 'Sonar']],
    presets: { scope: { ...CRT }, sonar: { ...CRT, ...FX_PRESETS.sonar.crt } },
    checks: ['fill', 'mono'],
    groups: [['Face', 'warp'], ['Raster', 'mask'], ['Light', 'hud'], ['Falloff', 'vig'], ['Glass', 'dust'], ['Trail', 'ghost']],
    knobs: bare('crt'),
    tips: Object.fromEntries(DEV_ROWS.crt.rows.map(r => [r[0], r[6]])) },
  // Play of colour on a cabochon: shared/opal.js on its own WebGL2 canvas. A stone loads its numbers into the roots.
  opal: { name: 'Opal', file: 'opal.js',
    family: 'matter', scene: 'cabochon', dev: 'opal', load: () => import('./opalbench.js'), dragsKnobs: true, off: { play: 0 }, lab: ['tiltX', 'tiltY', 'lamp'], names: { stone: OPAL_STONE_IDS.map(id => OPAL_STONES[id].label) },
    loads: { stone: OPAL_STONE_IDS.map(id => opalLook(id)) },
    groups: [['Stone', 'stone'], ['View', 'tiltX'], ['Opal', 'play']],
    knobs: [
      ['stone', 'Stone', 0, OPAL_STONE_IDS.length - 1, 1, 0],
      ['tiltX', 'Tilt x', -0.45, 0.45, 0.01, 0.1], ['tiltY', 'Tilt y', -0.45, 0.45, 0.01, -0.15], ['lamp', 'Lamp', 0, 1, 0.01, 0.4],
      ...bare('opal'),
    ],
    tips: {
      stone: 'Five kinds of opal. Picking one loads its numbers into the rows below.',
      tiltX: 'Tilts the stone toward or away from you. Dragging the picture tilts it too.', tiltY: 'Tilts the stone sideways.',
      lamp: 'Moves the soft box from behind left to behind right.',
    } },
  // Instanced drops cross one lamp's beam; the knobs are PfPreset's.
  // A kind loads its PF_KINDS preset; Drops and Light take its count and gain.
  precip: withScene({ name: 'Precip', file: 'precipfield.js',
    family: 'sky', dev: 'precip', run: ['play'], start: { call: 'snow' }, off: { gain: 0 }, lab: ['focus', 'aper'],
    marks: Object.fromEntries(Object.keys(PF_SNOW).map(k => [k, [['PF_SNOW', PF_SNOW[k]], ['PF_RAIN', PF_RAIN[k]]]])), callLabel: 'Kind',
    calls: Object.keys(PF_KINDS).filter(k => k !== 'none').map(k => [k, k[0].toUpperCase() + k.slice(1)]),
    presets: Object.fromEntries(Object.entries(PF_KINDS).map(([k, p]) => [k, { ...p, count: Math.round(PF_N * p.count) }])),
    knobs: [
      ...bare('precip'),
      ['count', 'Particle count', 500, 20000, 100, PF_N * PF_KINDS.snow.count], ['gain', 'Light gain', 0, 3, 0.01, PF_KINDS.snow.gain],
      ['focus', 'Focus (m)', 1, 12, 0.1, 4], ['aper', 'Aperture', 0, 0.03, 0.0005, 0.008],
    ] }, { load: () => import('./albedobench.js').then(m => m.benched('precip')), hour: LENS_HOUR, own: 'Night street', tip: 'one lamp on a dark street.' }),
};
// The operator films the Albedo scene through the whole Lens and the whole Film.
Object.assign(BENCH, { operator: operatorCard(BENCH.lens, BENCH.film, bare) });
