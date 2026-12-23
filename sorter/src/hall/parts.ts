// Many copies of one shape, split into blocks the camera can skip.
import {
  BoxGeometry, Color, Euler, InstancedMesh, Matrix4, Quaternion, Vector3,
  type BufferGeometry, type Material, type Object3D,
} from 'three';

export const BOX = new BoxGeometry(1, 1, 1);

export interface Copy { x: number, y: number, z: number, sx?: number, sy?: number, sz?: number, rx?: number, ry?: number, rz?: number, color?: number }

const m = new Matrix4(), q = new Quaternion(), p = new Vector3(), s = new Vector3(), c = new Color(), e = new Euler();

export function setCopy(mesh: InstancedMesh, i: number, k: Copy) {
  q.setFromEuler(e.set(k.rx ?? 0, k.ry ?? 0, k.rz ?? 0));
  m.compose(p.set(k.x, k.y, k.z), q, s.set(k.sx ?? 1, k.sy ?? 1, k.sz ?? 1));
  mesh.setMatrixAt(i, m);
}
// The depth of one block along the hall, in metres.
const BLOCK = 90;

export interface Shadow { cast?: boolean, receive?: boolean }

export function copies(into: Object3D, geo: BufferGeometry, mat: Material, list: Copy[], shadow: Shadow = {}, block = BLOCK) {
  const blocks = new Map<string, Copy[]>();
  for (const k of list) {
    const key = `${Math.floor(k.z / block)},${Math.sign(Math.round(k.x))}`;
    const at = blocks.get(key);
    if (at) at.push(k); else blocks.set(key, [k]);
  }
  for (const part of blocks.values()) {
    const mesh = new InstancedMesh(geo, mat, part.length);
    part.forEach((k, i) => {
      setCopy(mesh, i, k);
      if (k.color !== undefined) mesh.setColorAt(i, c.setHex(k.color));
    });
    mesh.castShadow = shadow.cast ?? false;
    mesh.receiveShadow = shadow.receive ?? true;
    mesh.computeBoundingSphere();
    into.add(mesh);
  }
}
