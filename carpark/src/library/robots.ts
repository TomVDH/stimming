// The robots: flat trays on wheels that fit under a pallet, with a plate on top that lifts it.
import { type BufferGeometry, Color, CylinderGeometry, InstancedMesh, Matrix4, MeshBasicMaterial } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bare, box, coat, dress, steel } from '../scene/steel.ts';
import { scene } from '../scene/world.ts';
import { LEG, RAISE, ROBOTS } from './dims.ts';

/** The dull yellow of the machine parts. */
export const yellow = dress(new MeshStandardNodeMaterial({ color: new Color(0x9a7420) }), coat);
export const dark = dress(new MeshStandardNodeMaterial({ color: new Color(0x33393c), metalness: 0.3 }), steel);
// Half the length and half the width. The stands of a bay leave this much room.
const X = 2.25, Z = 0.9;
const body: BufferGeometry[] = [], trim: BufferGeometry[] = [], wheels: BufferGeometry[] = [], plate: BufferGeometry[] = [], eyes: BufferGeometry[] = [];
box(body, 2 * X, 0.17, 2 * Z, 0, 0.145, 0);
for (const s of [-1, 1]) {
  // A yellow bumper goes round both ends.
  box(trim, 0.09, 0.12, 2 * Z + 0.06, s * (X + 0.03), 0.13, 0);
  box(trim, 2 * X, 0.05, 0.05, 0, 0.19, s * (Z + 0.01));
  for (const z of [-0.55, 0.55]) box(eyes, 0.02, 0.035, 0.22, s * (X + 0.085), 0.14, z);
  box(plate, 0.34, 0.05, 2 * Z - 0.2, s * 1.5, LEG - RAISE - 0.035, 0);
  for (const x of [-1.7, -0.6, 0.6, 1.7]) wheels.push(new CylinderGeometry(0.075, 0.075, 0.12, 14).rotateX(Math.PI / 2).translate(x, 0.075, s * (Z - 0.16)));
}
const many = (list: BufferGeometry[], m: MeshStandardNodeMaterial | MeshBasicMaterial) => {
  const o = new InstancedMesh(mergeGeometries(list), m, ROBOTS);
  o.frustumCulled = false;
  scene.add(o);
  return o;
};
const fixed = [many(body, dark), many(trim, yellow), many(wheels, bare), many(eyes, new MeshBasicMaterial({ color: new Color(2.4, 2.1, 1.6) }))], tops = many(plate, yellow);
const at = new Matrix4();
/** Puts robot i at x and z on the floor of a pallet height y. up: how far its plate is up, 0 to 1. */
export function setRobot(i: number, x: number, y: number, z: number, up: number) {
  at.makeTranslation(x, y - LEG, z);
  for (const o of fixed) o.setMatrixAt(i, at);
  tops.setMatrixAt(i, at.makeTranslation(x, y - LEG + (1 + up) * RAISE, z));
}
/** Sends the new places to the graphics card. */
export const sendRobots = () => { for (const o of [...fixed, tops]) o.instanceMatrix.needsUpdate = true; };
