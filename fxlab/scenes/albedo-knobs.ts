// The Albedo scene's knobs and looks: data only, so a card's panel can read them.
import { CLOUDDECK_FX } from '../../shared/clouddeck-fx.js';
import { BAY } from '../../shared/bay-light.js';
import { fxPreset } from '../../shared/fx-presets.js';
import type { Knob, Values } from './types.js';

/** The hour the scene opens at, and the sun's bearing from the wide view's axis then. */
export const OPEN = BAY.hour, BEARING = BAY.bearing;
export const ALBEDO_DECK = { ...CLOUDDECK_FX.defaults, ...fxPreset('albedo', 'clouddeck') };
/** The Wide view's distance from the railing, in metres. */
export const RAIL = 7.5;
/** The scene's own knobs: its light, its air, its clock. */
export const ALBEDO_KNOBS: Knob[] = [
  ['hour', 'Hour', 0, 24, 0.01, OPEN, 'The time of day.'],
  ['rail', 'Railing distance, m', 0.6, 13, 0.1, RAIL, 'How far the Wide view\'s camera stands from the railing. Medium and Close keep their own places.'],
  ['expo', 'Exposure', 0.1, 2, 0.01, BAY.expo, 'The scene\'s own light level.'],
  ['bearing', 'Sun bearing', -180, 180, 1, BEARING, 'The sun\'s bearing from the wide view\'s axis at 17:10, in degrees.'],
  ['haze', 'Haze distance, km', 3, 80, 0.5, BAY.haze, 'The distance at which the haze layer hides 63 percent. It reddens the sun and whitens the horizon.'],
  ['smoke', 'Smoke and dust', 0, 0.6, 0.01, BAY.smoke, 'Fine grains in the air: its optical depth. 0.04 is a clear day, 0.2 a summer haze, 0.5 forest-fire smoke. It turns a low sun red.'],
  ['summer', 'Vancouver June sun', 0, 1, 1, 0, 'The sun of 21 June in Vancouver. It sets at 21:20 on a slant, so the gold lasts twice as long.'],
  ['plane', 'Airplane', 0, 2, 1, 1, '0 is off. 1 is distant: it crosses the sky over the city. 2 is overhead: it comes in to land over the bay and passes above the terrace. It flies while Play runs.'],
  ['wind', 'Cloud speed', 0, 60, 1, 1, 'How fast the clouds move while Play runs; 1 is real time.'],
  ['shafts', 'Shadow in haze', 0, 1, 0.01, 1, 'How much the towers\' and clouds\' shadows darken the lit haze.'],
];
/** The cloud deck's knobs that the scene page shows. */
export const DECK_KNOBS: Knob[] = CLOUDDECK_FX.rows.filter(r => ['cover', 'high', 'pattern'].includes(r[0]))
  .map(([k, label, min, max, step, , hint]) => [k, label, min, max, k === 'cover' ? 0.001 : step, ALBEDO_DECK[k], hint]);

export const SUN_PATHS = { summer: [{ bearing: BEARING }, { bearing: BAY.juneBearing }] };
const JUNE = { summer: 1, ...SUN_PATHS.summer[1], haze: 70 };
export const LOOKS: Record<string, Values> = {
  afternoon: {},
  gold: { ...JUNE, hour: 20.95, smoke: 0.08, high: 0.5, pattern: 3 },
  red: { ...JUNE, hour: 21.54, smoke: 0.04, high: 0.6, pattern: 11 },
  afterglow: { ...JUNE, hour: 21.62, smoke: 0.02, high: 0.65, pattern: 7 },
  smoke: { ...JUNE, hour: 20.4, smoke: 0.5, cover: 0, high: 0.15, haze: 24 },
};
