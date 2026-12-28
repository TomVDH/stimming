// The View's tunable values, and their rows for the shared Dev sheet.
// It loads no renderer, so the page can build its bar before the View loads.
import { fxPreset } from '../shared/fx-presets.js';
import { fxRows } from '../shared/fxrows.js';
import { CLOUDDECK_FX } from '../shared/clouddeck-fx.js';
import { DAYTIME_FX } from '../shared/daytime-fx.js';
import { FARLIGHTS_FX } from '../shared/farlights-fx.js';
import { GI_FX, SSR_FX } from '../shared/screenlight-fx.js';
import { filmRows } from '../shared/film-dev.js';
import { THREEPOST_FX } from '../shared/threepost-fx.js';
import { SURFACES_FX } from '../shared/surfaces-fx.js';
import { WATER_FX } from '../shared/water-fx.js';
import { WEATHER_FX } from '../shared/weather-fx.js';
import { TRAFFIC, TRAFFIC_ROWS } from '../shared/trafficsim.js';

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
export const LIGHT = { exposure: -0.9, contrast: 1.16, sat: 1.1, temp: -52, tint: 8, fill: 2.2, lamps: 1.7, windows: 1.35, haze: 0.006, hazeKm: 0.9, air: 0.045 };
/** The haze in layers, on top of Low air. low: per km at sea level, thinner with height; top: metres for that.
 * banks: slow drifting haze that the sun lights; cover: how much of the air it fills; bankTop: its height; drift: m/s. */
export const HAZE = { low: 0.22, top: 38, banks: 0.35, cover: 0.55, bankTop: 34, drift: 1.6 };
export const TIME = start(DAYTIME_FX);
export const SKY = start(WEATHER_FX);
export const CLOUDS = start(CLOUDDECK_FX, { base: 1.1, top: 3.2, dens: 11, pattern: 3 });
export const SURFACES = start(SURFACES_FX);
export const SHADE = start(GI_FX);
export const MIRROR = start(SSR_FX, { res: 0.5, reach: 25, quality: 0.2, denoise: 0 });
/** The lens: far things soften a little. far: the blur at infinity in thousandths of the picture's height; focus: metres that stay sharp. */
export const FOCUS = { far: 1.0, focus: 140 };
export const LAMPS = start(FARLIGHTS_FX);
export const BLOOM = start(THREEPOST_FX);
/** film: the shared Film over the picture. flare: the sun and the street lamps flare in the lens. */
export const LOOK = { film: true, flare: true, bloom: true, bounce: false };
export const RINGS = { ringSize: 0.2 };
/** cars: how many cars come by. speed: how fast they drive. 1 is real for both. */
export const FLOW = { cars: 1, speed: 1 };

/** What stands in the scene. Each key is a set of parts in the packed file, or a car. */
export const SCENE = { sedan: true, pickup: true, bins: true, junk: false, tent: false, weeds: true, petals: true, lanePetals: false, patches: false, lines: true, drops: false };
const NAMES = { sedan: 'Green sedan', pickup: 'Pickup', bins: 'Bins and bags', junk: 'Junk', tent: 'Torn tent', weeds: 'Tall grass and weeds', petals: 'Petals on the grass', lanePetals: 'Petals on the lane', patches: 'Asphalt patches', lines: 'Power lines', drops: 'Wires to the houses' };

/** The View puts its own change(bag, key) here once it stands. */
export const VIEW = { change() {}, shoot() {}, film: null };

const own = (bag, id, group) => ([key, label, min, max, step, unit, hint]) => ({
  type: 'slider', id: `${id}.${key}`, group, label, hint, min, max, step, value: bag[key], unit, persist: true,
  onInput: v => { bag[key] = v; VIEW.change(bag, key); },
});
const shared = (fx, bag, options) => fxRows(fx, bag, key => VIEW.change(bag, key), options);
/** The keys of one model of a front, less the ones that do nothing here. */
const only = (fx, model, less = []) => fx.rows.filter(r => (r[7] ?? model) === model && !less.includes(r[0])).map(r => r[0]);
const deg = [1, '°', 1], times = [1, '×', 2], none = [1, '', 2];

/** All rows, with the place's own groups first. */
export const viewRows = () => [
  { type: 'choice', id: 'shot', group: 'Camera', label: 'Shot', hint: 'Jumps to a view. W A S D walk, Q and E go down and up, Shift is faster; drag looks round, the wheel changes the lens.', value: '', persist: false,
    options: [['alley', 'Alley'], ['lane', 'Lane'], ['roofs', 'Roofs'], ['downtown', 'Downtown'], ['port', 'Port']].map(([value, label]) => ({ value, label })), onPick: v => VIEW.shoot(SHOTS[v]) },
  ...[['ahead', 'Forward', 0.05, [1, ' m', 2], 'Walks down the alley.'], ['side', 'Right', 0.05, [1, ' m', 2], 'Steps to the right side of the alley.'], ['lift', 'Height', 0.05, [1, ' m', 2], 'Lifts the eye. 0 is a person who stands.'], ['bearing', 'Bearing', 0.5, deg, 'Where the camera looks. 270 is west.'], ['pitch', 'Pitch', 0.1, deg, 'Up or down.'], ['lens', 'Lens', 1, [1, ' mm', 0], 'A long lens brings downtown nearer.']]
    .map(([key, label, step, unit, hint]) => [key, label, ...REACH[key], step, unit, hint]).map(own(CAMERA, 'cam', 'Camera')),
  { type: 'button', id: 'cam-copy', group: 'Camera', label: 'This view', text: 'Copy', hint: 'Copies the camera as JSON.', onClick: () => navigator.clipboard?.writeText(JSON.stringify(Object.fromEntries(Object.entries(CAMERA).map(([k, v]) => [k, +v.toFixed(2)])))) },
  ...Object.keys(SCENE).map(key => ({ type: 'toggle', id: `scene.${key}`, group: 'Scene', label: NAMES[key], value: SCENE[key], persist: true, onToggle: on => { SCENE[key] = on; VIEW.change(SCENE, key); } })),
  ...[['exposure', 'Exposure', -4, 3, 0.1, [1, ' EV', 1], 'How bright the picture is.'], ['contrast', 'Contrast', 0.7, 1.8, 0.02, times, 'Dark against light.'], ['sat', 'Saturation', 0, 2, 0.05, times, 'Strength of the colours.'], ['temp', 'Warmth', -120, 120, 5, [1, ' mired', 0], 'Low is cool, high is warm.'], ['tint', 'Tint', -40, 40, 1, [1, '', 0], 'Low is green, high is pink.'], ['fill', 'Sky light', 0, 4, 0.1, times, 'Light that the sky gives the shade.'], ['lamps', 'Alley lamps', 0, 5, 0.05, times, 'The street and garage lamps, and the light they lay on the ground.'], ['windows', 'Lit windows', 0, 5, 0.05, times, 'The windows with light, near and far.']].map(own(LIGHT, 'light', 'Light')),
  ...[['haze', 'Haze in the sky', 0, 0.06, 0.002, [1, ' /km', 3], 'Dust that whitens the sky by the sun.'], ['air', 'Even haze', 0, 0.2, 0.005, [1, ' /km', 3], 'Haze at every height, between here and the hills.']].map(own(LIGHT, 'light', 'Haze')),
  ...[['far', 'Distance blur', 0, 6, 0.05, [1, ' ‰', 2], 'How soft the far city is, in thousandths of the picture height.'], ['focus', 'Sharp up to', 5, 1500, 5, [1, ' m', 0], 'Nearer things stay sharp. The blur grows from here on.']].map(own(FOCUS, 'focus', 'Distance blur')),
  ...[['low', 'Low haze', 0, 1, 0.01, [1, ' /km', 2], 'Haze that lies on the low ground. It hides the feet of downtown first.'], ['top', 'Low haze height', 8, 200, 1, [1, ' m', 0], 'Where the low haze thins out.'], ['banks', 'Drifting haze', 0, 2, 0.05, times, 'Slow banks of haze that the sun and the town light up.'], ['cover', 'Drifting haze, spread', 0, 1, 0.01, [100, ' %', 0], 'How much of the air the banks fill.'], ['bankTop', 'Drifting haze height', 8, 150, 1, [1, ' m', 0], 'Where the banks thin out.'], ['drift', 'Drift speed', 0, 12, 0.2, [1, ' m/s', 1], 'How fast the banks move.']].map(own(HAZE, 'air', 'Haze')),
  ...[['cars', 'Cars', 0, 8, 0.25, times, 'How many cars come by. 1 is real for the hour.'], ['speed', 'Speed', 0.4, 1.6, 0.05, times, 'How fast they drive. 1 is real.']].map(own(FLOW, 'flow', 'Traffic')),
  ...TRAFFIC_ROWS.map(([key, label, min, max, step]) => own(TRAFFIC, 'drivers', 'Traffic')([key, label, min, max, step, none])),
  ...[['film', 'Film', 'Thirty frames a second, a light blend, grain and halation.'], ['flare', 'Lens flare', 'The sun and the street lamps flare in the lens.'], ['bloom', 'Bloom', 'Bright things glow.'], ['bounce', 'Bounce light', 'Light that walls and ground give each other. It costs the most, and puddles lose their mirror.']].map(([key, label, hint]) => ({ type: 'toggle', id: `look.${key}`, group: 'Look', label, hint, value: LOOK[key], persist: true, onToggle: on => { LOOK[key] = on; VIEW.change(LOOK, key); } })),
  ...shared(DAYTIME_FX, TIME, { persist: false }),
  ...shared(WEATHER_FX, SKY, { persist: false }),
  // The weather sets the cover and the high cloud.
  ...shared(CLOUDDECK_FX, CLOUDS, { only: CLOUDDECK_FX.rows.map(r => r[0]).filter(k => k !== 'cover' && k !== 'high') }),
  ...shared(FARLIGHTS_FX, LAMPS),
  ...shared(THREEPOST_FX, BLOOM, { only: ['strength', 'radius', 'threshold', 'dirt'] }),
  ...filmRows(() => VIEW.film, 'eastvan', () => VIEW.change(LOOK, 'film')),
  ...shared(SURFACES_FX, SURFACES),
  // AO falloff does nothing since three.js r186.
  ...shared(GI_FX, SHADE, { only: [...new Set([...only(GI_FX, 'gtao', ['gFalloff']), ...only(GI_FX, 'ssgi', ['gFalloff'])])] }),
  ...shared(SSR_FX, MIRROR, { only: only(SSR_FX, 'mirror') }),
  ...shared(WATER_FX, RINGS, { only: ['ringSize'] }),
];

const BAGS = { scene: SCENE, cam: CAMERA, light: LIGHT, air: HAZE, focus: FOCUS, look: LOOK, flow: FLOW, drivers: TRAFFIC, [CLOUDDECK_FX.id]: CLOUDS, [FARLIGHTS_FX.id]: LAMPS, [THREEPOST_FX.id]: BLOOM, [SURFACES_FX.id]: SURFACES, [GI_FX.id]: SHADE, [SSR_FX.id]: MIRROR, [WATER_FX.id]: RINGS };
/** Puts the values that the bar kept from last time back in the bags. */
export function takeStored(ui, rows) {
  for (const { id } of rows) {
    const [mod, key] = id.split('.'), v = ui.setting(id)?.value;
    if (BAGS[mod] && v != null) BAGS[mod][key] = typeof v === 'boolean' ? v : +v;
  }
}
