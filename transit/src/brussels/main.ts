// Brussels, the north end of Brussels-Midi: boot. The bar loads first, so stored Dev values apply.
import './ui/bar.ts';
import { boot } from '../../../shared/diorama/boot.js';
import { indexBlock } from '../indexBlock.ts';
import { FILM, GRADE } from './film.ts';
import { city } from './scene/city.ts';
import { crossings } from './scene/crossings.ts';
import { PARTS, PUDDLE } from './scene/grey.ts';
import { buildings } from './scene/buildings.ts';
import { soil, streets } from './scene/ground.ts';
import { lamps } from './scene/lamps.ts';
import { market, showMarket } from './scene/market.ts';
import { LIGHTS, RAYS } from './scene/light.ts';
import { levels, shell, stairs } from './scene/metro.ts';
import { tramWires } from './scene/tramwires.ts';
import { signs } from './scene/signs.ts';
import { trees } from './scene/trees.ts';
import { climbs, doors, face, platforms, tracks, viaduct } from './scene/viaduct.ts';
import { wires } from './scene/wires.ts';
import { WORLD } from './scene/world.ts';
import { FIRST_MARKET, STAGE } from './setup.ts';
import { SKIES } from '../skies.ts';
import { OPENS } from './hour.ts';
import { DAY, FIRST_SKY, LOOP, WEATHER } from './time.ts';
import { VIEW } from './view.ts';

for (const build of [soil, streets, buildings, city, shell, levels, stairs, viaduct, face, doors, tracks, platforms, climbs, crossings, lamps, trees, wires, tramWires, signs]) build();
PARTS.weld();
market();
boot({ stage: STAGE, world: WORLD, view: VIEW, loop: LOOP, lights: LIGHTS, rays: RAYS, grade: GRADE, film: FILM, puddle: PUDDLE,
  begin() {
    indexBlock(PARTS.meshes);
    WEATHER.set(SKIES[FIRST_SKY]);
    DAY.set(OPENS);
    showMarket(FIRST_MARKET);
  }, wet: () => FIRST_SKY !== 'dry' });
