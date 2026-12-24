// The trams, trains and subway trains at true size. The trains are still grey.
import { Matrix4 } from 'three';
import { FLOOR, STATION, SUB } from '../dims.ts';
import { makeRail, midsOf, onTrack, STOCK } from '../rail.ts';
import type { Pose } from '../path.ts';
import type { Stock, Train } from '../rail.ts';
import { fleet } from './grey.ts';
import { model } from './kit.ts';
import type { Model } from './kit.ts';
import { cabCar, midCar } from './subway.ts';
import { body } from './traffic.ts';
import { BOGIE, DRIVER, LOW, tramCab, tramFold, tramHung, tramMid } from './tram.ts';

export const rail = makeRail();
// The rail top of each kind; a subway track has its own height.
const TOP: Record<Stock, number> = { tram: 0.01, train: FLOOR.station - STATION.rise, sub: 0 };
const MIDS: Record<Stock, number[]> = { tram: midsOf('tram'), train: midsOf('train'), sub: midsOf('sub') };
const ofKind = (kind: Stock) => rail.all.filter(a => a.track.kind === kind);

const trains = ofKind('train'), CARS = STOCK.train.cars.length;
const grey = fleet(trains.length * CARS, () => body('train', STOCK.train.cars[0].long / 2, 0.3, 4.25, 2.82));

/** One car of a real train: its model, and where people stand in it: along the car, then across it. back faces the rear. */
interface Plan { build: () => void; back?: boolean; stand: [number, number][] }
const STAND: Plan['stand'] = [[-6.6, 0.4], [-5, -0.35], [-2.4, 0.3], [-1.9, -0.45], [0.7, 0.1], [2.3, 0.5], [3.6, -0.3], [6.2, 0.25]];
const HUNG: Plan['stand'] = [[-2.5, 0.2], [-1.5, -0.35], [-0.1, 0.1], [1.4, 0.4], [2.5, -0.15]], AFT: Plan['stand'] = [[-2.6, 0.1], [-1.1, -0.1], [0.8, 0.3]];
const REAL: { kind: Stock; floor: number; shift: number; driver?: readonly [number, number]; cars: Plan[] }[] = [
  { kind: 'sub', floor: SUB.rise, shift: 1, cars: [{ build: cabCar, stand: STAND }, { build: midCar, stand: STAND }, { build: cabCar, back: true, stand: STAND }] },
  { kind: 'tram', floor: LOW, shift: 0.4, driver: DRIVER, cars: [
    { build: tramCab, stand: AFT }, { build: tramHung, stand: HUNG }, { build: tramMid, stand: [[-0.9, 0.1], [0.4, -0.1]] }, { build: tramHung, stand: HUNG }, { build: tramCab, back: true, stand: AFT },
  ] },
];
// Cars with the same model share its meshes.
const SETS = REAL.map(r => {
  const own = ofKind(r.kind), models = new Map<() => void, Model>();
  for (const { build } of r.cars) if (!models.has(build)) models.set(build, model(own.length * r.cars.filter(c => c.build === build).length, build));
  return { ...r, own, models };
});

const m = new Matrix4(), JOINT = STOCK.tram.gap / 2, folds = model(ofKind('tram').length * (STOCK.tram.cars.length - 1), tramFold);
// The middle and the heading of each car of one train, and the tram's joints.
const spot = (): Pose => ({ x: 0, z: 0, dx: 1, dz: 0 }), CAR = Array.from({ length: 5 }, spot), FOLD = Array.from({ length: 4 }, spot);
const shift = (p: Pose, d: number) => { p.x += d * p.dx; p.z += d * p.dz; };
/** Reads where each car of a train is. */
function line(a: Train) {
  const { kind } = a.track, mids = MIDS[kind], { cars } = STOCK[kind], end = cars.length - 1;
  if (kind !== 'tram') { mids.forEach((d, i) => onTrack(a.track, a.u - d, CAR[i])); return; }
  // The first, middle and last part follow the track with their bogie.
  for (const [i, d] of [[0, BOGIE], [2, 0], [end, -BOGIE]]) {
    onTrack(a.track, a.u - mids[i] + d, CAR[i]);
    shift(CAR[i], -d);
  }
  // A joint lies past a part's end.
  for (const [k, i, n] of [[0, 0, -1], [1, 2, 1], [2, 2, -1], [3, end, 1]]) {
    Object.assign(FOLD[k], CAR[i]);
    shift(FOLD[k], n * (cars[i].long / 2 + JOINT));
  }
  // The other parts hang between two joints.
  for (const [i, p, q] of [[1, FOLD[0], FOLD[1]], [3, FOLD[2], FOLD[3]]] as const) {
    const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz);
    Object.assign(CAR[i], { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, dx: dx / d, dz: dz / d });
    for (const f of [p, q]) {
      // The bellows stand halfway between the two headings.
      const x = f.dx + dx / d, z = f.dz + dz / d, h = Math.hypot(x, z);
      f.dx = x / h;
      f.dz = z / h;
    }
  }
}
/** The place of a car. back turns it to face the rear. */
function at({ track: t }: Train, p: Pose, back = false) {
  const c = back ? -p.dx : p.dx, n = back ? -p.dz : p.dz;
  return m.set(c, 0, -n, p.x, 0, 1, 0, TOP[t.kind] + t.y, n, 0, c, p.z, 0, 0, 0, 1);
}

const EMPTY = 0.3;
/** How many people ride at most, tram drivers included. */
export const SEATS = SETS.reduce((sum, r) => sum + r.own.length * (r.cars.reduce((n, c) => n + c.stand.length, 0) + (r.driver ? 1 : 0)), 0);
/** Calls put for each person who rides, with a number that stays the same. */
export function riders(put: (k: number, x: number, y: number, z: number, dx: number, dz: number, drives: boolean) => void) {
  let k = 0;
  for (const { kind, own, cars, floor, shift, driver } of SETS) for (const a of own) {
    const t = a.track, y = TOP[kind] + t.y, off = a.state === 'away';
    if (!off) line(a);
    const seat = (p: Pose, s: number, z: number, h: number, d: number, drives: boolean) => put(k, p.x + s * p.dx - z * p.dz, y + h, p.z + s * p.dz + z * p.dx, d * p.dx, d * p.dz, drives);
    if (driver) {
      // The driver sits, so the floor hides the legs.
      if (!off) seat(CAR[0], driver[0], 0, driver[1], 1, true);
      k++;
    }
    cars.forEach((car, i) => car.stand.forEach(([x, z], n) => {
      if (!off && k * 0.618 % 1 >= EMPTY) seat(CAR[i], (car.back ? -x : x) + (k * 0.367 % 1 - 0.5) * shift, z, floor, n % 2 ? 1 : -1, false);
      k++;
    }));
  }
}
/** Puts each car where the timetable has it. */
export function placeRail() {
  trains.forEach((a, k) => { line(a); for (let i = 0; i < CARS; i++) grey.setMatrixAt(k * CARS + i, at(a, CAR[i])); });
  grey.instanceMatrix.needsUpdate = true;
  for (const { kind, own, cars, models } of SETS) {
    const n = new Map<() => void, number>();
    own.forEach((a, t) => {
      line(a);
      // The platform is on the right of the way, so it is at -z for a car that faces back.
      cars.forEach((car, i) => {
        const k = n.get(car.build) ?? 0;
        n.set(car.build, k + 1);
        models.get(car.build)!.set(k, at(a, CAR[i], car.back), car.back ? 0 : a.door, car.back ? a.door : 0, !car.back);
      });
      if (kind === 'tram') FOLD.forEach((p, i) => folds.set(t * FOLD.length + i, at(a, p), 0, 0, true));
    });
    for (const { done } of models.values()) done();
  }
  folds.done();
}
placeRail();
