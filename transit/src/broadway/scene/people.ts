// The people: the crowd, and those who ride in the trains and the buses, on the shared diorama cards.
import { fxValues } from '../../../../shared/fxrows.js';
import { FOLK_FX } from '../../../../shared/diorama/folk-fx.js';
import { makePeople } from '../../../../shared/diorama/people.js';
import { MOST, peopleAt } from '../busy.ts';
import { OPENS } from '../hour.ts';
import { makePlace } from '../people.ts';
import { TOY } from '../setup.ts';
import { BUS_SEATS, busRiders } from './buses.ts';
import { road } from './cars.ts';
import { runGates } from './gates.ts';
import { CUT } from './grey.ts';
import { FOLK } from './light.ts';
import { TRAIN_SEATS, trainRiders, trains } from './trains.ts';
import { scene } from './world.ts';

// A phone shows half the crowd.
const SHARE = matchMedia('(pointer: coarse)').matches ? 0.5 : 1, COUNT = Math.round(MOST.people * 1.25 * SHARE);
const crowd = makePlace(COUNT, trains.all, road, peopleAt(OPENS) * SHARE);
/** Fills or empties the block, as crowd.busy() does. */
export const busyPeople = (n: number, how: 'now' | 'fade' | 'walk') => crowd.busy(n * SHARE, how);
/** Moves the people on by dt seconds, after the trains and the traffic. The fare gates open for them. */
export function runPeople(dt: number) { crowd.step(Math.min(dt, 0.1)); runGates(crowd.all, dt); }
/** The cards. The Dev sheet (?dev) edits FIGURES.values. */
export const FIGURES = makePeople({
  scene, cut: CUT, folk: FOLK, crowd, count: COUNT + TRAIN_SEATS + BUS_SEATS, values: fxValues(FOLK_FX, TOY),
  more(put) {
    const ride = (k: number, x: number, y: number, z: number, dx: number, dz: number, drives = false) => {
      const { size, build, pose, seed } = crowd.all[k % COUNT];
      // A driver is an adult with the arms down. Nobody crosses the arms or holds a can.
      put(drives ? { x, y, z, dx, dz, seed } : { x, y, z, dx, dz, size, build, pose: pose === 2 || pose === 4 ? 0 : pose, seed });
    };
    trainRiders(ride);
    busRiders((k, ...at) => ride(TRAIN_SEATS + k, ...at));
  },
});
