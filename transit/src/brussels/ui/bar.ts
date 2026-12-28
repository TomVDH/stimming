// The bar of Brussels.
import { makeBar, VEHICLE_ROWS } from '../../bar.ts';
import { FILM, GRADE } from '../film.ts';
import { FIRST_HOUR } from '../hour.ts';
import { CUT, PUDDLE, SKIN } from '../scene/grey.ts';
import { GI, LIGHTS, LIT, RAIN, SHADE, V } from '../scene/light.ts';
import { FIGURES } from '../scene/people.ts';
import { showMarket } from '../scene/market.ts';
import { WORLD } from '../scene/world.ts';
import { FIRST_MARKET, TOY } from '../setup.ts';
import { DAY, FIRST_SKY, HOUR, LOOP, WEATHER } from '../time.ts';
import { VIEW } from '../view.ts';

export const ui = makeBar({
  toy: TOY, home: 'Look over avenue Fonsny again', first: { hour: FIRST_HOUR, sky: FIRST_SKY },
  world: WORLD, view: VIEW, day: DAY, hour: HOUR, weather: WEATHER, loop: LOOP, puddle: PUDDLE, rain: RAIN, lit: LIT, shade: SHADE, gi: GI, lights: LIGHTS,
  skin: SKIN, cut: CUT, people: FIGURES, grade: GRADE, film: FILM, vehicles: V,
  rows: [...VEHICLE_ROWS.look, ...VEHICLE_ROWS.cars, ...VEHICLE_ROWS.buses],
  scene: [{ id: 'market', label: 'Sunday market', type: 'toggle', value: FIRST_MARKET, persist: true, onToggle(on) { showMarket(on); LOOP.draw(); LOOP.wake(); } }],
  ranges: { lx: [-72, 178, 0.5], ly: [-20, 80, 0.1], lz: [-165, 80, 0.5] },
});
