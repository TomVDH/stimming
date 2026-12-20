// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// A garlic bulb: eight cloves round a flat root plate.
// The bulb draws up into a twisted neck at +x.
// As sdGarlic and thingLook k 18 in index.html.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshPhysicalNodeMaterial } from 'three/webgpu';
import { float, mix, smoothstep, sin, cos, abs, pow, atan, clamp, uniform, positionLocal, mx_noise_float } from 'three/tsl';
import { lch, col3 } from './lib.ts';
import type { ThingModule } from './types.ts';
import { spikes } from '../spikes.ts';
import { bulbPaper } from './paper.ts';

type P = [number, number, number];
const C = (L: number, c: number, h: number) => col3(lch(L, c, h));
// Perlin noise, shifted toward the 0-to-1 range of noise3.
const nz = (p) => clamp(mx_noise_float(p).mul(0.75).add(0.5), 0, 1);

const ss = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
function sdEll(x: number, y: number, z: number, a: number, b: number, c: number) {
  const k0 = Math.hypot(x / a, y / b, z / c), k1 = Math.hypot(x / (a * a), y / (b * b), z / (c * c));
  return k0 * (k0 - 1) / Math.max(k1, 1e-6);
}
const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
// A round cone's signed distance, as sdRCone in index.html.
function sdRCone(px: number, py: number, pz: number, a: P, b: P, r1: number, r2: number) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const l2 = bx * bx + by * by + bz * bz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const ax = px - a[0], ay = py - a[1], az = pz - a[2];
  const y = ax * bx + ay * by + az * bz, z = y - l2;
  const qx = ax * l2 - bx * y, qy = ay * l2 - by * y, qz = az * l2 - bz * y;
  const x2 = qx * qx + qy * qy + qz * qz, y2 = y * y * l2, z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}

// The bulb's signed distance; s swells the cloves, not the neck.
function sd(x: number, y: number, z: number, s: number) {
  const a = Math.atan2(z, y);
  let d = sdEll(x + 0.005, y, z, 0.088 + s, 0.1 + s, 0.1 + s);
  // Deep seams between the cloves, fading toward the poles.
  const seam = 1 - Math.sqrt(Math.abs(Math.cos(4 * a + x * 3)));
  d += (0.009 + (spikes.cook ? s * 2 : 0)) * seam * ss(0.1, 0.06, Math.abs(x + 0.005));
  d = Math.max(d, -0.078 - x);
  // The neck: a tapering stalk of dry skin with a twist in it.
  d = smin(d, sdRCone(x, y, z, [0.05, 0, 0], [0.152, 0.004, 0], 0.04, 0.009), 0.045);
  d += 0.0014 * Math.sin(a * 10 + x * 60) * ss(0.06, 0.1, x);
  // The root plate, a low pad on the base.
  return smin(d, sdEll(x + 0.078, y, z, 0.008, 0.034, 0.034), 0.008);
}

// Rays leave a centre at polar angles from +x.
// Each ray stops where the distance turns positive.
// The rings crowd toward +x, where the neck is thin.
const CEN: P = [-0.005, 0, 0], RINGS = 72, SIDES = 96;
function hit(dx: number, dy: number, dz: number, s: number) {
  const f = (t: number) => sd(CEN[0] + dx * t, CEN[1] + dy * t, CEN[2] + dz * t, s);
  let lo = 0;
  for (let i = 1; i <= 40; i++) {
    const t = 0.2 * i / 40;
    if (f(t) > 0) {
      let hi = t;
      for (let k = 0; k < 16; k++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; }
      return (lo + hi) / 2;
    }
    lo = t;
  }
  return 0.2;
}
function shell(s: number) {
  const at = (th: number, ph: number): P => {
    const d = [Math.cos(th), Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph)], t = hit(d[0], d[1], d[2], s);
    return [CEN[0] + d[0] * t, CEN[1] + d[1] * t, CEN[2] + d[2] * t];
  };
  const rings: P[][] = [];
  for (let i = 1; i < RINGS; i++) {
    const r: P[] = [], th = Math.PI * Math.pow(i / RINGS, 1.35);
    for (let j = 0; j < SIDES; j++) r.push(at(th, j / SIDES * Math.PI * 2));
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

// Short root stubs on the plate.
function rootGeos(): BufferGeometry[] {
  return Array.from({ length: 7 }, (_, i) => {
    const b = i * 0.9 + 0.4 * Math.sin(i * 2.7), r = 0.012 + 0.012 * (i * 0.37 % 1), o: P = [-0.084, r * Math.cos(b), r * Math.sin(b)];
    return rcone(o, [o[0] - 0.012, o[1] + 0.004 * Math.cos(b), o[2] + 0.004 * Math.sin(b)], 0.0028, 0.0028);
  });
}

function mats(ck) {
  const p = positionLocal, a = atan(p.z, p.y), wob = nz(p.mul(40));
  // Papery white skin with fine veins that run pole to pole.
  let c = C(0.93, 0.02, 92).mul(sin(a.mul(60).add(wob.mul(4))).mul(0.05).add(0.95));
  // Violet streaks along the seams, strongest round the middle.
  const seam = float(1).sub(pow(abs(cos(a.mul(4).add(p.x.mul(3)))), 0.5));
  c = mix(c, C(0.66, 0.09, 330), smoothstep(0.35, 0.8, seam).mul(smoothstep(0.08, 0, abs(p.x.add(0.01)))).mul(nz(p.mul(30)).mul(0.5).add(0.5)));
  // Flaky patches where the outer skin has lifted catch more light.
  c = c.mul(smoothstep(0.6, 0.75, nz(p.mul(18))).mul(0.08).add(0.96));
  // The neck dries to straw; the root plate is dusty tan.
  c = mix(c, C(0.78, 0.05, 82), smoothstep(0.08, 0.15, p.x).mul(0.6));
  c = mix(c, C(0.62, 0.05, 72), smoothstep(-0.07, -0.082, p.x));
  const mk = (col, r: number) => {
    const m = new MeshPhysicalNodeMaterial({ metalness: 0 });
    m.colorNode = col;
    // Cooking glosses the bulb toward 0.2.
    m.roughnessNode = mix(float(r), float(0.2), ck);
    return m;
  };
  return { bulb: mk(c, 0.35), root: mk(C(0.6, 0.05, 75), 0.7) };
}

export const thing: ThingModule = {
  id: 'garlic',
  build() {
    SHELLS ??= { raw: shell(0), done: shell(0.012) };
    const ck = uniform(0);
    const M = mats(ck);
    const bulbG = morph(skin(SHELLS.raw.rings, SHELLS.raw.p0, SHELLS.raw.p1), skin(SHELLS.done.rings, SHELLS.done.p0, SHELLS.done.p1));
    const roots = rootGeos();
    const bulb = new Mesh(bulbG, M.bulb), root = new Group();
    const paper = spikes.cook ? bulbPaper(root, true) : null;
    root.add(bulb, ...roots.map(g => new Mesh(g, M.root)));
    return {
      root,
      cook(t: number) {
        t = Math.min(Math.max(t, 0), 1);
        // Cooking swells the cloves by s.
        bulb.morphTargetInfluences[0] = t;
        paper?.cook(t);
        ck.value = t;
      },
      dispose() {
        paper?.dispose();
        for (const g of [bulbG, ...roots]) g.dispose();
        M.bulb.dispose(); M.root.dispose();
      },
    };
  },
};
