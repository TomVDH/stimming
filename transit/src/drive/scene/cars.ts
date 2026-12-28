// The cars and the two trolleybuses, where the traffic has them. The buses have no wires and poles yet.
import { Matrix4 } from 'three';
import { COACH } from '../../../../shared/vehicles/sizes.js';
import { makeSway } from '../../../../shared/vehicles/springs.js';
import { carsOf } from '../../scene/cars.ts';
import { ROAD, street } from '../dims.ts';
import { KINDS, makeTraffic, spot } from '../traffic.ts';
import type { Vehicle } from '../traffic.ts';
import { V } from './light.ts';

/** The traffic on the whole street. */
export const road = makeTraffic(7, 76);
const CARS = KINDS.map(kind => { const of = road.all.filter(a => a.kind === kind); return { of, ...carsOf(V, kind, of) }; });
const buses = road.all.filter(a => a.kind === 'trolleyBendy'), { first, bendy } = COACH, still = makeSway();
const BODIES = [{ body: V.body('coachFront', buses.length), mid: (first + bendy.second) / 2 }, { body: V.body('coachRear', buses.length), mid: (bendy.joint + bendy.last) / 2 }];
const m = new Matrix4();
// The street under both axles gives the tilt.
const AXLE = 1.5;
/** Puts a body on the street, mid metres behind the front bumper. It leans with the hill. */
function stand(a: Vehicle, mid: number) {
  const { x, z, dir } = spot(a, mid), back = street(x - AXLE), fore = street(x + AXLE), up = (fore - back) / (2 * AXLE), c = 1 / Math.hypot(1, up), s = up * c;
  return m.set(dir * c, -s, 0, x, dir * s, c, 0, ROAD + (back + fore) / 2, 0, 0, dir, z, 0, 0, 0, 1);
}
/** Puts all vehicles, dt seconds on. */
export function placeCars(dt = 0) {
  for (const { of, mid, set, done } of CARS) { for (const a of of) set(a, stand(a, mid), 0, dt); done(); }
  for (const { body, mid } of BODIES) { for (const a of buses) body.set(stand(a, mid), { near: a.rest > 1 && a.rest < 10 ? 1 : 0, sway: still }); body.done(); }
  V.boxes!.update();
}
