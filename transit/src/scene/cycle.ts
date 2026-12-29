// The red cycle path along the front pavement, its crossing over the avenue, and the bike park under it: ramp, fence and racks.
import { Shape, ShapeGeometry, TorusGeometry, Vector2 } from 'three';
import { AVENUE, BIKE_RAMP, BLOCK, CYCLE, cycleZ, FAR, FLOOR, PARKING } from '../dims.ts';
import { add, box, into, plate, prism } from './grey.ts';

const [K0, K1] = AVENUE.kerb, Y = FLOOR.pavement;
/** The path from x0 to x1 on the pavement. */
function red(x0: number, x1: number) {
  const n = Math.ceil((x1 - x0) / 0.5), xs = Array.from({ length: n + 1 }, (_, i) => x0 + (x1 - x0) * i / n);
  plate('cycle', [...xs.map((x): [number, number] => [x, cycleZ(x)[0]]), ...xs.reverse().map((x): [number, number] => [x, cycleZ(x)[1]])], Y - 0.01, Y + 0.012);
}
/** A white bicycle on the path, for riders who come from the left. */
function sign(x: number) {
  const [a, b] = cycleZ(x), z = (a + b) / 2, y = Y + 0.02;
  // u runs up the page, across the path; v runs along it.
  const flat = (line: [number, number][]) => add(new ShapeGeometry(new Shape(line.map(([u, v]) => new Vector2(u, v)))).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2).translate(x, y, z), 'paint');
  for (const s of [-1, 1]) add(new TorusGeometry(0.19, 0.025, 2, 16).rotateX(Math.PI / 2).scale(1, 0.1, 1).translate(x, y, z + s * 0.3), 'paint');
  const bar = (p: [number, number], q: [number, number]) => {
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]), i = (q[1] - p[1]) / d * 0.022, j = (p[0] - q[0]) / d * 0.022;
    flat([[p[0] + i, p[1] + j], [p[0] - i, p[1] - j], [q[0] - i, q[1] - j], [q[0] + i, q[1] + j]]);
  };
  for (const [p, q] of [[[-0.3, 0], [-0.12, 0.3]], [[-0.12, 0.3], [0.2, 0.3]], [[0.2, 0.3], [0, 0]], [[0, 0], [-0.12, 0.3]], [[-0.3, 0], [0, 0]], [[0.3, 0], [0.18, 0.4]], [[0.18, 0.4], [0.3, 0.42]], [[-0.18, 0.38], [-0.04, 0.38]]] as [[number, number], [number, number]][]) bar(p, q);
}
function path() {
  red(-FAR, K0);
  red(K1, FAR);
  const [a, b] = cycleZ(AVENUE.mid);
  // Over the avenue the path lies flush, under the rails' tops. A short slope leads up to each kerb.
  box('cycle', K0 + 0.4, K1 - 0.4, -0.01, 0.013, a, b);
  for (const [x, s] of [[K0, 1], [K1, -1]]) prism('cycle', [[x, 0], [x + s * 0.42, 0], [x, Y + 0.012]], 'z', a, b);
  for (let x = K0 + 0.6; x < K1 - 0.6; x += 0.8) for (const z of [a + 0.2, b - 0.2]) box('paint', x, x + 0.4, 0, 0.021, z - 0.16, z + 0.16);
  for (let x = -90; x < 95; x += 15) if (x < K0 - 8 || x > K1 + 8) sign(x);
}

/** The ramp down: a slope with a gutter for the wheels at each side, between two walls. */
function ramp() {
  const { x1, y1, x2, y2, z, w } = BIKE_RAMP, d = Math.sign(x2 - x1), bar = (tone: 'floor' | 'steel' | 'pale' | 'cycle', low: number, high: number, z0: number, z1: number) => prism(tone, [[x1, y1 + low], [x2, y2 + low], [x2, y2 + high], [x1, y1 + high]], 'z', z0, z1);
  bar('floor', -0.35, 0, z - w / 2, z + w / 2);
  for (const s of [-1, 1]) {
    bar('steel', 0, 0.03, z + s * 0.42 - 0.07, z + s * 0.42 + 0.07);
    bar('pale', -0.35, 1, z + s * (w / 2 - 0.06) - 0.06, z + s * (w / 2 - 0.06) + 0.06);
    box('pale', x1 - d * 1.1, x1, y1, y1 + 1, z + s * (w / 2 - 0.06) - 0.06, z + s * (w / 2 - 0.06) + 0.06);
  }
  // The path sends a branch to the ramp's top.
  const a = cycleZ(x1)[0];
  plate('cycle', [[x1 - d * 3.6, a + 0.05], [x1 - d * 2.4, z - 0.66], [x1 - d * 0.02, z - 0.66], [x1 - d * 0.02, z + 0.66], [x1 - d * 1.2, z + 0.66], [x1 - d * 1.6, a + 0.05]], Y - 0.01, Y + 0.012);
}

const FLOOR_AT = FLOOR.concourse;
function park() {
  const { x0, x1, z0, tier } = PARKING, top = FLOOR_AT + tier, front = BLOCK.front - 0.7;
  // Red aisles between the racks.
  for (const [a, b] of PARKING.aisles) box('cycle', x0 - 0.6, x1 + 0.3, FLOOR_AT - 0.01, FLOOR_AT + 0.012, a, b);
  for (const z of PARKING.rows) {
    for (const s of [-0.45, 0.45]) {
      box('steel', x0, x1, FLOOR_AT, FLOOR_AT + 0.05, z + s - 0.05, z + s + 0.05);
      box('steel', x0, x1, top - 0.07, top, z + s - 0.05, z + s + 0.05);
    }
    for (let x = x0; x <= x1 + 0.1; x += 3) for (const s of [-0.45, 0.45]) box('steel', x - 0.035, x + 0.035, FLOOR_AT, top + 0.5, z + s - 0.035, z + s + 0.035);
  }
  // A glass fence with steel posts. The way in from the concourse is open at the aisle in the middle.
  const [, [g0, g1]] = PARKING.aisles, x = x0 - 1;
  const fence = (a: [number, number], b: [number, number]) => {
    into('pane', () => box('glass', Math.min(a[0], b[0]) - 0.015, Math.max(a[0], b[0]) + 0.015, FLOOR_AT + 0.1, FLOOR_AT + 2.1, Math.min(a[1], b[1]) - 0.015, Math.max(a[1], b[1]) + 0.015));
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
    for (let i = 0; i <= n; i++) { const px = a[0] + (b[0] - a[0]) * i / n, pz = a[1] + (b[1] - a[1]) * i / n; box('steel', px - 0.03, px + 0.03, FLOOR_AT, FLOOR_AT + 2.15, pz - 0.03, pz + 0.03); }
  };
  fence([x, z0], [x, g0]);
  fence([x, g1], [x, front]);
  fence([x, z0], [x1 + 0.6, z0]);
}
/** Adds the path, the ramp and the bike park to the block. */
export function cycle() {
  path();
  ramp();
  park();
}
