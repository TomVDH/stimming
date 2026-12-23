// The trams, trains, monorail and subway trains at true size. Only the subway has its real model.
import { Matrix4 } from 'three';
import { BEAM, FLOOR, STATION, SUB } from '../dims.ts';
import { makeRail, STOCK } from '../rail.ts';
import type { Stock, Train } from '../rail.ts';
import { fleet } from './grey.ts';
import { model } from './kit.ts';
import { cabCar, midCar } from './subway.ts';
import { body } from './traffic.ts';

export const rail = makeRail();
/** One car of each kind, with its track's rail top at y 0. */
const CAR: Record<Exclude<Stock, 'sub'>, (half: number) => void> = {
  tram: h => body('tram', h, 0.25, 3.6, 2.65),
  train: h => body('train', h, 0.3, 4.25, 2.82),
  mono: h => {
    body('mono', h, 0.1, 3.7, 2.95);
    // The skirts reach down past the beam top.
    for (const o of [-1, 1]) body('mono', h, -1.4, 0.1, 0.8, o);
  },
};
// The rail top of each kind; a subway track has its own height.
const TOP: Record<Stock, number> = { tram: 0, train: FLOOR.station - STATION.rise, mono: BEAM.top, sub: 0 };

const SETS = (Object.keys(CAR) as (keyof typeof CAR)[]).map(kind => {
  const own = rail.all.filter(a => a.track.kind === kind), { cars, long } = STOCK[kind];
  return { own, kind, mesh: fleet(own.length * cars, () => CAR[kind](long / 2)) };
});
const m = new Matrix4();
/** The place of car i of a train. back turns it to face the rear. */
function at({ track: t, dir, u }: Train, i: number, back = false) {
  const { long, gap } = STOCK[t.kind], s = dir * (u - long / 2 - i * (long + gap)), c = back ? -t.dx : t.dx, n = back ? -t.dz : t.dz;
  return m.set(c, 0, -n, t.x + s * t.dx, 0, 1, 0, TOP[t.kind] + t.y, n, 0, c, t.z + s * t.dz, 0, 0, 0, 1);
}
const subs = rail.all.filter(a => a.track.kind === 'sub'), cabs = model(subs.length * 2, cabCar), mids = model(subs.length, midCar);

// Standing people in each subway car: along the car, then across it.
const STAND: [number, number][] = [[-6.6, 0.4], [-5, -0.35], [-2.4, 0.3], [-1.9, -0.45], [0.7, 0.1], [2.3, 0.5], [3.6, -0.3], [6.2, 0.25]];
const EMPTY = 0.3;
/** How many people ride at most. */
export const SEATS = subs.length * STOCK.sub.cars * STAND.length;
/** Calls put for each person who rides, with a number that stays the same. */
export function riders(put: (k: number, x: number, y: number, z: number, dx: number, dz: number) => void) {
  subs.forEach((a, j) => {
    if (a.state === 'away') return;
    const { long, gap, cars } = STOCK.sub, t = a.track;
    for (let i = 0; i < cars; i++) STAND.forEach(([x, z], n) => {
      const k = (j * cars + i) * STAND.length + n;
      if (k * 0.618 % 1 < EMPTY) return;
      const s = a.dir * (a.u - long / 2 - i * (long + gap)) + x + (k * 0.367 % 1 - 0.5), d = n % 2 ? 1 : -1;
      put(k, t.x + s * t.dx - z * t.dz, t.y + SUB.rise, t.z + s * t.dz + z * t.dx, d * t.dx, d * t.dz);
    });
  });
}
/** Puts each car where the timetable has it. */
export function placeRail() {
  for (const { own, kind, mesh } of SETS) {
    const { cars } = STOCK[kind];
    own.forEach((a, k) => { for (let i = 0; i < cars; i++) mesh.setMatrixAt(k * cars + i, at(a, i)); });
    mesh.instanceMatrix.needsUpdate = true;
  }
  // The platform is on the right of the way, so it is at -z for the car that faces back.
  subs.forEach((a, k) => {
    cabs.set(k * 2, at(a, 0), a.door, 0, true);
    cabs.set(k * 2 + 1, at(a, 2, true), 0, a.door, false);
    mids.set(k, at(a, 1), a.door, 0, true);
  });
  cabs.done();
  mids.done();
}
placeRail();
