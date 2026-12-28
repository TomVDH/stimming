// Cologne: boot. The bar loads first, so stored Dev values apply.
import './ui/bar.ts';
import { boot } from '../../../shared/diorama/boot.js';
import { SKIES } from '../skies.ts';
import { FILM, GRADE } from './film.ts';
import { OPENS } from './hour.ts';
import { cars, trains } from './scene/boxes.ts';
import { bridge, kings, river } from './scene/bridge.ts';
import { cathedral } from './scene/cathedral.ts';
import { PARTS, PUDDLE } from './scene/grey.ts';
import { hall, peaks, sideRoofs } from './scene/hall.ts';
import { entrance, houses, trees } from './scene/houses.ts';
import { soil, stairs, streets, terrace } from './scene/land.ts';
import { LIGHTS, RAYS } from './scene/light.ts';
import { platforms, stadtbahn, tracks, viaduct } from './scene/station.ts';
import { WORLD } from './scene/world.ts';
import { STAGE } from './setup.ts';
import { DAY, FIRST_SKY, LOOP, WEATHER } from './time.ts';
import { VIEW } from './view.ts';

for (const build of [soil, river, streets, terrace, stairs, viaduct, tracks, platforms, stadtbahn, hall, sideRoofs, peaks, entrance, houses, trees, bridge, kings, cathedral, trains, cars]) build();
PARTS.weld();
boot({ stage: STAGE, world: WORLD, view: VIEW, loop: LOOP, lights: LIGHTS, rays: RAYS, grade: GRADE, film: FILM, puddle: PUDDLE, begin() { WEATHER.set(SKIES[FIRST_SKY]); DAY.set(OPENS); }, wet: () => FIRST_SKY !== 'dry' });
