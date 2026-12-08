// Roof clutter: instanced stair huts, water tanks and air-con units.
import { BoxGeometry, Color, CylinderGeometry, Group, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import type { BufferGeometry } from 'three';
import { rand } from './heights.ts';
import { HUT, TANK } from './roofplace.ts';
import type { RoofItem } from './roofplace.ts';

// Paints per kind, sRGB: dark weathered huts, pale steel tanks, white units.
// They differ from the roof greys, so they read from above.
const PAINT = [[0x77736c, 0x6a6c70, 0x847e74], [0xb4c6cc, 0xe0ddd2, 0x8fa8b4], [0xf0f0ea, 0xe6e8e4, 0xf4f2ea]];

export function roofClutter(items: RoofItem[]) {
  const group = new Group();
  // Each shape stands on its base at y 0, one metre each way.
  const box = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const tank = new CylinderGeometry(0.5, 0.5, 1, 14).translate(0, 0.5, 0);
  const mat = new MeshStandardMaterial({ roughness: 0.8, metalness: 0.05 });
  const m = new Matrix4(), q = new Quaternion(), p = new Vector3(), s = new Vector3(), up = new Vector3(0, 1, 0), col = new Color();
  const make = (geo: BufferGeometry, list: RoofItem[]) => {
    const mesh = new InstancedMesh(geo, mat, Math.max(1, list.length));
    mesh.count = list.length;
    mesh.castShadow = mesh.receiveShadow = true;
    list.forEach((it, i) => {
      q.setFromAxisAngle(up, it.rot);
      m.compose(p.set(it.x, it.y, it.z), q, s.set(it.w, it.h, it.d));
      mesh.setMatrixAt(i, m);
      const paints = PAINT[it.kind];
      mesh.setColorAt(i, col.setHex(paints[Math.floor(rand(it.x * 3.1 + it.z) * paints.length)]));
    });
    group.add(mesh);
    return mesh;
  };
  const meshes = [make(box, items.filter(i => i.kind !== TANK)), make(tank, items.filter(i => i.kind === TANK))];
  return {
    group,
    count: items.length,
    huts: items.filter(i => i.kind === HUT).length,
    dispose: () => { box.dispose(); tank.dispose(); mat.dispose(); for (const x of meshes) x.dispose(); },
  };
}
