// The people: the crowd, and those who ride in the trains and the buses, on the shared diorama cards.
import { fxValues } from '../../../../shared/fxrows.js';
import { FOLK_FX } from '../../../../shared/diorama/folk-fx.js';
import { makePeople } from '../../../../shared/diorama/people.js';
import { makePlace } from '../people.ts';
import { TOY } from '../setup.ts';
import { BUS_SEATS, busRiders } from './buses.ts';
import { road } from './cars.ts';
import { CUT } from './grey.ts';
import { FOLK } from './light.ts';
import { TRAIN_SEATS, trainRiders, trains } from './trains.ts';
import { scene } from './world.ts';

// A phone shows half the crowd.
const COUNT = Math.round(430 * (matchMedia('(pointer: coarse)').matches ? 0.5 : 1));
const crowd = makePlace(COUNT, trains.all, road);
/** Moves the people on by dt seconds, after the trains and the traffic. */
export const runPeople = (dt: number) => crowd.step(Math.min(dt, 0.1));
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
