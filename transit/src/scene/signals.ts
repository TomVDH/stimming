// The traffic lights over the lanes, and the stop lines.
import { CircleGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial } from 'three';
import { AVENUE, FLOOR, LANES, RING, SQUARE, STRIP } from '../dims.ts';
import type { Lanes } from '../dims.ts';
import { lamp, STOP } from '../traffic.ts';
import type { Group, Lamp } from '../traffic.ts';
import { box } from './grey.ts';
import { scene } from './world.ts';

const [K0, K1] = AVENUE.kerb, [R0, R1] = STRIP.road;
// A mast stands past the junction, on the driver's right. Its arm reaches over the lanes.
// dir is the way the drivers go; lanes lie across it.
const MASTS: { x: number; z: number; dx: number; dz: number; lanes: Lanes; group: Group; turn: Group }[] = [
  { x: K1 + 1.6, z: R0 + 1.2, dx: 1, dz: 0, lanes: LANES.right, group: 'main', turn: 'mainLeft' },
  { x: K0 - 1.6, z: R1 - 0.8, dx: -1, dz: 0, lanes: LANES.left, group: 'main', turn: 'mainLeft' },
  { x: K1 + 0.8, z: -17.6, dx: 0, dz: -1, lanes: AVENUE.north, group: 'avenue', turn: 'avenueLeft' },
  { x: K0 - 0.8, z: R0 + 1.6, dx: 0, dz: 1, lanes: AVENUE.south, group: 'avenue', turn: 'avenueLeft' },
];
const COLOURS: [Lamp, Color][] = [['red', new Color(0xe0432f)], ['yellow', new Color(0xe8a531)], ['green', new Color(0x3fbf7a)]];
const OFF = new Color(0x15171a);
// The arm's height over the road, the step between lamps, a lamp's radius.
const ARM = 5.9, STEP = 0.42, SIZE = 0.17;

/** One head: its middle, the way that the drivers go, and its light. */
interface Head { x: number; y: number; z: number; dx: number; dz: number; group: Group | 'ring' }
// A head hangs on the side of the arm that the drivers see.
const HEADS: Head[] = MASTS.flatMap(p => (['kerb', 'mid', 'inner'] as const).map(l => ({ x: p.dx ? p.x - p.dx * 0.2 : p.lanes[l], y: ARM, z: p.dx ? p.lanes[l] : p.z - p.dz * 0.2, dx: p.dx, dz: p.dz, group: l === 'inner' ? p.turn : p.group })));
// At the ring a post stands on each side of the way in. These are the posts, with their heads low.
const LOW = 2.9, SIDE = RING.half + 0.7, KERB = SQUARE.busOut[0] - RING.z;
const POSTS = [[SIDE, 18.9, 0, -1], [0, 17.9, 0, -1], [-SIDE, -18.9, 0, 1], [0, -17.9, 0, 1], [-12.7, KERB + 0.7, 1, 0], [-15.1, 7.4, 1, 0]];
HEADS.push(...POSTS.map(([x, z, dx, dz]): Head => ({ x: RING.x + x - dx * 0.2, y: LOW, z: RING.z + z - dz * 0.2, dx, dz, group: 'ring' })));
const lamps = new InstancedMesh(new CircleGeometry(SIZE, 20), new MeshBasicMaterial(), HEADS.length * 3);

/** Adds the masts, the heads and the stop lines to the block. */
export function signals() {
  for (const p of MASTS) {
    box('steel', p.x - 0.13, p.x + 0.13, FLOOR.road, ARM + 0.1, p.z - 0.13, p.z + 0.13);
    const far = p.lanes.inner;
    if (p.dx) box('steel', p.x - 0.08, p.x + 0.08, ARM - 0.08, ARM + 0.08, p.z, far); else box('steel', p.x, far, ARM - 0.08, ARM + 0.08, p.z - 0.08, p.z + 0.08);
    // A plinth guards the foot where no pavement does.
    box('floor', p.x - 0.5, p.x + 0.5, FLOOR.road, FLOOR.pavement + 0.01, p.z - 0.5, p.z + 0.5);
  }
  for (const [x, z] of POSTS) box('steel', RING.x + x - 0.07, RING.x + x + 0.07, FLOOR.road, LOW + STEP + 0.2, RING.z + z - 0.07, RING.z + z + 0.07);
  const m = new Matrix4();
  HEADS.forEach(({ x, y, z, ...p }, k) => {
    const a = p.dx ? 0.12 : 0.27, b = p.dx ? 0.27 : 0.12;
    box('glass', x - a, x + a, y - STEP - 0.3, y + STEP + 0.3, z - b, z + b);
    for (let i = 0; i < 3; i++) {
      m.makeRotationY(Math.atan2(-p.dx, -p.dz)).setPosition(x - p.dx * 0.13, y + (1 - i) * STEP, z - p.dz * 0.13);
      lamps.setMatrixAt(k * 3 + i, m);
    }
  });
  const half = (LANES.right.inner + LANES.left.inner) / 2, M = AVENUE.median / 2;
  box('pale', STOP.east + 0.1, STOP.east + 0.5, 0, 0.02, R0, half);
  box('pale', STOP.west - 0.5, STOP.west - 0.1, 0, 0.02, half, R1);
  box('pale', AVENUE.mid + M, K1, 0, 0.02, STOP.north - 0.5, STOP.north - 0.1);
  box('pale', K0, AVENUE.mid - M, 0, 0.02, STOP.south + 0.1, STOP.south + 0.5);
  scene.add(lamps);
  light(0, 'green');
}
let shown = '';
/** Lights each lamp for time t in seconds. ring is the light at the roundabout. */
export function light(t: number, ring: Lamp) {
  const on = HEADS.map(h => h.group === 'ring' ? ring : lamp(h.group, t)), now = on.join();
  if (now === shown) return;
  shown = now;
  on.forEach((l, k) => COLOURS.forEach(([id, c], i) => lamps.setColorAt(k * 3 + i, l === id ? c : OFF)));
  lamps.instanceColor!.needsUpdate = true;
}
