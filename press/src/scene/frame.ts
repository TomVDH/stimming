// The press in grey blocks: bed, two columns, crown, cylinder, rod and ram.
import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry } from 'three';
import { room } from '../env.ts';
import { scene } from './world.ts';

const grey = new MeshStandardMaterial({ color: 0x8b8f94, roughness: 0.55, metalness: 0.3, envMap: room, envMapIntensity: 0.5 });
const dark = new MeshStandardMaterial({ color: 0x4a4e54, roughness: 0.7, metalness: 0.2, envMap: room, envMapIntensity: 0.4 });
const rodMat = new MeshStandardMaterial({ color: 0xd4d8dc, roughness: 0.15, metalness: 1, envMap: room });

const box = (w: number, h: number, d: number, x: number, y: number, z: number, m = grey) => {
  const o = new Mesh(new BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  scene.add(o);
  return o;
};

// The floor under the press.
const floor = new Mesh(new PlaneGeometry(30, 30), dark);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.9;
scene.add(floor);

// The bed: a base block and a thin plate on top.
box(3.4, 0.7, 1.8, 0, -0.55, 0, dark);
box(2.6, 0.2, 1.4, 0, -0.1, 0);
// The columns, the crown and the cylinder.
for (const x of [-1.45, 1.45]) {
  const c = new Mesh(new CylinderGeometry(0.13, 0.13, 4.6, 24), grey);
  c.position.set(x, 1.4, 0);
  scene.add(c);
}
box(3.4, 0.6, 1.5, 0, 3.4, 0, dark);
const cyl = new Mesh(new CylinderGeometry(0.5, 0.5, 1.5, 40), grey);
cyl.position.set(0, 4.45, 0);
scene.add(cyl);

// The ram: a platen on a rod; ram.position.y is the face height.
export const ram = new Group();
const platen = new Mesh(new BoxGeometry(2.3, 0.3, 1.2), grey);
platen.position.y = 0.15;
const rod = new Mesh(new CylinderGeometry(0.17, 0.17, 3.2, 32), rodMat);
rod.position.y = 0.3 + 1.6;
ram.add(platen, rod);
scene.add(ram);
