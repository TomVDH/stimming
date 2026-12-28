// Montréal: boot. The bar loads first, so stored Dev values apply.
import './ui/bar.ts';
import { boot } from '../../../shared/diorama/boot.js';
import { SKIES } from '../skies.ts';
import { FILM, GRADE } from './film.ts';
import { OPENS } from './hour.ts';
import { cars } from './scene/boxes.ts';
import { PARTS, PUDDLE } from './scene/grey.ts';
import { concrete } from './scene/concrete.ts';
import { hall, stairs } from './scene/hall.ts';
import { hotel, offices, over, trees, uphill } from './scene/houses.ts';
import { cuts, lid, metro, soil, streets, strip } from './scene/land.ts';
import { LIGHTS, RAYS } from './scene/light.ts';
import { platforms, room, sleepers, tracks, viaduct } from './scene/station.ts';
import { wires } from './scene/wires.ts';
import { WORLD } from './scene/world.ts';
import { STAGE } from './setup.ts';
import { DAY, FIRST_SKY, LOOP, WEATHER } from './time.ts';
import { VIEW } from './view.ts';

for (const build of [soil, lid, strip, cuts, metro, streets, viaduct, room, sleepers, tracks, wires, platforms, stairs, hall, offices, hotel, uphill, concrete, over, trees, cars]) build();
PARTS.weld();
boot({ stage: STAGE, world: WORLD, view: VIEW, loop: LOOP, lights: LIGHTS, rays: RAYS, grade: GRADE, film: FILM, puddle: PUDDLE, begin() { WEATHER.set(SKIES[FIRST_SKY]); DAY.set(OPENS); }, wet: () => FIRST_SKY !== 'dry' });
