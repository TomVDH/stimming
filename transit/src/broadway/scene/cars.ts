// The cars on the streets: the shared cars where the traffic has them, on a street that climbs.
import { Matrix4 } from 'three';
import type { Pose } from '../../../../shared/trafficsim.js';
import type { CarKind } from '../../../../shared/vehicles/sizes.js';
import { carsOf } from '../../scene/cars.ts';
import { carsAt, MOST } from '../busy.ts';
import { street } from '../dims.ts';
import { OPENS } from '../hour.ts';
import { pose } from '../lanes.ts';
import { KINDS, makeTraffic } from '../traffic.ts';
import type { Rare, Vehicle } from '../traffic.ts';
import { light } from './corner.ts';
import { PARKED } from '../carpark.ts';
import { ROAD } from './land.ts';
import { V } from './light.ts';

/** The traffic, which the buses share. */
export const road = makeTraffic(5, carsAt(OPENS), V.rare as Rare | null, MOST.cars);
/** The cars in the car park, as carsOf() takes them: they stand, with their lamps and brakes off. */
const still = PARKED.map(p => ({ ...p, path: '', v: 1, a: 0, dark: true }));
const CARS = ([...KINDS, ...(V.rare ? [V.rare] : [])] as CarKind[]).map(kind => { const of = road.all.filter(a => a.kind === kind), parked = still.filter(p => p.kind === kind); return { of, parked, ...carsOf(V, kind, [...of, ...parked]) }; });
const m = new Matrix4(), fore: Pose = { x: 0, z: 0, dx: 1, dz: 0 }, aft: Pose = { ...fore };
// The street is one plane. Its normal is every car's up.
const N = [street(0, 0) - street(1, 0), 1, street(0, 0) - street(0, 1)], L = Math.hypot(...N), [nx, ny, nz] = N.map(v => v / L);
/** Puts a body of a on its axles, and returns how much its way bends to the right. mid is its middle behind the bumper, and axle half its axle distance. */
export function stand(m: Matrix4, a: Vehicle, mid: number, axle: number): number {
  pose(a.path, a.s - mid + axle, fore);
  pose(a.path, a.s - mid - axle, aft);
  const x = (fore.x + aft.x) / 2, z = (fore.z + aft.z) / 2, rise = street(fore.x, fore.z) - street(aft.x, aft.z), d = Math.hypot(fore.x - aft.x, rise, fore.z - aft.z);
  const fx = (fore.x - aft.x) / d, fy = rise / d, fz = (fore.z - aft.z) / d;
  m.set(fx, nx, fy * nz - fz * ny, x, fy, ny, fz * nx - fx * nz, street(x, z) + ROAD, fz, nz, fx * ny - fy * nx, z, 0, 0, 0, 1);
  return (fore.dz * aft.dx - fore.dx * aft.dz) / (2 * axle);
}
/** Where each parked car stands, on the slope of the street. */
const BAYS = new Map(still.map(p => {
  const rise = p.dx * (street(1, 0) - street(0, 0)) + p.dz * (street(0, 1) - street(0, 0)), d = Math.hypot(1, rise), fx = p.dx / d, fy = rise / d, fz = p.dz / d;
  return [p, new Matrix4().set(fx, nx, fy * nz - fz * ny, p.x, fy, ny, fz * nx - fx * nz, street(p.x, p.z) + ROAD, fz, nz, fx * ny - fy * nx, p.z, 0, 0, 0, 1)];
}));
/** Puts each car where the traffic has it, dt seconds on, and lights the corner. */
export function placeCars(dt = 0) {
  for (const { of, parked, mid, axle, set, done } of CARS) {
    for (const a of of) if (!a.out) set(a, m, stand(m, a, mid, axle), dt);
    for (const p of parked) set(p, BAYS.get(p)!, 0, 0);
    done();
  }
  light(road.t);
}
/** Moves the traffic on by dt seconds, and puts the cars. */
export function runCars(dt: number) { road.step(Math.min(dt, 0.1)); placeCars(dt); }
