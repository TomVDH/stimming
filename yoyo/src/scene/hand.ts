// The hand, blocked in, and the string from its finger to the axle.
import { CapsuleGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, TorusGeometry, Vector3 } from 'three';
import { scene } from './world.ts';

const skin = new MeshStandardMaterial({ color: 0xc4896a, roughness: 0.65, envMapIntensity: 0.4 });
const cotton = new MeshStandardMaterial({ color: 0xf1e7d2, roughness: 0.85 });

// The group origin is the string loop on the middle finger.
export const hand = new Group();
scene.add(hand);

function part(geo: CapsuleGeometry | CylinderGeometry | TorusGeometry, mat: MeshStandardMaterial, x: number, y: number, z: number, tilt = 0) {
  const m = new Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.z = tilt;
  hand.add(m);
  return m;
}
// The middle finger points down into the loop; two more curl beside it.
part(new CapsuleGeometry(0.019, 0.085, 6, 16), skin, 0.004, 0.052, -0.012, -0.08);
part(new CapsuleGeometry(0.019, 0.05, 6, 16), skin, 0.043, 0.088, -0.02, -0.2);
part(new CapsuleGeometry(0.018, 0.042, 6, 16), skin, -0.033, 0.092, -0.022, 0.1);
part(new CapsuleGeometry(0.02, 0.055, 6, 16), skin, -0.064, 0.13, -0.002, -0.65);
part(new CapsuleGeometry(0.055, 0.04, 8, 20), skin, 0.012, 0.15, -0.032, -0.2).scale.set(1, 1, 0.6);
// The forearm leaves the top of the frame.
part(new CylinderGeometry(0.06, 0.043, 0.9, 24), skin, 0.13, 0.63, -0.04, -0.24).scale.set(1, 1, 0.75);
part(new TorusGeometry(0.021, 0.0035, 8, 24), cotton, 0.002, 0.03, -0.012).rotation.x = Math.PI / 2;

const string = new Mesh(new CylinderGeometry(0.0022, 0.0022, 1, 6), cotton);
scene.add(string);
const up = new Vector3(0, 1, 0);
const run = new Vector3();
// Lays the string from one point to the other.
export function stretch(from: Vector3, to: Vector3) {
  run.subVectors(from, to);
  const len = run.length();
  string.position.addVectors(from, to).multiplyScalar(0.5);
  string.scale.y = Math.max(0.001, len);
  string.quaternion.setFromUnitVectors(up, run.normalize());
}
