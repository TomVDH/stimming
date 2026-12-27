// The buses: the shared Flemish city bus and bendy bus where the timetable has them, with the people who ride in them.
import { Matrix4, Vector3 } from 'three';
import { BUS } from '../../../../shared/vehicles/sizes.js';
import type { BodyId } from '../../../../shared/vehicles/sizes.js';
import { hangSway, makeSway, stepSway } from '../../../../shared/vehicles/springs.js';
import { poseOn } from '../../../../shared/trafficsim.js';
import type { Pose } from '../../../../shared/trafficsim.js';
import { makeBuses } from '../buses.ts';
import type { Bus, Kind } from '../buses.ts';
import { STREET } from '../dims.ts';
import { walks } from './crossings.ts';
import { V } from './light.ts';

export const buses = makeBuses(undefined, walks);
type Seat = readonly [x: number, z: number];
/** One body: its middle behind the front bumper, half its axle distance, and where people stand in it: along it, then across it. */
interface Plan { kind: Kind; body: BodyId; mid: number; axle: number; stand: readonly Seat[] }
const AISLE: Seat[] = [[2.1, 0.1], [0.9, 0.5], [0.3, -0.2], [-0.8, 0.3], [-2.1, 0], [-3.4, -0.1]];
const PLANS: Plan[] = [
  { kind: 'bus', body: 'cityBus', mid: BUS.front, axle: BUS.axle, stand: [...AISLE, [-4.6, 0.2]] },
  { kind: 'bendy', body: 'bendyFront', mid: BUS.front, axle: BUS.axle, stand: AISLE },
  { kind: 'bendy', body: 'bendyRear', mid: (BUS.joint + BUS.last) / 2, axle: (BUS.last - BUS.joint) / 2, stand: [[1, 0.2], [0.2, -0.3], [-1.6, 0.1], [-3.2, 0.4]] },
];
const BODIES = PLANS.map(plan => {
  const own = buses.all.filter(a => a.kind === plan.kind);
  return { ...plan, model: V.body(plan.body, own.length, { livery: 'flemish' }), own: own.map(of => ({ of, at: new Matrix4(), sway: makeSway(), lean: makeSway() })) };
});
const [, FRONT, REAR] = BODIES, fore: Pose = { x: 0, z: 0, dx: 1, dz: 0 }, aft: Pose = { ...fore };
/** Puts a body on its way: each axle follows the line. Returns how much the way bends. */
function stand(m: Matrix4, a: Bus, mid: number, axle: number): number {
  poseOn(a.route.line, a.s - mid + axle, fore);
  poseOn(a.route.line, a.s - mid - axle, aft);
  const dx = fore.x - aft.x, dz = fore.z - aft.z, d = Math.hypot(dx, dz), c = dx / d, s = dz / d;
  m.set(c, 0, -s, (fore.x + aft.x) / 2, 0, 1, 0, STREET.road, s, 0, c, (fore.z + aft.z) / 2, 0, 0, 0, 1);
  return (fore.dz * aft.dx - fore.dx * aft.dz) / (2 * axle);
}
/** Puts each bus where the timetable has it, dt seconds on. The brakes push a nose down on its springs, and a bend leans the body out. */
export function placeBuses(dt = 0) {
  for (const b of BODIES) {
    b.own.forEach((o, i) => {
      if (o.of.out) return;
      const bend = stand(o.at, o.of, b.mid, b.axle);
      if (dt > 0) stepSway(o.sway, { wb: 2 * b.axle, track: BUS.track }, dt, o.of.a, 0, o.of.v * o.of.v * bend, null, V.busSprings);
      // The rear part hangs on the front one at the joint.
      if (b === REAR) hangSway(o.lean, o.sway, b.axle, FRONT.own[i].sway, BUS.front - BUS.joint);
      b.model.set(o.at, { near: o.of.door, sway: b === REAR ? o.lean : o.sway });
    });
    b.model.done();
  }
}
/** Moves the buses on by dt seconds. */
export function runBuses(dt: number) { buses.step(dt); placeBuses(dt); }

// The driver sits, so the floor hides the legs.
const DRIVER = [BUS.front - 1.4, -0.7, 0.05] as const, EMPTY = 0.35, spot = new Vector3();
/** How many people ride at most, the drivers included. */
export const BUS_SEATS = BODIES.reduce((sum, b) => sum + b.own.length * (b.stand.length + 1), 0);
/** Calls put for each person in a bus, with a number that stays the same. */
export function busRiders(put: (k: number, x: number, y: number, z: number, dx: number, dz: number, drives: boolean) => void) {
  let k = 0;
  for (const b of BODIES) for (const { of, at } of b.own) {
    const first = k, [dx, , dz] = at.elements;
    k += b.stand.length + 1;
    if (of.out) continue;
    const seat = (i: number, x: number, z: number, y: number, d: number, drives: boolean) => { spot.set(x, y, z).applyMatrix4(at); put(i, spot.x, spot.y, spot.z, d * dx, d * dz, drives); };
    if (b !== REAR) seat(first, DRIVER[0], DRIVER[1], DRIVER[2], 1, true);
    b.stand.forEach(([x, z], n) => { if ((first + n) * 0.618 % 1 > EMPTY) seat(first + n + 1, x, z, BUS.floor, n % 2 ? -1 : 1, false); });
  }
}
