import { Mesh, PlaneGeometry, type Material } from 'three';

/* ---------- the ground: a pool of dark earth round the tree ---------- */
export function buildGround(mat: Material) {
  const ground = new Mesh(new PlaneGeometry(16, 16).rotateX(-Math.PI / 2), mat);
  ground.frustumCulled = false;
  return ground;
}
