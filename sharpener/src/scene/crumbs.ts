// Wood crumbs that spray from the blade when the curl snaps.
import { Color, ConeGeometry, DoubleSide, InstancedMesh, MeshStandardMaterial, Object3D, Vector3 } from 'three';
import { lacquer } from './pencil.ts';
import { rig, scene, SLOT, toWorld } from './world.ts';

const MAX = 140;
const mesh = new InstancedMesh(new ConeGeometry(0.11, 0.035, 3), new MeshStandardMaterial({ roughness: 0.8, side: DoubleSide }), MAX);
mesh.frustumCulled = false;
mesh.castShadow = true;
scene.add(mesh);

interface Crumb { at: Vector3; v: Vector3; turn: number; spin: number; size: number; flying: boolean; }
const crumbs: Crumb[] = [];
const slot = toWorld(SLOT);
const wood = new Color(0xe4b985);
const dummy = new Object3D();
const local = new Vector3();
let next = 0;

// The height a crumb lands on: the book under the sharpener, else the desk.
function floor(at: Vector3) {
  local.copy(at).applyAxisAngle(Object3D.DEFAULT_UP, -rig.rotation.y);
  return local.x > -1.75 && local.x < 3.2 && local.z > -2.5 && local.z < 0.95 ? 1.62 : 0.03;
}
function place(i: number) {
  const c = crumbs[i];
  dummy.position.copy(c.at);
  dummy.rotation.set(c.flying ? c.turn : 0, c.turn, 0);
  dummy.scale.setScalar(c.size);
  dummy.updateMatrix();
  mesh.setMatrixAt(i, dummy.matrix);
  mesh.instanceMatrix.needsUpdate = true;
}
function hide() {
  dummy.scale.setScalar(0);
  dummy.updateMatrix();
  for (let i = 0; i < MAX; i++) mesh.setMatrixAt(i, dummy.matrix);
  mesh.instanceMatrix.needsUpdate = true;
}
hide();
// Every slot needs a colour before the first draw, so the shader holds one.
for (let i = 0; i < MAX; i++) mesh.setColorAt(i, wood);

export function burst(count: number) {
  for (let n = 0; n < count; n++) {
    const i = next++ % MAX;
    const r = Math.random;
    crumbs[i] = {
      at: slot.clone().add(new Vector3(r() - 0.5, 0.1, r() * 0.3)),
      v: new Vector3(-5 + r() * 7, 3 + r() * 6, -1 + r() * 6),
      turn: r() * 6, spin: 8 + r() * 14, size: 0.6 + r() * 0.9, flying: true,
    };
    mesh.setColorAt(i, n % 4 === 0 ? lacquer.color : wood);
    place(i);
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}

// Moves the crumbs in the air; true while any still flies.
export function stepCrumbs(dt: number): boolean {
  let moving = false;
  crumbs.forEach((c, i) => {
    if (!c.flying) return;
    moving = true;
    c.v.y -= 30 * dt;
    c.at.addScaledVector(c.v, dt);
    c.turn += c.spin * dt;
    const y = floor(c.at);
    if (c.v.y < 0 && c.at.y <= y) { c.at.y = y; c.flying = false; }
    place(i);
  });
  return moving;
}
export function clearCrumbs() {
  crumbs.length = 0;
  next = 0;
  hide();
}
