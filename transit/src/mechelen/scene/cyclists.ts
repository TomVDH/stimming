// The cyclists: the shared bicycle under the shared silhouette. One who walks has the bicycle at the hand.
import { Color, Matrix4, Vector3 } from 'three';
import { reduced } from '../../../../shared/stim.js';
import type { Figure } from '../../../../shared/diorama/people.js';
import { COUNT, makeCyclists } from '../cyclists.ts';
import type { Cyclist, Walker } from '../cyclists.ts';
import { BLOCK } from '../dims.ts';
import { V } from './light.ts';

export const cyclists = makeCyclists(), CYCLISTS = COUNT;
const { set, done } = V.body('cityBike', COUNT), m = new Matrix4(), x = new Vector3(), y = new Vector3(), z = new Vector3(), a = new Vector3(), b = new Vector3();
/** The bicycles' paints. */
export const PAINT = [0x16181a, 0x1b2430, 0x5a1a18, 0x2e4a3a, 0x6f7376, 0x8a8f92, 0x274a63, 0x3a2c22, 0xa58a4a, 0x7c3b2a].map(c => new Color(c));
/** Half a bicycle, and how far each wheel stands from its middle. */
const HALF = 0.9, WHEEL = 0.55;
/** Reads the point of a way at s metres. */
function spot({ route: { spots, ys, long } }: Cyclist, s: number, out: Vector3) {
  const i = Math.min(long - 1, Math.max(0, Math.floor(s))), k = 2 * i, t = s - i;
  return out.set(spots[k] + (spots[k + 2] - spots[k]) * t, ys[i] + (ys[i + 1] - ys[i]) * t, spots[k + 1] + (spots[k + 3] - spots[k + 1]) * t);
}
const riders: Figure[] = [];
/** Puts each bicycle where its rider has it. */
export function placeCyclists() {
  riders.length = 0;
  for (const c of cyclists.all) {
    if (c.out || c.seen < 0.05) continue;
    spot(c, c.s - HALF + WHEEL, a);
    spot(c, c.s - HALF - WHEEL, b);
    // The left face cuts the place off.
    if (Math.max(a.x, b.x) < BLOCK.x0) continue;
    x.subVectors(a, b).normalize();
    z.set(-x.z, 0, x.x).normalize();
    y.crossVectors(z, x);
    a.add(b).multiplyScalar(0.5);
    // One who walks goes on the left of the bicycle.
    const side = c.walks ? 0.12 : 0, back = c.walks ? 0.35 : 0.15, h = Math.hypot(x.x, x.z), rides = !c.walks && c.v > 0.15;
    set(m.makeBasis(x, y, z).setPosition(a.x + z.x * side, a.y, a.z + z.z * side), { paint: PAINT[c.tone % PAINT.length] });
    riders.push({ x: a.x - 2 * z.x * side - x.x / h * back, y: a.y - (c.walks ? x.y * back : 0), z: a.z - 2 * z.z * side - x.z / h * back, dx: x.x / h, dz: x.z / h, pose: rides ? 0 : 15, build: [0, 0, 1, 6, 7, 8][c.tone % 6], seed: c.tone * 0.31, ph: c.ph, gait: c.walks ? reduced() ? 0 : Math.min(1, c.v) : rides ? -1 : 0, seen: c.seen });
  }
  done();
}
/** Calls put for each cyclist. */
export function cyclistRiders(put: (f: Figure) => void) { riders.forEach(put); }
/** Moves the cyclists on by dt seconds. They brake for the people. */
export function runCyclists(dt: number, people: readonly Walker[]) { cyclists.step(dt, people); placeCyclists(); }
