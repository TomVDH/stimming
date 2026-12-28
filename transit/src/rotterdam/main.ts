// Rotterdam Centraal: boot. The bar loads first, so stored Dev values apply.
import './ui/bar.ts';
import { boot } from '../../../shared/diorama/boot.js';
import { FILM, GRADE } from './film.ts';
import { dam, passage, platforms, sleepers, tracks, walkway } from './scene/dam.ts';
import { PARTS, PUDDLE } from './scene/grey.ts';
import { park, soil, streets, trams, trees, tunnel } from './scene/ground.ts';
import { fronts, offices, skylights, steel, wood } from './scene/hall.ts';
import { LIGHTS, RAYS } from './scene/light.ts';
import { metro, steps } from './scene/metro.ts';
import { office } from './scene/office.ts';
import { columns, glassRoof, glassWalls } from './scene/roof.ts';
import { bollards, busStation, green, kerbs, markings, racks, signs, tramStop, tramWires } from './scene/streets.ts';
import { fillRacks } from './scene/bikes.ts';
import { restTrains } from './scene/trains.ts';
import { wires } from './scene/wires.ts';
import { WORLD } from './scene/world.ts';
import { STAGE } from './setup.ts';
import { OPENS } from './hour.ts';
import { SKIES } from '../skies.ts';
import { DAY, FIRST_SKY, LOOP, WEATHER } from './time.ts';
import { VIEW } from './view.ts';

for (const build of [soil, tunnel, streets, kerbs, green, markings, trams, tramStop, tramWires, busStation, racks, bollards, signs, park, trees, dam, tracks, sleepers, platforms, passage, walkway, glassRoof, columns, wires, glassWalls, steel, wood, skylights, fronts, offices, metro, steps, office]) build();
PARTS.weld();
restTrains();
fillRacks();
boot({ stage: STAGE, world: WORLD, view: VIEW, loop: LOOP, lights: LIGHTS, rays: RAYS, grade: GRADE, film: FILM, puddle: PUDDLE, begin() { WEATHER.set(SKIES[FIRST_SKY]); DAY.set(OPENS); }, wet: () => FIRST_SKY !== 'dry' });
