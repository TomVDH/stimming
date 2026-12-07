// Boxes of one material share a draw call. A reflection hangs under the floor.
import { BoxGeometry, InstancedMesh, MeshBasicMaterial, Object3D, PlaneGeometry } from 'three';
import type { BufferGeometry, Material } from 'three';
import { scene } from './world.ts';

const cube = new BoxGeometry(1, 1, 1);
export const pane = new PlaneGeometry(1, 1);

interface Batch { geo: BufferGeometry, mat: Material, cast: boolean, list: number[][] }
const batches = new Map<string, Batch>();

export function put(geo: BufferGeometry, mat: Material, w: number, h: number, d: number, x: number, y: number, z: number, cast = false) {
  const key = `${geo.id}:${mat.id}:${cast}`;
  let b = batches.get(key);
  if (!b) batches.set(key, b = { geo, mat, cast, list: [] });
  b.list.push([w, h, d, x, y, z]);
}
export const box = (w: number, h: number, d: number, mat: Material, x: number, y: number, z: number, cast = false) => put(cube, mat, w, h, d, x, y, z, cast);

// The floor shows mirrored copies of the tall dark parts through its polish.
export const shade = new MeshBasicMaterial({ color: 0x191310 });
export const mirrorBox = (w: number, h: number, d: number, x: number, y: number, z: number) => box(w, h, d, shade, x, -y, z);

// Builds one instanced mesh for each batch.
export function flush() {
  const o = new Object3D();
  for (const { geo, mat, cast, list } of batches.values()) {
    const m = new InstancedMesh(geo, mat, list.length);
    list.forEach(([w, h, d, x, y, z], i) => {
      o.position.set(x, y, z);
      o.scale.set(w, h, d);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.castShadow = cast;
    m.receiveShadow = !(mat instanceof MeshBasicMaterial);
    m.computeBoundingSphere();
    scene.add(m);
  }
  batches.clear();
}
