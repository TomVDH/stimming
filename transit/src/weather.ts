// The hub's weather, on the shared diorama kit.
import { makeWeather } from '../../shared/diorama/weather.js';
import { hubConditions } from './conditions.ts';
import { TOY } from './setup.ts';
import { wetUniforms } from './scene/wet.ts';

/** The storm for each choice in the Settings. */
export const SKIES = { dry: 0, light: 0.3, rain: 0.52, storm: 0.85 } as const;
export type Sky = keyof typeof SKIES;
let first: Sky = 'dry';
try { const v = localStorage.getItem(`stimming.${TOY}.sky`); if (v && v in SKIES) first = v as Sky; } catch { /* storage is off */ }
export const chosenSky = () => first;
export const WEATHER = makeWeather({ conditions: hubConditions(SKIES[first]), uWet: wetUniforms.uWet });
