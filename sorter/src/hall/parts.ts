// Many copies of one shape in one draw call.
import {
  BoxGeometry, Color, InstancedMesh, Matrix4, Quaternion, Vector3,
  type BufferGeometry, type Material, type Object3D,
} from 'three';

export const BOX = new BoxGeometry(1, 1, 1);

export interface Copy { x: number, y: number, z: number, sx?: number, sy?: number, sz?: number, ry?: number, color?: number }

const m = new Matrix4(), q = new Quaternion(), p = new Vector3(), s = new Vector3(), c = new Color();
const UP = new Vector3(0, 1, 0);

export function setCopy(mesh: InstancedMesh, i: number, k: Copy) {
  q.setFromAxisAngle(UP, k.ry ?? 0);
  m.compose(p.set(k.x, k.y, k.z), q, s.set(k.sx ?? 1, k.sy ?? 1, k.sz ?? 1));
  mesh.setMatrixAt(i, m);
}
export function copies(into: Object3D, geo: BufferGeometry, mat: Material, list: Copy[]) {
  const mesh = new InstancedMesh(geo, mat, list.length);
  list.forEach((k, i) => {
    setCopy(mesh, i, k);
    if (k.color !== undefined) mesh.setColorAt(i, c.setHex(k.color));
  });
  into.add(mesh);
  return mesh;
}
