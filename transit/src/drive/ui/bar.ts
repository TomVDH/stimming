// The bar of the Drive.
import { makeBar, VEHICLE_ROWS } from '../../bar.ts';
import { FILM, GRADE } from '../film.ts';
import { FIRST_HOUR } from '../hour.ts';
import { CUT, PUDDLE, SKIN } from '../scene/grey.ts';
import { FIGURES, GI, LIGHTS, LIT, RAIN, SHADE, V } from '../scene/light.ts';
import { WORLD } from '../scene/world.ts';
import { TOY } from '../setup.ts';
import { DAY, FIRST_SKY, HOUR, LOOP, WEATHER } from '../time.ts';
import { cross, VIEW } from '../view.ts';

export const ui = makeBar({
  toy: TOY, home: 'Go back to the station end', first: { hour: FIRST_HOUR, sky: FIRST_SKY },
  world: WORLD, view: VIEW, day: DAY, hour: HOUR, weather: WEATHER, loop: LOOP, puddle: PUDDLE, rain: RAIN, lit: LIT, shade: SHADE, gi: GI, lights: LIGHTS,
  skin: SKIN, cut: CUT, people: FIGURES, grade: GRADE, film: FILM, vehicles: V,
  actions: [{ verb: 'cross', label: 'Other side', key: 'O', onPress() { cross(); LOOP.tv.touch(); LOOP.wake(); } }],
  rows: [...VEHICLE_ROWS.look, ...VEHICLE_ROWS.cars, ...VEHICLE_ROWS.beams],
  ranges: { lx: [20, 1148, 1], ly: [-4, 20, 0.1], lz: [-60, 60, 0.5] },
});
