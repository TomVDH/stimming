// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Newt, as sdNewt: head at +x, a slim body, four splayed legs, a tall thin tail.
// Its cook slot swings the tail: 0 curls it to one side, 0.5 holds it straight, 1 to the other.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardNodeMaterial, Quaternion, SphereGeometry, Uint32BufferAttribute, Vector3 } from 'three/webgpu';
import { abs, clamp, float, floor, length, mix, mx_noise_float, positionLocal, step, vec2, vec3 } from 'three/tsl';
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

// ---- The newt ----
// Trunk, head and tail, straight; the legs are their own cones.
function sdNewt(x, y, z) {
  // The trunk: long and a little flat. The head: flat and broad with a round snout.
  let d = sdEll(x - 0.025, y, z, 0.085, 0.019, 0.024);
  d = smin(d, sdEll(x - 0.125, y - 0.002, z, 0.04, 0.015, 0.026), 0.018);
  // The tail: tall and thin, a low fin on top, tapering to a point.
  const t = Math.min(Math.max((-x - 0.03) / 0.21, 0), 1);
  const h = 0.018 + (0.002 - 0.018) * t + (y > 0 ? 0.006 * Math.sin(t * Math.PI) : 0);
  const w = 0.018 + (0.0015 - 0.018) * t * (2 - t);
  let tl = (Math.hypot(y / h, z / w) - 1) * Math.min(h, w);
  tl = Math.max(tl, Math.max(x + 0.02, -x - 0.245));
  d = smin(d, tl, 0.02);
  // Fine granular skin.
  return d - 0.0012 * noise3(x * 120, y * 120, z * 120);
}
let skin = null;

// One leg on the +z side: upper and lower limb, and four short toes from the hand.
function legGeos(sh, el, ha, s) {
  const m = (v) => [v[0], v[1], v[2] * s];
  const out = [rconeGeo(m(sh), m(el), 0.0075, 0.0055, 14, 10), rconeGeo(m(el), m(ha), 0.0055, 0.004, 14, 10)];
  for (let i = 0; i < 4; i++) {
    const t = -0.9 + 0.55 * i;
    out.push(rconeGeo(m(ha), m([ha[0] + 0.012 * Math.cos(t), ha[1] - 0.002, ha[2] + 0.012 * Math.sin(t) + 0.004]), 0.0022, 0.0022, 8, 6));
  }
  return out;
}

// The tail swing shears z by sw * 1.4 * x * x behind x = 0.
// A geometry keeps its straight shape; bend() writes the swung one.
function bender(g) {
  const pos = g.attributes.position, nor = g.attributes.normal;
  const p0 = pos.array.slice(), n0 = nor.array.slice();
  return (sw) => {
    for (let i = 0; i < pos.count; i++) {
      const x = p0[i * 3], mx = Math.min(x, 0);
      pos.array[i * 3 + 2] = p0[i * 3 + 2] - sw * 1.4 * mx * mx;
      // A shear moves the normal by its inverse transpose.
      const nx = n0[i * 3] + sw * 2.8 * mx * n0[i * 3 + 2], ny = n0[i * 3 + 1], nz = n0[i * 3 + 2], l = Math.hypot(nx, ny, nz) || 1;
      nor.array[i * 3] = nx / l; nor.array[i * 3 + 1] = ny / l; nor.array[i * 3 + 2] = nz / l;
    }
    pos.needsUpdate = true; nor.needsUpdate = true;
    g.computeBoundingSphere();
  };
}

const n3 = (v) => mx_noise_float(v).mul(0.5).add(0.5);

export const thing: ThingModule = {
  id: 'newt',
  build() {
    skin ??= wrap(sdNewt, [-0.235, 0, 0], [0.15, 0.002, 0], { along: 96, cap: 12, sides: 36, reach: 0.08 });
    // Each newt bends its own copy of the skin.
    const body = toGeo({ pos: skin.pos.slice(), nor: skin.nor.slice(), idx: skin.idx });
    const legs = [];
    for (const s of [1, -1]) {
      legs.push(...legGeos([0.075, -0.005, 0.018], [0.085, -0.01, 0.048], [0.102, -0.018, 0.056], s));
      legs.push(...legGeos([-0.035, -0.005, 0.018], [-0.045, -0.01, 0.05], [-0.07, -0.018, 0.058], s));
    }
    const bends = [body, ...legs].map(bender);
    const eyes = [1, -1].map((s) => new SphereGeometry(0.0085, 16, 12).translate(0.133, 0.011, 0.017 * s));

    const p = positionLocal;
    // An orange-red back and a yellow belly, wet and glossy.
    let c = mix(col3(lch(0.78, 0.16, 75)), col3(lch(0.6, 0.18, 42)), sst(-0.008, 0.004, p.y)).mul(float(0.9).add(n3(p.mul(120)).mul(0.15)));
    // Fine black speckles along the flanks.
    c = mix(c, col3(lch(0.18, 0.03, 40)), sst(0.7, 0.74, n3(p.mul(70))).mul(sst(-0.012, 0, p.y)));
    // Two rows of red spots, ringed black, down the back.
    const fx = p.x.add(0.035).div(0.026), ix = clamp(floor(fx.add(0.5)), 0, 4);
    const sp = length(vec2(fx.sub(ix).mul(0.026), abs(p.z).sub(0.013))), top = step(0.004, p.y);
    c = mix(c, col3(lch(0.12, 0.02, 30)), sst(0.0062, 0.0052, sp).mul(top));
    c = mix(c, col3(lch(0.5, 0.2, 30)), sst(0.0042, 0.0032, sp).mul(top));
    const hide = new MeshStandardNodeMaterial({ metalness: 0 });
    hide.colorNode = c;
    hide.roughnessNode = float(0.16);
    // The eye: black and glossy, with a thin gold ring.
    const e = vec2(p.x.sub(0.133), p.y.sub(0.011));
    const ring = sst(0.004, 0.006, length(e)).mul(sst(0.0085, 0.007, length(e)));
    const eye = new MeshStandardNodeMaterial({ metalness: 0 });
    eye.colorNode = mix(vec3(0.015, 0.015, 0.015), col3(lch(0.7, 0.13, 85)), ring.mul(0.8));
    eye.roughnessNode = float(0.06);

    const root = new Group();
    for (const g of [body, ...legs]) root.add(new Mesh(g, hide));
    for (const g of eyes) root.add(new Mesh(g, eye));
    let last = NaN;
    return {
      root,
      cook(t) {
        const sw = (Math.min(Math.max(t, 0), 1) - 0.5) * 2;
        if (sw === last) return;
        last = sw;
        for (const b of bends) b(sw);
      },
      dispose() { for (const g of [body, ...legs, ...eyes]) g.dispose(); hide.dispose(); eye.dispose(); },
    };
  },
};
