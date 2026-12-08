// Joins still parts into one mesh per material, for few draws.
import { BufferGeometry, Mesh, type Material, type Object3D } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function bake(parts: Object3D, into: Object3D, shadows = true) {
  parts.updateMatrixWorld(true);
  const by = new Map<Material, BufferGeometry[]>();
  parts.traverse(o => {
    if (!(o instanceof Mesh)) return;
    const g: BufferGeometry = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    const m = o.material as Material;
    const list = by.get(m);
    if (list) list.push(g); else by.set(m, [g]);
  });
  for (const [m, list] of by) {
    const mesh = new Mesh(mergeGeometries(list), m);
    mesh.castShadow = shadows;
    mesh.receiveShadow = true;
    into.add(mesh);
    for (const g of list) g.dispose();
  }
}
