// The fixed case round the board, with brass screws and two knobs.
import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import { block, brass, dark, walnut } from './parts.ts';
import { scene, TABLE_Y } from './world.ts';

// The knobs take a lighter wood, so their flutes read.
const grip = new MeshStandardMaterial({ color: 0x8a5530, roughness: 0.42 });
const pit = new MeshStandardMaterial({ color: 0x0b0704, roughness: 1 });

// The inner half size, the wall thickness and the top height.
export const IN_X = 1.58, IN_Z = 1.28;
export const SIDE = 0.16;
const TOP = 0.06;
const H = TOP - TABLE_Y;

const mid = TABLE_Y + H / 2;
for (const s of [-1, 1]) {
  scene.add(block(SIDE, H, (IN_Z + SIDE) * 2, s * (IN_X + SIDE / 2), mid, 0, walnut, 0.03));
  scene.add(block(IN_X * 2, H, SIDE, 0, mid, s * (IN_Z + SIDE / 2), walnut, 0.03));
}
// A dark floor, so the holes read deep.
scene.add(block(IN_X * 2, 0.01, IN_Z * 2, 0, TABLE_Y + 0.006, 0, pit, 0.002));

// A screw at each corner of the case.
for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
  const x = sx * (IN_X + SIDE / 2), z = sz * (IN_Z + SIDE / 2);
  const head = new Mesh(new CylinderGeometry(0.036, 0.04, 0.012, 24), brass);
  head.position.set(x, TOP + 0.004, z);
  const slot = new Mesh(new BoxGeometry(0.056, 0.004, 0.01), dark);
  slot.position.set(x, TOP + 0.011, z);
  slot.rotation.y = sx * 0.6 + sz * 1.3;
  scene.add(head, slot);
}

// A knob: a fluted wood grip with a brass cap and a pointer.
function knob(x: number, z: number, yaw: number) {
  const mount = new Group();
  mount.position.set(x, -0.2, z);
  mount.rotation.y = yaw;
  const turn = new Group();
  const body = new Mesh(new CylinderGeometry(0.18, 0.18, 0.16, 28, 1).rotateX(Math.PI / 2).toNonIndexed(), grip);
  body.geometry.computeVertexNormals();
  body.position.z = 0.1;
  const cap = new Mesh(new CylinderGeometry(0.085, 0.095, 0.03, 32).rotateX(Math.PI / 2), brass);
  cap.position.z = 0.19;
  const mark = new Mesh(new BoxGeometry(0.024, 0.07, 0.012), brass);
  mark.position.set(0, 0.135, 0.183);
  body.castShadow = true;
  turn.add(body, cap, mark);
  mount.add(turn);
  scene.add(mount);
  return turn;
}
const side = knob(IN_X + SIDE, 0, Math.PI / 2);
const front = knob(0, IN_Z + SIDE, 0);

// Each knob turns far more than the board, as through a cord.
export function turnKnobs(tiltX: number, tiltZ: number) {
  front.rotation.z = -tiltX * 9;
  side.rotation.z = -tiltZ * 9;
}
