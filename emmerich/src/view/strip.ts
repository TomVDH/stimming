// Stripped ground: a crater or blast core leaves nothing standing.
// Views pass their instanced meshes with the item each instance stands for.
import * as THREE from 'three/webgpu';
import { texture, float, positionWorld } from 'three/tsl';
import { read, GC } from '../sim/ground.ts';
import { HALF } from '../sim/grid.ts';
import type { Point } from '../sim/grid.ts';
import type { World } from '../sim/world.ts';
import type { GroundView } from './groundtex.ts';

// An instanced mesh and the item each instance stands for.
export interface Watched {
  mesh: THREE.InstancedMesh;
  items: Point[];
}

const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

// Returns a sync that hides instances once their ground is stripped.
export function stripWatch(world: World, entries: Watched[]) {
  let seen = -1;
  const hidden = entries.map(() => new Set());
  // The matrices at load, so a Reset can stand everything up again.
  const original = entries.map(({ mesh }) => mesh.instanceMatrix.array.slice());
  const sync = () => {
    const g = world.ground;
    if (g.version === seen) return;
    seen = g.version;
    entries.forEach(({ mesh, items }, k) => {
      let changed = false;
      for (let i = 0; i < items.length; i++) {
        if (hidden[k].has(i) || read(g, GC.STRIPPED, items[i].x, items[i].z) < 128) continue;
        hidden[k].add(i);
        mesh.setMatrixAt(i, ZERO);
        changed = true;
      }
      if (changed) mesh.instanceMatrix.needsUpdate = true;
    });
  };
  sync.reset = () => {
    entries.forEach(({ mesh }, k) => {
      if (!hidden[k].size) return;
      mesh.instanceMatrix.array.set(original[k]);
      mesh.instanceMatrix.needsUpdate = true;
      hidden[k].clear();
    });
    seen = -1;
  };
  return sync;
}

// Cuts a draped surface away where the ground is stripped.
// Stripped is channel 3 of atlas layer a.
export function stripMask(mat: THREE.NodeMaterial, ground: GroundView | null) {
  if (!ground) return;
  const uv = positionWorld.xz.add(HALF).div(2 * HALF);
  mat.opacityNode = float(1).sub(texture(ground.a).sample(uv).w);
  mat.alphaTest = 0.5;
}
