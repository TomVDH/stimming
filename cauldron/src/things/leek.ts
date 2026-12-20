// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// A leek: a white shaft with a root beard, then three folded blue-green blades.
// As sdLeek and thingLook k 17 in index.html.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshPhysicalNodeMaterial } from 'three/webgpu';
import { float, mix, smoothstep, sin, atan, clamp, uniform, uv, positionLocal, mx_noise_float } from 'three/tsl';
import { lch, col3 } from './lib.ts';
import type { ThingModule } from './types.ts';
import { spikes } from '../spikes.ts';

type P = [number, number, number];
const ss = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const C = (L: number, c: number, h: number) => col3(lch(L, c, h));
// Perlin noise, shifted toward the 0-to-1 range of noise3.
const nz = (p) => clamp(mx_noise_float(p).mul(0.75).add(0.5), 0, 1);

// Rings of points become a closed mesh with two poles.
// The winding turns outward by the volume sign.
function skin(rings: P[][], p0: P, p1: P, uvr?: [number, number][][], uv0?: [number, number], uv1?: [number, number]): BufferGeometry {
  const n = rings[0].length, R = rings.length, pos: number[] = [...p0], idx: number[] = [], uvs: number[] = uvr ? [...uv0] : [];
  rings.forEach((r, i) => r.forEach((v, j) => { pos.push(...v); if (uvr) uvs.push(...uvr[i][j]); }));
  pos.push(...p1);
  if (uvr) uvs.push(...uv1);
  const last = pos.length / 3 - 1;
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < n; j++) {
    const j2 = (j + 1) % n, a = 1 + i * n + j, b = 1 + i * n + j2, c = a + n, d = b + n;
    idx.push(a, c, b, b, c, d);
  }
  for (let j = 0; j < n; j++) {
    const j2 = (j + 1) % n;
    idx.push(0, 1 + j, 1 + j2, 1 + (R - 1) * n + j, last, 1 + (R - 1) * n + j2);
  }
  let v = 0;
  for (let k = 0; k < idx.length; k += 3) {
    const a = idx[k] * 3, b = idx[k + 1] * 3, c = idx[k + 2] * 3;
    v += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]);
  }
  if (v < 0) for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  if (uvr) g.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// A round cone from a (radius r1) to b (radius r2).
function rcone(a: P, b: P, r1: number, r2: number, seg = 3, sides = 6): BufferGeometry {
  const ax = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(ax[0], ax[1], ax[2]);
  const u = ax.map(v => v / L), up = Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let n = [u[1] * up[2] - u[2] * up[1], u[2] * up[0] - u[0] * up[2], u[0] * up[1] - u[1] * up[0]];
  const nl = Math.hypot(n[0], n[1], n[2]); n = n.map(v => v / nl);
  const m = [u[1] * n[2] - u[2] * n[1], u[2] * n[0] - u[0] * n[2], u[0] * n[1] - u[1] * n[0]];
  const ring = (c: number[], r: number) => Array.from({ length: sides }, (_, j) => {
    const t = j / sides * Math.PI * 2, cs = Math.cos(t) * r, sn = Math.sin(t) * r;
    return [c[0] + n[0] * cs + m[0] * sn, c[1] + n[1] * cs + m[1] * sn, c[2] + n[2] * cs + m[2] * sn] as P;
  });
  const at = (o: P, k: number) => [o[0] + u[0] * k, o[1] + u[1] * k, o[2] + u[2] * k];
  const rings: P[][] = [];
  for (let i = 1; i <= seg; i++) { const q = i / seg * Math.PI / 2; rings.push(ring(at(a, -r1 * Math.cos(q)), r1 * Math.sin(q))); }
  for (let i = seg; i >= 1; i--) { const q = i / seg * Math.PI / 2; rings.push(ring(at(b, r2 * Math.cos(q)), r2 * Math.sin(q))); }
  return skin(rings, at(a, -r1) as P, at(b, r2) as P);
}

// The shaft: a capsule from x -0.262 to 0.08, a little flat in y.
const A = -0.262, B = 0.08;
const rr = (x: number) => 0.052 + (0.044 - 0.052) * Math.min(Math.max((x + 0.27) / 0.37, 0), 1);
function shaftGeo(): BufferGeometry {
  const rings: P[][] = [], S = 32;
  const ring = (x: number, r: number) => Array.from({ length: S }, (_, j) => {
    const a = j / S * Math.PI * 2;
    return [x, r * Math.cos(a) / 1.1, r * Math.sin(a)] as P;
  });
  const rA = rr(A), rB = rr(B);
  for (let i = 1; i <= 10; i++) { const q = i / 10 * Math.PI / 2; rings.push(ring(A - rA * Math.cos(q), rA * Math.sin(q))); }
  for (let i = 1; i < 40; i++) { const x = A + (B - A) * i / 40; rings.push(ring(x, rr(x))); }
  for (let i = 10; i >= 1; i--) { const q = i / 10 * Math.PI / 2; rings.push(ring(B + rB * Math.cos(q), rB * Math.sin(q))); }
  return skin(rings, [A - rA, 0, 0], [B + rB, 0, 0]);
}

// One blade, as leekLeaf: an ellipsoid along its own x, folded into a shallow V.
// uv carries the blade frame to the colour: x along, z across.
function bladeGeo(fi: number): BufferGeometry {
  const rings: P[][] = [], uvr: [number, number][][] = [], K = 8, N = 60;
  const ang = fi * 0.2, ca = Math.cos(ang), sa = Math.sin(ang);
  // The blade frame to the leek frame: out 0.16, turn about y, then up from the shaft's top.
  const place = (lx: number, ly: number, lz: number): P => {
    const x = lx + 0.16;
    return [0.07 + x * ca + lz * sa, 0.006 * fi + ly, -x * sa + lz * ca];
  };
  for (let i = 1; i < N; i++) {
    const lx = -0.165 + 0.33 * i / N, e = Math.sqrt(1 - (lx / 0.165) ** 2);
    const w = 0.03 * ss(0.175, 0.12, lx) + 0.012;
    const hw = w * e, ht = 0.005 * e, ring: P[] = [], ur: [number, number][] = [];
    // The top sheet runs across, then the bottom sheet runs back.
    for (let k = 0; k <= 2 * K - 1; k++) {
      const top = k <= K, f = top ? -1 + 2 * k / K : 1 - 2 * (k - K) / K;
      const lz = hw * f, th = ht * Math.sqrt(Math.max(1 - f * f, 0)) * (top ? 1 : -1);
      ring.push(place(lx, 0.2 * Math.abs(lz) + th, lz));
      ur.push([lx, lz]);
    }
    rings.push(ring); uvr.push(ur);
  }
  return skin(rings, place(-0.165, 0, 0), place(0.165, 0, 0), uvr, [-0.165, 0], [0.165, 0]);
}

// A cut beard of short roots round the root plate.
function rootGeos(): BufferGeometry[] {
  return Array.from({ length: 8 }, (_, i) => {
    const a = i * 0.785 + 0.3 * Math.sin(i * 3.1), o: P = [-0.285, 0.028 * Math.cos(a), 0.028 * Math.sin(a)];
    return rcone(o, [o[0] - 0.022 - 0.006 * Math.sin(i * 5.3), o[1] + 0.012 * Math.cos(a), o[2] + 0.012 * Math.sin(a)], 0.0035, 0.0035);
  });
}

function mats(ck) {
  const p = positionLocal, wob = nz(p.mul(40));
  const mk = (c, r: number) => {
    const m = new MeshPhysicalNodeMaterial({ metalness: 0 });
    m.colorNode = c;
    // Cooking glosses every part toward 0.15.
    m.roughnessNode = mix(float(r), float(0.15), ck);
    return m;
  };
  // The shaft: white at the root, blanching into pale green.
  let s = mix(C(0.94, 0.025, 100), C(0.78, 0.11, 122), smoothstep(-0.02, 0.09, p.x));
  s = s.mul(sin(atan(p.z, p.y).mul(28)).mul(0.03).add(0.97));
  // Grit where the leaves part, and a brown root plate.
  s = mix(s, C(0.5, 0.05, 70), smoothstep(0.6, 0.8, nz(p.mul(40))).mul(smoothstep(0.03, 0.08, p.x)).mul(0.5));
  s = mix(s, C(0.55, 0.06, 70), smoothstep(-0.265, -0.28, p.x));
  // Blades: blue-green with fine ribs, paler where they leave the shaft.
  const l = uv();
  let b = C(0.46, 0.09, 155).mul(sin(l.y.mul(420)).mul(0.08).add(0.92).add(wob.mul(0.06)));
  b = mix(b, C(0.72, 0.11, 122), smoothstep(-0.06, -0.16, l.x));
  // A faint waxy bloom on the blade.
  b = mix(b, C(0.62, 0.05, 170), smoothstep(0.55, 0.8, nz(p.mul(12))).mul(0.3));
  // Roots: a dry, grey-tan beard.
  const r = C(0.62, 0.04, 75).mul(wob.mul(0.2).add(0.85));
  return { shaft: mk(s, 0.24), blade: mk(b, 0.32), root: mk(r, 0.7) };
}

export const thing: ThingModule = {
  id: 'leek',
  build() {
    const ck = uniform(0);
    const M = mats(ck);
    const shaftG = shaftGeo(), blades = [-1, 0, 1].map(bladeGeo), roots = rootGeos();
    const shaft = new Mesh(shaftG, M.shaft);
    const root = new Group();
    const leaves = blades.map((g, i) => {
      if (spikes.cook) {
        const pos = g.attributes.position, curled = pos.clone();
        for (let j = 0; j < pos.count; j++) {
          const x = pos.getX(j), u = Math.max(0, (x - 0.07) / 0.325);
          const bend = u * (1.9 + i * 0.48);
          const radius = 0.325 / (1.9 + i * 0.48);
          curled.setXYZ(j, x + radius * (Math.sin(bend) - bend),
            pos.getY(j) + radius * (1 - Math.cos(bend)) * (i === 1 ? 0.6 : 0.24),
            pos.getZ(j) + (1 - i) * radius * (1 - Math.cos(bend)) * 0.62);
        }
        g.morphAttributes.position = [curled];
      }
      return new Mesh(g, M.blade);
    });
    root.add(shaft, ...leaves, ...roots.map(g => new Mesh(g, M.root)));
    return {
      root,
      cook(t: number) {
        t = Math.min(Math.max(t, 0), 1);
        // Cooking swells the shaft by s.
        const k = (0.048 + 0.012 * t) / 0.048;
        shaft.scale.set(1, k, k);
        if (spikes.cook) leaves.forEach((leaf, i) => {
          leaf.morphTargetInfluences[0] = ss(0.16 + i * 0.09, 0.96, t);
        });
        ck.value = t;
      },
      dispose() {
        for (const g of [shaftG, ...blades, ...roots]) g.dispose();
        for (const m of Object.values(M)) m.dispose();
      },
    };
  },
};
