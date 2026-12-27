// The trains, the metro and the trams under the street: the shared vehicles, where the timetable has them. Nobody rides in them yet.
import { Matrix4 } from 'three';
import type { BodyId } from '../../../../shared/vehicles/sizes.js';
import type { Body } from '../../../../shared/vehicles/index.js';
import { joint, LINES, makeTrains, place, shown, STOCK } from '../trains.ts';
import type { Place, Stock } from '../trains.ts';
import { V } from './light.ts';

export const trains = makeTrains();
const has = (k: Stock, body: BodyId) => STOCK[k].cars.filter(c => c.body === body).length, MODELS = new Map<BodyId, Body>();
// Under the street a tram's wire hangs lower than outside, below the ceiling. The metro and the trams wear the Brussels colours.
const OWN = { livery: 'brussels' as const, wire: 4.6 };
// A model has as many copies as the tracks may show at once.
for (const k of Object.keys(STOCK) as Stock[]) for (const { body } of STOCK[k].cars) if (!MODELS.has(body)) MODELS.set(body, V.body(body, LINES.reduce((sum, l) => sum + Math.max(...l.runs.map(r => has(r, body))), 0), k === 'tram' || k === 'metro' ? OWN : {}));
const trams = trains.all.filter(a => a.track.runs.includes('tram')), folds = V.body('tramFold', trams.length * (STOCK.tram.cars.length - 1), OWN);
const m = new Matrix4();
/** A car's own x, y and z stand in the columns. A car that faces the rear turns round its y. */
const at = ({ x, y, z, dx, dz }: Place, back = false) => { const c = back ? -dx : dx, n = back ? -dz : dz; return m.set(c, 0, -n, x, 0, 1, 0, y, n, 0, c, z, 0, 0, 0, 1); };
/** Puts each car where the timetable has it. */
export function placeTrains() {
  for (const a of trains.all) {
    const { cars } = STOCK[a.kind], { right, left } = a.track;
    cars.forEach(({ body, back }, i) => {
      if (!shown(a, i)) return;
      const [near, far] = back ? [left, right] : [right, left];
      MODELS.get(body)!.set(at(place(a, i), back), { near: near ? a.door : 0, far: far ? a.door : 0, leads: !back });
      if (a.kind === 'tram' && i + 1 < cars.length && shown(a, i + 1)) folds.set(at(joint(a, i)));
    });
  }
  for (const b of MODELS.values()) b.done();
  folds.done();
}
/** Moves the trains on by dt seconds. */
export function runTrains(dt: number) { trains.step(dt); placeTrains(); }
