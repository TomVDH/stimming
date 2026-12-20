// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Mandrake, as sdMandrake: a gnarled forked root shaped like a little man, head at +x.
// Face up: two deep eye pits and a wide-open mouth. A rosette of crinkled leaves.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardNodeMaterial, DoubleSide, Quaternion, Uint32BufferAttribute, Vector3 } from 'three/webgpu';
import { abs, atan, clamp, float, fract as tfract, length, mix, mx_noise_float, positionLocal, sin, uniform, vec3 } from 'three/tsl';
import { col3, latheX, lch } from './lib.ts';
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

// A rounded cone from a to b, radii r1 to r2, as a lathe along the segment.
function rconeGeo(a, b, r1, r2, rings = 20, sides = 14) {
  const A = new Vector3(...a), B = new Vector3(...b), L = A.distanceTo(B);
  const r = (x) => x < 0 ? Math.sqrt(Math.max(r1 * r1 - x * x, 0)) : x > L ? Math.sqrt(Math.max(r2 * r2 - (x - L) ** 2, 0)) : r1 + (r2 - r1) * x / L;
  const g = latheX(r, -r1, L + r2, rings, sides);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), B.clone().sub(A).normalize()));
  g.translate(A.x, A.y, A.z);
  return g;
}

// ---- The mandrake ----
// The root, head and face; legs and arms are their own cones.
function sdRoot(x, y, z) {
  let d = sdRCone(x, y, z, [-0.035, 0, 0], [0.06, 0.002, 0], 0.042, 0.054);
  d = smin(d, sdEll(x - 0.105, y - 0.006, z, 0.048, 0.044, 0.046), 0.025);
  // Ring creases across the root, and a few warty knots.
  d += 0.0018 * Math.sin(x * 150 + 3 * noise3(x * 30, y * 30, z * 30)) * smoothstepJ(0.13, 0.08, x);
  d -= 0.004 * smoothstepJ(0.62, 0.8, noise3(x * 34, y * 34, z * 34));
  // The face: eye pits and a screaming mouth, cut into the top of the head.
  d = Math.max(d, -(Math.hypot(x - 0.118, y - 0.046, Math.abs(z) - 0.019) - 0.011));
  return Math.max(d, -sdEll(x - 0.083, y - 0.042, z, 0.014, 0.012, 0.01));
}
let skin = null;

// One leaf blade fanned at angle ang from the crown: a thin crinkled sheet.
function leafGeo(i) {
  const ang = -1 + i * 0.5, len = 0.05 - 0.008 * Math.abs(i - 2), W = 0.019 - 0.002 * Math.abs(i - 2);
  const rise = 0.18 + 0.06 * Math.sin(i * 2.3), c = Math.cos(ang), s = Math.sin(ang);
  const NU = 28, NV = 8, pos = [], idx = [];
  for (let a = 0; a <= NU; a++) {
    const bx = 2 * len * a / NU, w = W * Math.sqrt(Math.max(1 - ((bx - len) / len) ** 2, 0));
    for (let b = 0; b <= NV; b++) {
      const bz = w * (2 * b / NV - 1);
      // It arches up, then droops, and ripples across.
      const by = rise * bx - 1.4 * bx * bx + 0.0035 * Math.sin(bx * 110 + bz * 70 + i);
      pos.push(0.145 + c * bx + s * bz, 0.01 + by, -s * bx + c * bz);
    }
  }
  for (let a = 0; a < NU; a++) for (let b = 0; b < NV; b++) {
    const p0 = a * (NV + 1) + b, p1 = p0 + NV + 1;
    idx.push(p0, p0 + 1, p1, p0 + 1, p1 + 1, p1);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const n3 = (v) => mx_noise_float(v).mul(0.5).add(0.5);

export const thing: ThingModule = {
  id: 'mandrake',
  build() {
    skin ??= wrap(sdRoot, [-0.06, 0, 0], [0.12, 0.006, 0], { along: 72, cap: 16, sides: 56, reach: 0.12 });
    const geos = [toGeo(skin)];
    for (const sg of [1, -1]) {
      // Two legs fork from the crotch, bend at the knee and taper to hair roots.
      const hip = [-0.035, 0, 0.018 * sg], knee = [-0.12, 0.004 * sg, 0.046 * sg], foot = [-0.19, -0.01 + 0.006 * sg, 0.032 * sg];
      geos.push(rconeGeo(hip, knee, 0.026, 0.016), rconeGeo(knee, foot, 0.016, 0.004));
      // A stubby arm reaches out and down from the chest.
      geos.push(rconeGeo([0.04, 0.004, 0.04 * sg], [0, -0.004 * sg, 0.088 * sg], 0.014, 0.004));
    }
    const leaves = [0, 1, 2, 3, 4].map(leafGeo);

    const p = positionLocal, ck = uniform(0);
    const tint = mix(vec3(1, 1, 1), vec3(0.92, 0.84, 0.76), ck.mul(0.45));
    const gloss = mix(float(1), float(0.7), ck);

    // An earthy brown root, darker in its creases, with dirt clinging on.
    const cr = sin(p.x.mul(150).add(n3(p.mul(30)).mul(3))).mul(sst(0.13, 0.08, p.x));
    let c = col3(lch(0.58, 0.07, 66)).mul(float(0.92).add(cr.mul(0.08))).mul(float(0.85).add(n3(p.mul(22)).mul(0.25)));
    c = mix(c, col3(lch(0.36, 0.05, 55)), sst(0.55, 0.75, n3(p.mul(12).add(7))).mul(0.7));
    // The eye pits are black; the mouth is a dark, raw red.
    const e = vec3(p.x.sub(0.118), p.y.sub(0.046), abs(p.z).sub(0.019));
    c = mix(c, vec3(0.015, 0.015, 0.015), sst(0.014, 0.009, length(e)));
    c = mix(c, col3(lch(0.22, 0.08, 20)), sst(0.016, 0.01, length(p.sub(vec3(0.083, 0.042, 0)).div(vec3(1, 1.2, 1.4)))));
    const root = new MeshStandardNodeMaterial({ metalness: 0 });
    root.colorNode = c.mul(tint);
    root.roughnessNode = float(0.75).mul(gloss);

    // Leaves: dark green, a pale midrib, the crinkles caught by light.
    const v = p.sub(vec3(0.145, 0.01, 0)), ang = atan(v.z, v.x);
    const rib = sst(0.08, 0, abs(tfract(ang.div(0.5).add(0.5)).sub(0.5)));
    const leaf = new MeshStandardNodeMaterial({ metalness: 0, side: DoubleSide });
    leaf.colorNode = mix(col3(lch(0.4, 0.12, 138)), col3(lch(0.62, 0.1, 120)), rib.mul(0.6)).mul(float(0.88).add(sin(length(v.xz).mul(110).add(ang.mul(9))).mul(0.14))).mul(tint);
    leaf.roughnessNode = float(0.5).mul(gloss);

    const group = new Group();
    for (const g of geos) group.add(new Mesh(g, root));
    for (const g of leaves) group.add(new Mesh(g, leaf));
    return {
      root: group,
      animate(b, dt, w) {
        const twitch = w.reduced ? 0 : Math.min(1, Math.abs(b.rollV) * 0.24);
        for (let i = 0; i < leaves.length; i++) {
          const leaf = group.children[geos.length + i];
          leaf.rotation.x = (i % 2 ? 1 : -1) * (0.51 * b.cook + 0.24 * twitch);
          leaf.position.y = -0.033 * b.cook;
        }
      },
      cook(t) { const s = Math.min(Math.max(t, 0), 1); ck.value = s * s * (3 - 2 * s); },
      dispose() { for (const g of geos) g.dispose(); for (const g of leaves) g.dispose(); root.dispose(); leaf.dispose(); },
    };
  },
};
