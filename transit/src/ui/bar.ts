// The hub's bar.
import { makeBar } from '../bar.ts';
import { FILM } from '../film.ts';
import { FIRST_HOUR } from '../hour.ts';
import { LOOP } from '../loop.ts';
import { GRADE } from '../scene/grade.ts';
import { CUT, SKIN } from '../scene/grey.ts';
import { LIGHTS, SHADE } from '../scene/light.ts';
import { GI, LIT } from '../scene/lit.ts';
import { FIGURES } from '../scene/people.ts';
import { V } from '../scene/vehicles.ts';
import { PUDDLE, RAIN } from '../scene/wet.ts';
import { WORLD } from '../scene/world.ts';
import { TOY } from '../setup.ts';
import { DAY, HOUR } from '../time.ts';
import { VIEW } from '../view.ts';
import { FIRST_SKY, WEATHER } from '../weather.ts';

export const ui = makeBar({
  toy: TOY, home: 'See the square again', first: { hour: FIRST_HOUR, sky: FIRST_SKY },
  world: WORLD, view: VIEW, day: DAY, hour: HOUR, weather: WEATHER, loop: LOOP, puddle: PUDDLE, rain: RAIN, lit: LIT, shade: SHADE, gi: GI, lights: LIGHTS,
  skin: SKIN, cut: CUT, people: FIGURES, grade: GRADE, film: FILM, vehicles: V,
  ranges: { el: [-5, 60, 0.5], zoom: [0.1, 2, 0.01], dist: [30, 260, 1], lx: [-42, 42, 0.1], ly: [-26, 20, 0.1], lz: [-125, 20, 0.1] },
});
