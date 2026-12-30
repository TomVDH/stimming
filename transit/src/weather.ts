// The hub's weather, on the shared diorama kit.
import { makeWeather } from '../../shared/diorama/weather.js';
import { hubConditions } from './conditions.ts';
import { TOY } from './setup.ts';
import { wetUniforms } from './scene/wet.ts';
import { savedSky, SKIES } from './skies.ts';

export const FIRST_SKY = savedSky(TOY);
export const WEATHER = makeWeather({ conditions: hubConditions(SKIES[FIRST_SKY]), uWet: wetUniforms.uWet });
