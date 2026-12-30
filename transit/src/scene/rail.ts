// The trams, trains and subway trains at true size.
import { Matrix4 } from 'three';
import { each } from '../../../shared/breath.js';
import { TRAINS } from '../../../shared/vehicles/sizes.js';
import type { BodyId } from '../../../shared/vehicles/sizes.js';
import { FAR, FLOOR, STATION, SUB, SUBWAY, TRAIN_WIRE, WIRE } from '../dims.ts';
import { makeRail, midsOf, onTrack, STOCK } from '../rail.ts';
import type { Pose } from '../../../shared/trafficsim.js';
import type { Body } from '../../../shared/vehicles/index.js';
import type { Stock, Train } from '../rail.ts';
import { BEHIND, onSiding, THIRD } from '../yard.ts';
import { V } from './vehicles.ts';

export const rail = makeRail();
// The rail top of each kind; a subway track has its own height.
const HIGH = FLOOR.station - STATION.rise, TOP: Record<Stock, number> = { tram: 0.01, train: HIGH, ic: HIGH, hst: HIGH, double: HIGH, sub: 0 };
const MIDS: Record<Stock, number[]> = { tram: midsOf('tram'), train: midsOf('train'), ic: midsOf('ic'), hst: midsOf('hst'), double: midsOf('double'), sub: midsOf('sub') };
const ofKind = (kind: Stock) => rail.all.filter(a => a.track.kind === kind);

/** One car: its model, and where people stand in it: along the car, across it, and over the floor by the doors. back faces the rear. */
interface Plan { body: BodyId; back?: boolean; stand: [x: number, z: number, up?: number][] }
const STAND: Plan['stand'] = [[-6.6, 0.4], [-5, -0.35], [-2.4, 0.3], [-1.9, -0.45], [0.7, 0.1], [2.3, 0.5], [3.6, -0.3], [6.2, 0.25]];
const HUNG: Plan['stand'] = [[-2.5, 0.2], [-1.5, -0.35], [-0.1, 0.1], [1.4, 0.4], [2.5, -0.15]], AFT: Plan['stand'] = [[-2.6, 0.1], [-1.1, -0.1], [0.8, 0.3]];
// By the doors and along the aisle of the train.
const AISLE: Plan['stand'] = [[-7.2, 0.3], [-6.6, -0.4], [-4.8, 0.05], [-2.6, -0.1], [-0.8, 0.6], [0.3, -0.5], [2.9, 0.1], [5, -0.05], [6.7, 0.45], [7.3, -0.25]];
// By the doors and between the seats of a coach.
const COACH: Plan['stand'] = [[-11.9, 0.3], [-11.6, -0.4], [-7.1, 0.05], [-3.6, -0.05], [0.4, 0.05], [4.2, 0], [8.3, -0.05], [11.7, 0.4]];
// The aisle of the express.
const EXPRESS: Plan['stand'] = [[-7.4, 0.05], [-1.2, -0.05], [4.6, 0]], NOSE: Plan['stand'] = [[-8, 0.05], [0.6, 0]];
// By the doors, on the lower floor and on the upper one.
const DECKS: Plan['stand'] = [[-7.2, 0.3], [-6.7, -0.4], [6.8, 0.35], [7.2, -0.25], [-3.5, 0.05, -0.36], [1.8, 0, -0.36], [-5.3, 0.05, 1.72], [-0.1, 0, 1.72], [3.6, -0.05, 1.72]];
const ALL: { kind: Stock; floor: number; shift: number; driver?: readonly [number, number]; cars: Plan[] }[] = [
  { kind: 'sub', floor: SUB.rise, shift: 1, cars: [{ body: 'subCab', stand: STAND }, { body: 'subMid', stand: STAND }, { body: 'subCab', back: true, stand: STAND }] },
  { kind: 'train', floor: TRAINS.train.floor, shift: 0.5, driver: TRAINS.train.driver, cars: [{ body: 'trainCab', stand: AISLE }, { body: 'trainMid', stand: AISLE }, { body: 'trainCab', back: true, stand: AISLE }] },
  { kind: 'ic', floor: TRAINS.ic.floor, shift: 0.3, driver: TRAINS.ic.driver, cars: [{ body: 'icLoco', stand: [] }, { body: 'icCoach', stand: COACH }, { body: 'icCoach', back: true, stand: COACH }] },
  { kind: 'hst', floor: TRAINS.hst.floor, shift: 0.3, driver: TRAINS.hst.driver, cars: TRAINS.hst.cars.map(({ body, back }) => ({ body, back, stand: body === 'hstCab' ? NOSE : EXPRESS })) },
  { kind: 'double', floor: TRAINS.double.floor, shift: 0.3, driver: TRAINS.double.driver, cars: TRAINS.double.cars.map(({ body, back }) => ({ body, back, stand: DECKS })) },
  { kind: 'tram', floor: TRAINS.tram.floor, shift: 0.4, driver: TRAINS.tram.driver, cars: [
    { body: 'tramCab', stand: AFT }, { body: 'tramHung', stand: HUNG }, { body: 'tramMid', stand: [[-0.9, 0.1], [0.4, -0.1]] }, { body: 'tramHung', stand: HUNG }, { body: 'tramCab', back: true, stand: AFT },
  ] },
];
const REAL = ALL.filter(r => SUBWAY || r.kind !== 'sub');
// The overhead wire over the rails of each kind.
const OVER: Record<Stock, number> = { tram: WIRE.y, train: TRAIN_WIRE.y - HIGH, ic: TRAIN_WIRE.y - HIGH, hst: TRAIN_WIRE.y - HIGH, double: TRAIN_WIRE.y - HIGH, sub: 0 };
// The trams and the subway wear the Brussels colours (Tom, 2026-12-25). Trains have one livery each.
// Cars with the same model share its meshes. The third coach of the IC is one more.
const SETS = await each(REAL, r => {
  const own = ofKind(r.kind), models = new Map<BodyId, Body>();
  for (const { body } of r.cars) if (!models.has(body)) models.set(body, V.body(body, own.length * r.cars.filter(c => c.body === body).length + (body === 'icCoach' ? 1 : 0), { wire: OVER[r.kind], livery: 'brussels' }));
  return { ...r, own, models };
});

const m = new Matrix4(), JOINT = STOCK.tram.gap / 2, folds = V.body('tramFold', ofKind('tram').length * (STOCK.tram.cars.length - 1), { livery: 'brussels' }), BOGIE = TRAINS.tram.bogie!;
// The middle and the heading of each car of one train, and the tram's joints.
const spot = (): Pose => ({ x: 0, z: 0, dx: 1, dz: 0 }), CAR = Array.from({ length: 8 }, spot), FOLD = Array.from({ length: 4 }, spot);
// A car past the light is not drawn. DARK is its middle's place.
const DARK = FAR + 13, dark = (p: Pose) => Math.abs(p.x) > DARK;
const shift = (p: Pose, d: number) => { p.x += d * p.dx; p.z += d * p.dz; };
// A car rides on two bogies, this far from its middle.
const BOGIES = 9, fore = spot(), aft = spot();
/** Puts p in the middle between two points of a way, with its heading along them. */
function rides(on: (s: number, out: Pose) => Pose, s: number, half: number, p: Pose): Pose {
  on(s + half, fore);
  on(s - half, aft);
  const dx = fore.x - aft.x, dz = fore.z - aft.z, d = Math.hypot(dx, dz);
  return Object.assign(p, { x: (fore.x + aft.x) / 2, z: (fore.z + aft.z) / 2, dx: dx / d, dz: dz / d });
}
/** Reads where each car of a train is. A car that goes backwards keeps its own heading. */
function line(a: Train) {
  const { kind } = a.track, mids = MIDS[kind], { cars } = STOCK[kind], end = cars.length - 1;
  if (kind !== 'tram') {
    const way = (s: number, out: Pose) => onTrack(a.track, s, out), k = a.turned ? -1 : 1;
    mids.forEach((d, i) => {
      const p = rides(way, a.turned ? a.u - a.long + d : a.u - d, BOGIES, CAR[i]);
      p.dx *= k;
      p.dz *= k;
    });
    return;
  }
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

// The shunter's place.
const ENGINE = spot(), shunts = () => rides(onSiding, rail.shunter.s, 1.75, ENGINE);
const EMPTY = 0.3;
/** How many people ride at most, all the drivers included. */
export const SEATS = SETS.reduce((sum, r) => sum + r.own.length * (r.cars.reduce((n, c) => n + c.stand.length, 0) + (r.driver ? 1 : 0)), 1);
/** Calls put for each person who rides, with a number that stays the same. */
export function riders(put: (k: number, x: number, y: number, z: number, dx: number, dz: number, drives: boolean) => void) {
  let k = 0;
  for (const { kind, own, cars, floor, shift, driver } of SETS) for (const a of own) {
    const t = a.track, y = TOP[kind] + t.y, off = a.state === 'away';
    if (!off) line(a);
    const seat = (p: Pose, s: number, z: number, h: number, d: number, drives: boolean) => put(k, p.x + s * p.dx - z * p.dz, y + h, p.z + s * p.dz + z * p.dx, d * p.dx, d * p.dz, drives);
    if (driver) {
      // The driver sits, so the floor hides the legs.
      const last = a.turned ? cars.length - 1 : 0, d = a.turned ? -1 : 1;
      if (!off && !dark(CAR[last])) seat(CAR[last], d * driver[0], 0, driver[1], d, true);
      k++;
    }
    cars.forEach((car, i) => car.stand.forEach(([x, z, up = 0], n) => {
      if (!off && !dark(CAR[i]) && k * 0.618 % 1 >= EMPTY) seat(CAR[i], (car.back ? -x : x) + (k * 0.367 % 1 - 0.5) * shift, z, floor + up, n % 2 ? 1 : -1, false);
      k++;
    }));
  }
  // The shunter's driver looks to the platforms.
  const { x, z, dx, dz } = shunts(), [s, h] = TRAINS.shunter.driver!;
  if (!dark(ENGINE)) put(k, x - s * dx, HIGH + h, z - s * dz, -dx, -dz, true);
}
// The door on the right of the way opens, or the left one: on the side of the platform.
const RIGHT = new Map(rail.all.map(a => {
  const t = a.track;
  const mids = STATION.platforms.map(([a, b]) => (a + b) / 2), near = mids.reduce((m, z) => Math.abs(z - t.z) < Math.abs(m - t.z) ? z : m);
  return [a, TOP[t.kind] !== HIGH || (near - t.z) * t.dx > 0];
}));
// The IC's third coach: in the train, or with the shunter. held: the shunter covers its red lamps.
const THIRDS = spot(), coaches = SETS.find(s => s.kind === 'ic')!.models.get('icCoach')!;
function coach(place: Matrix4, held: boolean) { if (!dark(THIRDS)) coaches.set(place, { leads: held }); }
const engine = V.body('shunter', 1);
/** A place on the station's rails. d is 1 to face along the way, and -1 to face back. */
const stood = (p: Pose, d = 1) => m.set(d * p.dx, 0, -d * p.dz, p.x, 0, 1, 0, HIGH, d * p.dz, 0, d * p.dx, p.z, 0, 0, 0, 1);
/** Puts each car where the timetable has it. */
export function placeRail() {
  for (const { kind, own, cars, models } of SETS) {
    for (const a of own) {
      if (a.state === 'away') continue;
      line(a);
      // The right of the way is at +z for a car that faces forward.
      cars.forEach((car, i) => {
        if (dark(CAR[i])) return;
        const near = RIGHT.get(a) !== !!car.back;
        models.get(car.body)!.set(at(a, CAR[i], car.back), { near: near ? a.door : 0, far: near ? 0 : a.door, leads: !!car.back === a.turned || a.third && i === cars.length - 1 });
      });
      if (a.third) coach(at(a, onTrack(a.track, a.u - a.long + THIRD / 2 - TRAINS.ic.gap / 2, THIRDS), true), false);
      if (kind === 'tram') for (const p of FOLD) folds.set(at(a, p));
    }
    if (kind === 'ic' && rail.shunter.coach) coach(stood(rides(onSiding, rail.shunter.s - BEHIND, BOGIES, THIRDS)), true);
    for (const { done } of models.values()) done();
  }
  folds.done();
  shunts();
  if (!dark(ENGINE)) engine.set(stood(ENGINE, -1));
  engine.done();
}
placeRail();
