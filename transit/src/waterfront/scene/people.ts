// The people: the crowd, and those who ride in the trains, the buses and the ferry, on the shared diorama cards.
import { fxValues } from '../../../../shared/fxrows.js';
import { FOLK_FX } from '../../../../shared/diorama/folk-fx.js';
import { makePeople } from '../../../../shared/diorama/people.js';
import { MOST, peopleAt } from '../busy.ts';
import { OPENS } from '../hour.ts';
import { makePlace } from '../people.ts';
import { TOY } from '../setup.ts';
import { BUSES, road } from './cars.ts';
import { FERRY_SEATS, ferryRiders, ferryTime } from './ferry.ts';
import { CUT } from './grey.ts';
import { FOLK } from './light.ts';
import { metroTime, TRAIN_SEATS, trainRiders, TRAINS } from './trains.ts';
import { scene } from './world.ts';

// A phone shows half the crowd.
const SHARE = matchMedia('(pointer: coarse)').matches ? 0.5 : 1, COUNT = Math.round(MOST.people * 1.25 * SHARE);
TRAINS.set(OPENS);
export const crowd = makePlace(COUNT, { metro: metroTime, ferry: ferryTime, commuter: TRAINS, road }, peopleAt(OPENS) * SHARE);
/** Fills or empties the place, as crowd.busy() does. */
export const busyPeople = (n: number, how: 'now' | 'fade' | 'walk') => crowd.busy(n * SHARE, how);
/** Moves the people on by dt seconds, after the trains, the traffic and the ferry. */
export const runPeople = (dt: number) => crowd.step(Math.min(dt, 0.1));
/** The cards. The Dev sheet (?dev) edits FIGURES.values. */
export const FIGURES = makePeople({
  scene, cut: CUT, folk: FOLK, crowd, count: COUNT + TRAIN_SEATS + BUSES.seats + FERRY_SEATS, values: fxValues(FOLK_FX, TOY),
  more(put) {
    const ride = (k: number, x: number, y: number, z: number, dx: number, dz: number, drives: boolean) => {
      const { size, build, pose, seed } = crowd.all[k % COUNT];
      // A driver is an adult with the arms down. Nobody crosses the arms or holds a can.
      put(drives ? { x, y, z, dx, dz, seed } : { x, y, z, dx, dz, size, build, pose: pose === 2 || pose === 4 ? 0 : pose, seed });
    };
    trainRiders(ride);
    BUSES.riders((k, ...at) => ride(TRAIN_SEATS + k, ...at));
    ferryRiders((k, ...at) => ride(TRAIN_SEATS + BUSES.seats + k, ...at));
  },
});
