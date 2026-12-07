// The room behind, blocked in: wall, window, shelf, lamp and sideboard.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight } from 'three';
import type { BufferGeometry, Material } from 'three';
import { scene } from './world.ts';

const matte = (color: number) => new MeshStandardMaterial({ color, roughness: 0.9, envMapIntensity: 0.2 });
function put(geo: BufferGeometry, mat: Material, x: number, y: number, z: number) {
  const m = new Mesh(geo, mat);
  m.position.set(x, y, z);
  scene.add(m);
  return m;
}
const box = (w: number, h: number, d: number, mat: Material, x: number, y: number, z: number) => put(new BoxGeometry(w, h, d), mat, x, y, z);

const wood = matte(0x5a3824);
put(new PlaneGeometry(12, 8), matte(0x8a5f45), 0, 0, -2);

// An evening window on the left.
put(new PlaneGeometry(0.8, 0.95), new MeshBasicMaterial({ color: 0xb8703f }), -1.15, 0.2, -1.97);
for (const x of [-1.55, -1.15, -0.75]) box(0.04, 1.0, 0.05, wood, x, 0.2, -1.95);
for (const y of [-0.29, 0.2, 0.69]) box(0.84, 0.04, 0.05, wood, -1.15, y, -1.95);

// A shelf with books on the right.
box(1.0, 0.04, 0.22, wood, 1.05, 0.28, -1.86);
const spines = [0x7c3a2e, 0x3f5a52, 0xb08a4e, 0x4a4560, 0x8a5a38, 0x2f4a60];
spines.forEach((c, i) => {
  const h = 0.24 + (i % 3) * 0.04;
  box(0.07, h, 0.16, matte(c), 0.68 + i * 0.09, 0.3 + h / 2, -1.86);
});

// A sideboard along the floor.
box(2.4, 0.5, 0.45, wood, 0.5, -0.92, -1.7);

// The one warm lamp stands on the sideboard.
put(new CylinderGeometry(0.015, 0.015, 0.4, 12), matte(0x2a2018), 1.15, -0.47, -1.65);
const shade = new MeshBasicMaterial({ color: 0xffc988 });
put(new ConeGeometry(0.2, 0.24, 24, 1, true), shade, 1.15, -0.18, -1.65);
const bulb = new PointLight(0xffb870, 2.4, 4, 2);
bulb.position.set(1.15, -0.2, -1.5);
scene.add(bulb);
