// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Frog, as sdFrog: head at +x, two bulging gold eyes, folded hind legs with webbed feet.
// Its cook slot is its kick: 0 sits, 1 kicks the hind legs out behind.
import { BufferGeometry, Float32BufferAttribute, Group, Matrix4, Mesh, MeshStandardNodeMaterial, Quaternion, SphereGeometry, Uint32BufferAttribute, Vector3 } from 'three/webgpu';
import { abs, clamp, dot, exp, float, length, mix, mx_noise_float, normalize, positionLocal, sin, step, vec2, vec3 } from 'three/tsl';
import { col3, latheX, lch } from './lib.ts';
import type { ThingModule } from './types.ts';
import { spikes } from '../spikes.ts';

// Smoothstep that also runs downhill when e0 > e1, as GLSL does.
const sst = (e0, e1, x) => { const t = clamp(float(x).sub(e0).div(e1 - e0), 0, 1); return t.mul(t).mul(float(3).sub(t.mul(2))); };

// ---- Signed distance maths on the CPU, as in index.html ----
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
const ballGeo = (c, r, ws = 12, hs = 8) => new SphereGeometry(r, ws, hs).translate(c[0], c[1], c[2]);

// ---- The frog's body: trunk, hips, head, snout, back folds and lids ----
function sdBody(x, y, z) {
  const az = Math.abs(z);
  let d = sdEll(x + 0.015, y - 0.01, z, 0.13, 0.06, 0.092);
  d = smin(d, sdEll(x + 0.075, y - 0.006, z, 0.065, 0.052, 0.1), 0.05);
  // A wedge of a head that narrows to the snout.
  d = smin(d, sdEll(x - 0.1, y - 0.022, z, 0.075, 0.04, 0.08), 0.04);
  d = smin(d, sdEll(x - 0.16, y - 0.016, z, 0.035, 0.024, 0.04), 0.035);
  // Two raised folds run down the back.
  d = smin(d, sdCap(x, y, az, [-0.08, 0.055, 0.045], [0.08, 0.058, 0.04], 0.006), 0.014);
  // A wide mouth line round the snout.
  d += 0.0025 * Math.exp(-(((y - 0.012) / 0.003) ** 2)) * smoothstepJ(0.06, 0.11, x);
  // Lids hood the eyes from above.
  return smin(d, sdEll(x - 0.112, y - 0.062, az - 0.046, 0.032, 0.02, 0.028), 0.012);
}
let skin = null;

// The hind leg's joints, on the +z side: sitting (0) and kicked (1).
const HIP = new Vector3(-0.075, 0, 0.065);
const KN = [new Vector3(0, -0.008, 0.125), new Vector3(-0.17, -0.005, 0.1)];
const HL = [new Vector3(-0.1, -0.014, 0.13), new Vector3(-0.26, -0.01, 0.075)];
const TB = [new Vector3(-0.02, -0.02, 0.155), new Vector3(-0.32, -0.015, 0.065)];
// Each leg bone's radii, hip to knee, knee to heel, heel to toe base.
const RADII = [[0.028, 0.017], [0.016, 0.01], [0.009, 0.006]];
const SIT = [HIP, KN[0], HL[0], TB[0]];

const n3 = (v) => mx_noise_float(v).mul(0.5).add(0.5);

export const thing: ThingModule = {
  id: 'frog',
  build() {
    skin ??= wrap(sdBody, [-0.12, 0.008, 0], [0.165, 0.016, 0], { along: 56, cap: 16, sides: 40, reach: 0.15 });
    const geos = [];
    const keep = (g) => { geos.push(g); return g; };
    const body = keep(toGeo(skin));

    const p = positionLocal;
    const fq = vec3(p.x, p.y, abs(p.z));
    // Wet green skin with dark blotches ringed paler.
    const wob = n3(p.mul(40));
    const bl = n3(p.mul(vec3(22, 30, 26)));
    let green = col3(lch(0.55, 0.16, 140)).mul(float(0.92).add(wob.mul(0.12)));
    green = mix(green, col3(lch(0.66, 0.14, 128)), sst(0.5, 0.55, bl).mul(0.5));
    green = mix(green, col3(lch(0.3, 0.09, 152)), sst(0.58, 0.63, bl).mul(0.9));
    // A pale stripe down the spine, and the back folds a paler gold-green.
    let c = mix(green, col3(lch(0.72, 0.12, 120)), sst(0.008, 0, abs(p.z)).mul(step(0.03, p.y)).mul(0.6));
    c = mix(c, col3(lch(0.7, 0.13, 115)), sst(0.011, 0.004, length(vec2(fq.z.sub(0.043), fq.y.sub(0.057)))).mul(step(abs(p.x), 0.09)));
    // A brown ear disc behind each eye, a dark mouth line, a pale belly.
    c = mix(c, col3(lch(0.42, 0.07, 60)), sst(0.015, 0.011, length(fq.sub(vec3(0.075, 0.045, 0.072)))));
    c = c.mul(float(1).sub(exp(p.y.sub(0.012).div(0.003).pow(2).negate()).mul(sst(0.06, 0.11, p.x)).mul(0.5)));
    c = mix(c, col3(lch(0.86, 0.07, 105)), sst(-0.01, -0.04, p.y));
    const skinMat = new MeshStandardNodeMaterial({ metalness: 0 });
    skinMat.colorNode = c;
    skinMat.roughnessNode = float(0.16);

    // Legs: the same blotched green, with dark bands across each bone.
    // In a bone's own frame, x runs along the bone.
    const legMat = new MeshStandardNodeMaterial({ metalness: 0 });
    legMat.colorNode = mix(green, col3(lch(0.3, 0.08, 150)), sst(0.5, 0.85, sin(p.x.mul(140))).mul(0.7));
    legMat.roughnessNode = float(0.16);
    // Front legs and toes take the plain blotched green.
    const limbMat = new MeshStandardNodeMaterial({ metalness: 0 });
    limbMat.colorNode = green;
    limbMat.roughnessNode = float(0.16);

    // A gold eye with a wide black slit that looks up and forward.
    const lk = new Vector3(0.75, 0.6, 0.28).normalize(), sv = new Vector3(-lk.z, 0, lk.x).normalize();
    const q = normalize(fq.sub(vec3(0.118, 0.06, 0.05)));
    const a = dot(q, vec3(lk.x, lk.y, lk.z));
    let ec = mix(col3(lch(0.5, 0.13, 140)), col3(lch(0.8, 0.15, 86)), sst(0.35, 0.45, a));
    ec = mix(ec, vec3(0.003, 0.003, 0.003), sst(0.82, 0.86, a).mul(sst(0.32, 0.22, abs(dot(q, vec3(sv.x, sv.y, sv.z))))));
    const eyeMat = new MeshStandardNodeMaterial({ metalness: 0 });
    eyeMat.colorNode = ec;
    eyeMat.roughnessNode = float(0.04);

    const root = new Group();
    root.add(new Mesh(body, skinMat));
    const eyes = [1, -1].map(s => new Mesh(keep(new SphereGeometry(0.024, 24, 16).translate(0.118, 0.06, 0.05 * s)), eyeMat));
    root.add(...eyes);
    const throat = spikes.cook ? new Mesh(keep(new SphereGeometry(1, 24, 16)),
      new MeshStandardNodeMaterial({ color: 0xcbd380, roughness: 0.31 })) : null;
    if (throat) {
      throat.position.set(0.108, -0.014, 0);
      throat.scale.set(0.055, 0.026, 0.049);
      root.add(throat);
    }

    // Front legs with three short fingers.
    for (const s of [1, -1]) {
      const sh = [0.07, -0.01, 0.07 * s], el = [0.1, -0.03, 0.1 * s], hd = [0.14, -0.035, 0.095 * s];
      root.add(new Mesh(keep(rconeGeo(sh, el, 0.014, 0.014)), limbMat));
      root.add(new Mesh(keep(rconeGeo(el, hd, 0.011, 0.011)), limbMat));
      for (let i = 0; i < 3; i++) {
        const a2 = (i - 1) * 0.5, ft = [hd[0] + 0.022 * Math.cos(a2), hd[1], hd[2] + 0.022 * Math.sin(a2) * s];
        root.add(new Mesh(keep(rconeGeo(hd, ft, 0.0035, 0.0035, 10, 8)), limbMat));
        root.add(new Mesh(keep(ballGeo(ft, 0.0055)), limbMat));
      }
    }

    // A foot in its own frame: x along the foot, z to its side.
    // Four toes fan out, each with a round pad; a thin web joins them.
    const footGeos = [keep(new SphereGeometry(1, 16, 8).scale(0.022, 0.003, 0.028).translate(0.02, 0, 0))];
    for (let i = 0; i < 4; i++) {
      const a2 = (i - 1.5) * 0.32, l = 0.035 + (i === 2 ? 0.01 : 0), tip = [Math.cos(a2) * l, 0, Math.sin(a2) * l];
      footGeos.push(keep(rconeGeo([0, 0, 0], tip, 0.004, 0.004, 10, 8)), keep(ballGeo(tip, 0.0065)));
    }

    // Hind legs: three bones and a foot per side, posed each frame.
    // A bone's mesh runs along x at its sitting length; x scale stretches it.
    const legs = [];
    for (const s of [1, -1]) {
      const bones = RADII.map(([r1, r2], i) => {
        const L0 = SIT[i].distanceTo(SIT[i + 1]);
        const mesh = new Mesh(keep(rconeGeo([0, 0, 0], [L0, 0, 0], r1, r2)), legMat);
        root.add(mesh);
        return { mesh, L0 };
      });
      const foot = new Group();
      for (const g of footGeos) foot.add(new Mesh(g, limbMat));
      root.add(foot);
      legs.push({ s, bones, foot });
    }

    const X = new Vector3(1, 0, 0), UP = new Vector3(0, 1, 0), dv = new Vector3(), sdv = new Vector3(), yv = new Vector3(), basis = new Matrix4();
    const at = (pair, e, s) => new Vector3().lerpVectors(pair[0], pair[1], e).multiply(new Vector3(1, 1, s));
    const pose = (e) => {
      for (const leg of legs) {
        const pts = [HIP.clone().multiply(new Vector3(1, 1, leg.s)), at(KN, e, leg.s), at(HL, e, leg.s), at(TB, e, leg.s)];
        leg.bones.forEach((b, i) => {
          dv.subVectors(pts[i + 1], pts[i]);
          const L = dv.length();
          b.mesh.position.copy(pts[i]);
          b.mesh.quaternion.setFromUnitVectors(X, dv.normalize());
          b.mesh.scale.set(L / b.L0, 1, 1);
        });
        // The foot points from the heel past the toe base.
        dv.subVectors(pts[3], pts[2]).normalize();
        sdv.crossVectors(dv, UP).normalize();
        yv.crossVectors(sdv, dv);
        basis.makeBasis(dv, yv, sdv);
        leg.foot.position.copy(pts[3]);
        leg.foot.quaternion.setFromRotationMatrix(basis);
      }
    };
    pose(0);

    let last = -1;
    return {
      root,
      animate(b, dt, w) {
        if (!throat) return;
        const moving = !w.reduced && !b.fly && !b.held;
        const phase = (b.age + b.seed) % 3.8;
        const blink = moving ? Math.max(0, 1 - Math.abs(phase - 1.14) / 0.11) : 0;
        const windup = b.hop?.ph === 1 ? b.hop.sit - b.hop.t : b.tk ?? 1;
        const crouch = moving && !b.legT ? 1 - smoothstepJ(0, 0.32, windup) : 0;
        const breath = moving ? Math.sin(b.age * 4.8 + b.seed) * 0.5 + 0.5 : 0;
        const croak = moving ? Math.max(0, 1 - Math.abs(phase - 2.7) * 3.8) : 0;
        const puff = 0.16 * breath + 0.55 * croak + 0.28 * crouch;
        throat.scale.set(0.055 + puff * 0.044, 0.026 + puff * 0.051, 0.049 + puff * 0.04);
        root.scale.y = 1 + 0.025 * breath - 0.21 * crouch;
        root.position.y = -0.012 * crouch;
        for (const eye of eyes) {
          eye.scale.y = 1 - 0.92 * blink;
          eye.position.y = 0.054 * blink;
        }
      },
      cook(t) {
        const e = Math.min(Math.max(t, 0), 1);
        if (Math.abs(e - last) < 1e-4) return;
        last = e;
        pose(e);
      },
      dispose() { for (const g of geos) g.dispose(); skinMat.dispose(); legMat.dispose(); limbMat.dispose(); eyeMat.dispose(); throat?.material.dispose(); },
    };
  },
};
