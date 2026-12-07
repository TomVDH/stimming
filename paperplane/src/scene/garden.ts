// Benches and small trees on the floor, for a sense of scale.
import {
  CylinderGeometry, DoubleSide, InstancedMesh, Mesh, MeshStandardMaterial, Object3D, PlaneGeometry, Color,
} from 'three';
import { brass, iron, oak, stone } from './materials.ts';
import { box } from './parts.ts';
import { seeded } from './textures.ts';
import { scene } from './world.ts';

const SPOTS = [[9, -3.6], [21, -3], [33, -3.8]];
const LEAVES = 420;
const rand = seeded(19);

const bark = new MeshStandardMaterial({ color: 0x4a3626, roughness: 0.9 });
const trunk = new CylinderGeometry(0.04, 0.07, 1.5, 8);
const leaves = new InstancedMesh(
  new PlaneGeometry(0.17, 0.09),
  new MeshStandardMaterial({ roughness: 0.7, side: DoubleSide }),
  LEAVES * SPOTS.length,
);
const o = new Object3D();
const green = new Color();

SPOTS.forEach(([x, z], n) => {
  // Three oak slats on two iron feet.
  for (const dz of [-0.2, 0, 0.2]) box(2.3, 0.06, 0.17, oak, x, 0.49, z + dz, true);
  for (const dx of [-0.9, 0.9]) box(0.09, 0.46, 0.56, iron, x + dx, 0.23, z, true);
  const px = x + 2.1;
  box(0.9, 0.72, 0.9, stone, px, 0.36, z, true);
  box(0.94, 0.05, 0.94, brass, px, 0.72, z);
  const stem = new Mesh(trunk, bark);
  stem.position.set(px, 1.45, z);
  stem.castShadow = true;
  scene.add(stem);
  for (let i = 0; i < LEAVES; i++) {
    // A point in a ball, denser toward the skin.
    const u = rand() * 2 - 1, a = rand() * 6.283, r = 0.72 * Math.cbrt(rand());
    const flat = Math.sqrt(1 - u * u);
    o.position.set(px + r * flat * Math.cos(a), 2.45 + r * u * 0.85, z + r * flat * Math.sin(a));
    o.rotation.set(rand() * 3, rand() * 6, rand() * 3);
    o.updateMatrix();
    const k = n * LEAVES + i;
    leaves.setMatrixAt(k, o.matrix);
    leaves.setColorAt(k, green.setHSL(0.24 + rand() * 0.07, 0.35, 0.16 + rand() * 0.14));
  }
});
leaves.castShadow = true;
leaves.computeBoundingSphere();
scene.add(leaves);
