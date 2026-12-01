// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// A rain cloud: a heaped cumulus with a flat dark base.
// Its surface churns slowly.
import { BufferGeometry, Group, Mesh, MeshPhysicalNodeMaterial, SphereGeometry, Vector3 } from 'three/webgpu';
import { Fn, float, vec3, fract, floor, dot, mix, clamp, max, time, positionGeometry, normalGeometry } from 'three/tsl';
import { lch, col3 } from './lib.ts';
import type { ThingModule } from './types.ts';

// The billows: centre and radius, as CLOUD_B in index.html.
const CLOUD_B = [[0, 0.04, 0, 0.07], [0.07, 0.03, 0.03, 0.055], [-0.075, 0.02, -0.01, 0.055],
  [0.02, 0.025, 0.07, 0.05], [-0.03, 0.03, -0.065, 0.05], [0.035, 0.075, -0.02, 0.045],
  [-0.04, 0.065, 0.03, 0.04], [0.11, 0, -0.03, 0.04], [-0.11, 0, 0.035, 0.038]];

// CPU noise3 as in index.html: value noise, 0 to 1.
const fr = (x: number) => x - Math.floor(x);
function hash13c(x: number, y: number, z: number) {
  x = fr(x * 0.1031); y = fr(y * 0.1031); z = fr(z * 0.1031);
  const d = x * (z + 31.32) + y * (y + 31.32) + z * (x + 31.32);
  return fr((x + y + 2 * d) * (z + d));
}
function noise3c(x: number, y: number, z: number) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const h = (a: number, b: number, c: number) => hash13c(ix + a, iy + b, iz + c);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(l(l(h(0, 0, 0), h(1, 0, 0), fx), l(h(0, 1, 0), h(1, 1, 0), fx), fy), l(l(h(0, 0, 1), h(1, 0, 1), fx), l(h(0, 1, 1), h(1, 1, 1), fx), fy), fz);
}
function sdEll(x: number, y: number, z: number, rx: number, ry: number, rz: number) {
  const k0 = Math.hypot(x / rx, y / ry, z / rz), k1 = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return k0 * (k0 - 1) / Math.max(k1, 1e-6);
}
function smin(a: number, b: number, k: number) { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }
// cloudPuff at time 0 on the CPU.
const puffc = (x: number, y: number, z: number) => 0.004 * noise3c(x * 22, y * 22, z * 22) + 0.0015 * noise3c(x * 50, y * 50, z * 50);
function sdCloud(x: number, y: number, z: number) {
  let d = sdEll(x, y, z, 0.13, 0.045, 0.1);
  for (const [bx, by, bz, br] of CLOUD_B) d = smin(d, Math.hypot(x - bx, y - by, z - bz) - br, 0.012);
  d -= puffc(x, y, z) - 0.002;
  // The base is flat and a little ragged.
  return Math.max(d, -y - 0.032 - 0.004 * noise3c(x * 20, y * 20, z * 20));
}

// Moves each vertex along its ray onto the surface.
// Normals come from the gradient of d.
function wrap(g: BufferGeometry, d: (x: number, y: number, z: number) => number, R: number) {
  const pos = g.attributes.position, nrm = g.attributes.normal, e = 1e-4;
  for (let i = 0; i < pos.count; i++) {
    const v = new Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).normalize();
    let t = R;
    for (let j = 0; j < 96; j++) { const s = d(v.x * t, v.y * t, v.z * t); t -= s * 0.6; if (Math.abs(s) < 1e-6) break; }
    const x = v.x * t, y = v.y * t, z = v.z * t;
    pos.setXYZ(i, x, y, z);
    const n = new Vector3(d(x + e, y, z) - d(x - e, y, z), d(x, y + e, z) - d(x, y - e, z), d(x, y, z + e) - d(x, y, z - e)).normalize();
    nrm.setXYZ(i, n.x, n.y, n.z);
  }
  pos.needsUpdate = true; nrm.needsUpdate = true;
  g.computeBoundingSphere();
  return g;
}

// GPU noise3 as in index.html.
const ss = (a, b, x) => { const t = clamp(float(x).sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
const hash13 = (p) => { const q = fract(p.mul(0.1031)); const r = q.add(dot(q, q.zyx.add(31.32))); return fract(r.x.add(r.y).mul(r.z)); };
const noise3 = Fn(([p]) => {
  const i = floor(p), f0 = fract(p), f = f0.mul(f0).mul(f0.mul(-2).add(3));
  const h = (x, y, z) => hash13(i.add(vec3(x, y, z)));
  return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), f.x), mix(h(0, 1, 0), h(1, 1, 0), f.x), f.y),
    mix(mix(h(0, 0, 1), h(1, 0, 1), f.x), mix(h(0, 1, 1), h(1, 1, 1), f.x), f.y), f.z);
});
// cloudPuff on the GPU: two noises that drift slowly in time.
const puff = (p, tm) => { const o = vec3(0, tm.mul(0.04), 0); return noise3(p.mul(22).add(o)).mul(0.004).add(noise3(p.mul(50).sub(o)).mul(0.0015)); };

export const thing: ThingModule = {
  id: 'cloud',
  build() {
    const geo = wrap(new SphereGeometry(1, 128, 64), sdCloud, 0.2);
    const mat = new MeshPhysicalNodeMaterial({ roughness: 0.95, metalness: 0 });
    const p = positionGeometry;
    // The mesh holds the puff at time 0.
    // The churn adds the drift since then.
    mat.positionNode = p.add(normalGeometry.mul(puff(p, time).sub(puff(p, float(0)))));
    const hgt = ss(-0.035, 0.1, p.y);
    mat.colorNode = Fn(() => {
      // Bright tops, slate-blue below, darker in the folds.
      let c = mix(col3(lch(0.62, 0.02, 255)), col3(lch(0.97, 0.006, 80)), max(hgt, 1e-5).pow(0.6));
      c = c.mul(float(1).sub(ss(0.005, 0.0015, puff(p, time)).mul(0.12)));
      // The heavy middle of the base is darkest.
      return c.mul(float(1).sub(ss(0, -0.032, p.y).mul(ss(0.12, 0.03, p.xz.length())).mul(0.3)));
    })();
    // Light scatters through the thin edges, so it never reads as solid.
    mat.emissiveNode = col3(lch(0.85, 0.01, 250)).mul(hgt.mul(0.12));
    const root = new Group();
    root.add(new Mesh(geo, mat));
    return {
      root,
      // The rain cloud does not cook.
      cook() {},
      dispose() { geo.dispose(); mat.dispose(); },
    };
  },
};
