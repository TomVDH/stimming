// The freight train: the shared locomotive, wagons and containers where the timetable has them.
import { Color, Matrix4 } from 'three';
import type { BodyId } from '../../../../shared/vehicles/sizes.js';
import { makeFreight, most, onLine, place, stack } from '../freight.ts';
import { V } from './light.ts';

const PAINTS: Partial<Record<BodyId, number[]>> = {
  wellCar: [0x6d2f22, 0x6d2f22, 0x8f7124, 0x4d565e], hopper: [0xb9b6ab, 0xb9b6ab, 0x8c4430, 0x9b9a94], tankCar: [0x202224, 0x202224, 0xbfbdb5],
  container: [0x7d2c20, 0x27547c, 0x2b5f4e, 0xa9a69c, 0x545d68, 0x9a5423, 0x223f63, 0xc7c4ba, 0x6b2a2a],
};
const COLOURS = Object.fromEntries(Object.entries(PAINTS).map(([k, list]) => [k, list.map(c => new Color(c))])) as Partial<Record<BodyId, Color[]>>;
const pick = (body: BodyId, u: number) => { const list = COLOURS[body]; return list && list[Math.floor(u * list.length)]; };
const line = makeFreight(), BODIES = Object.fromEntries((['dieselLoco', 'wellCar', 'hopper', 'tankCar', 'container'] as const).map(b => [b, V.body(b, b === 'dieselLoco' ? 2 : b === 'container' ? 2 * most('wellCar') : most(b))])) as Partial<Record<BodyId, ReturnType<typeof V.body>>>;
const m = new Matrix4(), up = new Matrix4();
/** Puts each car where the timetable has it. */
export function placeFreight() {
  for (const car of line.train.cars) {
    if (!onLine(line.train, car)) continue;
    const { x, y, z, dx, dy, dz } = place(line.train, car), h = Math.hypot(dx, dz), d = car.back ? -1 : 1;
    // The car's own x, y and z stand in the columns. A car that faces the rear turns round its y.
    m.set(d * dx, -dy * dx / h, -d * dz / h, x, d * dy, h, 0, y, d * dz, -dy * dz / h, d * dx / h, z, 0, 0, 0, 1);
    BODIES[car.body]!.set(m, { leads: !car.back, paint: pick(car.body, car.paint) });
    car.boxes.forEach((u, k) => BODIES.container!.set(up.makeTranslation(0, stack(k), 0).premultiply(m), { paint: pick('container', u) }));
  }
  for (const b of Object.values(BODIES)) b.done();
}
/** Moves the freight train on by dt seconds. */
export function runFreight(dt: number) { line.step(dt); placeFreight(); }
