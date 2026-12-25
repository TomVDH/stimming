// The city bicycle at true size: 1.8 m long, with mudguards, a chain case, a rack and a basket.
// x runs along the bicycle, y is height over the ground. The front has its wheel at +x.
import { CylinderGeometry, Quaternion, TorusGeometry, Vector3 } from 'three';
import { box, finish, part } from './kit.js';
import type { Finish } from './kit.js';

// The frame is white, so that a copy's own paint tints it. The dark parts stay dark under any paint.
const P = {
  frame: finish(0xe8e8e8, 0.4, 0.1), dark: finish(0x0c0d0e, 0.85), steel: finish(0x9a9c9c, 0.35, 0.7), saddle: finish(0x1a1512, 0.7), // The lamps shine while someone rides: for a copy that leads.
  head: finish(0xfff6e6, 0.4, 0, 0, 2), tail: finish(0xb01810, 0.4, 0, 0, 2),
};
type Point = [x: number, y: number, z?: number];
const UP = new Vector3(0, 1, 0), WHEEL = 0.34, REAR = -0.54, FORE = 0.56;
/** A tube from a to b. */
function tube(a: Point, b: Point, r: number, f: Finish, sides = 4) {
  const p = new Vector3(a[0], a[1], a[2] ?? 0), way = new Vector3(b[0], b[1], b[2] ?? 0).sub(p), long = way.length(), g = new CylinderGeometry(r, r, long, sides, 1, true).translate(0, long / 2, 0);
  part(g.applyQuaternion(new Quaternion().setFromUnitVectors(UP, way.normalize())).translate(p.x, p.y, p.z), f);
}
/** One wheel: the tyre, the hub and four spokes. */
function wheel(x: number) {
  part(new TorusGeometry(WHEEL - 0.02, 0.02, 3, 16).translate(x, WHEEL, 0), P.dark);
  tube([x, WHEEL, -0.05], [x, WHEEL, 0.05], 0.025, P.steel);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 4 + 0.2, c = Math.cos(a) * (WHEEL - 0.03), s = Math.sin(a) * (WHEEL - 0.03);
    tube([x - c, WHEEL - s], [x + c, WHEEL + s], 0.004, P.steel, 3);
  }
}
/** The bicycle. Its frame has a low step. */
export function cityBike() {
  wheel(REAR);
  wheel(FORE);
  const crank: Point = [-0.08, 0.3], seat: Point = [-0.27, 0.86], head: Point = [0.36, 0.86], low: Point = [0.4, 0.7];
  tube(crank, seat, 0.018, P.frame);
  tube(crank, low, 0.022, P.frame);
  tube([-0.17, 0.55], [0.39, 0.76], 0.016, P.frame);
  for (const n of [-1, 1]) {
    tube([REAR, WHEEL, n * 0.05], [crank[0], crank[1], n * 0.03], 0.01, P.frame);
    tube([REAR, WHEEL, n * 0.05], [-0.23, 0.74, n * 0.02], 0.009, P.frame);
    tube([FORE, WHEEL, n * 0.05], [low[0], low[1], n * 0.035], 0.012, P.frame);
    // The handlebar turns back to the rider.
    tube([0.33, 1.04, 0], [0.27, 1.06, n * 0.2], 0.011, P.steel);
    tube([0.27, 1.06, n * 0.2], [0.13, 1.04, n * 0.27], 0.015, P.dark);
  }
  tube(low, [0.33, 1.04], 0.017, P.frame);
  tube(seat, [-0.3, 0.95], 0.013, P.steel);
  box(P.saddle, -0.44, -0.18, 0.95, 1.0, -0.075, 0.075);
  // A mudguard over each wheel.
  for (const [x, from, long] of [[REAR, 0.5, 2.5], [FORE, 0.7, 1.9]]) part(new TorusGeometry(WHEEL + 0.025, 0.022, 3, 7, long).rotateZ(from).translate(x, WHEEL, 0), P.frame);
  // The chain case, the pedals, the rack and the basket.
  box(P.dark, REAR, 0, 0.27, 0.36, 0.035, 0.055);
  for (const n of [-1, 1]) box(P.dark, crank[0] + n * 0.16 - 0.04, crank[0] + n * 0.16 + 0.04, crank[1] - 0.012 - n * 0.02, crank[1] + 0.012 - n * 0.02, n * 0.08, n * 0.17);
  box(P.dark, -0.8, -0.36, 0.74, 0.755, -0.06, 0.06);
  box(P.tail, -0.83, -0.795, 0.58, 0.64, -0.025, 0.025);
  box(P.head, 0.7, 0.73, 0.8, 0.86, -0.03, 0.03);
  box(P.dark, 0.41, 0.7, 0.78, 0.98, -0.15, 0.15);
}
/** The bicycle from afar: rings, a frame, a saddle and a basket. It has 210 triangles; cityBike has 556. */
export function farBike() {
  for (const x of [REAR, FORE]) part(new TorusGeometry(WHEEL - 0.02, 0.022, 3, 8).translate(x, WHEEL, 0), P.dark);
  const crank: Point = [-0.08, 0.3], low: Point = [0.4, 0.7];
  tube(crank, [-0.3, 0.95], 0.02, P.frame, 3);
  tube(crank, low, 0.024, P.frame, 3);
  tube([-0.17, 0.55], [0.39, 0.76], 0.018, P.frame, 3);
  tube([REAR, WHEEL], [-0.23, 0.74], 0.016, P.frame, 3);
  tube([FORE, WHEEL], [0.33, 1.04], 0.02, P.frame, 3);
  // The mudguards, seen as two arcs.
  for (const [x, from, long] of [[REAR, 0.5, 2.5], [FORE, 0.7, 1.9]]) part(new TorusGeometry(WHEEL + 0.02, 0.03, 3, 4, long).rotateZ(from).translate(x, WHEEL, 0), P.frame);
  box(P.saddle, -0.44, -0.18, 0.95, 1.0, -0.075, 0.075);
  box(P.dark, 0.2, 0.23, 1.03, 1.06, -0.27, 0.27);
  box(P.dark, 0.41, 0.7, 0.78, 0.98, -0.15, 0.15);
}
