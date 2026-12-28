// The cars: the shared cars where the traffic has them, and those that stand in the bays along avenue Fonsny.
import { Matrix4 } from 'three';
import type { Pose } from '../../../../shared/trafficsim.js';
import { carsOf } from '../../scene/cars.ts';
import type { Spots } from '../../ways.ts';
import { KINDS, PARKED } from '../cars.ts';
import { STREET } from '../dims.ts';
import { onAxles } from '../drive.ts';
import { makeTraffic } from '../traffic.ts';
import { V } from './light.ts';

/** All in the streets. buses.ts draws the buses, and trains.ts the trams. */
export const traffic = makeTraffic();
/** The parked cars as carsOf() takes them, with their lamps and brakes off. */
const still = PARKED.map(p => ({ ...p, path: '', s: 0, v: 1, a: 0, dark: true, at: new Matrix4().makeTranslation(p.x, STREET.road, p.z) }));
const MODELS = KINDS.map(kind => { const of = traffic.cars.filter(a => a.kind === kind), parked = still.filter(p => p.kind === kind); return { of, parked, ...carsOf(V, kind, [...of, ...parked]) }; }).filter(c => c.of.length + c.parked.length);
const m = new Matrix4(), body: Pose = { x: 0, z: 0, dx: 1, dz: 0 };
/** Puts a car or a bus on its axles, and returns how much its way bends to the right. */
export function stand(m: Matrix4, { route, s }: { route: Spots; s: number }, mid: number, axle: number): number {
  const bend = onAxles(route, s, mid, axle, body), { x, z, dx, dz } = body;
  m.set(dx, 0, -dz, x, 0, 1, 0, STREET.road, dz, 0, dx, z, 0, 0, 0, 1);
  return bend;
}
/** Puts each car where the traffic has it, dt seconds on. */
export function placeCars(dt = 0) {
  for (const { of, parked, mid, axle, set, done } of MODELS) {
    for (const a of of) if (!a.out) set(a, m, stand(m, a, mid, axle), dt);
    for (const p of parked) set(p, p.at, 0, 0);
    done();
  }
}
/** Moves all in the streets on by dt seconds, and puts the cars. */
export function runCars(dt: number) { traffic.step(dt); placeCars(dt); }
