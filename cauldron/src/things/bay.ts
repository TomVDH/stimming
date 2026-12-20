// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// A dried bay leaf: a lance-shaped blade with a wavy edge.
// It has a raised midrib and a short stalk.
// As sdBay and thingLook k 20 in index.html.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshPhysicalNodeMaterial } from 'three/webgpu';
import { mix, smoothstep, sin, abs, clamp, uniform, uv, positionLocal, mx_noise_float } from 'three/tsl';
import { lch, col3 } from './lib.ts';
import type { ThingModule } from './types.ts';
import { spikes } from '../spikes.ts';

type P = [number, number, number];
const C = (L: number, c: number, h: number) => col3(lch(L, c, h));
// Perlin noise, shifted toward the 0-to-1 range of noise3.
const nz = (p) => clamp(mx_noise_float(p).mul(0.75).add(0.5), 0, 1);
const ss = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

// Rings of points become a closed mesh with two poles.
// The winding turns outward by the volume sign.
function skin(rings: P[][], p0: P, p1: P, uvr?: [number, number][][]): BufferGeometry {
  const n = rings[0].length, R = rings.length, pos: number[] = [...p0], idx: number[] = [], uvs: number[] = uvr ? [0, 1] : [];
  rings.forEach((r, i) => r.forEach((v, j) => { pos.push(...v); if (uvr) uvs.push(...uvr[i][j]); }));
  pos.push(...p1);
  if (uvr) uvs.push(0, 1);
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

// The leaf frame q to the thing frame.
// In q the blade lies flat; the leaf twists, curls, folds and waves.
function place(x: number, y: number, z: number): P {
  // The leaf curls across and folds at the midrib.
  // The dry edge rises and falls.
  y += 0.9 * z * z + 0.12 * Math.abs(z) - 0.004;
  y += 0.005 * Math.sin(x * 48 + 1) * ss(0.02, 0.05, Math.abs(z));
  // A slow twist down its length.
  const c = Math.cos(0.9 * x), s = Math.sin(0.9 * x);
  return [x, c * y + s * z, -s * y + c * z];
}

// The half-width at x; a small nick is torn from the +z edge.
function bayW(x: number, z: number) {
  const u = Math.min(Math.max((x + 0.15) / 0.32, 0), 1);
  const w = 0.058 * Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.8)), 0), 0.9);
  return Math.max(w - (z >= 0 ? 0.012 * Math.exp(-((x - 0.05) ** 2) / 0.00015) : 0), 0.0004);
}

// The blade: half-thickness h, rounded at the edges.
// uv carries |z| and |z| over the half-width to the colour.
function bladeGeo(h: number): BufferGeometry {
  const rings: P[][] = [], uvr: [number, number][][] = [], K = 12, N = 90;
  for (let i = 1; i < N; i++) {
    const x = -0.15 + 0.32 * i / N, ring: P[] = [], ur: [number, number][] = [];
    for (let k = 0; k < 2 * K; k++) {
      const top = k <= K, f = top ? -1 + 2 * k / K : 1 - 2 * (k - K) / K;
      const W = bayW(x, f), z = W * f, y = h * Math.pow(Math.max(1 - f ** 6, 0), 0.5) * (top ? 1 : -1);
      const curl = spikes.cook ? (h - 0.0035) * f * f * (1.7 + 0.55 * Math.sin(38 * x)) : 0;
      ring.push(place(x, y + curl, z));
      ur.push([Math.abs(z), Math.abs(f)]);
    }
    rings.push(ring); uvr.push(ur);
  }
  return skin(rings, place(-0.15, 0, 0), place(0.17, 0, 0), uvr);
}

// A round cone in the leaf frame from a (radius r1) to b (radius r2).
function rcone(a: P, b: P, r1: number, r2: number, seg = 4, sides = 8, mid = 1): BufferGeometry {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(u[0], u[1], u[2]);
  for (let i = 0; i < 3; i++) u[i] /= L;
  // The cones here run along x, so y and z frame them.
  const ring = (cx: number, cy: number, cz: number, r: number) => Array.from({ length: sides }, (_, j) => {
    const t = j / sides * Math.PI * 2;
    return place(cx, cy + r * Math.cos(t), cz + r * Math.sin(t));
  });
  const at = (o: P, k: number): P => [o[0] + u[0] * k, o[1] + u[1] * k, o[2] + u[2] * k];
  const rings: P[][] = [];
  for (let i = 1; i <= seg; i++) { const q = i / seg * Math.PI / 2, c = at(a, -r1 * Math.cos(q)); rings.push(ring(...c, r1 * Math.sin(q))); }
  // Rings along the length let the cone follow the twist.
  for (let i = 1; i < mid; i++) { const f = i / mid, c = at(a, L * f); rings.push(ring(...c, r1 + (r2 - r1) * f)); }
  for (let i = seg; i >= 1; i--) { const q = i / seg * Math.PI / 2, c = at(b, r2 * Math.cos(q)); rings.push(ring(...c, r2 * Math.sin(q))); }
  return skin(rings, place(...at(a, -r1)), place(...at(b, r2)));
}

function mats(ck) {
  const p = positionLocal, l = uv(), z = l.x;
  // Dry sage-olive, matte, with a pale midrib and fine side veins.
  let c = C(0.56, 0.07, 118).mul(nz(p.mul(40)).mul(0.15).add(0.9));
  const vein = smoothstep(0.88, 0.98, sin(p.x.mul(120).sub(z.mul(160)))).mul(smoothstep(0.005, 0.012, z));
  c = mix(c, C(0.68, 0.05, 108), vein.mul(0.4));
  c = mix(c, C(0.74, 0.05, 105), smoothstep(0.008, 0.002, z));
  // Browned edges, a brown stalk end and a few dry spots.
  c = mix(c, C(0.48, 0.07, 78), smoothstep(0.75, 1, l.y).mul(0.6));
  const ends = (k) => {
    k = mix(k, C(0.45, 0.06, 70), smoothstep(-0.14, -0.16, p.x));
    k = mix(k, C(0.42, 0.06, 70), smoothstep(0.78, 0.9, nz(p.mul(35))).mul(0.6));
    return mix(k, C(0.42, 0.06, 95), ck.mul(0.5));
  };
  const blade = new MeshPhysicalNodeMaterial({ metalness: 0, roughness: 0.6 });
  blade.colorNode = ends(c);
  if (spikes.cook) {
    const fork = smoothstep(0.93, 1, sin(p.x.mul(310).add(z.mul(181))));
    blade.colorNode = mix(blade.colorNode, C(0.74, 0.08, 105), fork.mul(vein).mul(0.65));
    blade.roughnessNode = ck.mul(-0.44).add(0.6);
  }
  // The midrib is pale; the stalk browns as above.
  const rib = new MeshPhysicalNodeMaterial({ metalness: 0, roughness: 0.6 });
  rib.colorNode = ends(C(0.74, 0.05, 105));
  return { blade, rib };
}

export const thing: ThingModule = {
  id: 'bay',
  build() {
    const ck = uniform(0);
    const M = mats(ck);
    // Cooking thickens the blade by s.
    const bladeG = morph(bladeGeo(0.0035), bladeGeo(0.0035 + 0.012));
    // The midrib stands proud underneath and tapers to the tip; a short, woody stalk.
    const ribs = [rcone([-0.15, -0.002, 0], [0.15, -0.002, 0], 0.0055, 0.0015, 4, 8, 60), rcone([-0.19, -0.004, 0.004], [-0.148, -0.002, 0], 0.0045, 0.0055, 3, 8, 8)];
    const blade = new Mesh(bladeG, M.blade), root = new Group();
    root.add(blade, ...ribs.map(g => new Mesh(g, M.rib)));
    return {
      root,
      cook(t: number) {
        t = Math.min(Math.max(t, 0), 1);
        blade.morphTargetInfluences[0] = t;
        ck.value = t;
      },
      dispose() {
        for (const g of [bladeG, ...ribs]) g.dispose();
        M.blade.dispose(); M.rib.dispose();
      },
    };
  },
};
