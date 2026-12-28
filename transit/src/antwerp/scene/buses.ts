// The buses: the shared city bus and bendy bus in the Flemish colours, where the traffic has them. There are no names and no numbers.
import type { Matrix4 } from 'three';
import type { Pose } from '../../../../shared/trafficsim.js';
import { busesOf } from '../../scene/buses.ts';
import { poseAt } from '../../ways.ts';
import type { Bus } from '../buses.ts';
import { STREET } from '../dims.ts';
import { makeTraffic } from '../traffic.ts';
import { V } from './light.ts';

/** All that drives in the streets, and the trams in the tunnels. */
export const traffic = makeTraffic();
const fore: Pose = { x: 0, z: 0, dx: 1, dz: 0 }, aft: Pose = { ...fore };
/** Puts a body on its way: each axle follows the line. Returns how much the way bends. */
function stand(m: Matrix4, a: Bus, mid: number, axle: number): number {
  poseAt(a.route, a.s - mid + axle, fore);
  poseAt(a.route, a.s - mid - axle, aft);
  const dx = fore.x - aft.x, dz = fore.z - aft.z, d = Math.hypot(dx, dz), c = dx / d, s = dz / d;
  m.set(c, 0, -s, (fore.x + aft.x) / 2, 0, 1, 0, STREET.road, s, 0, c, (fore.z + aft.z) / 2, 0, 0, 0, 1);
  return (fore.dz * aft.dx - fore.dx * aft.dz) / (2 * axle);
}
/** Puts each bus, dt seconds on. */
export const { place: placeBuses } = busesOf(V, 'flemish', traffic.buses.all, stand);
