// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Quicksilver: a flattened bead of liquid metal that wobbles as it settles.
// The bead is a mirror: full metal, near zero roughness.
import { Color, Group, Mesh, MeshPhysicalNodeMaterial, SphereGeometry } from 'three/webgpu';
import { positionLocal, sin, time, vec3 } from 'three/tsl';
import type { ThingModule } from './types.ts';

export const thing: ThingModule = {
  id: 'quick',
  build() {
    const root = new Group();
    const g = new SphereGeometry(1, 56, 36);
    g.scale(0.06, 0.038, 0.06);
    const mat = new MeshPhysicalNodeMaterial({ color: new Color(0.9, 0.92, 0.96), metalness: 1, roughness: 0.02 });
    // The wobble: wide grows while tall shrinks, a wave along x.
    const w = sin(time.mul(7).add(positionLocal.x.mul(40))).mul(0.05);
    mat.positionNode = positionLocal.mul(vec3(1).add(vec3(1, -1, 1).mul(w)));
    root.add(new Mesh(g, mat));
    return {
      root,
      // Quicksilver does not cook.
      cook() {},
      dispose() { g.dispose(); mat.dispose(); },
    };
  },
};
