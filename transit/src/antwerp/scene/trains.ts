// The trains: the shared Belgian and high-speed trains on the tracks of all three levels.
import { Matrix4 } from 'three';
import type { BodyId } from '../../../../shared/vehicles/sizes.js';
import type { Body } from '../../../../shared/vehicles/index.js';
import { LINES, makeTrains, place, railOf, shown, STOCK } from '../trains.ts';
import type { Stock } from '../trains.ts';
import { V } from './light.ts';

export const trains = makeTrains();
const KINDS = Object.keys(STOCK) as Stock[], MODELS = new Map<BodyId, Body>();
const count = (k: Stock, body: BodyId) => STOCK[k].cars.filter(c => c.body === body).length;
// A model has as many copies as all tracks may show at once.
for (const body of new Set(KINDS.flatMap(k => STOCK[k].cars.map(c => c.body)))) MODELS.set(body, V.body(body, LINES.reduce((sum, l) => sum + Math.max(...l.runs.map(k => count(k, body))), 0)));
const m = new Matrix4();
/** Puts each car where the timetable has it. */
export function placeTrains() {
  for (const a of trains.all) STOCK[a.kind].cars.forEach(({ body, back }, i) => {
    if (!shown(a, i)) return;
    // The car's own x, y and z stand in the columns. A car that faces the rear turns round its y.
    const { x, z, dx, dz } = place(a, i), c = back ? -dx : dx, n = back ? -dz : dz, near = a.track.right !== !!back;
    // A train that goes back out of a dead end has its white lamps at the other end.
    const turned = a.track.dead && a.state === 'out';
    MODELS.get(body)!.set(m.set(c, 0, -n, x, 0, 1, 0, railOf(a.track), n, 0, c, z, 0, 0, 0, 1), { near: near ? a.door : 0, far: near ? 0 : a.door, leads: !back !== turned });
  });
  for (const b of MODELS.values()) b.done();
}
/** Moves the trains on by dt seconds. */
export function runTrains(dt: number) { trains.step(dt); placeTrains(); }
