// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// A nest of egg noodles: six thin, wavy strands wound round a hollow middle.
// As sdNoodles and thingLook k 21 in index.html.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshPhysicalNodeMaterial } from 'three/webgpu';
import { float, vec2, mix, smoothstep, length, clamp, uniform, positionLocal, mx_noise_float } from 'three/tsl';
import { lch, col3 } from './lib.ts';
import type { ThingModule } from './types.ts';
import { createStrand } from '../sim/strand.ts';
import { spikes } from '../spikes.ts';

type P = [number, number, number];
const C = (L: number, c: number, h: number) => col3(lch(L, c, h));
// Perlin noise, shifted toward the 0-to-1 range of noise3.
const nz = (p) => clamp(mx_noise_float(p).mul(0.75).add(0.5), 0, 1);

// A closed loop of rings to a mesh.
// The winding turns outward by the volume sign.
function skinLoop(rings: P[][]): BufferGeometry {
  const n = rings[0].length, R = rings.length, pos: number[] = [], idx: number[] = [];
  for (const r of rings) for (const v of r) pos.push(...v);
  for (let i = 0; i < R; i++) for (let j = 0; j < n; j++) {
    const i2 = (i + 1) % R, j2 = (j + 1) % n, a = i * n + j, b = i * n + j2, c = i2 * n + j, d = i2 * n + j2;
    idx.push(a, c, b, b, c, d);
  }
  let v = 0;
  for (let k = 0; k < idx.length; k += 3) {
    const a = idx[k] * 3, b = idx[k + 1] * 3, c = idx[k + 2] * 3;
    v += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]);
  }
  if (v < 0) for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// The cooked shape rides on the raw one as a morph target.
function morph(g0: BufferGeometry, g1: BufferGeometry) {
  const d = (k: string) => {
    const a = g0.getAttribute(k).array, b = g1.getAttribute(k).array, o = new Float32Array(a.length);
    for (let i = 0; i < a.length; i++) o[i] = b[i] - a[i];
    return new Float32BufferAttribute(o, 3);
  };
  g0.morphAttributes.position = [d('position')];
  g0.morphAttributes.normal = [d('normal')];
  g0.morphTargetsRelative = true;
  g1.dispose();
  return g0;
}

// Strand i's centre line at angle a round its loop.
function strand(i: number, a: number): P {
  const h = i * 0.618 % 1, k = 5 + i % 3;
  // In the loop's frame: it wanders in and out, and up and down.
  const R = 0.065 + 0.03 * h + 0.009 * Math.sin(a * (k + 2) + i);
  const qx = R * Math.cos(a), qy = 0.014 * Math.sin(a * k + i * 1.9) + 0.006 * (h - 0.5), qz = R * Math.sin(a);
  // Each loop tilts its own way: undo the turn in xy, then the turn in xz.
  const b = 0.22 * Math.sin(i * 2.7), cb = Math.cos(b), sb = Math.sin(b);
  const x1 = cb * qx + sb * qy, y = -sb * qx + cb * qy;
  const c = i * 1.1, cc = Math.cos(c), sc = Math.sin(c);
  return [cc * x1 + sc * qz, y, -sc * x1 + cc * qz];
}

// One strand as a tube of radius r.
function strandGeo(i: number, r: number, N = 100, S = 10): BufferGeometry {
  const rings: P[][] = [];
  for (let k = 0; k < N; k++) {
    const a = k / N * Math.PI * 2, p = strand(i, a), p1 = strand(i, a + 1e-3), p0 = strand(i, a - 1e-3);
    let t = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
    const tl = Math.hypot(t[0], t[1], t[2]); t = t.map(v => v / tl);
    // The loops lie near flat, so up frames them well.
    let n = [-t[2], 0, t[0]];
    const nl = Math.hypot(n[0], n[2]); n = n.map(v => v / nl);
    const m = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]];
    rings.push(Array.from({ length: S }, (_, j) => {
      const u = j / S * Math.PI * 2, cs = Math.cos(u) * r, sn = Math.sin(u) * r;
      return [p[0] + n[0] * cs + m[0] * sn, p[1] + n[1] * cs + m[1] * sn, p[2] + n[2] * cs + m[2] * sn] as P;
    }));
  }
  return skinLoop(rings);
}

export const thing: ThingModule = {
  id: 'noodles',
  build() {
    const ck = uniform(0), p = positionLocal;
    // Dry golden egg strands, matte with fine specks; soft, they pale and gloss.
    let c = C(0.83, 0.11, 86).mul(nz(p.mul(40)).mul(0.06).add(0.94));
    c = mix(c, C(0.7, 0.1, 75), smoothstep(0.82, 0.92, nz(p.mul(120))).mul(0.4));
    // The strands in the hollow middle sit in their own shade.
    c = c.mul(smoothstep(0.045, 0.09, length(vec2(p.x, p.z))).mul(0.22).add(0.78));
    const mat = new MeshPhysicalNodeMaterial({ metalness: 0 });
    mat.colorNode = mix(c, C(0.88, 0.07, 92), ck.mul(0.5));
    mat.roughnessNode = mix(float(0.45), float(0.14), ck);
    // Cooking swells each strand by s.
    const geos = Array.from({ length: spikes.cook ? 4 : 6 }, (_, i) => morph(strandGeo(i, 0.0085), strandGeo(i, spikes.cook ? 0.013 : 0.0205)));
    const meshes = geos.map(g => new Mesh(g, mat)), root = new Group();
    root.add(...meshes);
    const tails = spikes.cook ? [0.2, 3.45].map(phase => {
      const rope = createStrand(phase), geo = new BufferGeometry(), indices: number[] = [];
      const pos = new Float32BufferAttribute(new Float32Array(rope.knots.length * 8 * 3), 3);
      for (let i = 1; i < rope.knots.length; i++) for (let j = 0; j < 8; j++) {
        const a = (i - 1) * 8 + j, b = (i - 1) * 8 + (j + 1) % 8;
        indices.push(a, a + 8, b, b, a + 8, b + 8);
      }
      geo.setIndex(indices);
      geo.setAttribute('position', pos);
      const mesh = new Mesh(geo, mat);
      mesh.frustumCulled = false;
      mesh.visible = false;
      root.add(mesh);
      return { rope, geo, pos, mesh };
    }) : [];
    return {
      root,
      animate(b, dt, w, spoon) {
        const co = Math.cos(b.yaw), sn = Math.sin(b.yaw);
        for (const { rope, geo, pos, mesh } of tails) {
          mesh.visible = !b.fly && !b.lev && !w.draining && !w.reduced;
          if (!mesh.visible) continue;
          rope.step(b, dt, w, spoon);
          const knots = rope.knots;
          for (let i = 0; i < knots.length; i++) {
            const knot = knots[i], l = knots[Math.max(0, i - 1)], r = knots[Math.min(i + 1, knots.length - 1)];
            const theta = Math.atan2(r.z - l.z, r.x - l.x) + b.yaw;
            const x = (knot.x - b.x) * w.rs, z = (knot.z - b.z) * w.rs;
            const y = knot.lift + 0.006 + 0.008 * Math.sin(i * 0.86 + b.age * 1.6);
            const radius = (0.008 + 0.004 * b.cook) * (i === knots.length - 1 ? 0.1 : 1);
            for (let j = 0; j < 8; j++) {
              const angle = j * Math.PI / 4, side = radius * Math.cos(angle);
              pos.setXYZ(i * 8 + j, co * x - sn * z - Math.sin(theta) * side,
                y + radius * Math.sin(angle), sn * x + co * z + Math.cos(theta) * side);
            }
          }
          pos.needsUpdate = true;
          geo.computeVertexNormals();
        }
      },
      cook(t: number) {
        t = Math.min(Math.max(t, 0), 1);
        for (const m of meshes) m.morphTargetInfluences[0] = t;
        ck.value = t;
      },
      dispose() {
        for (const tail of tails) tail.geo.dispose();
        for (const g of geos) g.dispose();
        mat.dispose();
      },
    };
  },
};
