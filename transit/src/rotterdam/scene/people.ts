// The people's cards: the crowd, and those who ride in the trains, the trams and the buses or on a bicycle.
import { fxValues } from '../../../../shared/fxrows.js';
import { FOLK_FX } from '../../../../shared/diorama/folk-fx.js';
import { makePeople } from '../../../../shared/diorama/people.js';
import type { Ride } from '../../scene/riders.ts';
import { MOST, peopleAt } from '../busy.ts';
import { OPENS } from '../hour.ts';
import { makePlace } from '../people.ts';
import { TOY } from '../setup.ts';
import { COUNT as RIDING } from '../traffic.ts';
import { traffic } from './cars.ts';
import { CUT } from './grey.ts';
import { FOLK } from './light.ts';
import { cyclists, TRAFFIC_SEATS, trafficRiders } from './traffic.ts';
import { TRAIN_SEATS, trainRiders, trains } from './trains.ts';
import { scene } from './world.ts';

// A phone shows half the crowd.
const SHARE = matchMedia('(pointer: coarse)').matches ? 0.5 : 1, COUNT = Math.round(MOST * 1.2 * SHARE);
export const crowd = makePlace(COUNT, trains.all, traffic.buses, traffic.trams, traffic.walks, peopleAt(OPENS) * SHARE);
/** Fills or empties the place, as crowd.busy() does. */
export const busyPeople = (n: number, how: 'now' | 'fade' | 'walk') => crowd.busy(n * SHARE, how);
/** The cards. The Dev sheet (?dev) edits FIGURES.values. */
export const FIGURES = makePeople({
  scene, cut: CUT, folk: FOLK, crowd, count: COUNT + TRAIN_SEATS + TRAFFIC_SEATS + RIDING.bike, values: fxValues(FOLK_FX, TOY),
  more(put) {
    const ride: Ride = (k, x, y, z, dx, dz, drives) => {
      const { size, build, pose, seed } = crowd.all[k % COUNT];
      // A driver is an adult with the arms down. Nobody crosses the arms or holds a can.
      put(drives ? { x, y, z, dx, dz, seed } : { x, y, z, dx, dz, size, build, pose: pose === 2 || pose === 4 ? 0 : pose, seed });
    };
    trainRiders(ride);
    trafficRiders((k, ...at) => ride(TRAIN_SEATS + k, ...at));
    cyclists(put);
  },
});
