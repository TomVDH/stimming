// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Beet cube, as sdBeetCube: a hand-cut dice, not quite square.
// Its faces are a little skewed and its edges are soft.
import { BoxGeometry, BufferGeometry, Group, Matrix4, Mesh, MeshPhysicalNodeMaterial } from 'three/webgpu';
import { clamp, float, length, mix, mx_noise_float, positionLocal, sin, uniform, vec2 } from 'three/tsl';
import { col3, lch } from './lib.ts';
import type { ThingModule } from './types.ts';
import { spikes } from '../spikes.ts';

const C = (L: number, c: number, h: number) => col3(lch(L, c, h));
const ss = (a: number, b: number, x) => { const t = clamp(x.sub(a).div(b - a), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
const n3 = (v) => mx_noise_float(v).mul(0.5).add(0.5);

// A box of half size b with edges rounded by r, as sdRBox.
// The grid packs its rows into the rounded edges.
function roundedBox(b: [number, number, number], r: number): BufferGeometry {
  const g = new BoxGeometry(2, 2, 2, 10, 10, 10);
  g.deleteAttribute('uv');
  const band = [1, 0.7, 0.35, 0];
  const warp = (u: number, h: number) => {
    const i = Math.round((u + 1) * 5), s = Math.sign(u), inner = h - r, j = i <= 5 ? i : 10 - i;
    // Rows 0 to 3 lie in the round; rows 3 to 5 cross the flat face.
    const d = j <= 3 ? inner + r * band[j] : inner * (5 - j) / 2;
    return s * d;
  };
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const v = [warp(p.getX(i), b[0]), warp(p.getY(i), b[1]), warp(p.getZ(i), b[2])];
    const c = v.map((x, k) => Math.min(Math.max(x, -(b[k] - r)), b[k] - r));
    const d = v.map((x, k) => x - c[k]), l = Math.hypot(d[0], d[1], d[2]) || 1;
    p.setXYZ(i, c[0] + d[0] / l * r, c[1] + d[1] / l * r, c[2] + d[2] / l * r);
    n.setXYZ(i, d[0] / l, d[1] / l, d[2] / l);
  }
  return g;
}

export const thing: ThingModule = {
  id: 'cube',
  build() {
    // The box is square in q, where q = p + (0.07 y, 0.05 z, -0.06 x).
    const geo = roundedBox([0.041, 0.038, 0.044], 0.009);
    const skew = new Matrix4().set(1, 0.07, 0, 0, 0, 1, 0.05, 0, -0.06, 0, 1, 0, 0, 0, 0, 1);
    geo.applyMatrix4(skew.invert());

    const ck = uniform(0);
    const p = positionLocal;
    // The root's growth rings run across the cut faces.
    const rg = sin(length(p.xz.sub(vec2(0.13, 0.06))).mul(240).add(n3(p.mul(30)).mul(2)));
    let c = mix(C(0.34, 0.17, 0), C(0.5, 0.17, 355), ss(0.3, 0.9, rg).mul(0.7));
    // One face keeps a strip of the rough skin.
    const skin = ss(0.036, 0.042, p.z.add(n3(p.mul(40)).mul(0.004)));
    c = mix(c, C(0.25, 0.06, 15).mul(float(0.85).add(n3(p.mul(120)).mul(0.25))), skin);

    const mat = new MeshPhysicalNodeMaterial({ metalness: 0 });
    mat.colorNode = c;
    if (spikes.cook) {
      const edge = length(p.xy).mul(18).clamp(0, 1);
      mat.colorNode = mix(c, C(0.69, 0.12, 12), edge.mul(ck).mul(0.67));
    }
    mat.roughnessNode = mix(mix(float(0.16), float(0.08), ck), float(0.6), skin);

    const root = new Group();
    root.add(new Mesh(geo, mat));
    return {
      root,
      cook(t: number) { ck.value = t; },
      dispose() { geo.dispose(); mat.dispose(); },
    };
  },
};
