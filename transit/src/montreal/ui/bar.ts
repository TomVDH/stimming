// The bar of Montréal.
import { makeBar } from '../../bar.ts';
import { FILM, GRADE } from '../film.ts';
import { FIRST_HOUR } from '../hour.ts';
import { CUT, PUDDLE, SKIN } from '../scene/grey.ts';
import { FIGURES, GI, LIGHTS, LIT, RAIN, SHADE, V } from '../scene/light.ts';
import { WORLD } from '../scene/world.ts';
import { TOY } from '../setup.ts';
import { DAY, FIRST_SKY, HOUR, LOOP, WEATHER } from '../time.ts';
import { VIEW } from '../view.ts';

export const ui = makeBar({
  toy: TOY, home: 'Look over rue Saint-Antoine up the hill again', first: { hour: FIRST_HOUR, sky: FIRST_SKY },
  world: WORLD, view: VIEW, day: DAY, hour: HOUR, weather: WEATHER, loop: LOOP, puddle: PUDDLE, rain: RAIN, lit: LIT, shade: SHADE, gi: GI, lights: LIGHTS,
  skin: SKIN, cut: CUT, people: FIGURES, grade: GRADE, film: FILM, vehicles: V,
  // No vehicle drives yet.
  rows: [], traffic: false,
  ranges: { dist: [30, 1000, 1], lx: [-275, 205, 0.5], ly: [-15, 135, 0.1], lz: [-80, 107, 0.5] },
});
