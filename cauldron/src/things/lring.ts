// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Leek ring, as sdTor: a torus of radius 0.052, its tube 0.017 thick, flat in xz.
import { Group, Mesh, MeshPhysicalNodeMaterial, TorusGeometry } from 'three/webgpu';
import { clamp, length, mix, positionLocal } from 'three/tsl';
import { col3, lch } from './lib.ts';
import type { ThingModule } from './types.ts';

const C = (L: number, c: number, h: number) => col3(lch(L, c, h));
const ss = (a: number, b: number, x) => { const t = clamp(x.sub(a).div(b - a), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };

export const thing: ThingModule = {
  id: 'lring',
  build() {
    const geo = new TorusGeometry(0.052, 0.017, 14, 40);
    geo.deleteAttribute('uv');
    // The torus is built in xy; turn it flat.
    geo.rotateX(Math.PI / 2);

    // Pale inside, green on the outer layer.
    const mat = new MeshPhysicalNodeMaterial({ metalness: 0, roughness: 0.2 });
    mat.colorNode = mix(C(0.9, 0.05, 110), C(0.68, 0.12, 132), ss(0.044, 0.06, length(positionLocal.xz)));

    const root = new Group();
    root.add(new Mesh(geo, mat));
    return {
      root,
      // The ring does not change as it cooks.
      cook() {},
      dispose() { geo.dispose(); mat.dispose(); },
    };
  },
};
