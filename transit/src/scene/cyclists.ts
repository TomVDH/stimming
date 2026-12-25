// The cyclists: the shared bicycle under the shared silhouette. One who walks has the bicycle at the hand.
import { Color, Matrix4, Vector3 } from 'three';
import { cyclistsAt, MOST } from '../busy.ts';
import { makeCyclists, spotOf } from '../cyclists.ts';
import { opensAt } from '../hour.ts';
import { BIKE_PAINTS } from './bikes.ts';
import { V } from './vehicles.ts';

/** The most riders at a time. */
export const RIDERS = MOST.cyclists;
export const cyclists = makeCyclists(RIDERS, cyclistsAt(opensAt()));
const { set, done } = V.body('cityBike', RIDERS), m = new Matrix4(), x = new Vector3(), y = new Vector3(), z = new Vector3();
// The wheels stand this far from the middle, so a bicycle follows a bend and a slope.
const WHEELS = 0.55, tint = BIKE_PAINTS.map(c => new Color(c));
/** Puts each bicycle where its rider has it, and calls put for each rider. rides is false for one who walks or stands. */
export function placeCyclists(put: (x: number, y: number, z: number, dx: number, dz: number, rides: boolean, ph: number, gait: number, seen: number, build: number) => void) {
  for (const c of cyclists.all) {
    if (c.out || c.seen < 0.05) continue;
    const [ax, ay, az] = spotOf(c.route, c.s + WHEELS), [bx, by, bz] = spotOf(c.route, Math.max(0, c.s - WHEELS));
    x.set(ax - bx, ay - by, az - bz).normalize();
    z.set(-x.z, 0, x.x).normalize();
    y.crossVectors(z, x);
    // One who walks goes on the left of the bicycle.
    const side = c.walks ? 0.12 : 0, px = (ax + bx) / 2, py = (ay + by) / 2, pz = (az + bz) / 2, back = c.walks ? 0.35 : 0.15, h = Math.hypot(x.x, x.z);
    set(m.makeBasis(x, y, z).setPosition(px + z.x * side, py, pz + z.z * side), { paint: tint[c.tone % tint.length] });
    const stands = !c.walks && c.v < 0.15;
    put(px - z.x * side * 2 - x.x / h * back, py - (c.walks ? x.y * back : 0), pz - z.z * side * 2 - x.z / h * back, x.x / h, x.z / h, !c.walks && !stands, c.ph, c.walks ? Math.min(1, c.v) : 0, c.seen, [0, 0, 1, 6, 7, 8][c.tone % 6]);
  }
  done();
}
