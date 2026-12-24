// The single-arm pantograph of the trams and the trains.
import { CylinderGeometry, Quaternion, Vector3 } from 'three';
import { box, finish, part } from './kit.js';
import type { Finish } from './kit.js';

const FRAME = finish(0x34383a, 0.65, 0.4), COPPER = finish(0x5a4a3c, 0.6, 0.5), WHITE = finish(0xb8b2a4, 0.4);
const UP = new Vector3(0, 1, 0), SIDES = [-1, 1];
type Point = [number, number, number];
/** A straight bar between two points. */
export function rod(a: Point, b: Point, r: number, f: Finish) {
  const p = new Vector3(...a), way = new Vector3(...b).sub(p), long = way.length();
  part(new CylinderGeometry(r, r, long, 8).applyQuaternion(new Quaternion().setFromUnitVectors(UP, way.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), f);
}
/** Stands on a roof at x. crown is the roof's height and wire the wire's, over the rails. Its strips touch the wire. */
export function pantograph(x: number, crown: number, wire: number) {
  const base = crown + 0.2, top = wire - 0.01, knee = base + (top - base) * 0.5;
  for (const u of [-0.6, 0.6]) for (const n of SIDES) part(new CylinderGeometry(0.05, 0.07, 0.24, 10).translate(x + u, crown + 0.08, n * 0.45), WHITE);
  for (const n of SIDES) box(FRAME, x - 0.75, x + 0.75, base, base + 0.06, n * 0.42, n * 0.48);
  for (const u of [-0.72, 0.6]) box(FRAME, x + u, x + u + 0.08, base, base + 0.06, -0.48, 0.48);
  // The lower arm leans back to the knee; the upper arm comes forward from it.
  rod([x + 0.62, base + 0.06, 0], [x - 0.75, knee, 0], 0.045, FRAME);
  rod([x + 0.4, base + 0.06, 0.1], [x - 0.68, knee - 0.1, 0.06], 0.018, FRAME);
  for (const n of SIDES) rod([x - 0.75, knee, n * 0.06], [x + 0.05, top - 0.1, n * 0.36], 0.022, FRAME);
  rod([x + 0.05, top - 0.1, -0.42], [x + 0.05, top - 0.1, 0.42], 0.02, FRAME);
  for (const u of [x - 0.12, x + 0.22]) {
    box(COPPER, u - 0.02, u + 0.02, top - 0.04, top, -0.5, 0.5);
    for (const n of SIDES) { rod([u, top - 0.02, n * 0.5], [u, top - 0.2, n * 0.82], 0.014, FRAME); rod([x + 0.05, top - 0.1, n * 0.38], [u, top - 0.04, n * 0.38], 0.014, FRAME); }
  }
}
