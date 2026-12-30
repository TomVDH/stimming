// Classic, the hub: boot. The bar loads first, so stored Dev values apply.
import './ui/bar.ts';
import { boot } from '../../shared/diorama/boot.js';
import { softCompile } from '../../shared/softcompile.js';
import { FILM } from './film.ts';
import { OPENS } from './hour.ts';
import { LOOP } from './loop.ts';
import { STAGE } from './setup.ts';
import { DAY } from './time.ts';
import { VIEW } from './view.ts';
import { SKIES } from './skies.ts';
import { FIRST_SKY, WEATHER } from './weather.ts';
import './scene/build.ts';
import './scene/bikes.ts';
import { GRADE } from './scene/grade.ts';
import { LIGHTS, RAYS } from './scene/light.ts';
import { PUDDLE } from './scene/wet.ts';
import { WORLD } from './scene/world.ts';

softCompile();
boot({
  stage: STAGE, world: WORLD, view: VIEW, loop: LOOP, lights: LIGHTS, rays: RAYS, grade: GRADE, film: FILM, puddle: PUDDLE,
  begin() { WEATHER.set(SKIES[FIRST_SKY]); DAY.set(OPENS); },
  wet: () => FIRST_SKY !== 'dry',
});
