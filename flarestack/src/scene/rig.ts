// One rig as grey blocks, in metres. The sea surface is y = 0.
// Step 4 of the plan replaces the blocks with the real structure.
import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import type { BufferGeometry } from 'three';

const steel = new MeshStandardMaterial({ color: 0x8a8d90, roughness: 0.85, metalness: 0.1 });

export interface Rig {
  group: Group;
  // The parts the hand can operate, by name.
  parts: Record<string, Mesh>;
}

export function buildRig(): Rig {
  const group = new Group(), parts: Record<string, Mesh> = {};
  const add = (name: string, geo: BufferGeometry, x: number, y: number, z: number) => {
    const m = new Mesh(geo, steel);
    m.position.set(x, y, z);
    m.name = name;
    group.add(m);
    parts[name] = m;
    return m;
  };
  // Four legs stand 20 m under the surface and carry the deck at 28 m.
  for (const [i, sx, sz] of [[0, -1, -1], [1, 1, -1], [2, -1, 1], [3, 1, 1]]) add(`leg${i}`, new CylinderGeometry(4, 4.6, 48, 12), sx * 30, 4, sz * 22);
  add('deck', new BoxGeometry(80, 6, 56), 0, 31, 0);
  add('quarters', new BoxGeometry(18, 16, 26), -28, 42, 0);
  add('helideck', new CylinderGeometry(13, 13, 1, 24), -46, 52, 0);
  // A four-sided taper stands for the lattice derrick.
  add('derrick', new CylinderGeometry(2.5, 8, 62, 4), 8, 65, 0).rotation.y = Math.PI / 4;
  add('crane', new CylinderGeometry(2.2, 2.2, 14, 10), 30, 41, 20);
  const jib = add('jib', new BoxGeometry(34, 1.6, 1.6), 16, 52, 20);
  jib.rotation.z = -0.35;
  // The flare boom leans out over the sea, away from the quarters.
  const boom = add('boom', new BoxGeometry(62, 2, 2), 62, 50, -14);
  boom.rotation.z = 0.6;
  return { group, parts };
}
