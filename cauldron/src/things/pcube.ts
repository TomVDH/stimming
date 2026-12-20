// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Potato cube: a rounded box of half size 0.04, its edges rounded by 0.014.
// Cooking swells it by up to 0.012 on every side.
import { BoxGeometry, BufferGeometry, Group, Mesh, MeshPhysicalNodeMaterial } from 'three/webgpu';
import { col3, lch } from './lib.ts';
import type { ThingModule } from './types.ts';
import { mix, mx_noise_float, positionLocal, smoothstep } from 'three/tsl';
import { spikes } from '../spikes.ts';

// A box of half size b with edges rounded by r, as sdRBox.
// The grid packs its rows into the rounded edges.
function roundedBox(b: number, r: number): BufferGeometry {
  const g = new BoxGeometry(2, 2, 2, 10, 10, 10);
  g.deleteAttribute('uv');
  const band = [1, 0.7, 0.35, 0], inner = b - r;
  const warp = (u: number) => {
    const i = Math.round((u + 1) * 5), j = i <= 5 ? i : 10 - i;
    // Rows 0 to 3 lie in the round; rows 3 to 5 cross the flat face.
    return Math.sign(u) * (j <= 3 ? inner + r * band[j] : inner * (5 - j) / 2);
  };
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const v = [warp(p.getX(i)), warp(p.getY(i)), warp(p.getZ(i))];
    const c = v.map(x => Math.min(Math.max(x, -inner), inner));
    const d = v.map((x, k) => x - c[k]), l = Math.hypot(d[0], d[1], d[2]) || 1;
    p.setXYZ(i, c[0] + d[0] / l * r, c[1] + d[1] / l * r, c[2] + d[2] / l * r);
    n.setXYZ(i, d[0] / l, d[1] / l, d[2] / l);
  }
  return g;
}

export const thing: ThingModule = {
  id: 'pcube',
  build() {
    const geo = roundedBox(0.04, 0.014);
    const pos = geo.attributes.position, nor = geo.attributes.normal;
    const base = Float32Array.from(pos.array as Float32Array), n = nor.array as Float32Array;

    // Pale cream, matt.
    const mat = new MeshPhysicalNodeMaterial({ metalness: 0, roughness: 0.4 });
    mat.colorNode = col3(lch(0.86, 0.06, 88));
    if (spikes.cook) {
      const flour = mx_noise_float(positionLocal.mul(260)).mul(0.14).add(0.95);
      const peel = smoothstep(0.035, 0.041, positionLocal.z.add(mx_noise_float(positionLocal.mul(72)).mul(0.008)));
      mat.colorNode = mix(mat.colorNode.mul(flour), col3(lch(0.62, 0.074, 72)), peel);
    }

    const root = new Group();
    root.add(new Mesh(geo, mat));
    return {
      root,
      // The swell moves each vertex out along its normal, as sdRBox(...) - s.
      cook(t: number) {
        const s = 0.012 * Math.min(Math.max(t, 0), 1), a = pos.array as Float32Array;
        for (let i = 0; i < a.length; i++) a[i] = base[i] + n[i] * s;
        pos.needsUpdate = true;
        geo.computeBoundingSphere();
      },
      dispose() { geo.dispose(); mat.dispose(); },
    };
  },
};
