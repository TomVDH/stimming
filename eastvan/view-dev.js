// The View's tunable values, and their rows for the shared Dev sheet.
// It loads no renderer, so the page can build its bar before the View loads.
import { fxPreset } from '../shared/fx-presets.js';
import { fxRows } from '../shared/fxrows.js';
import { CLOUDDECK_FX } from '../shared/clouddeck-fx.js';
import { DAYTIME_FX } from '../shared/daytime-fx.js';
import { FARLIGHTS_FX } from '../shared/farlights-fx.js';
import { GRADE_FX } from '../shared/grade-fx.js';
import { REFLECTPROBE_FX } from '../shared/reflectprobe-fx.js';
import { GI_FX, SCREENLIGHT_FX, SSR_FX } from '../shared/screenlight-fx.js';
import { filmRows } from '../shared/film-dev.js';
import { THREEPOST_FX } from '../shared/threepost-fx.js';
import { SURFACES_FX } from '../shared/surfaces-fx.js';
import { WATER_FX } from '../shared/water-fx.js';
import { PRECIP_FX } from '../shared/precip-fx.js';
import { FOG_FX } from '../shared/fog-fx.js';
import { pfProfile } from '../shared/precipfield.js';
import { weatherSheet, weatherTuning } from '../shared/weather-tuning.js';
import { airOver, inletFog, SKIES } from './weather.js';
import { TRAFFIC, TRAFFIC_ROWS } from '../shared/trafficsim.js';
import { VEHICLES_FX } from '../shared/vehicles/vehicles-fx.js';

/** A module's defaults, then the toy's preset, then this place's own values. */
const start = (fx, own = {}) => ({ ...fx.defaults, ...fxPreset('eastvan', fx.id), ...own });

/** The camera: bearing and pitch in degrees, lens in mm; metres down the alley, to its right and up. blender/build.py holds the same view. */
export const CAMERA = { bearing: 293, pitch: 2, lens: 28, ahead: 0, side: 0, lift: 0 };
/** How far each value goes. blender/cut.py keeps what these places see. */
export const REACH = { bearing: [238, 344], pitch: [-24, 24], lens: [18, 135], ahead: [-1.5, 18], side: [-1.3, 2.4], lift: [-1.3, 4] };
/** Places worth a look. */
export const SHOTS = {
  alley: { bearing: 293, pitch: 2, lens: 28, ahead: 0, side: 0, lift: 0 }, roofs: { bearing: 289, pitch: -2, lens: 40, ahead: 2, side: 0, lift: 3.6 },
  downtown: { bearing: 285, pitch: 1, lens: 90, ahead: 0, side: 0, lift: 0.6 }, lane: { bearing: 273, pitch: -1, lens: 50, ahead: 6, side: 1, lift: -0.4 }, port: { bearing: 312, pitch: 1.5, lens: 70, ahead: 0, side: -0.6, lift: 1.6 },
};
/** The light at the golden hour. Each other hour moves from there. */
export const LIGHT = { fill: 2.2, lamps: 1.7, windows: 1.35, haze: 0.006, hazeKm: 0.9, air: 0.045 };
/** The shared Grade: tone mapping and colour, at the golden hour. curve 7 is AgX. */
export const GRADE = start(GRADE_FX, { curve: 7, ev: -0.9, contrast: 1.16, sat: 1.1, temp: -52, tint: 8, dither: 1 });
/** The haze in layers, on top of Low air. low: per km at sea level, thinner with height; top: metres for that.
 * banks: slow drifting haze that the sun lights; cover: how much of the air it fills; bankTop: its height; drift: m/s. */
export const HAZE = { low: 0.22, top: 38, banks: 0.35, cover: 0.55, bankTop: 34, drift: 1.6 };
export const TIME = start(DAYTIME_FX);
/** The View puts its own change(bag, key) here once it stands. */
export const VIEW = { change() {}, shoot() {}, film: null, moving: false };
export const viewFog = fog => inletFog(fog, HAZE, VIEW.moving);
// East Van's near air is a height layer. The inlet has its own distant fog banks.
export const viewAir = (storm, fog) => ({
  ...airOver(storm, fog), haze: LIGHT.haze / 0.06, sunK: 1, fogD: HAZE.low / 1000, fogH: HAZE.top,
  vis: Math.min(100000, 3000 / HAZE.low),
});
export const WEATHER = weatherTuning([
  { fx: CLOUDDECK_FX, defaults: start(CLOUDDECK_FX, { base: 1.1, top: 3.2, dens: 11, pattern: 3 }) },
  { fx: PRECIP_FX },
  { fx: FOG_FX, only: ['puff', 'bank', 'cover', 'size', 'curtain', 'drift', 'driftH', 'driftRun', 'low', 'swell', 'swellSize', 'part', 'body', 'aloft', 'near', 'far', 'steps', 'tail', 'tailSteps'],
    ranges: { bank: [0, 0.04, 0.0001], puff: [0, 0.04, 0.0001], near: [0, 2000, 1], far: [2100, 8000, 10], tail: [0, 24000, 10], low: [0, 200, 1], swellSize: [4, 1000, 1] } },
  { fx: WATER_FX, only: ['rain', 'ringSize'], defaults: { ringSize: 0.2 } },
], { air: viewAir, fog: viewFog, profile: pfProfile, atmosphere: true, ground: true, transition: true, sequence: true });
const querySky = new URLSearchParams(globalThis.location?.search).get('sky');
export const SKY = WEATHER.load({ ...SKIES.clear, ...fxPreset('eastvan', 'skyweather'), ...SKIES[querySky] });
export const WEATHER_SHEET = weatherSheet(WEATHER, SKY, () => VIEW.change(SKY, 'weather'));
export const SURFACES = start(SURFACES_FX);
export const SHADE = start(GI_FX);
/** Trial (stimming-ivh5): the sedan's shine and metal. It goes when Tom has picked the values. */
export const CAR_TRIAL = { coat: 0.45, haze: 0.14, metal: 1, soft: 0.37, paneShine: 2.2, paneMetal: 0, paneSoft: 0.1, paneDark: 0.3 };
const TRIAL_ROWS = [
  ['coat', 'Paint: shine', 0, 1, 'How strong the clear coat over the paint is.'], ['haze', 'Paint: haze in the shine', 0, 0.6, 'How blurred the shine is. 0 is a new coat.'],
  ['metal', 'Paint: metal', 0, 1, '1 is metallic paint, 0 a plain green.'], ['soft', 'Paint: softness', 0.18, 0.8, 'How wide the light spreads in the metal.'],
  ['paneShine', 'Windows: shine', 0, 5, 'How strongly the windows mirror.'], ['paneMetal', 'Windows: metal', 0, 1, 'Makes the glass a dark mirror.'],
  ['paneSoft', 'Windows: softness', 0, 0.6, 'How blurred the reflection in the windows is.'], ['paneDark', 'Windows: darkness', 0, 1, 'How much the glass hides the cabin.'],
];
/** What the green sedan mirrors. */
export const PROBE = start(REFLECTPROBE_FX);
export const MIRROR = start(SSR_FX, { res: 0.5, reach: 25, quality: 0.2, denoise: 0 });
/** The lens: far things soften a little. far: the blur at infinity in thousandths of the picture's height; focus: metres that stay sharp. */
export const FOCUS = { far: 1.0, focus: 140 };
export const LAMPS = start(FARLIGHTS_FX);
export const BLOOM = start(THREEPOST_FX);
/** film: the shared Film over the picture. flare: the sun and the street lamps flare in the lens. */
export const LOOK = { film: true, flare: true, bloom: true, bounce: false };
/** cars: how many cars come by. speed: how fast they drive. 1 is real for both. */
export const FLOW = { cars: 1, speed: 1 };
export const SPRINGS = start(VEHICLES_FX);
const spot = new URLSearchParams(globalThis.location?.search).get('spot');
export const SEDAN = {
  spot: /^(?:[0-9]|1[0-7])$/.test(spot) ? Number(spot) : Math.floor(Math.random() * 18),
  drive: spot === 'drive' || spot === '18',
};
function setSedan(drive) {
  SEDAN.drive = drive;
  VIEW.change(SEDAN, 'drive');
}

/** What stands in the scene. Each key is a set of parts in the packed file, or a car. */
export const SCENE = { sedan: true, pickup: true, bins: true, junk: false, tent: false, weeds: true, petals: true, lanePetals: false, patches: false, lines: true, drops: false };
const NAMES = { sedan: 'Green sedan', pickup: 'Pickup', bins: 'Bins and bags', junk: 'Junk', tent: 'Torn tent', weeds: 'Tall grass and weeds', petals: 'Petals on the grass', lanePetals: 'Petals on the lane', patches: 'Asphalt patches', lines: 'Power lines', drops: 'Wires to the houses' };

const own = (bag, id, group) => ([key, label, min, max, step, unit, hint]) => ({
  type: 'slider', id: `${id}.${key}`, group, label, hint, min, max, step, value: bag[key], unit, persist: true,
  onInput: v => { bag[key] = v; VIEW.change(bag, key); },
});
const shared = (fx, bag, options) => fxRows(fx, bag, key => VIEW.change(bag, key), options);
/** Puts whole groups of rows in the order of names. */
const inOrder = (rows, names) => [...rows].sort((a, b) => names.indexOf(a.group) - names.indexOf(b.group));
/** Small modules keep all their rows in one group, under the module's own name. */
const one = (fx, bag, options, group = fx.group) => shared(fx, bag, options).map(r => ({ ...r, group }));
const deg = [1, '°', 1], times = [1, '×', 2], none = [1, '', 2];

/** All rows, with the place's own groups first. */
export const viewRows = () => [
  { type: 'choice', id: 'shot', group: 'Camera', label: 'Shot', hint: 'Jumps to a view. W A S D walk, Q and E go down and up, Shift is faster; drag looks round, the wheel changes the lens.', value: '', persist: false,
    options: [['alley', 'Alley'], ['lane', 'Lane'], ['roofs', 'Roofs'], ['downtown', 'Downtown'], ['port', 'Port']].map(([value, label]) => ({ value, label })), onPick: v => VIEW.shoot(SHOTS[v]) },
  ...[['ahead', 'Forward', 0.05, [1, ' m', 2], 'Walks down the alley.'], ['side', 'Right', 0.05, [1, ' m', 2], 'Steps to the right side of the alley.'], ['lift', 'Height', 0.05, [1, ' m', 2], 'Lifts the eye. 0 is a person who stands.'], ['bearing', 'Bearing', 0.5, deg, 'Where the camera looks. 270 is west.'], ['pitch', 'Pitch', 0.1, deg, 'Up or down.'], ['lens', 'Lens', 1, [1, ' mm', 0], 'A long lens brings downtown nearer.']]
    .map(([key, label, step, unit, hint]) => [key, label, ...REACH[key], step, unit, hint]).map(own(CAMERA, 'cam', 'Camera')),
  { type: 'button', id: 'cam-copy', group: 'Camera', label: 'This view', text: 'Copy', hint: 'Copies the camera as JSON.', onClick: () => navigator.clipboard?.writeText(JSON.stringify(Object.fromEntries(Object.entries(CAMERA).map(([k, v]) => [k, +v.toFixed(2)])))) },
  { type: 'slider', id: 'sedan.spot', group: 'Green sedan', label: 'Parking spot', min: 0, max: 17, step: 1, value: SEDAN.spot, persist: false,
    hint: '0–15 alternate right and left in pairs, nearest first. Odd numbers turn the car around. 16 and 17 use the lawn pad.',
    onInput: v => { SEDAN.spot = v; setSedan(false); } },
  { type: 'button', id: 'sedan.drive', group: 'Green sedan', label: 'Drive downhill', text: 'Play', hint: 'Starts again near the top and stops before the first street.', onClick: () => setSedan(true) },
  { type: 'button', id: 'sedan.park', group: 'Green sedan', label: 'Back to spot', text: 'Park', onClick: () => setSedan(false) },
  ...shared(VEHICLES_FX, SPRINGS, { only: ['rate', 'damp', 'high'] }),
  ...TRIAL_ROWS.map(([key, label, min, max, hint]) => own(CAR_TRIAL, 'trial', 'Green sedan: trial look')([key, label, min, max, 0.01, none, hint])),
  { type: 'button', id: 'trial-copy', group: 'Green sedan: trial look', label: 'These values', text: 'Copy', hint: 'Copies the trial values as JSON.', onClick: () => navigator.clipboard?.writeText(JSON.stringify(CAR_TRIAL)) },
  ...one(REFLECTPROBE_FX, PROBE),
  ...[['film', 'Film', 'Thirty frames a second, a light blend, grain and halation. Its medium stands in Film: Medium.'], ['flare', 'Lens flare', 'The sun and the street lamps flare in the lens.'], ['bloom', 'Bloom', 'Bright things glow.'], ['bounce', 'Bounce light', 'Light that walls and ground give each other. It costs the most, and puddles lose their mirror.']].map(([key, label, hint]) => ({ type: 'toggle', id: `look.${key}`, group: 'Switches', label, hint, value: LOOK[key], persist: true, onToggle: on => { LOOK[key] = on; VIEW.change(LOOK, key); } })),
  ...Object.keys(SCENE).map(key => ({ type: 'toggle', id: `scene.${key}`, group: 'Scene', label: NAMES[key], value: SCENE[key], persist: true, onToggle: on => { SCENE[key] = on; VIEW.change(SCENE, key); } })),
  // The picture, in the order the light goes: the tone curve, the colour, the film, the lens.
  ...shared(GRADE_FX, GRADE, { only: ['curve', 'ev', 'mid'] }),
  ...one(GRADE_FX, GRADE, { only: ['temp', 'tint', 'contrast', 'pivot', 'sat', 'vib', 'shC', 'shH', 'hiC', 'hiH', 'split'] }),
  ...inOrder(filmRows(() => VIEW.film, 'eastvan', key => VIEW.change(LOOK, key)), ['Film: Medium', 'Film: Exposure and tone', 'Film: Shutter', 'Lens: Glass', 'Lens: Diffusion and dirt', 'Lens: Lens flare']),
  ...one(THREEPOST_FX, BLOOM, { only: ['strength', 'radius', 'threshold', 'dirt'] }, 'Bloom'),
  // The light and the air.
  ...one(DAYTIME_FX, TIME, { persist: false }),
  ...[['fill', 'Sky light', 0, 4, 0.1, times, 'Light that the sky gives the shade.'], ['lamps', 'Alley lamps', 0, 5, 0.05, times, 'The street and garage lamps, and the light they lay on the ground.'], ['windows', 'Lit windows', 0, 5, 0.05, times, 'The windows with light, near and far.']].map(own(LIGHT, 'light', 'Light')),
  ...one(FARLIGHTS_FX, LAMPS),
  ...[['haze', 'Haze in the sky', 0, 0.06, 0.002, [1, ' /km', 3], 'Dust that whitens the sky by the sun.'], ['air', 'Even haze', 0, 0.2, 0.005, [1, ' /km', 3], 'Haze at every height, between here and the hills.']].map(own(LIGHT, 'light', 'Haze and distance')),
  ...[['low', 'Low haze', 0, 1, 0.01, [1, ' /km', 2], 'Haze that lies on the low ground. It hides the feet of downtown first.'], ['top', 'Low haze height', 8, 200, 1, [1, ' m', 0], 'Where the low haze thins out.'], ['banks', 'Drifting haze', 0, 2, 0.05, times, 'Slow banks of haze that the sun and the town light up.'], ['cover', 'Drifting haze, spread', 0, 1, 0.01, [100, ' %', 0], 'How much of the air the banks fill.'], ['bankTop', 'Drifting haze height', 8, 150, 1, [1, ' m', 0], 'Where the banks thin out.'], ['drift', 'Drift speed', 0, 12, 0.2, [1, ' m/s', 1], 'How fast the banks move.']].map(own(HAZE, 'air', 'Haze and distance')),
  ...[['far', 'Distance blur', 0, 6, 0.05, [1, ' ‰', 2], 'How soft the far city is, in thousandths of the picture height.'], ['focus', 'Sharp up to', 5, 1500, 5, [1, ' m', 0], 'Nearer things stay sharp. The blur grows from here on.']].map(own(FOCUS, 'focus', 'Haze and distance')),
  ...WEATHER_SHEET.rows,
  // What moves, and what things are made of.
  ...[['cars', 'Cars', 0, 8, 0.25, times, 'How many cars come by. 1 is real for the hour.'], ['speed', 'Speed', 0.4, 1.6, 0.05, times, 'How fast they drive. 1 is real.']].map(own(FLOW, 'flow', 'Traffic')),
  ...TRAFFIC_ROWS.map(([key, label, min, max, step]) => own(TRAFFIC, 'drivers', 'Traffic')([key, label, min, max, step, none])),
  ...shared(SURFACES_FX, SURFACES),
  // The knobs of the two engines that show in this scene. The denoisers keep the values of their cards.
  ...one(GI_FX, SHADE, { only: ['gScale', 'gRadius', 'gThick', 'giAmt', 'radius', 'thick', 'taa'] }, SCREENLIGHT_FX.group),
  ...one(SSR_FX, MIRROR, { only: ['amount', 'reach', 'edge', 'quality', 'res', 'blur'] }, SCREENLIGHT_FX.group),
];

const BAGS = { scene: SCENE, cam: CAMERA, light: LIGHT, [GRADE_FX.id]: GRADE, air: HAZE, focus: FOCUS, look: LOOK, flow: FLOW, drivers: TRAFFIC, [VEHICLES_FX.id]: SPRINGS, [FARLIGHTS_FX.id]: LAMPS, [THREEPOST_FX.id]: BLOOM, [SURFACES_FX.id]: SURFACES, [GI_FX.id]: SHADE, [SSR_FX.id]: MIRROR, [REFLECTPROBE_FX.id]: PROBE, trial: CAR_TRIAL };
/** Puts the values that the bar kept from last time back in the bags. */
export function takeStored(ui, rows) {
  for (const { id } of rows) {
    const [mod, key] = id.split('.'), v = ui.setting(id)?.value;
    if (BAGS[mod] && v != null) BAGS[mod][key] = typeof v === 'boolean' ? v : +v;
  }
  WEATHER_SHEET.connect(ui);
}
