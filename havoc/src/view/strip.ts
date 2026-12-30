// Damaged ground: a crater or blast core leaves nothing standing, and what is left follows the surface.
// Views pass their instanced meshes with the item each instance stands for.
import type * as THREE from 'three/webgpu';
import { texture, float, positionWorld } from 'three/tsl';
import { read, GC } from '../sim/ground.ts';
import { HALF } from '../sim/grid.ts';
import { heightAt, normalAt } from '../sim/terrain.ts';
import type { Point } from '../sim/grid.ts';
import type { World } from '../sim/world.ts';
import type { GroundView } from './groundtex.ts';

// An instanced mesh and the item each instance stands for.
export interface Watched {
  mesh: THREE.InstancedMesh;
  items: Point[];
}

// The height gained since the first look at each point; a crater lowers it, a rim lifts it.
function groundShift(world: World, points: Point[]) {
  const first = Float32Array.from(points, (p) => heightAt(world.terrain, p.x, p.z));
  return (i: number) => heightAt(world.terrain, points[i].x, points[i].z) - first[i];
}

// Returns a sync that hides instances on stripped ground and stands the rest on the new surface.
export function stripWatch(world: World, entries: Watched[]) {
  let marks = -1, heights = world.terrain.version;
  // The matrices at load, so a Reset can stand everything up again.
  const placed = entries.map(({ mesh, items }) => ({ mesh, items, original: mesh.instanceMatrix.array.slice(), shift: groundShift(world, items) }));
  const sync = () => {
    const g = world.ground, t = world.terrain;
    if (g.version === marks && t.version === heights) return;
    marks = g.version;
    heights = t.version;
    for (const { mesh, items, original, shift } of placed) {
      const now = mesh.instanceMatrix.array;
      let changed = false;
      for (let i = 0; i < items.length; i++) {
        const gone = read(g, GC.STRIPPED, items[i].x, items[i].z) >= 128, at = i * 16;
        // Elements 0 to 11 hold the turn and size, so zeroes there hide the instance.
        const y = original[at + 13] + shift(i);
        if ((now[at] === 0 && now[at + 5] === 0) === gone && Math.abs(now[at + 13] - y) < 1e-4) continue;
        for (let k = 0; k < 12; k++) now[at + k] = gone ? 0 : original[at + k];
        now[at + 13] = y;
        changed = true;
      }
      if (changed) mesh.instanceMatrix.needsUpdate = true;
    }
  };
  sync.reset = () => { marks = -1; };
  return sync;
}

// Keeps a draped mesh on the ground when a crater or its rim moves it.
// fixed marks vertices that stay, such as a bridge deck.
export function drapeWatch(world: World, geo: THREE.BufferGeometry, fixed: (i: number) => boolean = () => false) {
  const pos = geo.getAttribute('position'), nrm = geo.getAttribute('normal');
  const points = Array.from({ length: pos.count }, (_, i) => ({ x: pos.getX(i), z: pos.getZ(i) }));
  const y0 = Float32Array.from(points, (_, i) => pos.getY(i)), shift = groundShift(world, points);
  // A mesh wound downward keeps its normals down; its two-sided material turns them.
  const side = Int8Array.from(points, (_, i) => (nrm.getY(i) < 0 ? -1 : 1));
  const n = [0, 1, 0];
  let seen = world.terrain.version;
  return () => {
    const t = world.terrain;
    if (t.version === seen) return;
    seen = t.version;
    points.forEach((p, i) => {
      if (fixed(i)) return;
      pos.setY(i, y0[i] + shift(i));
      normalAt(t, p.x, p.z, n);
      nrm.setXYZ(i, side[i] * n[0], side[i] * n[1], side[i] * n[2]);
    });
    pos.needsUpdate = true;
    nrm.needsUpdate = true;
  };
}

// Cuts a draped surface away where the ground is stripped.
// Stripped is channel 3 of atlas layer a.
export function stripMask(mat: THREE.NodeMaterial, ground: GroundView | null) {
  if (!ground) return;
  const uv = positionWorld.xz.add(HALF).div(2 * HALF);
  mat.opacityNode = float(1).sub(texture(ground.a).sample(uv).w);
  mat.alphaTest = 0.5;
}
