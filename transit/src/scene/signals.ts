// The traffic lights at the stop lines, and the stop lines. They follow Belgian practice.
import { BoxGeometry, CircleGeometry, Color, CylinderGeometry, ExtrudeGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, Shape, ShapeGeometry, Vector2 } from 'three';
import type { BufferGeometry } from 'three';
import { AVENUE, FLOOR, LANES, STRIP } from '../dims.ts';
import type { Lanes } from '../dims.ts';
import { POSTS, STOP } from '../lanes.ts';
import type { Group } from '../lanes.ts';
import { lamp } from '../traffic.ts';
import type { Lamp } from '../traffic.ts';
import { add, box } from './grey.ts';
import type { Tone } from './grey.ts';
import { scene } from './world.ts';

const [K0, K1] = AVENUE.kerb, [R0, R1] = STRIP.road;
// dx and dz are the way that the drivers go. The lanes lie across it. arm is the arm's height over the road.
// The arm at the station hangs low, so that drivers under the viaduct see its heads.
const MASTS: { at: readonly [number, number]; dx: number; dz: number; arm: number; lanes: Lanes; group: Group; turn: Group }[] = [
  { at: POSTS.east, dx: 1, dz: 0, arm: 5.75, lanes: LANES.right, group: 'main', turn: 'mainLeft' },
  { at: POSTS.west, dx: -1, dz: 0, arm: 5.75, lanes: LANES.left, group: 'main', turn: 'mainLeft' },
  { at: POSTS.north, dx: 0, dz: -1, arm: 5.75, lanes: AVENUE.north, group: 'avenue', turn: 'avenueLeft' },
  { at: POSTS.south, dx: 0, dz: 1, arm: 5.2, lanes: AVENUE.south, group: 'avenue', turn: 'avenueLeft' },
];
const COLOURS: [Lamp, Color][] = [['red', new Color(0xe0432f)], ['yellow', new Color(0xe8a531)], ['green', new Color(0x3fbf7a)]];
const OFF = new Color(0x15171a);
// Heights over the road: the head on the post, and the small head at the drivers' eyes.
const HIGH = 3.1, LOW = 1.75;
// The post: the yellow foot's top, the height of a band, and the number of bands.
const FOOT = 1.1, BAND = 0.3, BANDS = 9;

/** One head: its middle, the drivers' way, its light, a lamp's radius, and whether it shows an arrow to the left. */
interface Head { x: number; y: number; z: number; dx: number; dz: number; group: Group; r: number; left: boolean }
// The avenue's inner head keeps clear of the tram wire over its lane.
const over = (l: Lanes, k: 'mid' | 'inner', dz: number) => k === 'inner' && dz ? (l.inner + l.mid) / 2 - Math.sign(l.mid - l.inner) * 0.4 : l[k];
// A head hangs on the side that the drivers see. The post carries the kerb lane's heads.
const HEADS: Head[] = MASTS.flatMap(({ at: [x, z], dx, dz, arm, lanes, group, turn }) => {
  const head = (px: number, y: number, pz: number, r: number, left = false): Head => ({ x: px - dx * 0.24, y, z: pz - dz * 0.24, dx, dz, group: left ? turn : group, r, left });
  const hang = (k: 'mid' | 'inner') => dx ? head(x, arm, over(lanes, k, dz), 0.15, k === 'inner') : head(over(lanes, k, dz), arm, z, 0.15, k === 'inner');
  return [head(x, HIGH, z, 0.13), head(x, LOW, z, 0.05), hang('mid'), hang('inner')];
});
// Lamps lie this many radii apart.
const STEP = 2.45;
// The arrow fills a lamp of radius 1.
const ARROW = new ShapeGeometry(new Shape(([[-0.88, 0], [-0.1, 0.72], [-0.1, 0.24], [0.85, 0.24], [0.85, -0.24], [-0.1, -0.24], [-0.1, -0.72]] as const).map(p => new Vector2(...p))));
const paint = new MeshBasicMaterial();
const [ROUND, LEFT] = [false, true].map(left => HEADS.filter(h => h.left === left));
const SETS = [{ heads: ROUND, lamps: new InstancedMesh(new CircleGeometry(1, 20), paint, ROUND.length * 3) }, { heads: LEFT, lamps: new InstancedMesh(ARROW, paint, LEFT.length * 3) }];
/** Sets how bright the lamps are, so that they keep their colour in a long exposure. */
export const dimSignals = (k: number) => paint.color.setScalar(k);

/** A board with round ends, w wide and h high. Its front lies at z. */
function board(w: number, h: number, z: number, deep: number) {
  const r = w / 2, s = new Shape();
  s.absarc(0, h / 2 - r, r, 0, Math.PI);
  s.absarc(0, r - h / 2, r, Math.PI, 2 * Math.PI);
  return new ExtrudeGeometry(s, { depth: deep, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, z - deep);
}
/** A hood over a lamp of radius r. */
function hood(r: number) {
  const s = new Shape();
  s.absarc(0, 0, r * 1.12, -0.15, Math.PI + 0.15);
  s.absarc(0, 0, r, Math.PI + 0.15, -0.15, true);
  return new ExtrudeGeometry(s, { depth: r * 1.3, bevelEnabled: false, curveSegments: 6 });
}
const rod = (tone: Tone, x: number, z: number, r: number, y0: number, y1: number) => add(new CylinderGeometry(r, r, y1 - y0, 12).translate(x, (y0 + y1) / 2, z), tone);

/** Adds the posts, the arms, the heads and the stop lines to the block. */
export function signals() {
  for (const { at: [x, z], dx, dz, arm, lanes } of MASTS) {
    rod('yellow', x, z, 0.13, FLOOR.road, FOOT);
    for (let i = 0; i < BANDS; i++) rod(i % 2 ? 'yellow' : 'black', x, z, 0.085, FOOT + i * BAND, FOOT + (i + 1) * BAND);
    rod('steel', x, z, 0.08, FOOT + BANDS * BAND, arm + 0.12);
    const far = over(lanes, 'inner', dz);
    if (dx) box('steel', x - 0.06, x + 0.06, arm - 0.06, arm + 0.06, z, far - Math.sign(z - far) * 0.3); else box('steel', x, far - Math.sign(x - far) * 0.3, arm - 0.06, arm + 0.06, z - 0.06, z + 0.06);
  }
  // A plinth guards the foot where no pavement does.
  const [px, pz] = POSTS.west;
  box('floor', px - 0.45, px + 0.45, FLOOR.road, FLOOR.pavement + 0.01, pz - 0.45, pz + 0.45);
  const m = new Matrix4(), turn = new Matrix4();
  for (const { heads, lamps } of SETS) {
    heads.forEach(({ x, y, z, dx, dz, r }, k) => {
      turn.makeRotationY(Math.atan2(-dx, -dz)).setPosition(x, y, z);
      const put = (g: BufferGeometry, tone: Tone) => add(g.applyMatrix4(turn), tone), big = r > 0.1;
      if (big) {
        put(board(r * 4.1, r * 8.9, -0.02, 0.02), 'pale');
        put(board(r * 3.8, r * 8.6, 0, 0.03), 'black');
      }
      put(new BoxGeometry(r * 2.5, r * 7.5, r * 1.4).translate(0, 0, big ? -r * 0.7 : 0), 'black');
      for (let i = 0; i < 3; i++) {
        const up = (1 - i) * STEP * r, face = big ? 0.012 : r * 0.7 + 0.006;
        if (big) put(hood(r).translate(0, up, 0), 'black');
        lamps.setMatrixAt(k * 3 + i, m.makeScale(r * 0.94, r * 0.94, 1).setPosition(0, up, face).premultiply(turn));
      }
    });
    scene.add(lamps);
  }
  const half = (LANES.right.inner + LANES.left.inner) / 2, M = AVENUE.median / 2;
  box('paint', STOP.east + 0.1, STOP.east + 0.5, 0, 0.02, R0, half);
  box('paint', STOP.west - 0.5, STOP.west - 0.1, 0, 0.02, half, R1);
  box('paint', AVENUE.mid + M, K1, 0, 0.02, STOP.north - 0.5, STOP.north - 0.1);
  box('paint', K0, AVENUE.mid - M, 0, 0.02, STOP.south + 0.1, STOP.south + 0.5);
  light(0);
}
let shown = '';
/** Lights each lamp for time t in seconds. */
export function light(t: number) {
  const now = MASTS.flatMap(p => [lamp(p.group, t), lamp(p.turn, t)]).join();
  if (now === shown) return;
  shown = now;
  for (const { heads, lamps } of SETS) {
    heads.forEach((h, k) => { const on = lamp(h.group, t); COLOURS.forEach(([id, c], i) => lamps.setColorAt(k * 3 + i, on === id ? c : OFF)); });
    lamps.instanceColor!.needsUpdate = true;
  }
}
