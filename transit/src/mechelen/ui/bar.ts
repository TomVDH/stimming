// The bar of Mechelen.
import { FOUNTAIN_FX } from '../../../../shared/diorama/fountain-fx.js';
import { fxRows } from '../../../../shared/fxrows.js';
import { makeBar } from '../../bar.ts';
import { FILM, GRADE } from '../film.ts';
import { FIRST_HOUR } from '../hour.ts';
import { FOUNTAIN } from '../scene/fountain.ts';
import { CUT, PUDDLE, SKIN } from '../scene/grey.ts';
import { GI, LIGHTS, LIT, RAIN, SHADE, V } from '../scene/light.ts';
import { FIGURES } from '../scene/people.ts';
import { WORLD } from '../scene/world.ts';
import { TOY } from '../setup.ts';
import { DAY, FIRST_SKY, HOUR, LOOP, WEATHER } from '../time.ts';
import { VIEW } from '../view.ts';

export const ui = makeBar({
  toy: TOY, home: 'Look over the bus station again', first: { hour: FIRST_HOUR, sky: FIRST_SKY },
  world: WORLD, view: VIEW, day: DAY, hour: HOUR, weather: WEATHER, loop: LOOP, puddle: PUDDLE, rain: RAIN, lit: LIT, shade: SHADE, gi: GI, lights: LIGHTS,
  skin: SKIN, cut: CUT, people: FIGURES, grade: GRADE, film: FILM, vehicles: V,
  rows: ['mirror', 'trace', 'rays', 'inside', 'lamps', 'glass', 'tint', 'rate', 'damp', 'high', 'busRate', 'busDamp', 'busHigh'], traffic: false,
  more: fxRows(FOUNTAIN_FX, FOUNTAIN.values, () => { FOUNTAIN.step(0); LOOP.draw(); }),
  ranges: { lx: [-140, 135, 0.5], ly: [-20, 80, 0.1], lz: [-165, 108, 0.5] },
});
