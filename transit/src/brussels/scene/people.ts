// The people: the crowd, a few who only stand, and those who ride, on the shared diorama cards.
import { fxValues } from '../../../../shared/fxrows.js';
import { FOLK_FX } from '../../../../shared/diorama/folk-fx.js';
import { makePeople } from '../../../../shared/diorama/people.js';
import type { Ride } from '../../scene/riders.ts';
import { MOST, peopleAt } from '../busy.ts';
import { OPENS } from '../hour.ts';
import { makePlace, standers } from '../people.ts';
import { TOY } from '../setup.ts';
import { BUYERS, marketPeople, runMarket } from './market.ts';
import { BUS_PLACES, busRiders } from './buses.ts';
import { traffic } from './cars.ts';
import { CUT } from './grey.ts';
import { FOLK } from './light.ts';
import { TRAIN_PLACES, trainRiders, trains } from './trains.ts';
import { scene } from './world.ts';

// A phone shows half the crowd.
const SHARE = matchMedia('(pointer: coarse)').matches ? 0.5 : 1, COUNT = Math.round(MOST * 1.25 * SHARE), still = standers(30);
const crowd = makePlace(COUNT, trains.all, traffic.buses, traffic.trams, traffic.walks, peopleAt(OPENS) * SHARE);
/** Fills or empties the place, as crowd.busy() does. */
export const busyPeople = (n: number, how: 'now' | 'fade' | 'walk') => crowd.busy(n * SHARE, how);
/** Moves the people on by dt seconds, after the trains and the traffic. */
export const runPeople = (dt: number) => { crowd.step(dt); runMarket(dt); };
/** The cards. The Dev sheet (?dev) edits FIGURES.values. */
export const FIGURES = makePeople({
  scene, cut: CUT, folk: FOLK, crowd, count: COUNT + still.length + BUYERS + TRAIN_PLACES + BUS_PLACES, values: fxValues(FOLK_FX, TOY),
  more(put) {
    const ride: Ride = (k, x, y, z, dx, dz, drives) => {
      const { size, build, pose, seed } = crowd.all[k % COUNT];
      // A driver is an adult with the arms down. Nobody crosses the arms or holds a can.
      put(drives ? { x, y, z, dx, dz, seed } : { x, y, z, dx, dz, size, build, pose: pose === 2 || pose === 4 ? 0 : pose, seed });
    };
    still.forEach(put);
    marketPeople(put);
    trainRiders(ride);
    busRiders((k, ...at) => ride(TRAIN_PLACES + k, ...at));
  },
});
