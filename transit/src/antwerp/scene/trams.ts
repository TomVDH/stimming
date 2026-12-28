// The trams: the shared Flemish tram in the street and in the tunnels, where the timetable has it. Each part leans with its track.
import { Matrix4 } from 'three';
import { TRAINS } from '../../../../shared/vehicles/sizes.js';
import { joint, makeTrams, placeOf, POOL, REACH, shown } from '../trams.ts';
import type { Spot } from '../trams.ts';
import { V } from './light.ts';

export const trams = makeTrams();
const { cars } = TRAINS.tram, OWN = { wire: REACH }, count = (body: string) => cars.filter(c => c.body === body).length;
const MODELS = new Map([...new Set(cars.map(c => c.body))].map(body => [body, V.body(body, POOL * count(body), OWN)])), folds = V.body('tramFold', POOL * (cars.length - 1), OWN);
const m = new Matrix4();
/** The part's own x, y and z stand in the columns. A part that faces the rear turns round its y. */
function at({ x, y, z, dx, dy, dz }: Spot, back = false) {
  const f = back ? -1 : 1, flat = Math.hypot(dx, dz), u = dx / flat, v = dz / flat;
  return m.set(f * dx, -dy * u, -f * v, x, f * dy, flat, 0, y, f * dz, -dy * v, f * u, z, 0, 0, 0, 1);
}
/** Puts each tram where the timetable has it. The doors on its right open. */
export function placeTrams() {
  for (const a of trams.all) cars.forEach(({ body, back }, i) => {
    if (!shown(a, i)) return;
    MODELS.get(body)!.set(at(placeOf(a, i), back), { near: back ? 0 : a.door, far: back ? a.door : 0, leads: !back });
    if (i + 1 < cars.length && shown(a, i + 1)) folds.set(at(joint(a, i)));
  });
  for (const b of MODELS.values()) b.done();
  folds.done();
}
/** Moves the trams on by dt seconds. */
export function runTrams(dt: number) { trams.step(dt); placeTrams(); }
