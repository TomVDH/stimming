// Vancouver, Commercial–Broadway: boot. The bar loads first, so stored Dev values apply.
import './ui/bar.ts';
import { boot } from '../../../shared/diorama/boot.js';
import { indexBlock } from '../indexBlock.ts';
import { FILM, GRADE } from './film.ts';
import { PARTS, PUDDLE } from './scene/grey.ts';
import { bank } from './scene/bank.ts';
import { brick } from './scene/brick.ts';
import { carpark } from './scene/carpark.ts';
import { centre } from './scene/centre.ts';
import { clinic } from './scene/clinic.ts';
import { closed } from './scene/closed.ts';
import { corner } from './scene/corner.ts';
import { buildings } from './scene/buildings.ts';
import { frames } from './scene/frames.ts';
import { garden } from './scene/garden.ts';
import { gates } from './scene/gates.ts';
import { bridges, soil, streets } from './scene/land.ts';
import { lamps } from './scene/lamps.ts';
import { market } from './scene/market.ts';
import { lobby } from './scene/lobby.ts';
import { LIGHTS, RAYS } from './scene/light.ts';
import { guideway, tracks } from './scene/rail.ts';
import { fences } from './scene/fence.ts';
import { lowerStation } from './scene/lower.ts';
import { hall, upper } from './scene/station.ts';
import { roofs } from './scene/roofs.ts';
import { shelters } from './scene/shelters.ts';
import { store } from './scene/store.ts';
import { tenth } from './scene/tenth.ts';
import { theatre } from './scene/theatre.ts';
import { wires } from './scene/wires.ts';
import { WORLD } from './scene/world.ts';
import { STAGE } from './setup.ts';
import { SKIES } from '../skies.ts';
import { OPENS } from './hour.ts';
import { DAY, FIRST_SKY, LOOP, WEATHER } from './time.ts';
import { VIEW } from './view.ts';

for (const build of [soil, garden, streets, corner, bridges, fences, buildings, centre, bank, clinic, brick, closed, theatre, store, market, carpark, lobby, tenth, guideway, tracks, upper, frames, roofs, lowerStation, hall, gates, wires, shelters, lamps]) build();
PARTS.weld();
boot({ stage: STAGE, world: WORLD, view: VIEW, loop: LOOP, lights: LIGHTS, rays: RAYS, grade: GRADE, film: FILM, puddle: PUDDLE,
  begin() {
    indexBlock(PARTS.meshes);
    WEATHER.set(SKIES[FIRST_SKY]);
    DAY.set(OPENS);
  }, wet: () => FIRST_SKY !== 'dry' });
