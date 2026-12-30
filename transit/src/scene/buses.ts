// The European buses of any place: the shared city bus and bendy bus, on their springs.
import { Matrix4 } from 'three';
import type { Vehicles } from '../../../shared/vehicles/index.js';
import { BUS } from '../../../shared/vehicles/sizes.js';
import type { BodyId, Livery } from '../../../shared/vehicles/sizes.js';
import { BUS_SEATS, rideBus } from './riders.ts';
import type { Ride, Stands } from './riders.ts';
import { hangSway, makeSway, stepSway } from '../../../shared/vehicles/springs.js';

/** What a bus's look needs from the traffic. door is 0 shut to 1 open, and a is its pull now. */
export interface DrivenBus { kind: 'bus' | 'bendy'; out: boolean; v: number; a: number; door: number }
/** One body: its middle behind the front bumper, and half its axle distance. */
const PLANS: { kind: DrivenBus['kind']; body: BodyId; mid: number; axle: number }[] = [
  { kind: 'bus', body: 'cityBus', mid: BUS.front, axle: BUS.axle },
  { kind: 'bendy', body: 'bendyFront', mid: BUS.front, axle: BUS.axle },
  { kind: 'bendy', body: 'bendyRear', mid: (BUS.joint + BUS.last) / 2, axle: (BUS.last - BUS.joint) / 2 },
];
/** Makes the buses of one livery from the place's vehicles. stand puts a body on its way, and returns how much the way bends to the right.
 * place() puts each bus where the traffic has it, dt seconds on. riders() calls put for all who ride. */
export function busesOf<T extends DrivenBus>(V: Vehicles, livery: Livery, all: readonly T[], stand: (m: Matrix4, a: T, mid: number, axle: number) => number) {
  const bodies = PLANS.map(plan => {
    const own = all.filter(a => a.kind === plan.kind);
    return { ...plan, model: V.body(plan.body, own.length, { livery }), own: own.map(of => ({ of, at: new Matrix4(), sway: makeSway(), lean: makeSway() })) };
  }), [, front, rear] = bodies;
  const spot = (m: Matrix4): Stands => { const e = m.elements; return { x: e[12], y: e[13], z: e[14], dx: e[0], dz: e[2] }; };
  function riders(put: Ride) {
    all.forEach((a, k) => {
      if (a.out) return;
      const [one, ...more] = bodies.flatMap(b => b.own.filter(o => o.of === a).map(o => spot(o.at)));
      rideBus(k * BUS_SEATS, one, more[0] ?? null, put);
    });
  }
  function place(dt = 0) {
    for (const b of bodies) {
      b.own.forEach((o, i) => {
        if (o.of.out) return;
        const bend = stand(o.at, o.of, b.mid, b.axle);
        // The brakes push the nose down, and a bend leans the body out.
        if (dt > 0) stepSway(o.sway, { wb: 2 * b.axle, track: BUS.track }, dt, o.of.a, 0, o.of.v * o.of.v * bend, null, V.busSprings);
        // The rear part hangs on the front one at the joint.
        if (b === rear) hangSway(o.lean, o.sway, b.axle, front.own[i].sway, BUS.front - BUS.joint);
        b.model.set(o.at, { near: o.of.door, sway: b === rear ? o.lean : o.sway });
      });
      b.model.done();
    }
  }
  return { place, riders, seats: all.length * BUS_SEATS };
}
