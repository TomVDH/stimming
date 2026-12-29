// The trains: the shared Belgian, Dutch-looking and high-speed trains on the twelve tracks, with the people who ride in them.
import { Matrix4 } from 'three';
import type { BodyId } from '../../../../shared/vehicles/sizes.js';
import type { Body } from '../../../../shared/vehicles/index.js';
import { rideTrain, seatsIn } from '../../scene/riders.ts';
import type { Ride } from '../../scene/riders.ts';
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
const most = (l: Stock[]) => Math.max(...l.map(k => seatsIn(k, STOCK[k].cars))), FIRST = LINES.map((_, i) => LINES.slice(0, i).reduce((sum, l) => sum + most(l.runs), 0));
/** How many people ride at most, the drivers included. */
export const TRAIN_SEATS = LINES.reduce((sum, l) => sum + most(l.runs), 0);
/** Calls put for each person in a train, with a number that stays the same. */
export function trainRiders(put: Ride) {
  trains.all.forEach((a, t) => rideTrain(a.kind, STOCK[a.kind].cars, FIRST[t], i => shown(a, i) ? { ...place(a, i), y: DECK.rail } : null, put));
}
/** Moves the trains on by dt seconds. */
export function runTrains(dt: number) { trains.step(dt); placeTrains(); }
