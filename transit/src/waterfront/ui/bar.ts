// The bar of Vancouver Waterfront.
import { fxRows } from '../../../../shared/fxrows.js';
import { BLOCKWATER_FX } from '../../../../shared/diorama/water-fx.js';
import { makeBar } from '../../bar.ts';
import { FILM, GRADE } from '../film.ts';
import { FIRST_HOUR } from '../hour.ts';
import { CUT, PUDDLE, SKIN } from '../scene/grey.ts';
import { FIGURES, GI, LIGHTS, LIT, RAIN, SHADE, V } from '../scene/light.ts';
import { HARBOUR } from '../scene/water.ts';
import { WORLD } from '../scene/world.ts';
import { TOY } from '../setup.ts';
import { DAY, FIRST_SKY, HOUR, LOOP, WEATHER } from '../time.ts';
import { VIEW } from '../view.ts';

export const ui = makeBar({
  toy: TOY, home: 'Look over the old station to the harbour again', first: { hour: FIRST_HOUR, sky: FIRST_SKY },
  world: WORLD, view: VIEW, day: DAY, hour: HOUR, weather: WEATHER, loop: LOOP, puddle: PUDDLE, rain: RAIN, lit: LIT, shade: SHADE, gi: GI, lights: LIGHTS,
  skin: SKIN, cut: CUT, people: FIGURES, grade: GRADE, film: FILM, vehicles: V,
  more: fxRows(BLOCKWATER_FX, HARBOUR.values, () => LOOP.draw()),
  // No vehicle drives yet.
  rows: [], traffic: false,
  ranges: { lx: [-65, 145, 0.5], ly: [-26, 80, 0.1], lz: [-210, 115, 0.5] },
});
