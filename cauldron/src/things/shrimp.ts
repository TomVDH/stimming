// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Shrimp, as sdShrimp: a ringed body lying on its side along an arc.
// The arc curls from nearly straight into a tight C as it cooks.
// The head end, at -x, has a beak, eyes and two long feelers.
// The tail end, at +x, has a flat fan.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshPhysicalNodeMaterial, SphereGeometry, Vector3 } from 'three/webgpu';
import { abs, attribute, clamp, float, mix, sin, step, uniform, vec3 } from 'three/tsl';
import { col3, lch, tube } from './lib.ts';
import type { ThingModule } from './types.ts';
import { spikes } from '../spikes.ts';

const C = (L: number, c: number, h: number) => col3(lch(L, c, h));
const ss = (a: number, b: number, x) => { const t = clamp(x.sub(a).div(b - a), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
const ssj = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

// The body's length along the arc; it stays the same as it curls.
const LEN = 0.17, HALF = LEN / 2;

// A path through points, straight between them; t runs 0 to 1.
const poly = (pts: Vector3[]) => (t: number) => {
  const f = Math.min(t, 0.9999) * (pts.length - 1), i = Math.floor(f);
  return pts[i].clone().lerp(pts[i + 1], f - i);
};

// Joins indexed geometries with positions and normals into one.
function merge(list: BufferGeometry[]): BufferGeometry {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  for (const g of list) {
    const base = pos.length / 3, p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); }
    const ix = g.index!;
    for (let i = 0; i < ix.count; i++) idx.push(base + ix.getX(i));
    g.dispose();
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

// A geometry that bends: it keeps its straight pose to bend from.
type Bent = { geo: BufferGeometry; pos: Float32Array; nor: Float32Array };
const bendable = (geo: BufferGeometry): Bent => ({
  geo,
  pos: Float32Array.from(geo.attributes.position.array as Float32Array),
  nor: Float32Array.from(geo.attributes.normal.array as Float32Array),
});

// Bends the straight shrimp onto an arc of angle th, centred on (0, 0, R).
// Within the body, x maps to arc length; +z points into the curl.
// Parts past either end follow that end rigidly.
function bend(b: Bent, th: number) {
  const R = LEN / th, p = b.geo.attributes.position.array as Float32Array, n = b.geo.attributes.normal.array as Float32Array;
  for (let i = 0; i < p.length; i += 3) {
    const X = b.pos[i], Y = b.pos[i + 1], Z = b.pos[i + 2];
    const Xc = Math.min(Math.max(X, -HALF), HALF), a = Xc / R, sa = Math.sin(a), ca = Math.cos(a), e = X - Xc;
    p[i] = (R - Z) * sa + e * ca;
    p[i + 1] = Y;
    p[i + 2] = R - (R - Z) * ca + e * sa;
    const nx = b.nor[i], nz = b.nor[i + 2];
    n[i] = nx * ca - nz * sa;
    n[i + 1] = b.nor[i + 1];
    n[i + 2] = nx * sa + nz * ca;
  }
  b.geo.attributes.position.needsUpdate = true;
  b.geo.attributes.normal.needsUpdate = true;
  b.geo.computeBoundingSphere();
}

export const thing: ThingModule = {
  id: 'shrimp',
  build() {
    // The body, built straight: thick at the head, thin at the tail.
    // Each of six segments swells a little past the first fifth.
    // The ends are round caps.
    const rad = (X: number) => {
      if (X < -HALF) return Math.sqrt(Math.max(0.021 ** 2 - (X + HALF) ** 2, 0));
      if (X > HALF) return Math.sqrt(Math.max(0.006 ** 2 - (X - HALF) ** 2, 0));
      const t = X / LEN + 0.5;
      return (0.021 + (0.006 - 0.021) * Math.pow(t, 1.3)) * (1 + 0.09 * ssj(0.3, 0.9, Math.abs(Math.sin(t * Math.PI * 6))) * (t >= 0.2 ? 1 : 0));
    };
    const x0 = -HALF - 0.021, x1 = HALF + 0.006;
    const body = tube(t => V(x0 + (x1 - x0) * t, 0, 0), t => rad(x0 + (x1 - x0) * t), 120, 20, false);
    // The body is a little flatter in y, as the 1.1 in sdShrimp.
    body.scale(1, 1 / 1.1, 1);
    body.computeVertexNormals();

    // The beak points forward from the head and a little up.
    const h = V(-HALF, 0, 0);
    const beak = tube(poly([h, h.clone().add(V(-0.03, 0.006, 0))]), t => 0.006 - 0.0045 * t, 6, 10);
    // The tail fan: a flat spread past the last ring.
    const fan = new SphereGeometry(1, 16, 8);
    fan.deleteAttribute('uv');
    fan.scale(0.014, 0.003, 0.016);
    fan.translate(HALF + 0.012, 0, 0);
    const shell = merge([body, beak, fan]);
    shell.setAttribute('straight', new Float32BufferAttribute(Float32Array.from(shell.attributes.position.array as Float32Array), 3));

    // Two black eyes, one each side of the head.
    const eyeList = [1, -1].map(s => {
      const g = new SphereGeometry(0.0042, 10, 8);
      g.deleteAttribute('uv');
      g.translate(-HALF - 0.006, 0.008, s * 0.012);
      return g;
    });
    const eyes = merge(eyeList);

    // Two long feelers sweep out and back to each side.
    const feelers = merge([1, -1].map(s => {
      const f0 = V(-HALF - 0.012, 0, 0), f1 = f0.clone().add(V(-0.05, 0, -0.03 * s)), f2 = f1.clone().add(V(0.02, 0, -0.06 * s));
      return tube(poly([f0, f1, f2]), t => 0.0012 - 0.0003 * t, 12, 5);
    }));

    const parts = [shell, eyes, feelers].map(bendable);

    // The shell's colour comes from its straight pose: t along it, out across it.
    const ck = uniform(0);
    const S = attribute('straight', 'vec3');
    const t = clamp(S.x.div(LEN).add(0.5), 0, 1), out = S.z.negate();
    const rings = ss(0.75, 0.95, abs(sin(t.mul(Math.PI * 6)))).mul(step(0.2, t));
    // Raw: a see-through blue-grey with dark rings.
    const raw = C(0.62, 0.03, 235).mul(float(1).sub(rings.mul(0.25)));
    // Cooked: coral with white bands at the joints and a deeper red back.
    let done = mix(C(0.72, 0.14, 38), C(0.95, 0.03, 60), rings.mul(0.7));
    done = mix(done, C(0.55, 0.17, 28), ss(-0.004, 0.01, out));
    const shellMat = new MeshPhysicalNodeMaterial({ metalness: 0 });
    shellMat.colorNode = mix(raw, done, ck);
    shellMat.roughnessNode = mix(float(0.15), float(0.3), ck);
    if (spikes.cook) {
      const set = ss(0.1, 0.84, ck.add(t.mul(0.23)).sub(rings.mul(0.09)));
      shellMat.transparent = true;
      shellMat.opacityNode = set.mul(0.38).add(0.62);
      shellMat.colorNode = mix(raw, done, set);
    }

    const eyeMat = new MeshPhysicalNodeMaterial({ metalness: 0, roughness: 0.1 });
    eyeMat.colorNode = vec3(0.02);
    const feelerMat = new MeshPhysicalNodeMaterial({ metalness: 0 });
    feelerMat.colorNode = mix(C(0.55, 0.03, 235), C(0.66, 0.12, 35), ck);
    feelerMat.roughnessNode = mix(float(0.15), float(0.3), ck);

    const root = new Group();
    root.add(new Mesh(shell, shellMat), new Mesh(eyes, eyeMat), new Mesh(feelers, feelerMat));

    const cook = (v: number) => {
      // The curl and the colour share one ease, as sdShrimp and its look.
      const k = ssj(0, 0.7, Math.min(Math.max(v, 0), 1));
      ck.value = k;
      const th = spikes.cook ? 0.7 + 3.65 * ssj(0.14, 0.94, v) : 0.7 + (3.4 - 0.7) * k;
      for (const b of parts) bend(b, th);
    };
    cook(0);
    return {
      root,
      cook,
      dispose() {
        for (const b of parts) b.geo.dispose();
        shellMat.dispose(); eyeMat.dispose(); feelerMat.dispose();
      },
    };
  },
};
