// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Quicksilver: a flattened bead of liquid metal that wobbles as it settles.
// The bead is a mirror: full metal, near zero roughness.
import { Color, Group, Mesh, MeshPhysicalNodeMaterial, SphereGeometry } from 'three/webgpu';
import { positionLocal, sin, time, vec3 } from 'three/tsl';
import type { ThingModule } from './types.ts';
import { spikes } from '../spikes.ts';

export const thing: ThingModule = {
  id: 'quick',
  build() {
    const root = new Group();
    const g = new SphereGeometry(1, 56, 36);
    g.scale(0.06, 0.038, 0.06);
    const mat = new MeshPhysicalNodeMaterial({ color: new Color(0.9, 0.92, 0.96), metalness: 1, roughness: 0.02 });
    // The wobble: wide grows while tall shrinks, a wave along x.
    const w = sin(time.mul(7).add(positionLocal.x.mul(40))).mul(0.05);
    if (!spikes.cook) mat.positionNode = positionLocal.mul(vec3(1).add(vec3(1, -1, 1).mul(w)));
    root.add(new Mesh(g, mat));
    let stretch = 0, speed = 0;
    return {
      root,
      animate(b, dt, world) {
        if (world.reduced || b.fly) {
          root.scale.setScalar(1);
          speed = stretch = b.recoil = 0;
          return;
        }
        const target = Math.min(0.46, Math.hypot(b.vx, b.vz) * 0.63);
        if (b.recoil) { speed += 5; b.recoil = 0; }
        const substeps = Math.max(1, Math.ceil(dt * 90)), h = dt / substeps;
        for (let i = 0; i < substeps; i++) {
          speed += ((target - stretch) * 280 - speed * 8) * h;
          stretch += speed * h;
        }
        if (target > 0.015) root.rotation.y = Math.atan2(-b.vz, b.vx) - b.yaw;
        const long = Math.max(0.74, 1 + stretch), short = 1 / Math.sqrt(long);
        root.scale.set(long, short, short);
      },
      // Quicksilver does not cook.
      cook() {},
      dispose() { g.dispose(); mat.dispose(); },
    };
  },
};
