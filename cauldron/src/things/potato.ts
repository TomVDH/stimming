// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// A potato: a lumpy egg with shallow eyes and two pale sprouts.
// As sdPotato and thingLook k 16 in index.html.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshPhysicalNodeMaterial } from 'three/webgpu';
import { float, vec3, mix, smoothstep, pow, abs, max, dot, length, normalize, clamp, uniform, positionLocal, mx_noise_float } from 'three/tsl';
import { lch, col3 } from './lib.ts';
import type { ThingModule } from './types.ts';
import { spikes } from '../spikes.ts';

type P = [number, number, number];
const C = (L: number, c: number, h: number) => col3(lch(L, c, h));
// Perlin noise, shifted toward the 0-to-1 range of noise3.
const nz = (p) => clamp(mx_noise_float(p).mul(0.75).add(0.5), 0, 1);

// Value noise, as noise3 in index.html.
const fract = (x: number) => x - Math.floor(x);
function hash13(x: number, y: number, z: number) {
  x = fract(x * 0.1031); y = fract(y * 0.1031); z = fract(z * 0.1031);
  const d = x * (z + 31.32) + y * (y + 31.32) + z * (x + 31.32);
  x += d; y += d; z += d;
  return fract((x + y) * z);
}
function noise3(x: number, y: number, z: number) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const s = (f: number) => f * f * (3 - 2 * f);
  const fx = s(x - ix), fy = s(y - iy), fz = s(z - iz);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const h = (i: number, j: number, k: number) => hash13(ix + i, iy + j, iz + k);
  return l(l(l(h(0, 0, 0), h(1, 0, 0), fx), l(h(0, 1, 0), h(1, 1, 0), fx), fy), l(l(h(0, 0, 1), h(1, 0, 1), fx), l(h(0, 1, 1), h(1, 1, 1), fx), fy), fz);
}
const ss = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
function sdEll(x: number, y: number, z: number, a: number, b: number, c: number) {
  const k0 = Math.hypot(x / a, y / b, z / c), k1 = Math.hypot(x / (a * a), y / (b * b), z / (c * c));
  return k0 * (k0 - 1) / Math.max(k1, 1e-6);
}
const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

const EYE: P[] = [[0.92, 0.3, 0.25], [0.2, 0.75, 0.62], [-0.35, 0.55, -0.76], [-0.9, -0.2, 0.39], [0.4, -0.6, -0.69], [0.15, 0.95, -0.27]].map(v => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l] as P;
});

// The body's signed distance; the eye brows are too fine for the mesh and stay out.
function sd(x: number, y: number, z: number, s: number) {
  let d = smin(sdEll(x - 0.02, y, z, 0.13 + s, 0.092 + s, 0.1 + s), sdEll(x + 0.075, y - 0.006, z - 0.012, 0.085 + s, 0.084 + s, 0.09 + s), 0.06);
  d += 0.012 * (noise3(x * 6 + 1.7, y * 6 + 1.7, z * 6 + 1.7) - 0.5) + 0.003 * (noise3(x * 22, y * 22, z * 22) - 0.5);
  const nx = x / 0.15, ny = y / 0.1, nzz = z / 0.11, nl = Math.hypot(nx, ny, nzz) || 1;
  let pit = 0;
  for (const e of EYE) pit = Math.max(pit, ss(0.991, 0.999, (nx * e[0] + ny * e[1] + nzz * e[2]) / nl));
  return d + 0.005 * pit;
}

// Rays leave a centre at polar angles from +x.
// Each ray stops where the distance turns positive.
const CEN: P = [-0.01, 0.003, 0.005], RINGS = 64, SIDES = 96;
function hit(dx: number, dy: number, dz: number, s: number) {
  const f = (t: number) => sd(CEN[0] + dx * t, CEN[1] + dy * t, CEN[2] + dz * t, s);
  let lo = 0;
  for (let i = 1; i <= 28; i++) {
    const t = 0.22 * i / 28;
    if (f(t) > 0) {
      let hi = t;
      for (let k = 0; k < 16; k++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; }
      return (lo + hi) / 2;
    }
    lo = t;
  }
  return 0.22;
}
function shell(s: number) {
  const at = (th: number, ph: number): P => {
    const d = [Math.cos(th), Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph)], t = hit(d[0], d[1], d[2], s);
    return [CEN[0] + d[0] * t, CEN[1] + d[1] * t, CEN[2] + d[2] * t];
  };
  const rings: P[][] = [];
  for (let i = 1; i < RINGS; i++) {
    const r: P[] = [];
    for (let j = 0; j < SIDES; j++) r.push(at(Math.PI * i / RINGS, j / SIDES * Math.PI * 2));
    rings.push(r);
  }
  return { rings, p0: at(0, 0), p1: at(Math.PI, 0) };
}
// The shells cost some time, so the module makes them once.
let SHELLS: { raw: ReturnType<typeof shell>; done: ReturnType<typeof shell> } | null = null;

// Rings of points become a closed mesh with two poles.
// The winding turns outward by the volume sign.
function skin(rings: P[][], p0: P, p1: P): BufferGeometry {
  const n = rings[0].length, R = rings.length, pos: number[] = [...p0], idx: number[] = [];
  for (const r of rings) for (const v of r) pos.push(...v);
  pos.push(...p1);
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
function rcone(a: P, b: P, r1: number, r2: number, seg = 5, sides = 10): BufferGeometry {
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

function mats(pale) {
  const p = positionLocal, wob = nz(p.mul(40));
  // Russet skin: a fine raised net of paler lines.
  let c = C(0.72, 0.065, 80).mul(wob.mul(0.12).add(0.92));
  const net = pow(float(1).sub(abs(nz(p.mul(38)).mul(2).sub(1))), 10);
  c = mix(c, C(0.72, 0.06, 75), net.mul(0.5));
  // Small pale pores and dark patches of dry earth.
  c = mix(c, C(0.8, 0.04, 80), smoothstep(0.78, 0.86, nz(p.mul(110))).mul(0.6));
  const dirt = smoothstep(0.62, 0.78, nz(p.mul(7).add(4)));
  c = mix(c, C(0.45, 0.05, 62), dirt.mul(0.4));
  // The eye pits are a little darker.
  const nd = normalize(p.div(vec3(0.15, 0.1, 0.11)));
  let pit = float(0);
  for (const e of EYE) pit = max(pit, smoothstep(0.991, 0.999, dot(nd, vec3(...e))));
  c = mix(c, C(0.48, 0.06, 62), pit.mul(0.8));
  // Cooked, it turns pale and floury.
  const body = new MeshPhysicalNodeMaterial({ metalness: 0 });
  body.colorNode = mix(c, C(0.84, 0.07, 88), pale);
  body.roughnessNode = mix(float(0.5), float(0.75), dirt);
  if (spikes.cook) {
    const split = abs(p.z.sub(p.y.mul(0.65)).add(nz(p.mul(48)).sub(0.5).mul(0.076)).add(p.x.mul(0.24)));
    const width = pale.mul(0.024).sub(abs(p.x).mul(0.09));
    const open = smoothstep(0, 0.003, width.sub(split));
    const lip = smoothstep(0, 0.004, width.add(0.004).sub(split)).mul(smoothstep(0, 0.1, pale));
    const starch = C(0.96, 0.054, 93).mul(nz(p.mul(260)).mul(0.24).add(0.8));
    body.colorNode = mix(mix(body.colorNode, C(0.46, 0.07, 54), lip), starch, open);
  }
  // Sprouts: pale green-white, blushed lilac at the tip.
  const sprout = new MeshPhysicalNodeMaterial({ metalness: 0, roughness: 0.35 });
  sprout.colorNode = mix(mix(C(0.86, 0.05, 120), C(0.72, 0.08, 330), smoothstep(0.1, 0.16, length(p))), C(0.84, 0.07, 88), pale);
  return { body, sprout };
}

export const thing: ThingModule = {
  id: 'potato',
  build() {
    SHELLS ??= { raw: shell(0), done: shell(0.012) };
    const pale = uniform(0);
    const body = morph(skin(SHELLS.raw.rings, SHELLS.raw.p0, SHELLS.raw.p1), skin(SHELLS.done.rings, SHELLS.done.p0, SHELLS.done.p1));
    // Two eyes have pushed out short sprouts; they sit on the raw skin.
    const sprouts = [0, 1].map(i => {
      const n = EYE[i], o: P = [n[0] * 0.15 * 0.92, n[1] * 0.1 * 0.92, n[2] * 0.11 * 0.92];
      return rcone(o, [o[0] + n[0] * 0.014 + 0.006, o[1] + n[1] * 0.014 + 0.004, o[2] + n[2] * 0.014], 0.009, 0.006);
    });
    const M = mats(pale);
    const root = new Group(), mesh = new Mesh(body, M.body);
    root.add(mesh, ...sprouts.map(g => new Mesh(g, M.sprout)));
    return {
      root,
      cook(t: number) {
        t = Math.min(Math.max(t, 0), 1);
        // Cooking swells the body by s.
        mesh.morphTargetInfluences[0] = t;
        pale.value = ss(0.3, 1, t) * 0.6;
      },
      dispose() {
        body.dispose();
        for (const g of sprouts) g.dispose();
        M.body.dispose(); M.sprout.dispose();
      },
    };
  },
};
