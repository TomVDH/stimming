// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Carrot coin, as sdCoin: a round cut 0.034 thick.
// It is not quite circular and a little wider on its lower face.
// Shallow grooves run round its edge.
import { BufferGeometry, Group, LatheGeometry, Mesh, MeshPhysicalNodeMaterial, Vector2 } from 'three/webgpu';
import { abs, atan, clamp, exp, float, length, mix, positionLocal, sin, step, uniform } from 'three/tsl';
import { col3, lch } from './lib.ts';
import type { ThingModule } from './types.ts';
import { spikes } from '../spikes.ts';

const C = (L: number, c: number, h: number) => col3(lch(L, c, h));
// Smoothstep with either edge order, as GLSL allows.
const ss = (a: number, b: number, x) => { const t = clamp(x.sub(a).div(b - a), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
const ssj = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// The rim radius at angle a and height y, as coinR.
const rimJ = (a: number, y: number) =>
  0.072 * (1 + 0.03 * Math.sin(a * 3 + 1) + 0.015 * Math.sin(a * 7 + 2)) * (1 - 0.06 * y / 0.016) - 0.0018 * ssj(0.75, 0.95, Math.sin(a * 9 + 0.4));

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
  id: 'coin',
  build() {
    // The profile: a flat disc, half height 0.017, its edge rounded by 0.006.
    const h = 0.017, r = 0.006, R = 0.072, pts: Vector2[] = [new Vector2(0, -h)];
    for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI / 2; pts.push(new Vector2(R - r + r * Math.cos(a), -h + r + r * Math.sin(a))); }
    for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; pts.push(new Vector2(R - r + r * Math.cos(a), h - r + r * Math.sin(a))); }
    pts.push(new Vector2(0, h));
    const geo = new LatheGeometry(pts, 60);
    if (spikes.cook) {
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x);
        const k = 1 + 0.043 * Math.cos(5 * a) + 0.022 * Math.sin(9 * a);
        p.setXYZ(i, x * k, p.getY(i) + 0.052 * x, z * k);
      }
      geo.computeVertexNormals();
    }
    geo.deleteAttribute('uv');

    // The rim follows coinR: lobes, grooves, and a wider lower face.
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const f = rimJ(Math.atan2(z, x), y) / R;
      pos.setXYZ(i, x * f, y, z * f);
    }
    smoothNormals(geo);

    const ck = uniform(0);
    const p = positionLocal, a = atan(p.z, p.x);
    const rim = float(0.072).mul(sin(a.mul(3).add(1)).mul(0.03).add(sin(a.mul(7).add(2)).mul(0.015)).add(1))
      .mul(float(1).sub(p.y.mul(0.06 / 0.016))).sub(ss(0.75, 0.95, sin(a.mul(9).add(0.4))).mul(0.0018));
    const rr = length(p.xz).div(rim);
    // A pale core with fine radial fibres, a darker ring round it, deep orange flesh.
    let c = mix(C(0.82, 0.13, 70), C(0.66, 0.18, 48), ss(0.38, 0.5, rr));
    c = c.mul(float(0.95).add(sin(a.mul(16).add(rr.mul(4))).mul(0.06).mul(float(1).sub(ss(0.3, 0.45, rr)))));
    c = mix(c, C(0.58, 0.17, 44), exp(rr.sub(0.46).div(0.03).pow(2).negate()).mul(0.7));
    // The grooved skin round the edge, on the side wall only.
    const side = step(abs(p.y), 0.011).mul(ss(0.93, 0.99, rr));
    c = mix(c, C(0.56, 0.17, 45).mul(float(0.92).add(sin(p.y.mul(900)).mul(0.08))), side);

    const mat = new MeshPhysicalNodeMaterial({ metalness: 0 });
    mat.colorNode = c;
    // Cooked, it goes glossy.
    mat.roughnessNode = mix(float(0.2), float(0.1), ck);

    const root = new Group();
    root.add(new Mesh(geo, mat));
    return {
      root,
      cook(t: number) { ck.value = t; },
      dispose() { geo.dispose(); mat.dispose(); },
    };
  },
};
