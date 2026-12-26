// Vancouver, Commercial–Broadway: boot. The bar loads first, so stored Dev values apply.
import './ui/bar.ts';
import { boot } from '../../../shared/diorama/boot.js';
import { FILM, GRADE } from './film.ts';
import { PARTS, PUDDLE } from './scene/grey.ts';
import { corner } from './scene/corner.ts';
import { buildings } from './scene/buildings.ts';
import { garden } from './scene/garden.ts';
import { bridges, soil, streets } from './scene/land.ts';
import { LIGHTS, RAYS } from './scene/light.ts';
import { freight, guideway, tracks } from './scene/rail.ts';
import { below, upper } from './scene/station.ts';
import { wires } from './scene/wires.ts';
import { WORLD } from './scene/world.ts';
import { STAGE } from './setup.ts';
import { chosen, DAY, HOURS, LOOP } from './time.ts';
import { VIEW } from './view.ts';

for (const build of [soil, garden, streets, corner, bridges, buildings, guideway, tracks, upper, below, freight, wires]) build();
PARTS.weld();
boot({ stage: STAGE, world: WORLD, view: VIEW, loop: LOOP, lights: LIGHTS, rays: RAYS, grade: GRADE, film: FILM, puddle: PUDDLE, begin() { DAY.set(HOURS[chosen()]); }, wet: () => false });
