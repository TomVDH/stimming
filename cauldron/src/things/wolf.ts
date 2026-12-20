// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Wolfsbane, as sdWolf at 1.4 times its size, lying along x: a stem with two deeply cut
// leaves near its foot and a spike of six hooded flowers.
// The hoods drop one by one as it cooks, from the lowest up.
import { DoubleSide, Group, Mesh, MeshStandardNodeMaterial, Quaternion, SphereGeometry, Vector3 } from 'three/webgpu';
import { clamp, float, mix, mx_noise_float, positionLocal, sin, uniform, vec3 } from 'three/tsl';
import { col3, latheX, lch } from './lib.ts';
import type { ThingModule } from './types.ts';

// Smoothstep that also runs downhill when e0 > e1, as GLSL does.
const sst = (e0, e1, x) => { const t = clamp(float(x).sub(e0).div(e1 - e0), 0, 1); return t.mul(t).mul(float(3).sub(t.mul(2))); };

// A rounded cone from a to b, radii r1 to r2, as a lathe along the segment.
function rconeGeo(a, b, r1, r2, rings = 20, sides = 14) {
  const A = new Vector3(...a), B = new Vector3(...b), L = A.distanceTo(B);
  const r = (x) => x < 0 ? Math.sqrt(Math.max(r1 * r1 - x * x, 0)) : x > L ? Math.sqrt(Math.max(r2 * r2 - (x - L) ** 2, 0)) : r1 + (r2 - r1) * x / L;
  const g = latheX(r, -r1, L + r2, rings, sides);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), B.clone().sub(A).normalize()));
  g.translate(A.x, A.y, A.z);
  return g;
}

// One leaf lobe from c along tip: thick at its base, flat across y.
function lobeGeo(c, tip) {
  const D = new Vector3(...tip), L = D.length();
  const r = (x) => {
    const w = 0.0035 * (1 - Math.min(Math.max(x / 0.07, 0), 1) ** 2 * (3 - 2 * Math.min(Math.max(x / 0.07, 0), 1))) + 0.0025;
    // Round ends: the base and the tip close as half circles.
    const e = Math.min(x, L - x);
    return e >= w ? w : Math.sqrt(Math.max(w * w - (w - e) ** 2, 0));
  };
  const g = latheX(r, 0, L, 18, 10);
  g.scale(1, 1 / 3, 1);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), D.normalize()));
  g.translate(c[0], c[1], c[2]);
  return g;
}

// A hood's helmet: an ellipsoid shell open on one side, toward its mouth.
function helmetGeo(c, side) {
  const g = new SphereGeometry(1, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.72);
  // The sphere's open pole is -y; turn it toward the cavity.
  const mouth = new Vector3(0.007 / 0.012, -0.003 / 0.011, side * 0.004 / 0.018).normalize();
  g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, -1, 0), mouth));
  g.scale(0.012, 0.011, 0.018);
  g.translate(c[0], c[1], c[2]);
  return g;
}

const n3 = (v) => mx_noise_float(v).mul(0.5).add(0.5);

export const thing: ThingModule = {
  id: 'wolf',
  build() {
    const geos = [];
    const keep = (g) => { geos.push(g); return g; };
    const p = positionLocal, ck = uniform(0), t = uniform(0);
    // Cooking dulls it toward grey-violet, then deepens it as any thing.
    const tint = mix(vec3(1, 1, 1), vec3(0.8, 0.75, 0.85), t.mul(0.5)).mul(mix(vec3(1, 1, 1), vec3(0.92, 0.84, 0.76), ck.mul(0.45)));
    const gloss = mix(float(1), float(0.7), ck);

    // A green stem flushed purple toward the flowers.
    const stemMat = new MeshStandardNodeMaterial({ metalness: 0 });
    stemMat.colorNode = mix(col3(lch(0.5, 0.12, 140)), col3(lch(0.4, 0.1, 330)), sst(0, 0.12, p.x)).mul(tint);
    stemMat.roughnessNode = float(0.4).mul(gloss);
    // Dark mottled leaves.
    const leafMat = new MeshStandardNodeMaterial({ metalness: 0 });
    leafMat.colorNode = col3(lch(0.38, 0.11, 145)).mul(float(0.85).add(n3(p.mul(80)).mul(0.2))).mul(tint);
    leafMat.roughnessNode = float(0.35).mul(gloss);
    // Deep blue-violet hoods with fine dark veins, paler underneath.
    let hc = col3(lch(0.4, 0.17, 292)).mul(float(0.85).add(sin(p.y.mul(600).add(p.x.mul(300))).mul(0.2)));
    hc = mix(hc, col3(lch(0.62, 0.12, 300)), sst(0, -0.008, p.y.sub(0.004)).mul(0.6));
    const hoodMat = new MeshStandardNodeMaterial({ metalness: 0, side: DoubleSide });
    hoodMat.colorNode = hc.mul(tint);
    hoodMat.roughnessNode = float(0.3).mul(gloss);

    const inner = new Group();
    inner.scale.setScalar(1.4);
    inner.add(new Mesh(keep(rconeGeo([-0.17, 0, 0], [0.15, 0.004, 0], 0.0065, 0.0035, 48, 10)), stemMat));
    // The leaves: five narrow lobes fanned from two points on the stem.
    for (let j = 0; j < 2; j++) {
      const c = [-0.1 + 0.05 * j, 0, 0], zs = j === 0 ? 1 : -1;
      for (let i = 0; i < 5; i++) {
        const a = -0.9 + 0.45 * i;
        inner.add(new Mesh(keep(lobeGeo(c, [Math.sin(a) * 0.045 - 0.01, -0.004, Math.cos(a) * 0.065 * zs])), leafMat));
      }
    }
    // The hoods: a helmet over a lip on a short stalk, alternating sides up the spike.
    const hoods = [];
    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? 1 : -1, c = [0.02 + i * 0.022, 0.006, side * 0.026];
      const h = new Group();
      h.add(new Mesh(keep(helmetGeo(c, side)), hoodMat));
      h.add(new Mesh(keep(new SphereGeometry(1, 14, 8).scale(0.008, 0.003, 0.012).translate(c[0] + 0.006, c[1] - 0.007, c[2] + side * 0.002)), hoodMat));
      h.add(new Mesh(keep(rconeGeo([c[0] - 0.006, 0, 0], [c[0], c[1], c[2] - side * 0.012], 0.0025, 0.002, 12, 8)), stemMat));
      inner.add(h);
      hoods.push(h);
    }

    const root = new Group();
    root.add(inner);
    return {
      root,
      animate(b, dt, w) {
        hoods.forEach((h, i) => {
          const drop = Math.max(0, Math.min(1, b.cook * 6.99 - i));
          h.rotation.z = w.reduced ? 0 : -0.19 * drop ** 4;
          h.position.y = -0.011 * drop ** 3;
        });
      },
      cook(v) {
        const e = Math.min(Math.max(v, 0), 1);
        t.value = e;
        ck.value = e * e * (3 - 2 * e);
        // The lowest hoods fall first; all six are gone when it is cooked through.
        const gone = Math.floor(e * 6.99);
        hoods.forEach((h, i) => { h.visible = i >= gone; });
      },
      dispose() { for (const g of geos) g.dispose(); stemMat.dispose(); leafMat.dispose(); hoodMat.dispose(); },
    };
  },
};
