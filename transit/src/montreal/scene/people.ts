// The people's cards: those who stand, and those who ride in the trains.
import { fxValues } from '../../../../shared/fxrows.js';
import { FOLK_FX } from '../../../../shared/diorama/folk-fx.js';
import { makePeople } from '../../../../shared/diorama/people.js';
import type { Ride } from '../../scene/riders.ts';
import { standers } from '../people.ts';
import { TOY } from '../setup.ts';
import { CUT } from './grey.ts';
import { FOLK } from './light.ts';
import { TRAIN_SEATS, trainRiders } from './trains.ts';
import { scene } from './world.ts';

const all = standers(320);
/** The cards. The Dev sheet (?dev) edits FIGURES.values. */
export const FIGURES = makePeople({
  scene, cut: CUT, folk: FOLK, crowd: { all, t: 0 }, count: all.length + TRAIN_SEATS, values: fxValues(FOLK_FX, TOY),
  more(put) {
    const ride: Ride = (k, x, y, z, dx, dz, drives) => {
      const { size, build, pose, seed } = all[k % all.length];
      // A driver is an adult with the arms down. Nobody crosses the arms or holds a can.
      put(drives ? { x, y, z, dx, dz, seed } : { x, y, z, dx, dz, size, build, pose: pose === 2 || pose === 4 ? 0 : pose, seed });
    };
    trainRiders(ride);
  },
});
