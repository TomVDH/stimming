// The traffic lights: posts, heads and lamps, and the stop lines.
import { CircleGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial } from 'three';
import { FLOOR, SIDE_ST, STRIP } from '../dims.ts';
import { lamp, STOP } from '../traffic.ts';
import type { Lamp } from '../traffic.ts';
import { box } from './grey.ts';
import { scene } from './world.ts';

// Each post stands just past its stop line, on the driver's right. (dx, dz) is the way the lamps look.
const POSTS = [
  { x: STOP.right + 0.5, z: STRIP.pavement[1] + 0.5, y: FLOOR.pavement, dx: -1, dz: 0, group: 'main' },
  { x: STOP.left - 0.5, z: STRIP.island[0] - 0.5, y: FLOOR.platform, dx: 1, dz: 0, group: 'main' },
  { x: SIDE_ST.kerb[0] - 0.5, z: STOP.side + 0.5, y: FLOOR.pavement, dx: 0, dz: -1, group: 'side' },
] as const;
const COLOURS: [Lamp, Color][] = [['red', new Color(0xe0432f)], ['yellow', new Color(0xe8a531)], ['green', new Color(0x3fbf7a)]];
const OFF = new Color(0x15171a);
// The lowest lamp's height over the ground, the step to the next lamp, a lamp's radius.
const LOW = 2.45, STEP = 0.36, SIZE = 0.14;

const lamps = new InstancedMesh(new CircleGeometry(SIZE, 20), new MeshBasicMaterial(), POSTS.length * 3);

/** Adds the posts and the stop lines to the block. */
export function signals() {
  const m = new Matrix4();
  POSTS.forEach((p, k) => {
    const top = p.y + LOW + 2 * STEP + 0.24;
    box('steel', p.x - 0.07, p.x + 0.07, p.y, top, p.z - 0.07, p.z + 0.07);
    // The head sits on the post's lamp side.
    const hx = p.x + p.dx * 0.17, hz = p.z + p.dz * 0.17, a = p.dx ? 0.1 : 0.22, b = p.dx ? 0.22 : 0.1;
    box('glass', hx - a, hx + a, p.y + LOW - 0.24, top, hz - b, hz + b);
    for (let i = 0; i < 3; i++) {
      m.makeRotationY(Math.atan2(p.dx, p.dz)).setPosition(p.x + p.dx * 0.28, p.y + LOW + (2 - i) * STEP, p.z + p.dz * 0.28);
      lamps.setMatrixAt(k * 3 + i, m);
    }
  });
  const [z0, z1] = STRIP.road;
  box('pale', STOP.right + 0.1, STOP.right + 0.5, 0, 0.02, z0, 2.4);
  box('pale', STOP.left - 0.5, STOP.left - 0.1, 0, 0.02, 2.1, z1);
  box('pale', SIDE_ST.kerb[0], -32.56, 0, 0.02, STOP.side + 0.1, STOP.side + 0.5);
  scene.add(lamps);
  light(0);
}
let shown = '';
/** Lights each lamp for time t in seconds. */
export function light(t: number) {
  const now = `${lamp('main', t)} ${lamp('side', t)}`;
  if (now === shown) return;
  shown = now;
  POSTS.forEach((p, k) => COLOURS.forEach(([id, c], i) => lamps.setColorAt(k * 3 + i, lamp(p.group, t) === id ? c : OFF)));
  lamps.instanceColor!.needsUpdate = true;
}
