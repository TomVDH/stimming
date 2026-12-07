// The desk, the book and the metal hand sharpener.
import { BoxGeometry, CircleGeometry, CylinderGeometry, Mesh, MeshStandardMaterial, PlaneGeometry, TorusGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { AXIS_Y, rig, scene, SLOT } from './world.ts';

const mat = (color: number, roughness: number, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness });

const desk = new Mesh(new PlaneGeometry(300, 300), mat(0x6b452a, 0.55));
desk.rotation.x = -Math.PI / 2;
desk.receiveShadow = true;
scene.add(desk);

function box(w: number, h: number, d: number, round: number, m: MeshStandardMaterial, x: number, y: number, z: number) {
  const mesh = new Mesh(new RoundedBoxGeometry(w, h, d, 3, round), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  rig.add(mesh);
  return mesh;
}

// A closed book lifts the sharpener, so the curl can hang.
const cover = mat(0x2f4a3f, 0.7);
box(4.9, 0.24, 3.5, 0.08, cover, 0.75, 0.12, -0.8);
box(4.7, 1.14, 3.3, 0.05, mat(0xd9ccb0, 0.9), 0.78, 0.8, -0.82);
box(4.9, 0.24, 3.5, 0.08, cover, 0.75, 1.48, -0.8);

const steel = mat(0xc9ccd1, 0.32, 1);
const edge = mat(0x8d9299, 0.22, 1);
const dark = mat(0x17140f, 0.8);
box(2.6, 1.4, 1.6, 0.2, steel, 0, AXIS_Y, 0);

// The way in: a dark bore in a bright ring.
const bore = new Mesh(new CircleGeometry(0.46, 32), dark);
bore.position.set(1.302, AXIS_Y, 0);
bore.rotation.y = Math.PI / 2;
const lip = new Mesh(new TorusGeometry(0.47, 0.05, 10, 40), edge);
lip.position.copy(bore.position);
lip.rotation.y = Math.PI / 2;
rig.add(bore, lip);

// The slot, the blade over it, and its screw.
const top = AXIS_Y + 0.7;
box(1.9, 0.02, 0.14, 0.005, dark, SLOT.x + 0.1, top + 0.005, SLOT.z + 0.02);
box(1.9, 0.08, 0.7, 0.03, edge, SLOT.x + 0.1, top + 0.045, SLOT.z - 0.37);
const screw = new Mesh(new CylinderGeometry(0.2, 0.2, 0.09, 24), steel);
screw.position.set(SLOT.x + 0.1, top + 0.11, SLOT.z - 0.4);
const cross = new Mesh(new BoxGeometry(0.3, 0.02, 0.06), dark);
cross.position.set(screw.position.x, top + 0.16, screw.position.z);
cross.rotation.y = 0.6;
screw.castShadow = true;
rig.add(screw, cross);

// Grip grooves on the front face.
for (let i = 0; i < 6; i++) box(0.09, 0.8, 0.03, 0.012, edge, -0.65 + i * 0.26, AXIS_Y, 0.8);
