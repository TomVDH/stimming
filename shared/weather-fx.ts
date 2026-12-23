// Weather's front: the two inputs of weather() in weather.js, and no renderer.
import type { FxSpec } from './fx-spec.js';

const D = { storm: 0.2, fog: 0 };

export const WEATHER_FX = {
  id: 'weather', group: 'Weather', defaults: D,
  neutral: { storm: 0 },
  rows: [
    ['storm', 'Storm', 0, 1, 0.01, D.storm, 'Wind, cloud and rain or snow, as one value.'],
    ['fog', 'Fog', 0, 1, 0.01, D.fog, 'Fog thickens the air and stills the wind.'],
  ],
  sections: [['Storm', ['storm']], ['Fog', ['fog']]],
} as const satisfies FxSpec;
