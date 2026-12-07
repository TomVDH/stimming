import { Mesh, PlaneGeometry, type Material } from 'three';

/* ---------- the backdrop: a full-screen night behind everything ---------- */
export function buildBackdrop(mat: Material) {
  const bg = new Mesh(new PlaneGeometry(2, 2), mat);
  bg.frustumCulled = false;
  bg.renderOrder = -10;
  return bg;
}
