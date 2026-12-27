// The people: those who stand in the place, and those who ride in the trains, in the buses and on bicycles, on the shared diorama cards.
import { fxValues } from '../../../../shared/fxrows.js';
import { FOLK_FX } from '../../../../shared/diorama/folk-fx.js';
import { makePeople } from '../../../../shared/diorama/people.js';
import { standers } from '../people.ts';
import { TOY } from '../setup.ts';
import { BUS_SEATS, busRiders } from './buses.ts';
import { cyclistRiders, CYCLISTS } from './cyclists.ts';
import { CUT } from './grey.ts';
import { FOLK } from './light.ts';
import { TRAIN_SEATS, trainRiders } from './trains.ts';
import { scene } from './world.ts';

const all = standers(320);
/** The cards. The Dev sheet (?dev) edits FIGURES.values. */
export const FIGURES = makePeople({
  scene, cut: CUT, folk: FOLK, crowd: { all, t: 0 }, count: all.length + TRAIN_SEATS + BUS_SEATS + CYCLISTS, values: fxValues(FOLK_FX, TOY),
  more(put) {
    const ride = (k: number, x: number, y: number, z: number, dx: number, dz: number, drives: boolean) => {
      const { size, build, pose, seed } = all[k % all.length];
      // A driver is an adult with the arms down. Nobody crosses the arms or holds a can.
      put(drives ? { x, y, z, dx, dz, seed } : { x, y, z, dx, dz, size, build, pose: pose === 2 || pose === 4 ? 0 : pose, seed });
    };
    trainRiders(ride);
    busRiders((k, ...at) => ride(TRAIN_SEATS + k, ...at));
    cyclistRiders(put);
  },
});
