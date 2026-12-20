// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// A chilli: a creased red horn that hooks at the tip.
// A star-shaped green cap and a bent stem sit at -x.
// As sdChilli and thingLook k 19 in index.html.
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshPhysicalNodeMaterial } from 'three/webgpu';
import { float, vec3, mix, smoothstep, cos, atan, clamp, uniform, positionLocal, mx_noise_float } from 'three/tsl';
import { lch, col3 } from './lib.ts';
import type { ThingModule } from './types.ts';
import { spikes } from '../spikes.ts';

type P = [number, number, number];
const C = (L: number, c: number, h: number) => col3(lch(L, c, h));
// Perlin noise, shifted toward the 0-to-1 range of noise3.
const nz = (p) => clamp(mx_noise_float(p).mul(0.75).add(0.5), 0, 1);
const ss = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

// Rings of points become a mesh with one or two poles.
// A closed mesh turns its winding outward by its volume sign.
function skin(rings: P[][], p0: P, p1: P | null): BufferGeometry {
  const n = rings[0].length, R = rings.length, pos: number[] = [...p0], idx: number[] = [];
  for (const r of rings) for (const v of r) pos.push(...v);
  if (p1) pos.push(...p1);
  const last = pos.length / 3 - 1;
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < n; j++) {
    const j2 = (j + 1) % n, a = 1 + i * n + j, b = 1 + i * n + j2, c = a + n, d = b + n;
    idx.push(a, c, b, b, c, d);
  }
  for (let j = 0; j < n; j++) {
    const j2 = (j + 1) % n;
    idx.push(0, 1 + j, 1 + j2);
    if (p1) idx.push(1 + (R - 1) * n + j, last, 1 + (R - 1) * n + j2);
  }
  let v = 0;
  for (let k = 0; k < idx.length; k += 3) {
    const a = idx[k] * 3, b = idx[k + 1] * 3, c = idx[k + 2] * 3;
    v += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]);
  }
  if (p1 && v < 0) for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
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

// A round cone from a (radius r1) to b (radius r2).
function rcone(a: P, b: P, r1: number, r2: number, seg = 4, sides = 12): BufferGeometry {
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

// The centre line bends: p.z = -bend(x). A long, easy curve, and a hook at the very tip.
const bend = (x: number) => 1.1 * x * x - 0.03 + 0.07 * ss(0.08, 0.22, x) ** 2;

// The body: rings across x; s fattens the shoulders more than the tip.
function bodyGeo(s: number): BufferGeometry {
  const S = 30, xs: number[] = [];
  // The shoulder rounds off between x -0.185 and -0.15; its rings follow a quarter circle.
  for (let i = 1; i <= 12; i++) xs.push(-0.15 - 0.035 * Math.cos(i / 12 * Math.PI / 2));
  for (let i = 1; i < 96; i++) xs.push(-0.15 + 0.37 * i / 96);
  const rings = xs.map(x => {
    const t = Math.min(Math.max((x + 0.18) / 0.4, 0), 1), u = Math.min(Math.max((-0.15 - x) / 0.035, 0), 1);
    const r0 = (0.047 * Math.pow(1 - t, 0.62) + 0.003 + s * (1 - 0.6 * t)) * Math.sqrt(1 - u * u);
    return Array.from({ length: S }, (_, j) => {
      // Three soft creases run down the length.
      const a = j / S * Math.PI * 2, r = r0 * (1 + 0.07 * Math.cos(3 * a + t * 3) * ss(0, 0.15, t));
      const blister = spikes.cook ? s * 0.48 * Math.max(0, Math.sin(114 * x + a * 3) * Math.cos(a * 5 - 31 * x)) ** 2 * (1 - t) : 0;
      return [x, (r + blister) * Math.cos(a), (r + blister) * Math.sin(a) - bend(x)] as P;
    });
  });
  return skin(rings, [-0.185, 0, -bend(-0.185)], [0.2215, 0, -bend(0.22)]);
}

// The cap: an ellipsoid cup round the shoulder whose rim ends in five points.
// It is an open shell, so its material draws both sides.
function capGeo(): BufferGeometry {
  const S = 60, G = 10, rings: P[][] = [];
  for (let i = 1; i <= G; i++) {
    rings.push(Array.from({ length: S }, (_, j) => {
      const ca = j / S * Math.PI * 2, cut = Math.min(0.004 + 0.018 * (0.5 + 0.5 * Math.cos(5 * ca)), 0.0199);
      const g = Math.acos(-cut / 0.02) * i / G, r = 0.045 * Math.sin(g);
      return [-0.183 - 0.02 * Math.cos(g), r * Math.cos(ca), 0.03 + r * Math.sin(ca)] as P;
    }));
  }
  return skin(rings, [-0.203, 0, 0.03], null);
}

function mats(ck) {
  const p = positionLocal;
  // Glossy, deep red, darker in the creases and toward the tip.
  const bz = p.x.mul(p.x).mul(1.1).sub(0.03).add(smoothstep(0.08, 0.22, p.x).pow(2).mul(0.07));
  const crease = cos(atan(p.z.add(bz), p.y).mul(3).add(p.x.add(0.18).mul(7.5))).mul(0.5).add(0.5);
  let c = C(0.5, 0.21, 27).mul(nz(p.mul(vec3(6, 30, 30))).mul(0.08).add(0.92));
  c = c.mul(float(1).sub(float(1).sub(crease).mul(0.3)));
  c = mix(c, C(0.32, 0.15, 22), smoothstep(0.12, 0.21, p.x).mul(0.6));
  // Cap and stem: fresh green, browning at the cut end.
  let g = C(0.5, 0.13, 135).mul(nz(p.mul(40)).mul(0.15).add(0.9));
  g = mix(g, C(0.45, 0.07, 75), smoothstep(-0.25, -0.275, p.x));
  // Cooking darkens both by up to a tenth.
  const dim = float(1).sub(ck.mul(0.1));
  const body = new MeshPhysicalNodeMaterial({ metalness: 0, roughness: 0.09 });
  body.colorNode = c.mul(dim);
  if (spikes.cook) {
    const mottling = nz(p.mul(vec3(48, 85, 85))).add(ck.mul(0.4));
    const blister = smoothstep(0.83, 1, mottling).mul(smoothstep(0.18, 0.7, ck));
    body.colorNode = mix(body.colorNode, C(0.76, 0.17, 51), blister);
    body.roughnessNode = mix(float(0.09), float(0.39), blister);
  }
  const cap = new MeshPhysicalNodeMaterial({ metalness: 0, roughness: 0.4, side: DoubleSide });
  cap.colorNode = g.mul(dim);
  return { body, cap };
}

export const thing: ThingModule = {
  id: 'chilli',
  build() {
    const ck = uniform(0);
    const M = mats(ck);
    const bodyG = morph(bodyGeo(0), bodyGeo(0.012));
    // The stem: thick, bent, cut flat at the end.
    const parts = [capGeo(), rcone([-0.19, 0, 0.03], [-0.24, 0.012, 0.02], 0.012, 0.01), rcone([-0.24, 0.012, 0.02], [-0.275, 0.03, 0], 0.01, 0.009)];
    const body = new Mesh(bodyG, M.body), root = new Group();
    root.add(body, ...parts.map(g => new Mesh(g, M.cap)));
    return {
      root,
      cook(t: number) {
        t = Math.min(Math.max(t, 0), 1);
        // Cooking fattens the body by s.
        body.morphTargetInfluences[0] = t;
        ck.value = t;
      },
      dispose() {
        for (const g of [bodyG, ...parts]) g.dispose();
        M.body.dispose(); M.cap.dispose();
      },
    };
  },
};
