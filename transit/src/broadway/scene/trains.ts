// The trains: the shared driverless metro on the two upper tracks, and its first cars, of 1985, on the two lower ones.
import { Matrix4 } from 'three';
import { LINES, makeTrains, place, shown } from '../trains.ts';
import { V } from './light.ts';

const count = (id: string) => LINES.reduce((n, l) => n + l.fleet.cars.filter(c => c.body === id).length, 0);
/** The timetable, which the people wait for. */
export const trains = makeTrains(), MODELS = { metroCab: V.body('metroCab', count('metroCab')), metroMid: V.body('metroMid', count('metroMid')), firstMetroCar: V.body('firstMetroCar', count('firstMetroCar')) };
const m = new Matrix4();
/** Puts each car where the timetable has it. */
export function placeTrains() {
  for (const a of trains.all) a.track.fleet.cars.forEach(({ body, back }, i) => {
    if (!shown(a, i)) return;
    const { x, y, z, dx, dy, dz } = place(a, i), h = Math.hypot(dx, dz), d = back ? -1 : 1, { right, left } = a.track;
    // The car's own x, y and z stand in the columns. A car that faces the rear turns round its y.
    m.set(d * dx, -dy * dx / h, -d * dz / h, x, d * dy, h, 0, y, d * dz, -dy * dz / h, d * dx / h, z, 0, 0, 0, 1);
    const [near, far] = back ? [left, right] : [right, left];
    MODELS[body as keyof typeof MODELS].set(m, { near: near ? a.door : 0, far: far ? a.door : 0, leads: !back });
  });
  for (const b of Object.values(MODELS)) b.done();
}
// Where people stand in a car: along it, then across it.
const STAND: [number, number][] = [[5.6, 0.7], [4.3, -0.2], [3.1, 0.4], [1.9, -0.7], [0.6, 0.2], [-0.7, -0.3], [-1.9, 0.6], [-3.2, -0.5], [-4.4, 0.3], [-5.7, -0.2]], EMPTY = 0.3, MOST = Math.max(...LINES.map(l => l.fleet.cars.length));
/** How many people ride in the trains at most. */
export const TRAIN_SEATS = trains.all.length * MOST * STAND.length;
/** Calls put for each person in a train, with a number that stays the same. */
export function trainRiders(put: (k: number, x: number, y: number, z: number, dx: number, dz: number) => void) {
  trains.all.forEach((a, t) => a.track.fleet.cars.forEach(({ long }, i) => {
    if (!shown(a, i)) return;
    const { x, y, z, dx, dy, dz } = place(a, i);
    STAND.forEach(([u, v], n) => {
      const k = (t * MOST + i) * STAND.length + n, s = u * long / 16.6 + (k * 0.367 % 1 - 0.5) * 0.8, d = n % 2 ? -1 : 1;
      if (k * 0.618 % 1 > EMPTY) put(k, x + dx * s - dz * v, y + dy * s + a.track.fleet.floor, z + dz * s + dx * v, d * dx, d * dz);
    });
  }));
}
/** Moves the trains on by dt seconds. */
export function runTrains(dt: number) { trains.step(dt); placeTrains(); }
