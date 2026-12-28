// The people: the crowd, a few who only stand, and those who ride in the trains, in the buses and on bicycles, on the shared diorama cards.
import { fxValues } from '../../../../shared/fxrows.js';
import { FOLK_FX } from '../../../../shared/diorama/folk-fx.js';
import { makePeople } from '../../../../shared/diorama/people.js';
import { MOST, peopleAt } from '../busy.ts';
import { OPENS } from '../hour.ts';
import { makePlace, standers } from '../people.ts';
import { TOY } from '../setup.ts';
import { BUS_SEATS, buses, busRiders } from './buses.ts';
import { walks } from './crossings.ts';
import { cyclistRiders, CYCLISTS } from './cyclists.ts';
import { CUT } from './grey.ts';
import { FOLK } from './light.ts';
import { TRAIN_SEATS, trainRiders, trains } from './trains.ts';
import { scene } from './world.ts';

// A phone shows half the crowd.
const SHARE = matchMedia('(pointer: coarse)').matches ? 0.5 : 1, COUNT = Math.round(MOST * 1.25 * SHARE), still = standers(24);
export const crowd = makePlace(COUNT, trains.all, buses.all, walks, peopleAt(OPENS) * SHARE);
/** Fills or empties the place, as crowd.busy() does. */
export const busyPeople = (n: number, how: 'now' | 'fade' | 'walk') => crowd.busy(n * SHARE, how);
/** Moves the people on by dt seconds, after the trains and the traffic. */
export const runPeople = (dt: number) => crowd.step(Math.min(dt, 0.1));
/** The cards. The Dev sheet (?dev) edits FIGURES.values. */
export const FIGURES = makePeople({
  scene, cut: CUT, folk: FOLK, crowd, count: COUNT + still.length + TRAIN_SEATS + BUS_SEATS + CYCLISTS, values: fxValues(FOLK_FX, TOY),
  more(put) {
    const ride = (k: number, x: number, y: number, z: number, dx: number, dz: number, drives: boolean) => {
      const { size, build, pose, seed } = crowd.all[k % COUNT];
      // A driver is an adult with the arms down. Nobody crosses the arms or holds a can.
      put(drives ? { x, y, z, dx, dz, seed } : { x, y, z, dx, dz, size, build, pose: pose === 2 || pose === 4 ? 0 : pose, seed });
    };
    still.forEach(put);
    trainRiders(ride);
    busRiders((k, ...at) => ride(TRAIN_SEATS + k, ...at));
    cyclistRiders(put);
  },
});
