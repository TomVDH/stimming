// The trains: the shared Belgian, Dutch-looking and high-speed trains on the twelve tracks, with the people who ride in them.
import { Matrix4 } from 'three';
import { TRAINS } from '../../../../shared/vehicles/sizes.js';
import type { BodyId } from '../../../../shared/vehicles/sizes.js';
import type { Body } from '../../../../shared/vehicles/index.js';
import { DECK } from '../dims.ts';
import { LINES, makeTrains, place, shown, STOCK } from '../trains.ts';
import type { Stock } from '../trains.ts';
import { V } from './light.ts';

export const trains = makeTrains();
const KINDS = Object.keys(STOCK) as Stock[], MODELS = new Map<BodyId, Body>();
// A model has as many copies as the tracks that its train may use at once.
for (const k of KINDS) for (const body of new Set(STOCK[k].cars.map(c => c.body))) MODELS.set(body, V.body(body, LINES.filter(l => l.runs.includes(k)).length * STOCK[k].cars.filter(c => c.body === body).length));
const m = new Matrix4();
/** Puts each car where the timetable has it. */
export function placeTrains() {
  for (const a of trains.all) STOCK[a.kind].cars.forEach(({ body, back }, i) => {
    if (!shown(a, i)) return;
    // The car's own x, y and z stand in the columns. A car that faces the rear turns round its y.
    const { x, z, dx, dz } = place(a, i), c = back ? -dx : dx, n = back ? -dz : dz, near = a.track.right !== !!back;
    MODELS.get(body)!.set(m.set(c, 0, -n, x, 0, 1, 0, DECK.rail, n, 0, c, z, 0, 0, 0, 1), { near: near ? a.door : 0, far: near ? 0 : a.door, leads: !back });
  });
  for (const b of MODELS.values()) b.done();
}
type Seat = readonly [x: number, z: number, up?: number];
// Where people stand in a car: along it, across it, and over the floor by the doors.
const AISLE: Seat[] = [[-7.2, 0.3], [-6.6, -0.4], [-4.8, 0.05], [-2.6, -0.1], [0.3, 0.1], [2.9, -0.1], [5, 0.05], [6.7, 0.45], [7.3, -0.25]], COACH: Seat[] = [[-11.9, 0.3], [-7.1, 0.05], [-3.6, -0.05], [0.4, 0.05], [4.2, 0], [8.3, -0.05], [11.7, 0.4]];
const SEATS: Record<Stock, Seat[]> = { train: AISLE, ic: COACH, hst: [[-7.4, 0.05], [-1.2, -0.05], [4.6, 0]], hstRed: [[-5.2, 0.05], [0.6, -0.05], [5.4, 0]], hstBlue: [[-6.8, 0.05], [-0.8, -0.05], [3, 0]], double: [[-7.2, 0.3], [6.8, 0.35], [-3.5, 0.05, -0.36], [1.8, 0, -0.36], [-5.3, 0.05, 1.72], [-0.1, 0, 1.72], [3.6, -0.05, 1.72]] }, EMPTY = 0.3;
const most = (l: Stock[]) => Math.max(...l.map(k => 1 + STOCK[k].cars.length * SEATS[k].length)), FIRST = LINES.map((_, i) => LINES.slice(0, i).reduce((sum, l) => sum + most(l.runs), 0));
/** How many people ride at most, the drivers included. */
export const TRAIN_SEATS = LINES.reduce((sum, l) => sum + most(l.runs), 0);
/** Calls put for each person in a train, with a number that stays the same. */
export function trainRiders(put: (k: number, x: number, y: number, z: number, dx: number, dz: number, drives: boolean) => void) {
  trains.all.forEach((a, t) => {
    const { floor, driver } = TRAINS[a.kind], seats = SEATS[a.kind];
    STOCK[a.kind].cars.forEach((car, i) => {
      if (!shown(a, i)) return;
      const { x, z, dx, dz } = place(a, i), sit = (k: number, u: number, v: number, y: number, d: number, drives: boolean) => put(k, x + u * dx - v * dz, DECK.rail + y, z + u * dz + v * dx, d * dx, d * dz, drives);
      if (!i && driver) sit(FIRST[t], driver[0], 0, driver[1], 1, true);
      if (car.body !== 'icLoco' && car.body !== 'redPower') seats.forEach(([u, v, up = 0], n) => {
        const k = FIRST[t] + 1 + i * seats.length + n;
        if (k * 0.618 % 1 > EMPTY) sit(k, (car.back ? -u : u) + (k * 0.367 % 1 - 0.5) * 0.4, v, floor + up, n % 2 ? 1 : -1, false);
      });
    });
  });
}
/** Moves the trains on by dt seconds. */
export function runTrains(dt: number) { trains.step(dt); placeTrains(); }
