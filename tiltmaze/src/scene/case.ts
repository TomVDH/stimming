// The fixed case round the board, and its two turning knobs.
import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import { scene, TABLE_Y } from './world.ts';

const walnut = new MeshStandardMaterial({ color: 0x53301b, roughness: 0.48 });
const dark = new MeshStandardMaterial({ color: 0x070503, roughness: 1 });
const brass = new MeshStandardMaterial({ color: 0xc99a48, metalness: 0.75, roughness: 0.35 });

// The inner half size, the wall thickness and the top height.
export const IN_X = 1.58, IN_Z = 1.28;
export const SIDE = 0.14;
const TOP = 0.06;
const H = TOP - TABLE_Y;

function block(w: number, h: number, d: number, x: number, y: number, z: number, mat = walnut) {
  const m = new Mesh(new BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  scene.add(m);
}
const mid = TABLE_Y + H / 2;
for (const s of [-1, 1]) {
  block(SIDE, H, (IN_Z + SIDE) * 2, s * (IN_X + SIDE / 2), mid, 0);
  block(IN_X * 2, H, SIDE, 0, mid, s * (IN_Z + SIDE / 2));
}
// A dark floor, so the holes read deep.
block(IN_X * 2, 0.01, IN_Z * 2, 0, TABLE_Y + 0.006, 0, dark);

// A knob turns about its own axis; the notch shows the turn.
function knob(x: number, z: number, yaw: number) {
  const mount = new Group();
  mount.position.set(x, -0.2, z);
  mount.rotation.y = yaw;
  const turn = new Group();
  const body = new Mesh(new CylinderGeometry(0.16, 0.16, 0.14, 32).rotateX(Math.PI / 2), walnut);
  body.position.z = 0.07;
  const notch = new Mesh(new BoxGeometry(0.025, 0.1, 0.012), brass);
  notch.position.set(0, 0.09, 0.145);
  body.castShadow = true;
  turn.add(body, notch);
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
