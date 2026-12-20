// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// A moonstone: a lumpy oval, a polished dome and a chipped base.
// It is milky, with a blue sheen that drifts across the dome.
import { BufferGeometry, Group, Mesh, MeshPhysicalNodeMaterial, SphereGeometry, Vector3 } from 'three/webgpu';
import { Fn, float, vec3, sin, cos, exp, fract, floor, dot, mix, clamp, time, positionGeometry } from 'three/tsl';
import { lch, col3 } from './lib.ts';
import type { ThingModule } from './types.ts';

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
// The two chip planes on the lower sides.
const C1 = new Vector3(0.6, -1, 0.3).normalize(), C2 = new Vector3(-0.5, -1, -0.6).normalize();
function sdStone(x: number, y: number, z: number) {
  // The dome is taller than the base.
  let d = sdEll(x, y, z, 0.066, y > 0 ? 0.04 : 0.024, 0.047);
  d += 0.003 * noise3c(x * 16, y * 16, z * 16) - 0.0015;
  // Chips: a flat base and two rough facets.
  d = Math.max(d, -(y + 0.02));
  d = Math.max(d, x * C1.x + y * C1.y + z * C1.z - 0.027);
  return Math.max(d, x * C2.x + y * C2.y + z * C2.z - 0.026);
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

export const thing: ThingModule = {
  id: 'stone',
  build() {
    const geo = wrap(new SphereGeometry(1, 80, 48), sdStone, 0.09);
    // A clear coat gives the dome its polish over the milky body.
    const mat = new MeshPhysicalNodeMaterial({ roughness: 0.05, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.08 });
    const p = positionGeometry;
    // The chipped base is rougher and a faint peach.
    const base = ss(0, -0.02, p.y);
    mat.colorNode = Fn(() => {
      const c = mix(col3(lch(0.86, 0.02, 250)), col3(lch(0.76, 0.035, 60)), base.mul(0.7));
      // Fine layered cracks inside, all running one way.
      const cl = ss(0.08, 0, fract(dot(p, vec3(0.8, 0.2, 0.55)).mul(70)).sub(0.5).abs().sub(0.42));
      return mix(c, col3(lch(0.95, 0.01, 250)), cl.mul(ss(0.5, 0.7, noise3(p.mul(20)))).mul(0.6));
    })();
    mat.roughnessNode = mix(float(0.05), float(0.45), base);
    // A blue sheen that drifts slowly across the dome.
    const gc = vec3(sin(time.mul(0.4)).mul(0.028), 0.032, cos(time.mul(0.33)).mul(0.02));
    const dq = p.sub(gc);
    mat.emissiveNode = col3(lch(0.74, 0.14, 240)).mul(exp(dot(dq, dq).div(-0.0008)).mul(0.9).add(0.12)).mul(float(1).sub(base));
    const root = new Group();
    root.add(new Mesh(geo, mat));
    return {
      root,
      // The moonstone does not cook.
      cook() {},
      animate(b, dt, w) {
        const current = Math.min(1, Math.hypot(b.vx, b.vz));
        root.position.y = w.reduced ? 0 : current * 0.085;
        root.rotation.z = w.reduced ? 0 : current * Math.sin(b.age * 2) * 0.48;
      },
      dispose() { geo.dispose(); mat.dispose(); },
    };
  },
};
