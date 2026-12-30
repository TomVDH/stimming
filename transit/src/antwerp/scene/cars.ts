// The cars: the shared cars where the traffic has them.
import { Matrix4 } from 'three';
import type { Pose } from '../../../../shared/trafficsim.js';
import { carsOf } from '../../scene/cars.ts';
import { poseAt } from '../../ways.ts';
import { KINDS } from '../cars.ts';
import type { Car } from '../cars.ts';
import { BLOCK } from '../dims.ts';
import { traffic } from './buses.ts';
import { V } from './light.ts';

const MODELS = KINDS.map(kind => { const of = traffic.cars.all.filter(a => a.kind === kind); return { of, ...carsOf(V, kind, of) }; }).filter(c => c.of.length);
const m = new Matrix4(), fore: Pose = { x: 0, z: 0, dx: 1, dz: 0 }, aft: Pose = { ...fore };
/** Puts a car on its axles, and returns how much its way bends to the right. The ramp to the car park falls. */
function stand({ route, s }: Car, mid: number, axle: number): number {
  poseAt(route, s - mid + axle, fore);
  poseAt(route, s - mid - axle, aft);
  const dx = fore.x - aft.x, dz = fore.z - aft.z, y0 = route.y(fore.x, fore.z), y1 = route.y(aft.x, aft.z), d = Math.hypot(dx, dz), h = Math.hypot(d, y0 - y1), c = dx / d, n = dz / d, u = d / h, v = (y0 - y1) / h;
  m.set(c * u, -c * v, -n, (fore.x + aft.x) / 2, v, u, 0, (y0 + y1) / 2, n * u, -n * v, c, (fore.z + aft.z) / 2, 0, 0, 0, 1);
  return (fore.dz * aft.dx - fore.dx * aft.dz) / (2 * axle);
}
/** True while a part of a car near this place is on the block. */
const near = ({ x, z }: Pose) => x > BLOCK.x0 - 4 && x < BLOCK.x1 + 4 && z > BLOCK.back - 4 && z < BLOCK.front + 4;
/** Puts each car where the traffic has it, dt seconds on. */
export function placeCars(dt = 0) {
  for (const { of, mid, axle, set, done } of MODELS) {
    for (const a of of) if (!a.out) { const bend = stand(a, mid, axle); if (near(fore) || near(aft)) set(a, m, bend, dt); }
    done();
  }
}
