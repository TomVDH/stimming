// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Eyeball, as sdEye: it looks along +x, a cornea bulge in front,
// an optic nerve and two torn muscle strands behind.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardNodeMaterial, Quaternion, Uint32BufferAttribute, Vector3 } from 'three/webgpu';
import { abs, clamp, float, mix, mx_noise_float, normalize, positionLocal, uniform, vec2, vec3 } from 'three/tsl';
import { col3, latheX, lch } from './lib.ts';
import type { ThingModule } from './types.ts';

// Smoothstep that also runs downhill when e0 > e1, as GLSL does.
const sst = (e0, e1, x) => { const t = clamp(float(x).sub(e0).div(e1 - e0), 0, 1); return t.mul(t).mul(float(3).sub(t.mul(2))); };

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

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
function rconeGeo(a, b, r1, r2, rings = 24, sides = 14) {
  const A = new Vector3(...a), B = new Vector3(...b), L = A.distanceTo(B);
  const r = (x) => x < 0 ? Math.sqrt(Math.max(r1 * r1 - x * x, 0)) : x > L ? Math.sqrt(Math.max(r2 * r2 - (x - L) ** 2, 0)) : r1 + (r2 - r1) * x / L;
  const g = latheX(r, -r1, L + r2, rings, sides);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), B.clone().sub(A).normalize()));
  g.translate(A.x, A.y, A.z);
  return g;
}

// The ball and its cornea bulge, blended.
const sdBall = (x, y, z) => smin(Math.hypot(x, y, z) - 0.065, Math.hypot(x - 0.032, y, z) - 0.045, 0.012);
let skin = null;

const n3 = (v) => mx_noise_float(v).mul(0.5).add(0.5);

export const thing: ThingModule = {
  id: 'eye',
  build() {
    skin ??= wrap(sdBall, [-0.03, 0, 0], [0.045, 0, 0], { along: 24, cap: 28, sides: 64, reach: 0.1 });
    const ball = toGeo(skin);
    const nerve = [
      rconeGeo([-0.055, 0, 0], [-0.082, -0.006, 0.01], 0.016, 0.012),
      rconeGeo([-0.035, 0.05, 0.01], [-0.07, 0.058, 0.03], 0.007, 0.004),
      rconeGeo([-0.03, -0.045, -0.035], [-0.062, -0.06, -0.05], 0.006, 0.0035),
    ];

    const p = positionLocal, t = uniform(0), ck = uniform(0);
    const tint = mix(vec3(1, 1, 1), vec3(0.92, 0.84, 0.76), ck.mul(0.45));
    const gloss = mix(float(1), float(0.7), ck);

    // The white warms to a pink-yellow toward the back.
    const q = normalize(p), a = q.x;
    let c = mix(col3(lch(0.95, 0.02, 80)), col3(lch(0.85, 0.06, 40)), sst(0.2, -0.8, a));
    // Branching veins that thin out toward the iris.
    const vn = abs(n3(q.mul(vec3(7, 5, 5))).sub(0.5)), vf = abs(n3(q.mul(vec3(15, 11, 11)).add(2)).sub(0.5));
    c = mix(c, col3(lch(0.5, 0.17, 25)), sst(0.05, 0.015, vn).mul(sst(0.6, -0.2, a)).mul(0.85));
    c = mix(c, col3(lch(0.58, 0.14, 25)), sst(0.03, 0.01, vf).mul(sst(0.75, 0.2, a)).mul(0.6));
    // The iris: radial fibres, a pale ring round the pupil, a dark rim at its edge.
    const dir = normalize(vec2(q.y, q.z));
    const fib = n3(vec3(dir.x.mul(18), dir.y.mul(18), a.mul(40)));
    let iris = col3(lch(0.58, 0.13, 135)).mul(float(0.7).add(fib.mul(0.55)));
    iris = mix(iris, col3(lch(0.72, 0.11, 95)), sst(0.955, 0.965, a).mul(sst(0.978, 0.97, a)).mul(0.8));
    // Cooking clouds the iris and the pupil grey.
    iris = mix(iris, col3(lch(0.86, 0.02, 240)), t);
    c = mix(c, iris, sst(0.86, 0.875, a));
    c = mix(c, col3(lch(0.25, 0.07, 150)), sst(0.86, 0.875, a).mul(sst(0.895, 0.875, a)));
    const focus = uniform(0);
    c = mix(c, mix(vec3(0.003, 0.003, 0.003), col3(lch(0.72, 0.01, 240)), t), sst(0.975, 0.98, a.add(focus)));
    const wet = new MeshStandardNodeMaterial({ metalness: 0 });
    wet.colorNode = c.mul(tint);
    wet.roughnessNode = float(0.04).mul(gloss);

    // Nerve and muscle: raw pink, darker at the torn ends.
    const raw = new MeshStandardNodeMaterial({ metalness: 0 });
    raw.colorNode = mix(col3(lch(0.62, 0.12, 20)), col3(lch(0.4, 0.12, 15)), sst(-0.06, -0.08, p.x)).mul(tint);
    raw.roughnessNode = float(0.25).mul(gloss);

    const root = new Group();
    root.add(new Mesh(ball, wet));
    for (const g of nerve) root.add(new Mesh(g, raw));
    return {
      root,
      animate(b, dt, w, spoon) {
        const d = spoon.on ? Math.hypot(spoon.x - b.x, spoon.z - b.z) : 1;
        const dilation = w.reduced ? 0 : (0.017 * Math.max(0, 1 - d * 2) - 0.009 * w.heat) * (1 - b.cook);
        focus.value += (dilation - focus.value) * -Math.expm1(-dt * 7);
      },
      cook(v) { const s = Math.min(Math.max(v, 0), 1); t.value = s; ck.value = s * s * (3 - 2 * s); },
      dispose() { ball.dispose(); for (const g of nerve) g.dispose(); wet.dispose(); raw.dispose(); },
    };
  },
};
