// Weather's front: the two inputs of weather() in weather.js, and no renderer.
import type { FxSpec } from './fx-spec.js';

const D = { storm: 0.2, fog: 0 };

export const WEATHER_FX = {
  id: 'weather', group: 'Weather', defaults: D,
  role: 'driver',
  // makeConditions() in conditions.ts holds the wind, the clock and the travel for a scene.
  gives: ['time', 'storm', 'fog', 'wind', 'windSteady', 'windDirection', 'cover', 'cloudTravel', 'rain', 'wet', 'paneRain', 'paneMist', 'rings', 'lakeSwell', 'lakeChop', 'lakeSets', 'haze', 'fogDensity', 'fogHeight', 'visibility', 'sunShare'],
  partners: ['daytime', 'clouddeck', 'sea', 'precip', 'glass', 'wetground', 'fog'],
  neutral: { storm: 0 },
  rows: [
    ['storm', 'Storm', 0, 1, 0.01, D.storm, 'Wind, cloud and rain or snow, as one value.'],
    ['fog', 'Fog', 0, 1, 0.01, D.fog, 'Fog thickens the air and stills the wind.'],
  ],
  sections: [['Storm', ['storm']], ['Fog', ['fog']]],
  units: { storm: [100, ' %', 0], fog: [100, ' %', 0] },
} as const satisfies FxSpec;
