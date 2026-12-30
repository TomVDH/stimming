// Square crop: clips the world to a square and closes the cut with strata and water walls.
// The walls live outside the clipping group, so the planes never cut them.
import * as THREE from 'three/webgpu';
import { sideStrip, strataMaterial } from './slab.ts';
import { sectionStrip, sectionMaterial } from './water.ts';
import type { World } from '../sim/world.ts';
import { disposeGeometry } from './internals.ts';
import type { Edge } from './slab.ts';
import type { WaterView } from './water.ts';

const STEP = 2;

export function createCropView(scene: THREE.Object3D, world: World, { root, water }: { root: THREE.ClippingGroup; water: WaterView }) {
  const planes = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), new THREE.Plane(new THREE.Vector3(1, 0, 0), 0), new THREE.Plane(new THREE.Vector3(0, 0, -1), 0), new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)];
  const group = new THREE.Group();
  group.name = 'crop';
  scene.add(group);
  const strata = strataMaterial(), wet = sectionMaterial(water.texNode, water.n);
  let rect: { cx: number; cz: number; h: number } | null = null;

  function clear() {
    for (const m of [...group.children]) { group.remove(m); disposeGeometry(m); }
  }

  // Edges run along the cut; a hair outside keeps walls off the clip planes.
  function build(cx: number, cz: number, h: number) {
    clear();
    const e = 0.05;
    const edges: (Edge & { s0: number; s1: number })[] = [
      { at: (s: number) => [s, cz + h + e], normal: [0, 0, 1], flip: false, s0: cx - h, s1: cx + h },
      { at: (s: number) => [s, cz - h - e], normal: [0, 0, -1], flip: true, s0: cx - h, s1: cx + h },
      { at: (s: number) => [cx - h - e, s], normal: [-1, 0, 0], flip: false, s0: cz - h, s1: cz + h },
      { at: (s: number) => [cx + h + e, s], normal: [1, 0, 0], flip: true, s0: cz - h, s1: cz + h },
    ];
    for (const edge of edges) {
      const wall = new THREE.Mesh(sideStrip(world, edge, edge.s0, edge.s1, STEP), strata);
      const sec = new THREE.Mesh(sectionStrip(world, edge, edge.s0, edge.s1, STEP), wet);
      for (const m of [wall, sec]) { m.frustumCulled = false; m.receiveShadow = true; group.add(m); }
    }
  }

  return {
    group,
    // rect is {x, z, size} or null for no crop.
    set(next: { x: number; z: number; size: number } | null) {
      root.clippingPlanes = next ? planes : [];
      group.visible = Boolean(next);
      if (!next) { rect = null; return; }
      // Snap to the grid, so a slow pan does not rebuild every frame.
      const cx = Math.round(next.x / STEP) * STEP, cz = Math.round(next.z / STEP) * STEP, h = next.size / 2;
      if (rect && rect.cx === cx && rect.cz === cz && rect.h === h) return;
      rect = { cx, cz, h };
      planes[0].constant = cx + h;
      planes[1].constant = -(cx - h);
      planes[2].constant = cz + h;
      planes[3].constant = -(cz - h);
      build(cx, cz, h);
    },
    sync() {},
    // Reset restored the ground; the walls rebuild on the next set.
    reset() { rect = null; },
    dispose() { clear(); scene.remove(group); strata.dispose(); wet.dispose(); root.clippingPlanes = []; },
  };
}

export type CropView = ReturnType<typeof createCropView>;
