// The train platforms, after Belgian ones: the white line, the ribbed tiles, the blue track signs and the clocks.
import { BoxGeometry, CylinderGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, Shape, ShapeGeometry, TorusGeometry, Vector2, Vector3 } from 'three';
import type { BufferGeometry } from 'three';
import { FLOOR, STATION } from '../dims.ts';
import { PLATFORM_POSTS } from '../furniture.ts';
import { add, box, into } from './grey.ts';
import type { Tone } from './grey.ts';
import { scene } from './world.ts';

const Y = FLOOR.station;
// From the edge: the line, and the tiles behind it. The express passes at the far side of the first platform.
const LINE = { from: 0.8, wide: 0.15, express: 1.35 }, RIBS = { gap: 0.08, wide: 0.6 };
/** The line and the tiles, round one platform. */
function warn([near, far]: readonly [number, number], express: boolean) {
  const [x0, x1] = STATION.ends;
  // A frame from a to b metres in. more moves its far side in.
  const frame = (tone: Tone, a: number, b: number, more: number, y: number) => {
    const z0 = near - a, z1 = far + a + more, w = b - a;
    box(tone, x0 + a, x1 - a, Y - 0.01, Y + y, z0, z0 - w);
    box(tone, x0 + a, x1 - a, Y - 0.01, Y + y, z1, z1 + w);
    for (const [x, s] of [[x0 + a, 1], [x1 - a, -1]]) box(tone, x, x + s * w, Y - 0.01, Y + y, z0 - w, z1 + w);
  };
  const more = express ? LINE.express - LINE.from : 0, { from, wide } = LINE, ribs = from + wide + RIBS.gap;
  frame('white', from, from + wide, more, 0.012);
  frame('ribs', ribs, ribs + RIBS.wide, more, 0.01);
}

type Line = [number, number][];
const arc = (x: number, y: number, r: number, from: number, to: number, n = 14): Line => Array.from({ length: n + 1 }, (_, i) => { const t = (from + (to - from) * i / n) * Math.PI / 180; return [x + r * Math.cos(t), y + r * Math.sin(t)]; });
// The strokes of each number, on a field 1 wide and 1.6 high.
const NUMBERS: Record<number, Line[]> = {
  1: [[[0.2, 1.2], [0.55, 1.52], [0.55, 0]]],
  2: [[...arc(0.5, 1.1, 0.42, 165, -38), [0.1, 0.08], [0.97, 0.08]]],
  3: [arc(0.48, 1.16, 0.37, 150, -90), arc(0.48, 0.44, 0.38, 90, -150)],
  4: [[[0.72, 0], [0.72, 1.45], [0.08, 0.45], [1, 0.45]]],
  5: [[[0.88, 1.52], [0.24, 1.52], [0.17, 0.84], ...arc(0.47, 0.5, 0.43, 118, -145)]],
  6: [arc(0.5, 0.48, 0.41, 0, 360, 24), [[0.76, 1.54], [0.36, 1.1], [0.11, 0.62]]],
};
/** A stroke as one shape of an even width. */
function stroke(l: Line, w: number): Shape {
  const side = (s: 1 | -1) => l.map(([x, y], i): Vector2 => {
    const [a, b] = [l[Math.max(0, i - 1)], l[Math.min(l.length - 1, i + 1)]];
    const n = (p: [number, number], q: [number, number]) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(p[1] - q[1]) / d, (q[0] - p[0]) / d]; };
    const u = i ? n(a, [x, y]) : n([x, y], b), v = i < l.length - 1 ? n([x, y], b) : u, mx = u[0] + v[0], my = u[1] + v[1], k = s * w / Math.max(0.6, mx * mx + my * my);
    return new Vector2(x + mx * k, y + my * k);
  });
  return new Shape([...side(1), ...side(-1).reverse()]);
}
const SIGN = { wide: 0.56, high: 0.62, foot: 3.02, thick: 0.05 };
/** The sign of one track. It hangs from a lamp post's arm, and each side shows the number. */
function trackSign(n: number, x: number, z: number, top: number) {
  const { wide, high, foot, thick } = SIGN, y = Y + foot, t = thick / 2;
  box('blue', x - t, x + t, y, y + high, z - wide / 2, z + wide / 2);
  for (const s of [-1, 1]) {
    box('steel', x - 0.012, x + 0.012, y + high, top, z + s * 0.2 - 0.012, z + s * 0.2 + 0.012);
    const size = 0.255, put = (g: BufferGeometry, k: number) => add(g.rotateY(s * Math.PI / 2).translate(x + s * (t + 0.004 * k), y, z), 'white');
    for (const l of NUMBERS[n]) put(new ShapeGeometry(stroke(l, 0.25)).translate(-0.5, 0, 0).scale(size, size, 1).translate(0, 0.11, 0), 1);
  }
}

// The clock hangs round its post.
const CLOCK = { r: 0.46, y: 3.5, thick: 0.13 };
let hands: InstancedMesh | null = null;
const FACES: { x: number; y: number; z: number; s: 1 | -1 }[] = [];
function clock(x: number, z: number) {
  const { r, thick } = CLOCK, y = Y + CLOCK.y;
  // The shapes face along z first. The turn sends them along x.
  add(new CylinderGeometry(r, r, thick * 2, 36).rotateZ(Math.PI / 2).translate(x, y, z), 'white');
  for (const s of [-1, 1] as const) {
    const put = (g: BufferGeometry, tone: Tone) => add(g.rotateY(s * Math.PI / 2).translate(x + s * thick, y, z), tone);
    put(new TorusGeometry(r, 0.035, 6, 36), 'black');
    for (let i = 0; i < 12; i++) {
      const long = i % 3 ? 0.07 : 0.12;
      put(new BoxGeometry(i % 3 ? 0.022 : 0.035, long, 0.008).translate(0, r - 0.05 - long / 2, 0).rotateZ(-i * Math.PI / 6), 'black');
    }
    FACES.push({ x: x + s * (thick + 0.012), y, z, s });
  }
}
const m = new Matrix4(), way = new Matrix4(), SIZE = new Vector3();
/** Turns the clocks' hands to an hour of the day, 0 to 24. */
export function setHands(hour: number) {
  if (!hands) return;
  FACES.forEach(({ x, y, z, s }, i) => {
    way.makeRotationY(s * Math.PI / 2).setPosition(x, y, z);
    // The hour hand is short and wide.
    [[hour / 12, 0.6, 1.5], [hour % 1, 1, 1]].forEach(([turn, long, wide], k) => hands!.setMatrixAt(i * 2 + k, m.makeRotationZ(-turn * 2 * Math.PI).scale(SIZE.set(wide, long, 1)).premultiply(way)));
  });
  hands.instanceMatrix.needsUpdate = true;
}
/** Adds all that belongs to the platforms. */
export function platforms() {
  into('wire', () => STATION.platforms.forEach((p, i) => warn(p, i === 0)));
  for (const { x, z, platform, top } of PLATFORM_POSTS) {
    if (x === 0) clock(x, z);
    else for (const s of [1, -1]) trackSign(platform * 2 + (s > 0 ? 1 : 2), x, z + s * 0.8, top);
  }
  hands = new InstancedMesh(new BoxGeometry(0.028, 0.44, 0.006).translate(0, 0.15, 0), new MeshBasicMaterial({ color: 0x08090a }), FACES.length * 2);
  hands.frustumCulled = false;
  setHands(12);
  scene.add(hands);
}
