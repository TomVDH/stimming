// A puff of grass bits where the boomerang hits the ground.
import { Color, DoubleSide, InstancedMesh, MeshStandardMaterial, Object3D, PlaneGeometry, Vector3 } from 'three';
import { scene } from './world.ts';

const BITS = 60;
// Seconds a bit lives.
const LIFE = 1.1;
const mesh = new InstancedMesh(new PlaneGeometry(0.025, 0.11), new MeshStandardMaterial({ roughness: 1, side: DoubleSide }), BITS);
mesh.visible = false;
mesh.frustumCulled = false;
mesh.userData.noCast = true;
scene.add(mesh);

const at = Array.from({ length: BITS }, () => new Vector3());
const go = Array.from({ length: BITS }, () => new Vector3());
const dummy = new Object3D();
const tint = new Color();
for (let i = 0; i < BITS; i++) mesh.setColorAt(i, tint.setHSL(0.13 + Math.random() * 0.1, 0.55, 0.28 + Math.random() * 0.25));
let age = LIFE;

export function burst(x: number, z: number, vx: number, vz: number, calm: boolean) {
  mesh.count = calm ? BITS / 4 : BITS;
  for (let i = 0; i < BITS; i++) {
    at[i].set(x, 0.05, z);
    // The bits carry on a little the way the wood flew.
    go[i].set(vx * 0.2 + (Math.random() - 0.5) * 3, 1 + Math.random() * 2.8, vz * 0.2 + (Math.random() - 0.5) * 3);
  }
  age = 0;
  mesh.visible = true;
}

export const puffing = () => mesh.visible;

export function stepPuff(dt: number) {
  if (!mesh.visible) return;
  age += dt;
  if (age >= LIFE) { mesh.visible = false; return; }
  const size = 1 - (age / LIFE) ** 3;
  for (let i = 0; i < BITS; i++) {
    go[i].y -= 7 * dt;
    // Air drag lets the light bits float down.
    go[i].multiplyScalar(1 - 1.6 * dt);
    at[i].addScaledVector(go[i], dt);
    at[i].y = Math.max(0.02, at[i].y);
    dummy.position.copy(at[i]);
    dummy.rotation.set(i + age * 7, i * 2 + age * 5, i * 3);
    dummy.scale.setScalar(size * 1.4);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
}
