// The cars on the streets: the shared cars where the traffic has them, on a street that climbs.
import { Matrix4 } from 'three';
import type { Pose } from '../../../../shared/trafficsim.js';
import { carsOf } from '../../scene/cars.ts';
import { street } from '../dims.ts';
import { pose } from '../lanes.ts';
import { KINDS, makeTraffic } from '../traffic.ts';
import type { Kind, Rare, Vehicle } from '../traffic.ts';
import { light } from './corner.ts';
import { ROAD } from './land.ts';
import { V } from './light.ts';

const road = makeTraffic(5, 44, V.rare as Rare | null);
const CARS = ([...KINDS, ...(V.rare ? [V.rare] : [])] as Kind[]).map(kind => { const of = road.all.filter(a => a.kind === kind); return { of, ...carsOf(V, kind, of) }; });
const m = new Matrix4(), fore: Pose = { x: 0, z: 0, dx: 1, dz: 0 }, aft: Pose = { ...fore };
// The street is one plane. Its normal is every car's up.
const N = [street(0, 0) - street(1, 0), 1, street(0, 0) - street(0, 1)], L = Math.hypot(...N), [nx, ny, nz] = N.map(v => v / L);
/** Puts a on its axles, and returns how much its way bends to the right. */
function stand(a: Vehicle, mid: number, axle: number): number {
  pose(a.path, a.s - mid + axle, fore);
  pose(a.path, a.s - mid - axle, aft);
  const x = (fore.x + aft.x) / 2, z = (fore.z + aft.z) / 2, rise = street(fore.x, fore.z) - street(aft.x, aft.z), d = Math.hypot(fore.x - aft.x, rise, fore.z - aft.z);
  const fx = (fore.x - aft.x) / d, fy = rise / d, fz = (fore.z - aft.z) / d;
  m.set(fx, nx, fy * nz - fz * ny, x, fy, ny, fz * nx - fx * nz, street(x, z) + ROAD, fz, nz, fx * ny - fy * nx, z, 0, 0, 0, 1);
  return (fore.dz * aft.dx - fore.dx * aft.dz) / (2 * axle);
}
/** Puts each car where the traffic has it, dt seconds on, and lights the corner. */
export function placeCars(dt = 0) {
  for (const { of, mid, axle, set, done } of CARS) {
    for (const a of of) if (!a.out) set(a, m, stand(a, mid, axle), dt);
    done();
  }
  light(road.t);
}
/** Moves the traffic on by dt seconds. */
export function runCars(dt: number) { road.step(Math.min(dt, 0.1)); placeCars(dt); }
