// The bar of Commercial–Broadway.
import { FARRIDGE_FX } from '../../../../shared/diorama/ridge-fx.js';
import { fxRows } from '../../../../shared/fxrows.js';
import { makeBar } from '../../bar.ts';
import { FILM, GRADE } from '../film.ts';
import { FIRST_HOUR } from '../hour.ts';
import { CUT, PUDDLE, SKIN } from '../scene/grey.ts';
import { GI, LIGHTS, LIT, RAIN, SHADE, V } from '../scene/light.ts';
import { FIGURES } from '../scene/people.ts';
import { RIDGE } from '../scene/ridge.ts';
import { WORLD } from '../scene/world.ts';
import { TOY } from '../setup.ts';
import { DAY, FIRST_SKY, HOUR, LOOP, WEATHER } from '../time.ts';
import { VIEW } from '../view.ts';

export const ui = makeBar({
  toy: TOY, home: 'Look along the trench again', first: { hour: FIRST_HOUR, sky: FIRST_SKY },
  world: WORLD, view: VIEW, day: DAY, hour: HOUR, weather: WEATHER, loop: LOOP, puddle: PUDDLE, rain: RAIN, lit: LIT, shade: SHADE, gi: GI, lights: LIGHTS,
  skin: SKIN, cut: CUT, people: FIGURES, grade: GRADE, film: FILM, vehicles: V,
  rows: ['mirror', 'trace', 'rays', 'inside', 'lamps', 'glass', 'tint', 'rate', 'damp', 'high'],
  more: fxRows(FARRIDGE_FX, RIDGE.values, () => { RIDGE.tune(); LOOP.draw(); }),
  ranges: { dist: [30, 400, 1], lx: [-120, 110, 0.5], ly: [-20, 20, 0.1], lz: [-124, 108, 0.5] },
});
