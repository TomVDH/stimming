// The fronts drawn on the terrace. A toy supplies its own subset.
import { WEATHER_LOOKS, pasteWeather, weatherTuning } from '../shared/weather-tuning.js';
import { CLOUDDECK_FX } from '../shared/clouddeck-fx.js';
import { GLASS_FX } from '../shared/glass-fx.js';
import { PRECIP_FX } from '../shared/precip-fx.js';
import { WATER_FX } from '../shared/water-fx.js';
import { WETGROUND_FX } from '../shared/wetground-fx.js';
import { pfProfile } from '../shared/precipfield.js';
import { ALBEDO_DECK } from './scenes/albedo-knobs.js';

export const SKY_TUNING = weatherTuning([
  { fx: CLOUDDECK_FX, defaults: ALBEDO_DECK },
  { fx: PRECIP_FX },
  { fx: WETGROUND_FX, only: ['puddles', 'dark', 'film', 'still', 'rings'] },
  { fx: WATER_FX },
  { fx: GLASS_FX, only: ['wet', 'strip', 'dens', 'tl0', 'stick', 'fog', 'grow', 'scale'] },
], { profile: pfProfile, atmosphere: true, ground: true, sequence: true, switches: ['rainOn', 'paneOn'] });

export function weatherLink({ go, word, line }) {
  return { rows: [line('System', 'Tune all connected weather effects.', word('Sky and weather', null, () => go('skyweather')))], update() {} };
}
export function skyGallery({ choice, word, line, set, v }) {
  const list = [['', 'Choose…'], ...Object.keys(WEATHER_LOOKS).map(name => [name, name])];
  const load = name => set({ ...(name && { ...SKY_TUNING.load(WEATHER_LOOKS[name]), rainOn: 1 }), presetName: name });
  return { rows: [
    line('Load preset', 'Replace the current weather and its overrides.', choice('Weather preset', [{ list }], v.presetName ?? '', load, () => '')),
    line('Weather JSON', 'Restore a copied preset.', word('Load', null, () => pasteWeather(text => set({ ...SKY_TUNING.parse(text), presetName: '' })))),
  ], update() {} };
}
