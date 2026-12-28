// Antwerp: boot. The bar loads first, so stored Dev values apply.
import './ui/bar.ts';
import { boot } from '../../../shared/diorama/boot.js';
import { indexBlock } from '../indexBlock.ts';
import { SKIES } from '../skies.ts';
import { FILM, GRADE } from './film.ts';
import { OPENS } from './hour.ts';
import { building } from './scene/building.ts';
import { PARTS, PUDDLE } from './scene/grey.ts';
import { fronts } from './scene/fronts.ts';
import { soil, streets, trees } from './scene/ground.ts';
import { hall } from './scene/hall.ts';
import { parkBikes } from './scene/cyclists.ts';
import { LIGHTS, RAYS } from './scene/light.ts';
import { across, halls, stacked } from './scene/metro.ts';
import { furniture, green, marks, stops } from './scene/square.ts';
import { floors, lifts, platforms, rails, stairs } from './scene/station.ts';
import { WORLD } from './scene/world.ts';
import { STAGE } from './setup.ts';
import { DAY, FIRST_SKY, LOOP, WEATHER } from './time.ts';
import { VIEW } from './view.ts';

for (const build of [soil, streets, marks, stops, green, furniture, fronts, trees, stacked, across, halls, floors, rails, platforms, stairs, lifts, building, hall]) build();
PARTS.weld();
parkBikes();
boot({ stage: STAGE, world: WORLD, view: VIEW, loop: LOOP, lights: LIGHTS, rays: RAYS, grade: GRADE, film: FILM, puddle: PUDDLE, begin() { indexBlock(PARTS.meshes); WEATHER.set(SKIES[FIRST_SKY]); DAY.set(OPENS); }, wet: () => FIRST_SKY !== 'dry' });
