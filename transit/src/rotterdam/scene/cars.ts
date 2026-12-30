// The cars: the shared cars where the traffic has them, and those that stand beside the bus station.
import { Matrix4, Vector3 } from 'three';
import type { Pose } from '../../../../shared/trafficsim.js';
import { onAxles } from '../../driving.ts';
import { carsOf } from '../../scene/cars.ts';
import { STREET } from '../dims.ts';
import { PARKED } from '../parked.ts';
import { makeTraffic, MODELS } from '../traffic.ts';
import type { Mover } from '../traffic.ts';
import { V } from './light.ts';

/** All in the streets. buses.ts draws the buses, and traffic.ts the trams and the bicycles. */
export const traffic = makeTraffic();
/** The middle and the way of the last body that stand() put. */
export const body: Pose = { x: 0, z: 0, dx: 1, dz: 0 };
const m = new Matrix4(), x = new Vector3(), y = new Vector3(), z = new Vector3();
/** Puts a body on its two axles, on a flat road or on a ramp. Returns how much its way bends to the right. */
export function stand(out: Matrix4, { route, s }: Mover, mid: number, axle: number): number {
  const bend = onAxles(route, s, mid, axle, body), a = route.y(body.x + body.dx * axle, body.z + body.dz * axle), b = route.y(body.x - body.dx * axle, body.z - body.dz * axle);
  x.set(body.dx, (a - b) / (2 * axle), body.dz).normalize();
  z.set(-body.dz, 0, body.dx);
  y.crossVectors(z, x);
  out.makeBasis(x, y, z).setPosition(body.x, (a + b) / 2, body.z);
  return bend;
}
/** The parked cars as carsOf() takes them, with their lamps and brakes off. */
const still = PARKED.map(p => ({ kind: p.model, paint: p.tone, path: '', s: 0, v: 1, a: 0, dark: true, at: new Matrix4().makeTranslation(p.x, STREET.road, p.z) }));
/** A car's look needs paint. */
const drawn = traffic.cars.map(of => ({ of, get path() { return of.path; }, get s() { return of.s; }, get v() { return of.v; }, get a() { return of.a; }, paint: of.tone }));
const CARS = MODELS.map(kind => { const own = drawn.filter(a => a.of.model === kind), parked = still.filter(p => p.kind === kind); return { own, parked, ...carsOf(V, kind, [...own, ...parked]) }; }).filter(c => c.own.length + c.parked.length);
/** Puts each car where the traffic has it, dt seconds on. */
export function placeCars(dt = 0) {
  for (const { own, parked, mid, axle, set, done } of CARS) {
    for (const a of own) if (!a.of.out) set(a, m, stand(m, a.of, mid, axle), dt);
    for (const p of parked) set(p, p.at, 0, 0);
    done();
  }
}
