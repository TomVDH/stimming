// The hub's people: the crowd, those who ride in the vehicles, and the cyclists, on the shared diorama cards.
import { fxValues } from '../../../shared/fxrows.js';
import { breath } from '../../../shared/breath.js';
import { FOLK_FX } from '../../../shared/diorama/folk-fx.js';
import { makePeople } from '../../../shared/diorama/people.js';
import { MOST, peopleAt } from '../busy.ts';
import { makeCrowd } from '../crowd.ts';
import { OPENS } from '../hour.ts';
import { TOY } from '../setup.ts';
import { placeCyclists, RIDERS } from './cyclists.ts';
import { CUT } from './grey.ts';
import { FOLK } from './lit.ts';
import { rail, riders, SEATS } from './rail.ts';
import { BUS_SEATS, busRiders, road } from './traffic.ts';
import { scene } from './world.ts';

// The last cards are for the people who ride in the trains, trams and buses, and for the cyclists.
// A phone shows half the crowd.
const SHARE = matchMedia('(pointer: coarse)').matches ? 0.5 : 1;
const COUNT = Math.round(MOST.people * 1.25 * SHARE), CARDS = COUNT + SEATS + BUS_SEATS + RIDERS;
await breath();
export const crowd = makeCrowd(COUNT, rail.all, road, 5, peopleAt(OPENS) * SHARE);
/** Fills or empties the hub, as crowd.busy() does. */
export const busyPeople = (n: number, how: 'now' | 'fade' | 'walk') => crowd.busy(n * SHARE, how);

await breath();
/** The cards. The Dev sheet (?dev) edits FIGURES.values. */
export const FIGURES = makePeople({
  scene, cut: CUT, folk: FOLK, crowd, count: CARDS, values: fxValues(FOLK_FX, TOY),
  more(put, still) {
    const ride = (k: number, x: number, y: number, z: number, dx: number, dz: number, drives = false) => {
      const { size, build, pose, seed } = crowd.all[k];
      // A driver is an adult with the arms down. Nobody crosses the arms or holds a can.
      put(drives ? { x, y, z, dx, dz, seed } : { x, y, z, dx, dz, size, build, pose: pose === 2 || pose === 4 ? 0 : pose, seed });
    };
    riders(ride);
    busRiders((k, x, y, z, dx, dz, drives) => ride(SEATS + k, x, y, z, dx, dz, drives));
    // One who stands or walks holds the handlebar.
    placeCyclists((x, y, z, dx, dz, rides, ph, gait, seen, build) => put({ x, y, z, dx, dz, build, pose: rides ? 0 : 15, ph, gait: rides ? -1 : still ? 0 : gait, seen }));
  },
});
