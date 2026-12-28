// The Drive: boot. The bar loads first, so stored Dev values apply.
import './ui/bar.ts';
import { boot } from '../../../shared/diorama/boot.js';
import { SKIES } from '../skies.ts';
import { FILM, GRADE } from './film.ts';
import { OPENS } from './hour.ts';
import { PARTS, PUDDLE } from './scene/grey.ts';
import { lamps } from './scene/lamps.ts';
import { houses, streets } from './scene/land.ts';
import { park } from './scene/park.ts';
import { LIGHTS, RAYS } from './scene/light.ts';
import { signals } from './scene/signals.ts';
import { trees } from './scene/trees.ts';
import { WORLD } from './scene/world.ts';
import { STAGE } from './setup.ts';
import { DAY, FIRST_SKY, LOOP, WEATHER } from './time.ts';
import { VIEW } from './view.ts';

for (const build of [streets, houses, park, trees, signals, lamps]) build();
PARTS.weld();
boot({ stage: STAGE, world: WORLD, view: VIEW, loop: LOOP, lights: LIGHTS, rays: RAYS, grade: GRADE, film: FILM, puddle: PUDDLE, begin() { WEATHER.set(SKIES[FIRST_SKY]); DAY.set(OPENS); }, wet: () => FIRST_SKY !== 'dry' });
