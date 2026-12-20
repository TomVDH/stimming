// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Garlic clove: a plump ellipsoid that runs into a pointed tip at +x.
// The body is 0.03 high and 0.034 wide; the tip ends near x = 0.069.
import { BufferGeometry, Group, Mesh, MeshPhysicalNodeMaterial } from 'three/webgpu';
import { col3, latheX, lch } from './lib.ts';
import type { ThingModule } from './types.ts';
import { mix, positionLocal, smoothstep, uniform } from 'three/tsl';
import { spikes } from '../spikes.ts';

const ssj = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Smooth max of two radii, as smin of two distances.
const smax = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };

// Averages the normals of vertices that share a position, so the lathe seam does not show.
function smoothNormals(g: BufferGeometry) {
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, sum = new Map<string, number[]>();
  const key = (i: number) => `${Math.round(p.getX(i) * 1e5)},${Math.round(p.getY(i) * 1e5)},${Math.round(p.getZ(i) * 1e5)}`;
  for (let i = 0; i < p.count; i++) {
    const k = key(i), s = sum.get(k) ?? [0, 0, 0];
    s[0] += n.getX(i); s[1] += n.getY(i); s[2] += n.getZ(i);
    sum.set(k, s);
  }
  for (let i = 0; i < p.count; i++) {
    const s = sum.get(key(i))!, l = Math.hypot(s[0], s[1], s[2]) || 1;
    n.setXYZ(i, s[0] / l, s[1] / l, s[2] / l);
  }
}

export const thing: ThingModule = {
  id: 'clove',
  build() {
    // The radius along x: the ellipsoid's height, joined to a rounded cone.
    const r = (x: number) => {
      const e = Math.abs(x) < 0.05 ? 0.03 * Math.sqrt(1 - (x / 0.05) ** 2) : -0.01;
      let c: number;
      if (x < 0.02) c = Math.sqrt(Math.max(0.02 ** 2 - (x - 0.02) ** 2, 0));
      else if (x < 0.065) c = 0.02 + (0.004 - 0.02) * (x - 0.02) / 0.045;
      else c = Math.sqrt(Math.max(0.004 ** 2 - (x - 0.065) ** 2, 0));
      // Blend only where both parts are present, so the ends still close.
      if (c <= 0) return Math.max(e, 0);
      if (e <= 0) return c;
      return smax(e, c, 0.02);
    };
    const geo = latheX(r, -0.05, 0.069, 48, 24);
    geo.deleteAttribute('uv');
    // The body is wider than it is high: 0.034 against 0.03.
    // The cone toward the tip stays round.
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, pos.getZ(i) * (1 + 0.1333 * (1 - ssj(0, 0.045, pos.getX(i)))));
    smoothNormals(geo);

    // Ivory, as the default look in index.html.
    const mat = new MeshPhysicalNodeMaterial({ metalness: 0, roughness: 0.3 });
    mat.colorNode = col3(lch(0.92, 0.025, 92));
    const cook = uniform(0);
    if (spikes.cook) {
      const tip = smoothstep(0.028, 0.067, positionLocal.x);
      mat.colorNode = mix(mat.colorNode, col3(lch(0.76, 0.105, 79)), tip.mul(0.52).add(cook.mul(0.42)));
      mat.roughnessNode = cook.mul(-0.19).add(0.3);
    }

    const root = new Group();
    root.add(new Mesh(geo, mat));
    return {
      root,
      // The clove does not change as it cooks.
      cook(t: number) { cook.value = t; },
      dispose() { geo.dispose(); mat.dispose(); },
    };
  },
};
