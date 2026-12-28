// What stands over the traffic: the posts and the trolley wires, the lights at the corners, and the signs of the bus stops.
import { BoxGeometry, CircleGeometry, Color, CylinderGeometry, InstancedMesh, Matrix4, MeshBasicMaterial } from 'three';
import type { BufferGeometry } from 'three';
import type { Tone } from '../../../../shared/diorama/parts.js';
import type { Point } from '../../lines.ts';
import { hangWires } from '../../scene/trolley.ts';
import { WIRE } from '../../trolley.ts';
import { ground, LANES, STREET } from '../dims.ts';
import { HALTS } from '../map.ts';
import { lamp, LIT } from '../turns.ts';
import type { Corner, Group } from '../turns.ts';
import { LINES, POSTS, SPANS } from '../wires.ts';
import { bar, PARTS } from './grey.ts';
import { scene } from './world.ts';

const rod = (tone: Tone, [x, z]: Point, r: number, y0: number, y1: number) => PARTS.add(new CylinderGeometry(r * 0.8, r, y1 - y0, 10).translate(x, ground(x, z) + (y0 + y1) / 2, z), tone);
// The arm lies this high over the road, over the wires' cross wires. The low head is for the drivers beside the post.
const ARM = 6.5, LOW = 3.3, R = 0.15, STEP = 0.37;
type Lit = 'red' | 'yellow' | 'green';
const COLOURS: Record<Lit, Color> = { red: new Color(0xe0432f), yellow: new Color(0xe8a531), green: new Color(0x3fbf7a) }, OFF = new Color(0x15171a);
const LENSES: { at: Matrix4; lit: Lit; corner: Corner; group: Group }[] = [];
/** A head with three lamps. dx and dz are the way of the drivers who look at it. */
function head([x, z]: Point, up: number, dx: number, dz: number, corner: Corner, group: Group) {
  const at = new Matrix4().makeRotationY(-Math.atan2(dz, dx) - Math.PI / 2).setPosition(x, ground(x, z) + up, z), put = (g: BufferGeometry, tone: Tone) => PARTS.add(g.applyMatrix4(at), tone);
  put(new BoxGeometry(0.66, 1.4, 0.03), 'yellow');
  put(new BoxGeometry(0.4, 1.14, 0.2).translate(0, 0, 0.1), 'black');
  (['red', 'yellow', 'green'] as const).forEach((lit, i) => {
    const y = (1 - i) * STEP;
    put(new CylinderGeometry(R * 1.12, R * 1.12, 0.2, 12, 1, true, Math.PI / 2 + 0.2, Math.PI - 0.4).rotateX(Math.PI / 2).translate(0, y, 0.3), 'black');
    LENSES.push({ at: new Matrix4().makeScale(R * 0.94, R * 0.94, 1).setPosition(0, y, 0.206).premultiply(at), lit, corner, group });
  });
}
/** The masts on the far side of each corner: the corner, the foot, and the way of the drivers who look at it. */
const [HIGHWAY, SIXTH, FOURTH, THIRD, FIRST, GRANT, CHARLES] = LIT, MASTS: { corner: Corner; at: Point; dx: number; dz: number; arm?: number }[] = [
  { corner: HIGHWAY, at: [31.5, 9.1], dx: 1, dz: 0 }, { corner: HIGHWAY, at: [3.2, -9.4], dx: -1, dz: 0 },
  { corner: SIXTH, at: [170.4, 9.1], dx: 1, dz: 0 }, { corner: SIXTH, at: [149.6, -9.1], dx: -1, dz: 0 },
  { corner: SIXTH, at: [163.9, 13], dx: 0, dz: 1 }, { corner: SIXTH, at: [153.9, -13], dx: 0, dz: -1 },
  // East 4th comes from the west alone here.
  { corner: FOURTH, at: [371.2, 9.1], dx: 1, dz: 0 }, { corner: FOURTH, at: [348.7, -9.1], dx: -1, dz: 0 }, { corner: FOURTH, at: [363.6, 9.6], dx: 0, dz: 1 },
  { corner: THIRD, at: [472.8, 9.1], dx: 1, dz: 0 }, { corner: THIRD, at: [450.5, -9.1], dx: -1, dz: 0 }, { corner: THIRD, at: [465.9, 13], dx: 0, dz: 1 }, { corner: THIRD, at: [455.5, -13], dx: 0, dz: -1 },
  // East 1st is wide, so its masts have arms too: arm is the way to its middle.
  { corner: FIRST, at: [678, 8.6], dx: 1, dz: 0 }, { corner: FIRST, at: [649, -8.9], dx: -1, dz: 0 }, { corner: FIRST, at: [671, 13.6], dx: 0, dz: 1, arm: -1 }, { corner: FIRST, at: [654.4, -15.6], dx: 0, dz: -1, arm: 1 },
  // Grant meets the Drive at two places.
  { corner: GRANT, at: [873.2, 8.6], dx: 1, dz: 0 }, { corner: GRANT, at: [839.2, -8.6], dx: -1, dz: 0 }, { corner: GRANT, at: [867.4, 9.4], dx: 0, dz: 1 }, { corner: GRANT, at: [849.4, -9.4], dx: 0, dz: -1 },
  { corner: CHARLES, at: [1054, 8.6], dx: 1, dz: 0 }, { corner: CHARLES, at: [1032.1, -8.6], dx: -1, dz: 0 }, { corner: CHARLES, at: [1050.6, 13], dx: 0, dz: 1 }, { corner: CHARLES, at: [1040.4, -13], dx: 0, dz: -1 },
];
const paint = new MeshBasicMaterial();
/** Sets how bright the signals are, so that they keep their colour in a long exposure. */
export const dimSignals = (k: number) => paint.color.setScalar(k);
let lamps: InstancedMesh, shown = '';
/** Lights each lamp for the traffic's time t. */
export function light(t: number) {
  const now = LIT.map(c => lamp(c, 'drive', t) + lamp(c, 'side', t)).join();
  if (!lamps || now === shown) return;
  shown = now;
  LENSES.forEach((l, i) => lamps.setColorAt(i, lamp(l.corner, l.group, t) === l.lit ? COLOURS[l.lit] : OFF));
  lamps.instanceColor!.needsUpdate = true;
}
/** Builds all of it. Call it once, after the streets. */
export function signals() {
  for (const p of POSTS) if (!MASTS.some(q => Math.hypot(q.at[0] - p[0], q.at[1] - p[1]) < 2)) { rod('black', p, 0.14, 0, WIRE.post); rod('black', p, 0.24, 0, 0.5); }
  hangWires(PARTS, LINES, SPANS, ground);
  for (const { corner, at, dx, dz, arm = 0 } of MASTS) {
    const group: Group = dx ? 'drive' : 'side', side = Math.sign(at[1]);
    // A post that also holds the wires is as high as the others.
    rod('steel', at, 0.13, 0, dx ? WIRE.post : arm ? ARM + 0.3 : LOW + 0.9);
    rod('steel', at, 0.24, 0, 0.35);
    head([at[0] - dx * 0.2, at[1] - dz * 0.2], LOW, dx, dz, corner, group);
    if (arm) {
      const y = ground(...at) + ARM + 0.08;
      bar('steel', at, [at[0] + arm * 6.4, at[1]], y, y, 0.14, 0.16);
      for (const by of [2.9, 6.2]) head([at[0] + arm * by, at[1] - dz * 0.12], ARM, 0, dz, corner, group);
    }
    if (!dx) continue;
    const end: Point = [at[0], side * (LANES.inner - 0.5)], y = ground(...at) + ARM + 0.08;
    bar('steel', at, end, y, y, 0.14, 0.16);
    for (const z of [LANES.outer, LANES.inner]) head([at[0] - dx * 0.12, side * z], ARM, dx, 0, corner, group);
  }
  lamps = new InstancedMesh(new CircleGeometry(1, 18), paint, LENSES.length);
  LENSES.forEach((l, i) => lamps.setMatrixAt(i, l.at));
  lamps.frustumCulled = false;
  scene.add(lamps);
  // The stops: a post with a board, where the front door halts.
  for (const [x, side] of HALTS) {
    const p: Point = [x, side * (STREET.half + 0.55)], y = ground(...p);
    rod('steel', p, 0.04, 0, 3);
    PARTS.add(new BoxGeometry(0.42, 0.62, 0.04).translate(x - 0.24 * side, y + 2.65, p[1]), 'blue');
  }
}
