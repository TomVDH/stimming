// Mechelen station as planned for 2030: boot. The bar loads first, so stored Dev values apply.
import './ui/bar.ts';
import { boot } from '../../../shared/diorama/boot.js';
import { indexBlock } from '../indexBlock.ts';
import { FILM, GRADE } from './film.ts';
import { racks } from './scene/bikes.ts';
import { parkCars, signals } from './scene/cars.ts';
import { crossings } from './scene/crossings.ts';
import { PARTS, PUDDLE } from './scene/grey.ts';
import { parking, soil, squares, streets } from './scene/ground.ts';
import { houses } from './scene/houses.ts';
import { lamps } from './scene/lamps.ts';
import { LIGHTS, RAYS } from './scene/light.ts';
import { waves } from './scene/roof.ts';
import { signs } from './scene/signs.ts';
import { beds, monument, paths, terraces, trees } from './scene/square.ts';
import { townGround, townTrees } from './scene/town.ts';
import { deck, hall, lower, platforms, tangent, tracks } from './scene/station.ts';
import { wires } from './scene/wires.ts';
import { WORLD } from './scene/world.ts';
import { STAGE } from './setup.ts';
import { SKIES } from '../skies.ts';
import { OPENS } from './hour.ts';
import { DAY, FIRST_SKY, LOOP, WEATHER } from './time.ts';
import { VIEW } from './view.ts';

for (const build of [soil, streets, squares, paths, beds, terraces, monument, trees, townGround, townTrees, houses, parking, tangent, lower, racks, hall, deck, tracks, platforms, waves, wires, signals, crossings, signs, lamps]) build();
PARTS.weld();
parkCars();
boot({ stage: STAGE, world: WORLD, view: VIEW, loop: LOOP, lights: LIGHTS, rays: RAYS, grade: GRADE, film: FILM, puddle: PUDDLE,
  begin() {
    indexBlock(PARTS.meshes);
    WEATHER.set(SKIES[FIRST_SKY]);
    DAY.set(OPENS);
  }, wet: () => FIRST_SKY !== 'dry' });
