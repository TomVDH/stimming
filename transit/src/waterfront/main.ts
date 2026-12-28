// Vancouver Waterfront: boot. The bar loads first, so stored Dev values apply.
import './ui/bar.ts';
import { boot } from '../../../shared/diorama/boot.js';
import { FILM, GRADE } from './film.ts';
import { corner } from './scene/corner.ts';
import { PARTS, PUDDLE } from './scene/grey.ts';
import { lamps } from './scene/lamps.ts';
import { harbour, houses, soil, streets, trees } from './scene/land.ts';
import { LIGHTS, RAYS } from './scene/light.ts';
import { pier } from './scene/pier.ts';
import { hall, platforms, plaza, station, tracks, walkway } from './scene/station.ts';
import { wagons } from './scene/trains.ts';
import { wires } from './scene/wires.ts';
import { WORLD } from './scene/world.ts';
import { STAGE } from './setup.ts';
import { OPENS } from './hour.ts';
import { SKIES } from '../skies.ts';
import { DAY, FIRST_SKY, LOOP, WEATHER } from './time.ts';
import { VIEW } from './view.ts';

for (const build of [soil, harbour, streets, houses, trees, tracks, platforms, plaza, hall, station, walkway, pier, wagons, corner, wires, lamps]) build();
PARTS.weld();
boot({ stage: STAGE, world: WORLD, view: VIEW, loop: LOOP, lights: LIGHTS, rays: RAYS, grade: GRADE, film: FILM, puddle: PUDDLE, begin() { WEATHER.set(SKIES[FIRST_SKY]); DAY.set(OPENS); }, wet: () => FIRST_SKY !== 'dry' });
