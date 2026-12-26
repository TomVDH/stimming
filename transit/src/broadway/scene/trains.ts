// The trains: the shared driverless metro on the four tracks.
import { Matrix4 } from 'three';
import { TRAINS } from '../../../../shared/vehicles/sizes.js';
import { LINES, makeTrains, place, shown } from '../trains.ts';
import { V } from './light.ts';

const { cars } = TRAINS.metro, count = (id: string) => LINES.length * cars.filter(c => c.body === id).length;
const trains = makeTrains(), MODELS = { metroCab: V.body('metroCab', count('metroCab')), metroMid: V.body('metroMid', count('metroMid')) };
const m = new Matrix4();
/** Puts each car where the timetable has it. */
export function placeTrains() {
  for (const a of trains.all) cars.forEach(({ body, back }, i) => {
    if (!shown(a, i)) return;
    const { x, y, z, dx, dy, dz } = place(a, i), h = Math.hypot(dx, dz), d = back ? -1 : 1, { right, left } = a.track;
    // The car's own x, y and z stand in the columns. A car that faces the rear turns round its y.
    m.set(d * dx, -dy * dx / h, -d * dz / h, x, d * dy, h, 0, y, d * dz, -dy * dz / h, d * dx / h, z, 0, 0, 0, 1);
    const [near, far] = back ? [left, right] : [right, left];
    MODELS[body as keyof typeof MODELS].set(m, { near: near ? a.door : 0, far: far ? a.door : 0, leads: !back });
  });
  for (const b of Object.values(MODELS)) b.done();
  V.boxes!.update();
}
/** Moves the trains on by dt seconds. */
export function runTrains(dt: number) { trains.step(dt); placeTrains(); }
placeTrains();
