// Instanced trees from the layout: one mesh per kind, scaled, turned and tinted per tree.
import * as THREE from 'three/webgpu';
import { sharedInstances } from './instancing.ts';
import { stripWatch } from './strip.ts';
import { treeGeometry, TREE_KINDS } from '../geom/vegetation.ts';
import { heightAt } from '../sim/terrain.ts';
import { createRng } from '../sim/rng.ts';
import { toyMaterial } from './materials.ts';
import { disposeGeometry } from './internals.ts';
import type { Watched } from './strip.ts';
import type { World } from '../sim/world.ts';

export function createVegetationView(scene: THREE.Object3D, world: World) {
  const r = createRng(`trees/${world.seed}`);
  const group = new THREE.Group();
  const mats: THREE.Material[] = [], watched: Watched[] = [];
  for (const kind of TREE_KINDS) {
    const trees = world.layout.trees.filter((t) => t.kind === kind);
    if (!trees.length) continue;
    const g = treeGeometry(kind, 1);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(g.pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(g.nrm, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(g.col, 3));
    geo.setIndex(new THREE.BufferAttribute(g.idx, 1));
    const mat = toyMaterial({ roughness: 0.85, aoAttr: false });
    mat.vertexColors = true;
    mats.push(mat);
    const mesh = sharedInstances(geo, mat, trees.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
    const base = kind === 'poplar' ? 3 : kind === 'apple' ? 2.5 : 4;
    trees.forEach((t, i) => {
      const k = t.r / base;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r.range(0, Math.PI * 2));
      m.compose(p.set(t.x, heightAt(world.terrain, t.x, t.z) - 0.2, t.z), q, s.set(k, k * r.range(0.9, 1.15), k));
      mesh.setMatrixAt(i, m);
      // Small hue and value jitter keeps a wood from looking cloned.
      mesh.setColorAt(i, c.setHSL(r.range(-0.02, 0.03), r.range(0.0, 0.15), r.range(0.42, 0.55)).multiplyScalar(2));
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = `trees:${kind}`;
    watched.push({ mesh, items: trees });
    group.add(mesh);
  }
  scene.add(group);
  const strip = stripWatch(world, watched);
  return {
    group,
    drawCalls: () => group.children.length,
    sync() { strip(); },
    reset() { strip.reset(); },
    dispose() { scene.remove(group); group.traverse(disposeGeometry); mats.forEach((x) => x.dispose()); },
  };
}
