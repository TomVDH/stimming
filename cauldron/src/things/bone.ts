// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Bone, as sdBone: a bowed thigh bone along x, the ball head at +x, two knuckles at -x.
// The skin is cast from the signed distance itself, so the blends match the old look.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardNodeMaterial, Uint32BufferAttribute, Vector3 } from 'three/webgpu';
import { abs, clamp, float, mix, mx_noise_float, positionLocal, sin, step, uniform, vec3 } from 'three/tsl';
import { col3, lch } from './lib.ts';
import type { ThingModule } from './types.ts';

// Smoothstep that also runs downhill when e0 > e1, as GLSL does.
const sst = (e0, e1, x) => { const t = clamp(float(x).sub(e0).div(e1 - e0), 0, 1); return t.mul(t).mul(float(3).sub(t.mul(2))); };

// ---- Signed distance maths on the CPU, as in index.html ----
const fract = (v) => v - Math.floor(v);
function hash13(x, y, z) {
  x = fract(x * 0.1031); y = fract(y * 0.1031); z = fract(z * 0.1031);
  const d = x * (z + 31.32) + y * (y + 31.32) + z * (x + 31.32);
  x += d; y += d; z += d;
  return fract((x + y) * z);
}
function noise3(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const h = (a, b, c) => hash13(ix + a, iy + b, iz + c), l = (a, b, t) => a + (b - a) * t;
  return l(l(l(h(0, 0, 0), h(1, 0, 0), fx), l(h(0, 1, 0), h(1, 1, 0), fx), fy), l(l(h(0, 0, 1), h(1, 0, 1), fx), l(h(0, 1, 1), h(1, 1, 1), fx), fy), fz);
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smoothstepJ = (e0, e1, x) => { const t = Math.min(Math.max((x - e0) / (e1 - e0), 0), 1); return t * t * (3 - 2 * t); };
function sdEll(x, y, z, rx, ry, rz) {
  const k0 = Math.hypot(x / rx, y / ry, z / rz), k1 = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return k0 * (k0 - 1) / Math.max(k1, 1e-6);
}
function sdCap(x, y, z, a, b, r) {
  const px = x - a[0], py = y - a[1], pz = z - a[2], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const h = Math.min(Math.max((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0), 1);
  return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - r;
}
function sdRCone(x, y, z, a, b, r1, r2) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const l2 = bx * bx + by * by + bz * bz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const px = x - a[0], py = y - a[1], pz = z - a[2];
  const yy = px * bx + py * by + pz * bz, zz = yy - l2;
  const qx = px * l2 - bx * yy, qy = py * l2 - by * yy, qz = pz * l2 - bz * yy;
  const x2 = qx * qx + qy * qy + qz * qz, y2 = yy * yy * l2, z2 = zz * zz * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(zz) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(yy) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - r1;
}

// A closed skin on the surface sd = 0, cast out from the segment a to b.
// Rays leave the segment square to it, and fan round each end as a cap.
// The segment must stay inside the solid.
function wrap(sd, a, b, o) {
  const A = new Vector3(...a), B = new Vector3(...b);
  const u = B.clone().sub(A).normalize();
  const up = Math.abs(u.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
  const w = new Vector3().crossVectors(u, up).normalize(), v = new Vector3().crossVectors(w, u);
  const rows = [];
  for (let k = 0; k < o.cap; k++) rows.push([A, Math.PI / 2 * k / o.cap]);
  for (let i = 0; i <= o.along; i++) rows.push([A.clone().lerp(B, i / o.along), Math.PI / 2]);
  for (let k = 1; k <= o.cap; k++) rows.push([B, Math.PI / 2 + Math.PI / 2 * k / o.cap]);
  const S = o.sides, n = rows.length * (S + 1);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  const d = new Vector3(), e = 1e-4;
  let vi = 0;
  for (const [O, beta] of rows) for (let j = 0; j <= S; j++) {
    const th = j / S * Math.PI * 2, sb = Math.sin(beta);
    d.copy(u).multiplyScalar(-Math.cos(beta)).addScaledVector(v, sb * Math.cos(th)).addScaledVector(w, sb * Math.sin(th));
    const f = (t) => sd(O.x + d.x * t, O.y + d.y * t, O.z + d.z * t);
    let t0 = 0, t1 = 0, s = f(0);
    if (s < 0) {
      while (t1 < o.reach) { t0 = t1; t1 += Math.max(-s * 0.7, 2e-4); s = f(t1); if (s >= 0) break; }
      for (let it = 0; it < 14; it++) { const m = (t0 + t1) / 2; if (f(m) < 0) t0 = m; else t1 = m; }
    }
    const t = (t0 + t1) / 2, x = O.x + d.x * t, y = O.y + d.y * t, z = O.z + d.z * t;
    let gx = sd(x + e, y, z) - sd(x - e, y, z), gy = sd(x, y + e, z) - sd(x, y - e, z), gz = sd(x, y, z + e) - sd(x, y, z - e);
    const gl = Math.hypot(gx, gy, gz);
    if (gl > 1e-9) { gx /= gl; gy /= gl; gz /= gl; } else { gx = d.x; gy = d.y; gz = d.z; }
    pos.set([x, y, z], vi * 3); nor.set([gx, gy, gz], vi * 3); vi++;
  }
  const idx = [];
  for (let r = 0; r < rows.length - 1; r++) for (let j = 0; j < S; j++) {
    const p0 = r * (S + 1) + j, p1 = p0 + S + 1, p2 = p0 + 1, p3 = p1 + 1;
    idx.push(p0, p2, p1, p2, p3, p1);
  }
  return { pos, nor, idx: new Uint32Array(idx) };
}
const toGeo = (m) => {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(m.pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(m.nor, 3));
  g.setIndex(new Uint32BufferAttribute(m.idx, 1));
  return g;
};

// ---- The bone ----
function sdBone(x, y, z) {
  // The shaft bows: its middle sits 0.006 lower than its ends.
  const by = y + 0.006 * (1 - x * x / 0.017);
  let d = sdRCone(x, by, z, [0, 0, 0], [0.12, 0, 0], 0.016, 0.024);
  d = smin(d, sdRCone(x, by, z, [0, 0, 0], [-0.115, 0, 0], 0.016, 0.026), 0.01);
  // The head end: a neck out to a ball, and a rough knob beside it.
  d = smin(d, sdCap(x, y, z, [0.11, 0, 0], [0.14, 0.004, 0.03], 0.017), 0.015);
  d = smin(d, Math.hypot(x - 0.148, y - 0.006, z - 0.038) - 0.03, 0.012);
  d = smin(d, sdEll(x - 0.135, y - 0.002, z + 0.014, 0.03, 0.026, 0.024), 0.018);
  // The knee end: two knuckles of unequal size, split by a notch.
  d = smin(d, sdEll(x + 0.14, y + 0.004, z - 0.022, 0.03, 0.03, 0.026), 0.02);
  d = smin(d, sdEll(x + 0.138, y + 0.002, z + 0.022, 0.028, 0.026, 0.024), 0.02);
  d = Math.max(d, -sdEll(x + 0.17, y + 0.02, z, 0.03, 0.02, 0.007));
  // Fine pits on the ends, where the bone is spongy.
  return d + 0.0015 * noise3(x * 90, y * 90, z * 90) * smoothstepJ(0.1, 0.14, Math.abs(x));
}

// The skin is the same for every bone: cast it once.
let skin = null;

const n3 = (v) => mx_noise_float(v).mul(0.5).add(0.5);

export const thing: ThingModule = {
  id: 'bone',
  build() {
    skin ??= wrap(sdBone, [-0.14, -0.003, 0], [0.14, 0.004, 0.012], { along: 72, cap: 16, sides: 44, reach: 0.12 });
    const geo = toGeo(skin);

    // Old ivory with a fine grain along it, yellower and pitted at the ends.
    const p = positionLocal, ck = uniform(0);
    const ends = sst(0.09, 0.15, abs(p.x));
    const soak = uniform(0);
    let c = col3(lch(0.88, 0.035, 85)).mul(float(0.95).add(sin(p.z.mul(300).add(n3(p.mul(40)).mul(4))).mul(0.05)));
    c = mix(c, col3(lch(0.74, 0.06, 78)), ends.mul(float(0.4).add(n3(p.mul(60)).mul(0.4))));
    // A few brown stains and one hairline crack on the underside of the shaft.
    c = mix(c, col3(lch(0.6, 0.06, 65)), sst(0.62, 0.75, n3(p.mul(14).add(3))).mul(0.5));
    const crack = sst(0.004, 0, abs(p.z.sub(sin(p.x.mul(60)).mul(0.01)).sub(0.004))).mul(step(p.y, 0)).mul(step(abs(p.x.add(0.03)), 0.05));
    c = c.mul(float(1).sub(crack.mul(0.5)));
    // Cooking deepens the colour and glosses the surface.
    const mat = new MeshStandardNodeMaterial({ metalness: 0 });
    const pores = sst(0.57, 0.76, n3(p.mul(235))).mul(ends).mul(soak);
    mat.colorNode = mix(c, col3(lch(0.44, 0.07, 45)), pores).mul(mix(vec3(1, 1, 1), vec3(0.92, 0.84, 0.76), ck.mul(0.45)));
    mat.roughnessNode = mix(float(0.45), float(0.7), ends).mul(mix(float(1), float(0.7), ck));

    const root = new Group();
    root.add(new Mesh(geo, mat));
    return {
      root,
      animate(b, dt, w) {
        soak.value = Math.min(1, soak.value + dt * (0.02 + 0.11 * w.heat));
      },
      cook(t) { const s = Math.min(Math.max(t, 0), 1); ck.value = s * s * (3 - 2 * s); },
      dispose() { geo.dispose(); mat.dispose(); },
    };
  },
};
