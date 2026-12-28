// The cyclists: the shared bicycle under the shared silhouette. One who walks has the bicycle at the hand. And the bicycles in the racks.
import { Color, Matrix4, Vector3 } from 'three';
import type { Figure } from '../../../../shared/diorama/people.js';
import { COUNT } from '../cyclists.ts';
import type { Cyclist } from '../cyclists.ts';
import { BLOCK, RACKS } from '../dims.ts';
import { HIRE } from '../map.ts';
import { traffic } from './buses.ts';
import { V } from './light.ts';

const { set, done } = V.body('cityBike', COUNT), m = new Matrix4(), x = new Vector3(), y = new Vector3(), z = new Vector3(), a = new Vector3(), b = new Vector3();
/** The bicycles' paints. Those for hire are red. */
const PAINT = [0x16181a, 0x1b2430, 0x5a1a18, 0x2e4a3a, 0x6f7376, 0x8a8f92, 0x274a63, 0x3a2c22, 0xa58a4a, 0x7c3b2a].map(c => new Color(c)), RED = new Color(0xa8201a);
/** Half a bicycle, and how far each wheel stands from its middle. */
const HALF = 0.9, WHEEL = 0.55;
/** Reads the point of a way at s metres. */
function spot({ route: { spots, ys, long } }: Cyclist, s: number, out: Vector3) {
  const i = Math.min(long - 1, Math.max(0, Math.floor(s))), k = 2 * i, t = s - i;
  return out.set(spots[k] + (spots[k + 2] - spots[k]) * t, ys[i] + (ys[i + 1] - ys[i]) * t, spots[k + 1] + (spots[k + 3] - spots[k + 1]) * t);
}
const riders: Figure[] = [], inside = ({ x: u, z: v }: Vector3) => u > BLOCK.x0 && u < BLOCK.x1 && v > BLOCK.back && v < BLOCK.front;
/** Puts each bicycle where its rider has it. */
export function placeCyclists() {
  riders.length = 0;
  for (const c of traffic.cyclists.all) {
    if (c.out || c.seen < 0.05) continue;
    spot(c, c.s - HALF + WHEEL, a);
    spot(c, c.s - HALF - WHEEL, b);
    if (!inside(a) || !inside(b)) continue;
    x.subVectors(a, b).normalize();
    z.set(-x.z, 0, x.x).normalize();
    y.crossVectors(z, x);
    a.add(b).multiplyScalar(0.5);
    // One who walks goes on the left of the bicycle.
    const side = c.walks ? 0.12 : 0, back = c.walks ? 0.35 : 0.15, h = Math.hypot(x.x, x.z), rides = !c.walks && c.v > 0.15;
    set(m.makeBasis(x, y, z).setPosition(a.x + z.x * side, a.y, a.z + z.z * side), { paint: PAINT[c.tone % PAINT.length] });
    riders.push({ x: a.x - 2 * z.x * side - x.x / h * back, y: a.y - (c.walks ? x.y * back : 0), z: a.z - 2 * z.z * side - x.z / h * back, dx: x.x / h, dz: x.z / h, pose: rides ? 0 : 15, build: [0, 0, 1, 6, 7, 8][c.tone % 6], seed: c.tone * 0.31, ph: c.ph, gait: rides ? -1 : c.walks ? Math.min(1, c.v) : 0, seen: c.seen });
  }
  done();
}
/** Calls put for each cyclist. */
export function cyclistRiders(put: (f: Figure) => void) { riders.forEach(put); }

const part = (i: number, k: number) => { const s = Math.sin(i * 12.99 + k * 78.23) * 43758.5; return s - Math.floor(s); };
/** The places in the racks: x, z, the way of the front wheel, and if the bicycle is one for hire. The map has the racks for hire, and the air picture the others. */
const PLACES = [
  ...HIRE.flatMap(line => { const xs = line.map(p => p[0]), zs = line.map(p => p[1]), mid = (Math.min(...zs) + Math.max(...zs)) / 2, d = mid < 25 ? 1 : -1; return Array.from({ length: Math.floor((Math.max(...xs) - Math.min(...xs) - 0.8) / 0.75) + 1 }, (_, i) => ({ x: Math.min(...xs) + 0.4 + i * 0.75, z: mid - d * 0.95, d, hire: true })); }),
  ...RACKS.flatMap(([from, to, z]) => Array.from({ length: to - from + 1 }, (_, i) => [-0.16, 0.16].map(u => ({ x: from + i + u, z: z + (u > 0 ? 0.12 : -0.12), d: u > 0 ? 1 : -1, hire: false }))).flat()),
].filter((p, i) => part(i, 1) < (p.hire ? 0.7 : 0.75));
/** Puts the bicycles in the racks. They never move, so they are put once. */
export function parkBikes() {
  const parked = V.body('farBike', PLACES.length, { parked: true });
  PLACES.forEach(({ x: u, z: v, d, hire }, i) => parked.set(m.makeRotationY(-d * Math.PI / 2).multiply(new Matrix4().makeRotationX((part(i, 2) - 0.5) * 0.12)).setPosition(u, 0, v), { paint: hire ? RED : PAINT[Math.floor(part(i, 3) * PAINT.length)], leads: false }));
  parked.done();
}
