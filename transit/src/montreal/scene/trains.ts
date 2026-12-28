// The trains on their tracks, the metro below, and the people who ride.
import { Matrix4 } from 'three';
import type { BodyId } from '../../../../shared/vehicles/sizes.js';
import type { Body } from '../../../../shared/vehicles/index.js';
import { rideTrain, seatsIn } from '../../scene/riders.ts';
import type { Ride } from '../../scene/riders.ts';
import { LINES, makeTrains, place, shown, STOCK } from '../trains.ts';
import type { Place, Stock } from '../trains.ts';
import { V } from './light.ts';

export const trains = makeTrains();
const MODELS = new Map<BodyId, Body>(), count = (k: Stock, body: BodyId) => STOCK[k].cars.filter(c => c.body === body).length;
// A model has as many copies as all tracks may show at once.
for (const body of new Set(LINES.flatMap(l => l.runs.flatMap(k => STOCK[k].cars.map(c => c.body))))) MODELS.set(body, V.body(body, LINES.reduce((sum, l) => sum + Math.max(...l.runs.map(k => count(k, body))), 0)));
const m = new Matrix4();
/** The matrix of a car. Its own x, y and z stand in the columns. A car that faces the lower end turns round its y. */
const seat = ({ x, z, dx, dz }: Place, y: number, back = false) => { const c = back ? -dx : dx, n = back ? -dz : dz; return m.set(c, 0, -n, x, 0, 1, 0, y, n, 0, c, z, 0, 0, 0, 1); };
/** Puts each car where the timetable has it. */
export function placeTrains() {
  for (const a of trains.all) STOCK[a.kind].cars.forEach(({ body, back }, i) => {
    if (!shown(a, i)) return;
    const near = a.track.right !== !!back, down = a.state === 'back';
    // On the way back down, the lower end leads.
    MODELS.get(body)!.set(seat(place(a, i), a.track.y, back), { near: near ? a.door : 0, far: near ? 0 : a.door, leads: down === !!back });
  });
  for (const b of MODELS.values()) b.done();
}
const seats = (k: Stock) => seatsIn(STOCK[k].base, STOCK[k].cars), most = (l: Stock[]) => Math.max(...l.map(seats)), FIRST = LINES.map((_, i) => LINES.slice(0, i).reduce((sum, l) => sum + most(l.runs), 0));
/** How many people ride at most, the drivers included. */
export const TRAIN_SEATS = LINES.reduce((sum, l) => sum + most(l.runs), 0);
/** Calls put for each person in a train, with a number that stays the same. */
export function trainRiders(put: Ride) {
  trains.all.forEach((a, t) => rideTrain(STOCK[a.kind].base, STOCK[a.kind].cars, FIRST[t], i => shown(a, i) ? { ...place(a, i), y: a.track.y } : null, put));
}
/** Moves the trains on by dt seconds. */
export function runTrains(dt: number) { trains.step(dt); placeTrains(); }
