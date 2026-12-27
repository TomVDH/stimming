// Vancouver, Commercial–Broadway: boot. The bar loads first, so stored Dev values apply.
import './ui/bar.ts';
import { boot } from '../../../shared/diorama/boot.js';
import { FILM, GRADE } from './film.ts';
import { PARTS, PUDDLE } from './scene/grey.ts';
import { corner } from './scene/corner.ts';
import { buildings } from './scene/buildings.ts';
import { garden } from './scene/garden.ts';
import { gates } from './scene/gates.ts';
import { bridges, soil, streets } from './scene/land.ts';
import { lamps } from './scene/lamps.ts';
import { market } from './scene/market.ts';
import { lobby } from './scene/lobby.ts';
import { LIGHTS, RAYS } from './scene/light.ts';
import { guideway, tracks } from './scene/rail.ts';
import { below, upper } from './scene/station.ts';
import { store } from './scene/store.ts';
import { theatre } from './scene/theatre.ts';
import { wires } from './scene/wires.ts';
import { WORLD } from './scene/world.ts';
import { STAGE } from './setup.ts';
import { SKIES } from '../skies.ts';
import { OPENS } from './hour.ts';
import { DAY, FIRST_SKY, LOOP, WEATHER } from './time.ts';
import { VIEW } from './view.ts';

for (const build of [soil, garden, streets, corner, bridges, buildings, theatre, store, market, lobby, guideway, tracks, upper, below, gates, wires, lamps]) build();
PARTS.weld();
boot({ stage: STAGE, world: WORLD, view: VIEW, loop: LOOP, lights: LIGHTS, rays: RAYS, grade: GRADE, film: FILM, puddle: PUDDLE, begin() { WEATHER.set(SKIES[FIRST_SKY]); DAY.set(OPENS); }, wet: () => FIRST_SKY !== 'dry' });
