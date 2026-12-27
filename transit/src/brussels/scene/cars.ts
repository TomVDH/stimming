// The cars: the shared cars where the traffic has them, and those that stand in the bays along avenue Fonsny.
import { Matrix4 } from 'three';
import type { Pose } from '../../../../shared/trafficsim.js';
import { carsOf } from '../../scene/cars.ts';
import { poseAt } from '../../ways.ts';
import { KINDS, PARKED } from '../cars.ts';
import { STREET } from '../dims.ts';
import { makeTraffic } from '../traffic.ts';
import { V } from './light.ts';

/** All in the streets. buses.ts draws the buses, and trains.ts the trams. */
export const traffic = makeTraffic();
/** The parked cars as carsOf() takes them, with their lamps and brakes off. */
const still = PARKED.map(p => ({ ...p, path: '', s: 0, v: 1, a: 0, dark: true, at: new Matrix4().makeTranslation(p.x, STREET.road, p.z) }));
const MODELS = KINDS.map(kind => { const of = traffic.cars.filter(a => a.kind === kind), parked = still.filter(p => p.kind === kind); return { of, parked, ...carsOf(V, kind, [...of, ...parked]) }; }).filter(c => c.of.length + c.parked.length);
const m = new Matrix4(), fore: Pose = { x: 0, z: 0, dx: 1, dz: 0 }, aft: Pose = { ...fore };
/** Puts a car or a bus on its axles, and returns how much its way bends to the right. */
export function stand(m: Matrix4, { route, s }: { route: Parameters<typeof poseAt>[0]; s: number }, mid: number, axle: number): number {
  poseAt(route, s - mid + axle, fore);
  poseAt(route, s - mid - axle, aft);
  const d = Math.hypot(fore.x - aft.x, fore.z - aft.z), c = (fore.x - aft.x) / d, n = (fore.z - aft.z) / d;
  m.set(c, 0, -n, (fore.x + aft.x) / 2, 0, 1, 0, STREET.road, n, 0, c, (fore.z + aft.z) / 2, 0, 0, 0, 1);
  return (fore.dz * aft.dx - fore.dx * aft.dz) / (2 * axle);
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
