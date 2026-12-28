// The buses: the shared city bus and bendy bus in the Flemish colours, where the timetable has them, with the people who ride in them.
import type { Matrix4 } from 'three';
import { poseOn } from '../../../../shared/trafficsim.js';
import type { Pose } from '../../../../shared/trafficsim.js';
import { busesOf } from '../../scene/buses.ts';
import { makeBuses } from '../buses.ts';
import type { Bus } from '../buses.ts';
import { STREET } from '../dims.ts';
import { walks } from './crossings.ts';
import { V } from './light.ts';

export const buses = makeBuses(undefined, walks);
const fore: Pose = { x: 0, z: 0, dx: 1, dz: 0 }, aft: Pose = { ...fore };
/** Puts a body on its way: each axle follows the line. Returns how much the way bends. */
function stand(m: Matrix4, a: Bus, mid: number, axle: number): number {
  poseOn(a.route.line, a.s - mid + axle, fore);
  poseOn(a.route.line, a.s - mid - axle, aft);
  const dx = fore.x - aft.x, dz = fore.z - aft.z, d = Math.hypot(dx, dz), c = dx / d, s = dz / d;
  m.set(c, 0, -s, (fore.x + aft.x) / 2, 0, 1, 0, STREET.road, s, 0, c, (fore.z + aft.z) / 2, 0, 0, 0, 1);
  return (fore.dz * aft.dx - fore.dx * aft.dz) / (2 * axle);
}
/** place() puts each bus, dt seconds on. riders() calls put for each person in one, and seats is how many that is at most. */
export const { place: placeBuses, riders: busRiders, seats: BUS_SEATS } = busesOf(V, 'flemish', buses.all, stand);
/** Moves the buses on by dt seconds. */
export function runBuses(dt: number) { buses.step(dt); placeBuses(dt); }
