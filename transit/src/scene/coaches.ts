// The North American trolleybuses of any place, with their poles on the wires, on their springs, and the people in them.
import { Matrix4, Vector3 } from 'three';
import type { Vehicles } from '../../../shared/vehicles/index.js';
import { COACH } from '../../../shared/vehicles/sizes.js';
import type { BodyId } from '../../../shared/vehicles/sizes.js';
import { hangSway, makeSway, stepSway } from '../../../shared/vehicles/springs.js';
import type { Sway } from '../../../shared/vehicles/springs.js';
import type { Line } from '../trolley.ts';
import type { Ride } from './riders.ts';
import { polesTo } from './trolley.ts';

/** What a bus's look needs from the traffic. s is its front bumper on its way, door is 0 shut to 1 open, and a is its pull now. */
export interface DrivenCoach { kind: 'trolley' | 'trolleyBendy'; out: boolean; s: number; v: number; a: number; door: number }
const { first, solo, bendy, track, floor } = COACH;
/** One body: its middle behind the front bumper, half its axle distance, the foot of its poles behind the bumper, and where people stand in it: along it, then across it. */
interface Plan { kind: DrivenCoach['kind']; body: BodyId; mid: number; axle: number; poles?: number; stand: [number, number][] }
const FRONT = { mid: (first + bendy.second) / 2, axle: (bendy.second - first) / 2 }, REAR = { mid: (bendy.joint + bendy.last) / 2, axle: (bendy.last - bendy.joint) / 2 };
const AISLE: [number, number][] = [[2.2, 0.1], [1.2, -0.2], [0.2, 0.2], [-0.9, -0.1], [-2, 0.2]];
const PLANS: Plan[] = [
  { kind: 'trolley', body: 'coach', mid: (first + solo.second) / 2, axle: (solo.second - first) / 2, poles: solo.pole, stand: [...AISLE, [-3.1, 0.1], [-4.4, -0.1]] },
  { kind: 'trolleyBendy', body: 'coachFront', ...FRONT, stand: AISLE }, { kind: 'trolleyBendy', body: 'coachRear', ...REAR, poles: bendy.pole, stand: [[1.2, 0.1], [0.2, -0.2], [-1, 0.2], [-2, -0.1], [-3.4, 0.1]] },
];
// The driver sits, so the floor hides the legs. behind is counted from the bumper.
const DRIVER = { behind: 1.5, across: -0.67, y: 0.12 }, EMPTY = 0.25;
interface Part<T> { of: T; at: Matrix4; sway: Sway; lean: Sway; lead?: Part<T>; shown: boolean }
/** Makes the buses from the place's vehicles.
 * stand puts a body on its way and returns how much the way bends to the right, or null where the body is off the block. lineOf gives the wires over a bus.
 * place() puts each bus, dt seconds on. riders() calls put for all who ride, and seats is how many that is at most. */
export function coachesOf<T extends DrivenCoach>(V: Vehicles, all: readonly T[], stand: (m: Matrix4, a: T, mid: number, axle: number) => number | null, lineOf: (a: T) => Line | undefined) {
  const parts: Part<T>[] = [], bodies = PLANS.map(plan => {
    const own = all.filter(a => a.kind === plan.kind).map((of): Part<T> => { const lead = plan.body === 'coachRear' ? parts.find(p => p.of === of) : undefined, sway = makeSway(); return { of, at: new Matrix4(), sway, lean: lead ? makeSway() : sway, lead, shown: false }; });
    parts.push(...own);
    return { ...plan, own, model: V.body(plan.body, own.length) };
  }), poles = V.body('trolleyPoles', all.length), spot = new Vector3();
  function place(dt = 0) {
    for (const { model, own, mid, axle, poles: pole } of bodies) {
      for (const part of own) {
        const { of, at, sway, lean, lead } = part, bend = of.out ? null : stand(at, of, mid, axle);
        part.shown = bend !== null;
        if (bend === null) continue;
        if (dt > 0) stepSway(sway, { wb: 2 * axle, track }, dt, of.a, 0, of.v * of.v * bend, null, V.busSprings);
        // The rear part hangs on the front one at the joint.
        if (lead) hangSway(lean, sway, axle, lead.sway, FRONT.mid - bendy.joint);
        model.set(at, { near: of.door, sway: lean });
        const line = pole && lineOf(of);
        if (line) poles.set(polesTo(line, of.s - pole, at, mid - pole));
      }
      model.done();
    }
    poles.done();
  }
  function riders(put: Ride) {
    let k = 0;
    for (const { own, stand: places, mid } of bodies) for (const { at, lead, shown } of own) {
      const from = k, [dx, , dz] = at.elements;
      k += places.length + 1;
      if (!shown) continue;
      const seat = (i: number, x: number, z: number, y: number, d: number, drives: boolean) => { spot.set(x, y, z).applyMatrix4(at); put(i, spot.x, spot.y, spot.z, d * dx, d * dz, drives); };
      if (!lead) seat(from, mid - DRIVER.behind, DRIVER.across, DRIVER.y, 1, true);
      places.forEach(([x, z], n) => { if ((from + n) * 0.618 % 1 > EMPTY) seat(from + n + 1, x, z, floor, n % 2 ? -1 : 1, false); });
    }
  }
  return { place, riders, seats: bodies.reduce((sum, b) => sum + b.own.length * (b.stand.length + 1), 0) };
}
