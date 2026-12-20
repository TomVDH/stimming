// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Tomato chunk, as sdChunk: a wedge cut from a whole tomato.
// The skin is on the curve; two flat cut faces meet at the core.
// The wedge lies on its side, so one cut face looks up.
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Matrix4, Mesh, MeshPhysicalNodeMaterial } from 'three/webgpu';
import { spikes } from '../spikes.ts';
import { abs, atan, clamp, float, length, mix, mx_noise_float, positionLocal, uniform, vec3 } from 'three/tsl';
import { col3, lch } from './lib.ts';
import type { ThingModule } from './types.ts';

const C = (L: number, c: number, h: number) => col3(lch(L, c, h));
const ss = (a: number, b: number, x) => { const t = clamp(x.sub(a).div(b - a), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
const n3 = (v) => mx_noise_float(v).mul(0.5).add(0.5);

// The wedge frame q, as chunkQ: p.xy turns by -2.13, then moves up 0.035.
const ANG = -2.13, CA = Math.cos(ANG), SA = Math.sin(ANG);

export const thing: ThingModule = {
  id: 'chunk',
  build() {
    // In q the tomato's axis runs along z, its radius 0.072, 0.0667 along z.
    // The cut faces open 0.557 rad either side of +y.
    const RX = 0.072, RZ = 0.072 / 1.08, AL = Math.atan2(0.53, 0.85);
    const NT = 24, NF = 12, NR = spikes.cook ? 14 : 6;
    const pos: number[] = [], idx: number[] = [];
    const grid = (w: number, h: number, at: (i: number, j: number) => [number, number, number]) => {
      const b = pos.length / 3;
      for (let i = 0; i <= w; i++) for (let j = 0; j <= h; j++) pos.push(...at(i, j));
      for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) {
        const a = b + i * (h + 1) + j, c = a + h + 1;
        idx.push(a, c, a + 1, a + 1, c, c + 1);
      }
    };
    // The skin: the curve of the tomato between the two cuts.
    grid(NT, NF, (i, j) => {
      const th = i / NT * Math.PI, ph = -AL + 2 * AL * j / NF, r = RX * Math.sin(th);
      return [r * Math.sin(ph), r * Math.cos(ph), RZ * Math.cos(th)];
    });
    // The two cut faces, from the core out to the skin.
    for (const s of [1, -1]) grid(NT, NR, (i, j) => {
      const th = i / NT * Math.PI, r = RX * Math.sin(th) * j / NR;
      return [s * r * Math.sin(AL), r * Math.cos(AL), RZ * Math.cos(th)];
    });
    // The wedge is convex: turn each face away from a point inside it.
    const P = (k: number) => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]];
    for (let t = 0; t < idx.length; t += 3) {
      const a = P(idx[t]), b = P(idx[t + 1]), c = P(idx[t + 2]);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const m = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3 - 0.04, (a[2] + b[2] + c[2]) / 3];
      if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) { const k = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = k; }
    }
    const geo = new BufferGeometry();
    if (spikes.cook) {
      for (let i = 0; i < pos.length; i += 3) {
        const x = pos[i], y = pos[i + 1], z = pos[i + 2];
        const warp = Math.sin(94 * z + 52 * y) * 0.003 + Math.cos(176 * x - 133 * z) * 0.0018;
        pos[i] += warp;
        pos[i + 1] += warp * 0.6;
        pos[i + 2] += Math.sin(69 * y + 53 * z) * 0.003;
      }
    }
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    // From q back to the floating pose.
    const toQ = new Matrix4().set(CA, -SA, 0, 0, SA, CA, 0, 0.035, 0, 0, 1, 0, 0, 0, 0, 1);
    geo.applyMatrix4(toQ.invert());

    const ck = uniform(0);
    const p = positionLocal;
    const q = vec3(p.x.mul(CA).sub(p.y.mul(SA)), p.x.mul(SA).add(p.y.mul(CA)).add(0.035), p.z);
    const rr = length(q.xy).div(0.072), a = atan(q.x, q.y);
    const skin = ss(0.93, 0.99, length(q.mul(vec3(1, 1, 1.08))).div(0.072));
    // A thick red wall.
    let c = C(0.5, 0.19, 30);
    // A seed pocket of yellow-green jelly, split by a septum.
    let pocket = ss(0.28, 0.34, rr).mul(ss(0.78, 0.7, rr)).mul(ss(0.05, 0.14, abs(a)));
    if (spikes.cook) {
      const radial = rr.sub(0.52).div(0.235), axial = abs(q.z).sub(0.021).div(0.021);
      const cavity = radial.mul(radial).add(axial.mul(axial)).add(n3(p.mul(117)).mul(0.42));
      pocket = ss(1.32, 0.86, cavity).mul(ss(0.15, 0.38, abs(a)));
      c = mix(c, C(0.77, 0.16, 43), n3(p.mul(87)).mul(0.68));
    }
    c = mix(c, spikes.cook ? C(0.67, 0.13, 65) : C(0.72, 0.12, 95), pocket.mul(0.85));
    // Pale seeds in the jelly.
    c = mix(c, C(0.9, 0.06, 90), ss(0.62, 0.72, n3(p.mul(140))).mul(pocket));
    // A pale core.
    c = mix(c, C(0.78, 0.07, 60), ss(0.3, 0.18, rr));
    // Glossy red skin.
    c = mix(c, C(0.52, 0.2, 32).mul(float(0.95).add(n3(p.mul(50)).mul(0.08))), skin);

    const mat = new MeshPhysicalNodeMaterial({ metalness: 0 });
    mat.colorNode = c;
    mat.roughnessNode = mix(mix(mix(float(spikes.cook ? 0.36 : 0.2), float(0.08), pocket), float(0.12), skin), float(0.06), ck);

    const root = new Group();
    root.add(new Mesh(geo, mat));
    // The loose peel rolls back from the upper cut face.
    const peel = spikes.cook ? new BufferGeometry() : null;
    const red = peel ? new MeshPhysicalNodeMaterial({ color: 0xb5210b, roughness: 0.19, side: DoubleSide }) : null;
    if (peel) {
      const points: number[] = [], faces: number[] = [];
      for (let i = 0; i <= 24; i++) {
        const t = i / 24, a = t * 4.4;
        for (let j = -1; j <= 1; j++) {
          const z = 0.018 * j * (1 - 0.64 * t) + 0.011 * Math.sin(a);
          const x = -0.033 + 0.004 * j * j - 0.021 * Math.sin(a);
          const y = 0.01 + 0.018 * (1 - Math.cos(a)) + 0.006 * j * Math.sin(2 * a);
          points.push(x, y, z);
          if (i && j > -1) {
            const k = i * 3 + j + 1;
            faces.push(k - 4, k - 3, k, k - 4, k, k - 1);
          }
        }
      }
      peel.setAttribute('position', new Float32BufferAttribute(points, 3));
      peel.setIndex(faces);
      peel.computeVertexNormals();
      root.add(new Mesh(peel, red));
    }
    return {
      root,
      cook(t: number) {
        ck.value = t;
        if (peel) root.scale.y = 1 - t * 0.48;
      },
      dispose() { geo.dispose(); mat.dispose(); peel?.dispose(); red?.dispose(); },
    };
  },
};
