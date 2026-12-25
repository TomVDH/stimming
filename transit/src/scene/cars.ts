// The cars and vans: the shared cars, with paint, brake lamps and springs for each one.
import { Color } from 'three';
import type { Matrix4 } from 'three';
import type { Small, Vehicle } from '../traffic.ts';
import { makeSway, stepSway } from '../../../shared/vehicles/springs.js';
import { V } from './vehicles.ts';

// Street colours. The common ones come up more often.
const PAINTS = [0xcfcdc6, 0xcfcdc6, 0x9da1a3, 0x9da1a3, 0x5a5f64, 0x5a5f64, 0x24272b, 0x24272b, 0x2b4562, 0x53708a, 0x7c2a26, 0x3d5446, 0xa8946f].map(c => new Color(c));
// A stronger slow-down lights the brake lamps.
const BRAKES = -0.5;
/** Makes the cars of one kind. set puts one car for this frame, dt seconds on; done draws the cars that set put. */
export function carsOf(kind: Small, own: Vehicle[]) {
  const { length, wb, track, set, done } = V.cars(kind, own.length), turned = new Map<Vehicle, number>(), sways = new Map(own.map(a => [a, makeSway()])), size = { wb, track };
  return {
    mid: length / 2, axle: wb / 2, done,
    /** bend is the way's curve: more than 0 to the car's right. */
    set(a: Vehicle, m: Matrix4, bend: number, dt: number) {
      const sway = sways.get(a)!;
      if (dt > 0) stepSway(sway, size, dt, a.a, 0, a.v * a.v * bend, null, V.springs);
      // The indicator blinks from the start of the path until the turn is over.
      const way = a.path.includes('Left') ? 'left' : a.path.includes('Right') ? 'right' : 'off', bends = Math.abs(bend) > 0.02, was = a.s < 5 ? 0 : turned.get(a) ?? 0, step = bends ? 1 : was ? 2 : 0;
      turned.set(a, step);
      set(m, { signal: step === 2 ? 'off' : way, way: a.s, sway, brake: a.a < BRAKES || a.v < 0.1, paint: PAINTS[Math.floor(a.paint * PAINTS.length)] });
    },
  };
}
