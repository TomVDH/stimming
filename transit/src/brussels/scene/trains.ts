// The trains, the metro, and the trams in the street and under it: the shared vehicles, where the timetable has them. Nobody rides in them yet.
import { Matrix4 } from 'three';
import type { BodyId } from '../../../../shared/vehicles/sizes.js';
import type { Body } from '../../../../shared/vehicles/index.js';
import { joint, LINES, makeTrains, place, shown, STOCK } from '../trains.ts';
import type { OnWay, Place, Stock } from '../trains.ts';
import { POOL, seen } from '../trams.ts';
import { traffic } from './cars.ts';
import { V } from './light.ts';

export const trains = makeTrains();
const has = (k: Stock, body: BodyId) => STOCK[k].cars.filter(c => c.body === body).length, MODELS = new Map<BodyId, Body>();
// A tram's wire hangs under the ceiling of the covered street. The metro and the trams wear the Brussels colours.
const OWN = { livery: 'brussels' as const, wire: 4.2 };
// A model has as many copies as the tracks may show at once.
for (const k of Object.keys(STOCK) as Stock[]) for (const { body } of STOCK[k].cars) if (!MODELS.has(body)) MODELS.set(body, V.body(body, LINES.reduce((sum, l) => sum + Math.max(...l.runs.map(r => has(r, body))), POOL * has('tram', body)), k === 'tram' || k === 'metro' ? OWN : {}));
const trams = trains.all.filter(a => a.track.runs.includes('tram')), folds = V.body('tramFold', (trams.length + POOL) * (STOCK.tram.cars.length - 1), OWN);
const m = new Matrix4();
/** A car's own x, y and z stand in the columns. A car that faces the rear turns round its y. */
const at = ({ x, y, z, dx, dz }: Place, back = false) => { const c = back ? -dx : dx, n = back ? -dz : dz; return m.set(c, 0, -n, x, 0, 1, 0, y, n, 0, c, z, 0, 0, 0, 1); };
/** Puts the cars of one train or tram. right and left are the sides where its doors open, and on says which cars are there. */
function put(a: OnWay & { door: number }, right: boolean, left: boolean, on: (i: number) => boolean) {
  const { cars } = STOCK[a.kind];
  cars.forEach(({ body, back }, i) => {
    if (!on(i)) return;
    const [near, far] = back ? [left, right] : [right, left];
    MODELS.get(body)!.set(at(place(a, i), back), { near: near ? a.door : 0, far: far ? a.door : 0, leads: !back });
    if (a.kind === 'tram' && i + 1 < cars.length && on(i + 1)) folds.set(at(joint(a, i)));
  });
}
/** Puts each car where the timetable has it, and each tram where the traffic has it. The platforms of the trams in the street lie on their right. */
export function placeTrains() {
  for (const a of trains.all) put(a, a.track.right, a.track.left, i => shown(a, i));
  for (const a of traffic.trams) put(a, true, false, i => seen(a, i));
  for (const b of MODELS.values()) b.done();
  folds.done();
}
/** Moves the trains on by dt seconds. */
export function runTrains(dt: number) { trains.step(dt); placeTrains(); }
