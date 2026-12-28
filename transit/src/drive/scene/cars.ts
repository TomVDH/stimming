// The cars and the trolleybuses, where the traffic has them: on the hill, in their turns, and with the poles of the buses on their wires.
import { Matrix4 } from 'three';
import { COACH } from '../../../../shared/vehicles/sizes.js';
import { hangSway, makeSway, stepSway } from '../../../../shared/vehicles/springs.js';
import { carsOf } from '../../scene/cars.ts';
import { polesTo } from '../../scene/trolley.ts';
import { ground, ROAD } from '../dims.ts';
import { KINDS, makeTraffic, spot } from '../traffic.ts';
import type { Vehicle } from '../traffic.ts';
import { LINES } from '../wires.ts';
import { LIT, V } from './light.ts';
import { light } from './signals.ts';

/** The traffic on the whole street. */
export const road = makeTraffic(7, 76);
const CARS = KINDS.map(kind => { const of = road.all.filter(a => a.kind === kind); return { of, ...carsOf(V, kind, of) }; });
const { first, bendy, track } = COACH, m = new Matrix4(), fore = { x: 0, z: 0, dx: 1, dz: 0 }, aft = { ...fore };
// The light of the headlamps on the road, after dark.
const BEAMS = V.beams(road.all.length);
// No street lamp burns here yet, so the beams are this many times as strong.
const DARK = 2.5;
/** Puts a body on its two axles and on the slope there. mid is its middle behind the front bumper, and axle half its axle distance. Returns how much its way bends to the right. */
function stand(out: Matrix4, a: Vehicle, mid: number, axle: number): number {
  spot(a, mid - axle, fore);
  spot(a, mid + axle, aft);
  const y0 = ground(aft.x, aft.z), y1 = ground(fore.x, fore.z), flat = Math.hypot(fore.x - aft.x, fore.z - aft.z), dx = (fore.x - aft.x) / flat, dz = (fore.z - aft.z) / flat, c = flat / Math.hypot(flat, y1 - y0), s = (y1 - y0) / Math.hypot(flat, y1 - y0);
  out.set(dx * c, -dx * s, -dz, (fore.x + aft.x) / 2, s, c, 0, ROAD + (y0 + y1) / 2, dz * c, -dz * s, dx, (fore.z + aft.z) / 2, 0, 0, 0, 1);
  return (fore.dz * aft.dx - fore.dx * aft.dz) / (2 * axle);
}
const FRONT = { mid: (first + bendy.second) / 2, axle: (bendy.second - first) / 2 }, REAR = { mid: (bendy.joint + bendy.last) / 2, axle: (bendy.last - bendy.joint) / 2 };
const BUSES = road.all.filter(a => a.kind === 'trolleyBendy').map(of => ({ of, front: makeSway(), rear: makeSway(), lean: makeSway() }));
const BODIES = { front: V.body('coachFront', BUSES.length), rear: V.body('coachRear', BUSES.length), poles: V.body('trolleyPoles', BUSES.length) };
/** Puts all vehicles, dt seconds on, and lights the signals. */
export function placeCars(dt = 0) {
  for (const { of, mid, axle, set, done } of CARS) { for (const a of of) if (!a.out) { const bend = stand(m, a, mid, axle); set(a, m, bend, dt); BEAMS.set(m, mid); } done(); }
  for (const { of, front, rear, lean } of BUSES) {
    const near = of.rest > 1 && of.rest < 10 ? 1 : 0;
    stand(m, of, FRONT.mid, FRONT.axle);
    if (dt > 0) stepSway(front, { wb: 2 * FRONT.axle, track }, dt, of.a, 0, 0, null, V.busSprings);
    BODIES.front.set(m, { near, sway: front });
    BEAMS.set(m, FRONT.mid);
    stand(m, of, REAR.mid, REAR.axle);
    if (dt > 0) stepSway(rear, { wb: 2 * REAR.axle, track }, dt, of.a, 0, 0, null, V.busSprings);
    hangSway(lean, rear, REAR.axle, front, FRONT.mid - bendy.joint);
    BODIES.rear.set(m, { near, sway: lean });
    BODIES.poles.set(polesTo(LINES[of.lane === 1 ? 0 : 1], of.s - bendy.pole, m, REAR.mid - bendy.pole));
  }
  for (const b of Object.values(BODIES)) b.done();
  BEAMS.done(DARK * LIT.uniforms.uLampK.value);
  V.boxes!.update();
  light(road.t);
}
