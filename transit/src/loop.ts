// What moves in the hub, for the shared diorama loop.
import { makeLoop } from '../../shared/diorama/loop.js';
import { FILM } from './film.ts';
import { STAGE, TOY } from './setup.ts';
import { DAY } from './time.ts';
import { VIEW } from './view.ts';
import { WEATHER } from './weather.ts';
import { showBikes } from './scene/bikes.ts';
import { cyclists } from './scene/cyclists.ts';
import { CUT } from './scene/grey.ts';
import { RAYS } from './scene/light.ts';
import { crowd, placePeople } from './scene/people.ts';
import { placeRail, rail } from './scene/rail.ts';
import { light } from './scene/signals.ts';
import { setSwitches } from './scene/switches.ts';
import { placeRoad, road } from './scene/traffic.ts';
import { V } from './scene/vehicles.ts';
import { RAIN } from './scene/wet.ts';
import { camera, WORLD } from './scene/world.ts';

function lamps() {
  light(road.t);
  const { cross, siding } = rail.blades;
  setSwitches([cross.at, cross.at, siding.at], rail.signals());
}
export const LOOP = makeLoop({
  toy: TOY, stage: STAGE, world: WORLD, view: VIEW, cut: CUT, film: FILM, rays: RAYS, rain: RAIN, weather: WEATHER, day: DAY,
  drive(dt) {
    road.step(dt);
    rail.step(dt, road);
    placeRoad(dt);
    placeRail();
    V.boxes!.update();
    crowd.step(dt);
    cyclists.step(dt, road, crowd.all);
    lamps();
  },
  still() { lamps(); V.boxes!.update(); },
  people: placePeople,
  before: () => showBikes(camera.position),
});
export const { tv, draw, wake } = LOOP;
