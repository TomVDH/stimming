// The parts that stand still: the frame, the guide rails, the motors, the doors' portals, the ground and the streets.
import { BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { cast } from '../scene/cast.ts';
import { bare, box, coat, dress, painted, weld } from '../scene/steel.ts';
import { plant } from '../scene/trees.ts';
import { roads } from '../scene/world.ts';
import { APART, CHAIN, FACE, FRAME, LOOPS, loopX, LOW, ROUND, SIDE, STREET, TALL, TOP } from './dims.ts';
import { pinAt } from './loop.ts';

const yellow = dress(new MeshStandardNodeMaterial({ color: new Color(0x8f6c1e) }), coat);
const paint: BufferGeometry[] = [], rails: BufferGeometry[] = [], gears: BufferGeometry[] = [];

// H columns stand between the loops, front and back. The open side looks out.
const COL = { w: 0.26, d: 0.24, t: 0.035 }, PORTAL = 2.86, FLOORS = 6;
const lines = Array.from({ length: LOOPS + 1 }, (_, i) => -SIDE + i * APART);
const floors = Array.from({ length: FLOORS + 1 }, (_, i) => PORTAL + (TALL - 0.1 - PORTAL) * i / FLOORS);
for (const x of lines) for (const s of [-1, 1]) {
  for (const k of [-1, 1]) box(paint, COL.t, TALL, COL.d, x + k * (COL.w - COL.t) / 2, TALL / 2, s * FRAME);
  box(paint, COL.w - 2 * COL.t, TALL, 0.03, x, TALL / 2, s * FRAME);
  box(paint, COL.w + 0.2, 0.05, COL.d + 0.16, x, 0.025, s * FRAME);
}
// A slim mast stands in the middle of each loop. A beam over the door carries it, so a car passes under it.
for (let g = 0; g < LOOPS; g++) for (const s of [-1, 1]) {
  box(paint, 0.16, TALL - PORTAL, 0.12, loopX(g), (TALL + PORTAL) / 2, s * (FRAME + 0.03));
  for (const [i, y] of floors.entries()) box(paint, APART - COL.w, i % FLOORS ? 0.1 : 0.22, 0.1, loopX(g), y, s * (FRAME + 0.04));
  // The bearing of each wheel sits on the mast.
  for (const y of [LOW, TOP]) {
    box(paint, 0.46, 0.5, 0.1, loopX(g), y, s * (FRAME + 0.04));
    gears.push(new CylinderGeometry(0.17, 0.17, 0.14, 28).rotateX(Math.PI / 2).translate(loopX(g), y, s * (FRAME + 0.12)));
  }
}
// Beams tie the front to the back between the loops, with crossed rods at the two ends.
for (const [i, x] of lines.entries()) for (const [j, y] of floors.entries()) {
  box(paint, 0.1, j % FLOORS ? 0.14 : 0.22, 2 * FRAME - COL.d, x, y, 0);
  if (j === FLOORS || i % LOOPS) continue;
  const rise = floors[j + 1] - y, long = Math.hypot(rise, 2 * FRAME), a = Math.atan2(2 * FRAME, rise);
  for (const s of [-1, 1]) gears.push(new CylinderGeometry(0.022, 0.022, long - 0.3, 8).rotateX(s * a).translate(x, y + rise / 2, 0));
}
// The rods are paint, not machine parts.
paint.push(...gears.splice(2 * 2 * LOOPS));

// A guide rail follows the line of the pins, just outside the rollers.
const band = (x: number, out: number, thick: number, z: number, wide: number) => {
  const n = 420, at: number[] = [], index: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n * ROUND, p = pinAt(u), q = pinAt(u + 0.01), l = Math.hypot(q.x - p.x, q.y - p.y), nx = (q.y - p.y) / l, ny = (p.x - q.x) / l;
    for (const [r, d] of [[out, -1], [out, 1], [out + thick, -1], [out + thick, 1]]) at.push(x + p.x + nx * r, p.y + ny * r, z + d * wide / 2);
  }
  // Each side has its own points, so its edges stay sharp.
  const flat: number[] = [];
  const quad = (a: number, b: number, c: number, d: number) => index.push(a, b, c, c, b, d);
  for (let i = 0; i < n; i++) for (const [a, b] of [[0, 1], [3, 2], [2, 0], [1, 3]]) quad(4 * i + a, 4 * i + b, 4 * i + 4 + a, 4 * i + 4 + b);
  for (const i of index) flat.push(at[3 * i], at[3 * i + 1], at[3 * i + 2]);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(flat, 3));
  g.computeVertexNormals();
  g.setAttribute('uv', new Float32BufferAttribute(new Float32Array(flat.length / 3 * 2), 2));
  return g;
};
for (let g = 0; g < LOOPS; g++) for (const s of [-1, 1]) {
  rails.push(band(loopX(g), 0.12, 0.03, s * (CHAIN + 0.02), 0.1));
  // Clips hold the rail on the beams.
  for (const y of floors.slice(1, -1)) for (const k of [-1, 1]) box(paint, 0.12, 0.08, 0.14, loopX(g) + k * 2.08, y, s * (FRAME - 0.1));
}

// The drive: one shaft joins the front wheel to the back one, with a motor in its middle.
for (let g = 0; g < LOOPS; g++) {
  const x = loopX(g);
  rails.push(new CylinderGeometry(0.06, 0.06, 2 * CHAIN, 20).rotateX(Math.PI / 2).translate(x, LOW, 0));
  gears.push(new CylinderGeometry(0.27, 0.27, 0.9, 32).rotateX(Math.PI / 2).translate(x, LOW, 0.35));
  box(gears, 0.5, 0.5, 0.42, x, LOW, -0.32);
  for (let i = 0; i < 7; i++) gears.push(new CylinderGeometry(0.3, 0.3, 0.03, 32).rotateX(Math.PI / 2).translate(x, LOW, 0.02 + i * 0.11));
}
weld(paint, painted);
weld(rails, bare);
weld(gears, yellow);

// A concrete portal holds each door, with a low wall between two of them.
const OPEN = 2.5, WIDE = 3.6, HIGH = 3.02, HEAD = 2.4, THICK = 0.3, LOWALL = 0.95;
for (const road of new Set(roads)) {
  const wall: BufferGeometry[] = [], x = -FACE - THICK / 2, side = (WIDE - OPEN) / 2;
  for (let g = 0; g < LOOPS; g++) {
    const z = loopX(g);
    for (const s of [-1, 1]) box(wall, THICK, HIGH, side, x, HIGH / 2, z + s * (OPEN + side) / 2);
    box(wall, THICK, HIGH - HEAD, OPEN, x, (HIGH + HEAD) / 2, z);
    if (g) box(wall, 0.2, LOWALL, APART - WIDE, x, LOWALL / 2, z - APART / 2);
  }
  weld(wall, cast, road);
}

// The ground: a floor under the loops, a yard on each side and the two streets.
const ground: BufferGeometry[] = [], SLAB = 6, JOINT = 0.025, YARD = 5.2;
for (let g = 0; g < LOOPS; g++) box(ground, APART - JOINT, 0.4, 2 * FACE + 0.4, loopX(g), -0.2, 0);
for (const s of [-1, 1]) {
  box(ground, YARD - JOINT, 0.4, 2 * FACE + 0.6, s * (SIDE + YARD / 2), STREET - 0.2, 0);
  for (let i = 0; i < 10; i++) {
    const z = s * (FACE + 0.3 + (i + 0.5) * SLAB);
    for (const [w, x] of [[2 * SIDE, 0], [YARD, SIDE + YARD / 2], [YARD, -SIDE - YARD / 2]]) box(ground, w - JOINT, 0.4, SLAB - JOINT, x, STREET - 0.2, z);
  }
}
weld(ground, cast);
const EDGE = SIDE + 2.7;
plant([[-EDGE - 0.3, -4.6, 6.6], [EDGE, 3.4, 7], [-EDGE - 0.2, 12.4, 6.2], [EDGE + 0.1, 11.6, 6.4], [-EDGE + 0.1, -12.4, 7.2], [EDGE - 0.1, -9.8, 6.6]]);
