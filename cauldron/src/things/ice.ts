// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// An absolute-zero cube: clear ice with a cloudy core and fine cracks.
// Spiky frost fur grows on its edges.
// A tray dimple sits on top.
// Cooking melts it smaller.
import { BoxGeometry, BufferGeometry, Group, Mesh, MeshPhysicalNodeMaterial, Vector3 } from 'three/webgpu';
import { Fn, float, vec3, fract, floor, dot, mix, clamp, max, min, uniform, positionGeometry } from 'three/tsl';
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
const ssc = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

// iceFrost on the CPU: frost fur, only near the edges.
function iceFrostc(x: number, y: number, z: number) {
  const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z);
  const edge = ssc(0.03, 0.05, ax + ay + az - Math.max(ax, ay, az));
  return edge * ssc(0.66, 0.86, noise3c(x * 110, y * 110, z * 110));
}
function sdRBox(x: number, y: number, z: number, b: number, r: number) {
  const qx = Math.abs(x) - b + r, qy = Math.abs(y) - b + r, qz = Math.abs(z) - b + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
}
function sdEll(x: number, y: number, z: number, rx: number, ry: number, rz: number) {
  const k0 = Math.hypot(x / rx, y / ry, z / rz), k1 = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return k0 * (k0 - 1) / Math.max(k1, 1e-6);
}
// sdIce at s = 0; cooking scales the mesh instead.
function sdIce(x: number, y: number, z: number) {
  const qx = x + 0.0015 * noise3c(x * 14, y * 14, z * 14), qy = y + 0.0015 * noise3c(x * 14 + 3, y * 14 + 3, z * 14 + 3), qz = z + 0.0015 * noise3c(x * 14 + 7, y * 14 + 7, z * 14 + 7);
  let d = sdRBox(qx, qy, qz, 0.052, 0.01);
  // The tray dimple on top.
  d = Math.max(d, -sdEll(x, y - 0.058, z, 0.03, 0.01, 0.03));
  return d - 0.0022 * iceFrostc(x, y, z);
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
  id: 'ice',
  build() {
    // A subdivided box spreads the vertices evenly over the faces.
    const geo = wrap(new BoxGeometry(1, 1, 1, 32, 32, 32), sdIce, 0.1);
    const t = uniform(0);
    const mat = new MeshPhysicalNodeMaterial({ transmission: 0.6, thickness: 0.06, ior: 1.31, roughness: 0.14, metalness: 0 });

    const p = positionGeometry, a = p.abs();
    const mx = max(max(a.x, a.y), a.z), sum = a.x.add(a.y).add(a.z);
    const mid = sum.sub(mx).sub(min(min(a.x, a.y), a.z));
    // The cloudy white core shows through at the middle of each face.
    const core = ss(0.04, 0, sum.sub(mx));
    // iceFrost on the GPU, plus a paler line along each edge.
    const fr2 = clamp(ss(0.03, 0.05, sum.sub(mx)).mul(ss(0.66, 0.86, noise3(p.mul(110)))).add(ss(0.042, 0.052, mid).mul(0.25)), 0, 1);
    mat.colorNode = Fn(() => {
      const white = col3(lch(0.98, 0.01, 230));
      let c = mix(col3(lch(0.9, 0.035, 222)), white, core.mul(0.7));
      // Cracks: thin bright planes through the block.
      const ck = max(ss(0.0015, 0, dot(p, vec3(0.6, 0.5, -0.62)).sub(0.012).abs()), ss(0.0012, 0, dot(p, vec3(-0.3, 0.9, 0.3)).add(0.018).abs()));
      c = mix(c, white, ck.mul(0.8));
      c = mix(c, col3(lch(0.97, 0.012, 240)), fr2);
      // Cooking deepens the colour a little, as shadeThing does.
      return mix(c, c.mul(vec3(0.92, 0.84, 0.76)), t.mul(t).mul(t.mul(-2).add(3)).mul(0.45));
    })();
    // Melting ice is wetter and glossier.
    mat.roughnessNode = mix(float(0.14), float(0.7), fr2).mul(t.mul(-0.3).add(1));
    // Light caught inside the ice, so it reads clear, not like stone.
    mat.emissiveNode = col3(lch(0.85, 0.05, 222)).mul(core.mul(0.12).add(0.16));

    const mesh = new Mesh(geo, mat);
    const root = new Group();
    root.add(mesh);
    return {
      root,
      cook(v: number) {
        t.value = v;
        // s = 0.012 * cook takes s off each half-side of 0.052.
        mesh.scale.setScalar((0.052 - 0.012 * v) / 0.052);
      },
      dispose() { geo.dispose(); mat.dispose(); },
    };
  },
};
