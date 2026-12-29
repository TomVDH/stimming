// The cars and the trolleybuses where the traffic has them, and the parked cars.
import { Matrix4 } from 'three';
import type { Pose } from '../../../../shared/trafficsim.js';
import type { CarKind } from '../../../../shared/vehicles/sizes.js';
import { carsOf } from '../../scene/cars.ts';
import { coachesOf } from '../../scene/coaches.ts';
import type { DrivenCoach } from '../../scene/coaches.ts';
import { carsAt, MOST } from '../busy.ts';
import { BLOCK, street } from '../dims.ts';
import { OPENS } from '../hour.ts';
import { pose } from '../lanes.ts';
import { PARKED, PARKS } from '../parking.ts';
import { KINDS, makeTraffic } from '../traffic.ts';
import type { Rare, Vehicle } from '../traffic.ts';
import { LINES } from '../wires.ts';
import { V } from './light.ts';
import { lightUp } from './corner.ts';

/** The traffic, which the people wait for. */
export const road = makeTraffic(5, carsAt(OPENS), V.rare as Rare | null, MOST.cars);
const m = new Matrix4(), fore: Pose = { x: 0, z: 0, dx: 1, dz: 0 }, aft: Pose = { ...fore };
/** Writes the place of a body with the way (fx, fy, fz) at x, y and z. slope is true on the street, which also falls across the way. */
function lay(m: Matrix4, x: number, y: number, z: number, fx: number, fy: number, fz: number, slope: boolean) {
  // The road's own normal, then square to the way.
  let nx = slope ? street(x - 1, z) - street(x + 1, z) : 0, ny = 2, nz = slope ? street(x, z - 1) - street(x, z + 1) : 0;
  const on = nx * fx + ny * fy + nz * fz;
  nx -= on * fx; ny -= on * fy; nz -= on * fz;
  const l = Math.hypot(nx, ny, nz);
  nx /= l; ny /= l; nz /= l;
  return m.set(fx, nx, fy * nz - fz * ny, x, fy, ny, fz * nx - fx * nz, y, fz, nz, fx * ny - fy * nx, z, 0, 0, 0, 1);
}
const off = ({ x, z }: Pose) => x < BLOCK.x0 || x > BLOCK.x1 || z > BLOCK.front;
/** Puts a body of a on its two axles, and returns how much its way bends to the right. null: it stands off the block. */
function stand(m: Matrix4, a: Vehicle, mid: number, axle: number): number | null {
  const { route } = a;
  // One with both ends off the block would throw its shadow on the cut face.
  if (off(pose(route, a.s - mid + axle + 1, fore)) && off(pose(route, a.s - mid - axle - 1, aft))) return null;
  pose(route, a.s - mid + axle, fore);
  pose(route, a.s - mid - axle, aft);
  const ya = route.y(aft.x, aft.z), yb = route.y(fore.x, fore.z), d = Math.hypot(fore.x - aft.x, yb - ya, fore.z - aft.z);
  lay(m, (fore.x + aft.x) / 2, (ya + yb) / 2, (fore.z + aft.z) / 2, (fore.x - aft.x) / d, (yb - ya) / d, (fore.z - aft.z) / d, a.place === 'city');
  return (fore.dz * aft.dx - fore.dx * aft.dz) / (2 * axle);
}
/** The parked cars, as carsOf() takes them: with their lamps off. */
const still = PARKED.map(p => {
  const up = p.y > -5, rise = up ? street(p.x + p.dx, p.z + p.dz) - street(p.x, p.z) : 0, d = Math.hypot(1, rise);
  return { path: '', s: 0, v: 1, a: 0, dark: true, paint: p.paint, kind: p.kind, at: lay(new Matrix4(), p.x, p.y, p.z, p.dx / d, rise / d, p.dz / d, up) };
});
const kinds: CarKind[] = [...new Set<CarKind>([...KINDS, ...PARKS, ...(V.rare ? [V.rare] : [])])];
const CARS = kinds.map(kind => { const of = road.all.filter(a => a.kind === kind), parked = still.filter(p => p.kind === kind); return { of, parked, ...carsOf(V, kind, [...of, ...parked]) }; });
/** The buses, and those who ride in them. */
export const BUSES = coachesOf(V, road.buses as (Vehicle & DrivenCoach)[], stand, a => LINES[a.path]);
/** Puts all where the traffic has them, dt seconds on, and lights the corner. */
export function placeCars(dt = 0) {
  for (const { of, parked, mid, axle, set, done } of CARS) {
    for (const a of of) { const bend = a.out ? null : stand(m, a, mid, axle); if (bend !== null) set(a, m, bend, dt); }
    for (const p of parked) set(p, p.at, 0, 0);
    done();
  }
  BUSES.place(dt);
  lightUp(road.t);
}
/** Moves the traffic on by dt seconds, and puts all. */
export function runCars(dt: number) { road.step(Math.min(dt, 0.1)); placeCars(dt); }
