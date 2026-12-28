// The robots work in pairs, one under each axle. Two bars on each one hold a tyre from both sides.
import { type BufferGeometry, Color, CylinderGeometry, InstancedMesh, type Material, Matrix4, MeshBasicMaterial } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bare, box, coat, dress, steel } from '../scene/steel.ts';
import { scene } from '../scene/world.ts';
import { RAISE, ROBOTS, STREET } from './dims.ts';
import { armsOf, liftOf, partOf } from './run.ts';

/** The dull yellow of the machine parts. */
export const yellow = dress(new MeshStandardNodeMaterial({ color: new Color(0x9a7420) }), coat);
export const dark = dress(new MeshStandardNodeMaterial({ color: new Color(0x33393c), metalness: 0.3 }), steel);
// Half the length and half the width of one robot. It fits between the wheels of a car.
const X = 0.55, Z = 0.62, CLOSE = 0.6;
const body: BufferGeometry[] = [], trim: BufferGeometry[] = [], wheels: BufferGeometry[] = [], arms: BufferGeometry[] = [], eyes: BufferGeometry[] = [], status: BufferGeometry[] = [];
box(body, 2 * X, 0.1, 2 * Z, 0, 0.1, 0);
box(body, 2 * X - 0.3, 0.02, 2 * Z - 0.3, 0, 0.155, 0);
for (const s of [-1, 1]) {
  box(trim, 0.05, 0.07, 2 * Z + 0.04, s * (X + 0.02), 0.1, 0);
  for (const z of [-0.4, 0.4]) box(eyes, 0.02, 0.03, 0.16, s * (X + 0.05), 0.105, z);
  // The bars are one metre to each side here. Their scale takes them in and out.
  box(arms, 0.07, 0.07, 2, s * 0.39, 0.085, 0);
  for (const x of [-0.33, 0.33]) wheels.push(new CylinderGeometry(0.05, 0.05, 0.1, 12).rotateX(Math.PI / 2).translate(x, 0.05, s * (Z - 0.14)));
}
box(status, 0.5, 0.012, 0.05, 0, 0.171, 0);
const many = (list: BufferGeometry[], m: Material) => {
  const o = new InstancedMesh(mergeGeometries(list), m, 2 * ROBOTS);
  o.frustumCulled = false;
  scene.add(o);
  return o;
};
const lamps = many(status, new MeshBasicMaterial()), bars = many(arms, yellow);
const fixed = [many(body, dark), many(trim, yellow), many(wheels, bare), many(eyes, new MeshBasicMaterial({ color: new Color(2.4, 2.1, 1.6) })), lamps];
const at = new Matrix4(), GREEN = new Color(0.25, 1.5, 0.45), AMBER = new Color(2.2, 1.05, 0.2);
/** Puts pair i at x and z. grip: how far it holds a car, 0 to 1. wheels: the metres between that car's axles. busy: it works. */
export function setPair(i: number, x: number, z: number, grip: number, base: number, busy: boolean) {
  const off = CLOSE + (base / 2 - CLOSE) * partOf(grip), out = Z - 0.06 + 0.5 * armsOf(grip), up = 0.35 * RAISE * liftOf(grip);
  for (const s of [0, 1]) {
    const n = 2 * i + s, cx = x + (s ? off : -off);
    at.makeTranslation(cx, STREET, z);
    for (const o of fixed) o.setMatrixAt(n, at);
    bars.setMatrixAt(n, at.makeScale(1, 1, out).setPosition(cx, STREET + up, z));
    lamps.setColorAt(n, busy ? AMBER : GREEN);
  }
}
/** Sends the new places to the graphics card. */
export function sendPairs() {
  for (const o of [...fixed, bars]) o.instanceMatrix.needsUpdate = true;
  lamps.instanceColor!.needsUpdate = true;
}
