// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Shared parts for the prop scenes: one mesh from many tubes and boxes.
// Every vertex carries a kind, so one material shades a whole prop set.
import { float, clamp } from 'three/tsl';
import { BufferGeometry, Float32BufferAttribute, Matrix3, Matrix4, Vector3 } from 'three/webgpu';

export const sstep = (a, b, x) => { const t = clamp(x.sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
export const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const tn = new Vector3();

// Triangles in draw order: the first added draws first.
// aK: the kind. aR: a tube's radius, so the shader can hold it to a pixel.
export class Builder {
  P: number[] = []; N: number[] = []; K: number[] = []; R: number[] = []; UV: number[] = [];
  private v(p: Vector3, n: Vector3, k: number, r: number, u = 0, w = 0) {
    this.P.push(p.x, p.y, p.z); this.N.push(n.x, n.y, n.z); this.K.push(k); this.R.push(r); this.UV.push(u, w);
  }
  // A tube from a to b with radius r; open ends. r1 sets a taper.
  tube(a: Vector3, b: Vector3, r: number, k: number, seg = 8, r1 = r) {
    const w = b.clone().sub(a), wl = w.length();
    if (wl < 1e-6) return this;
    w.divideScalar(wl);
    const h = Math.abs(w.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0);
    const u = new Vector3().crossVectors(h, w).normalize(), vv = new Vector3().crossVectors(w, u);
    const ring = (i: number) => tn.copy(u).multiplyScalar(Math.cos(i / seg * Math.PI * 2)).addScaledVector(vv, Math.sin(i / seg * Math.PI * 2)).clone();
    for (let i = 0; i < seg; i++) {
      const n0 = ring(i), n1 = ring(i + 1);
      const a0 = a.clone().addScaledVector(n0, r), a1 = a.clone().addScaledVector(n1, r);
      const b0 = b.clone().addScaledVector(n0, r1), b1 = b.clone().addScaledVector(n1, r1);
      this.v(a0, n0, k, r, i / seg, 0); this.v(a1, n1, k, r, (i + 1) / seg, 0); this.v(b0, n0, k, r1, i / seg, 1);
      this.v(a1, n1, k, r, (i + 1) / seg, 0); this.v(b1, n1, k, r1, (i + 1) / seg, 1); this.v(b0, n0, k, r1, i / seg, 1);
    }
    return this;
  }
  // A polyline of tubes through the points.
  path(pts: Vector3[], r: number, k: number, seg = 6) {
    for (let i = 0; i + 1 < pts.length; i++) this.tube(pts[i], pts[i + 1], r, k, seg);
    return this;
  }
  // A unit box, sized and placed by m; faces wound outward.
  box(m: Matrix4, sx: number, sy: number, sz: number, k: number) {
    const nm = new Matrix3().getNormalMatrix(m);
    const e = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)], S = [sx, sy, sz];
    for (let a = 0; a < 3; a++) for (const s of [1, -1]) {
      const b = (a + 1) % 3, c = (a + 2) % 3;
      const q = (i: number, j: number) => {
        const p = new Vector3();
        p.addScaledVector(e[a], s * 0.5 * S[a]).addScaledVector(e[b], (i - 0.5) * S[b]).addScaledVector(e[c], (j - 0.5) * S[c]);
        return p.applyMatrix4(m);
      };
      const n = e[a].clone().multiplyScalar(s).applyMatrix3(nm).normalize();
      const quad = s > 0 ? [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] : [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]];
      for (const [i, j] of quad) this.v(q(i, j), n, k, 0, i, j);
    }
    return this;
  }
  // A flat disc at c, facing n.
  disc(c: Vector3, n: Vector3, r: number, k: number, seg = 16) {
    const h = Math.abs(n.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0);
    const u = new Vector3().crossVectors(h, n).normalize(), w = new Vector3().crossVectors(n, u);
    for (let i = 0; i < seg; i++) {
      const p = (j: number) => c.clone().addScaledVector(u, r * Math.cos(j / seg * Math.PI * 2)).addScaledVector(w, r * Math.sin(j / seg * Math.PI * 2));
      this.v(c, n, k, 0, 0.5, 0.5); this.v(p(i), n, k, 0, 0, 0); this.v(p(i + 1), n, k, 0, 1, 0);
    }
    return this;
  }
  // A flat quad a, b, c, d; u runs a to b, v runs a to d.
  quad(a: Vector3, b: Vector3, c: Vector3, d: Vector3, k: number, u0 = 0, u1 = 1) {
    const n = new Vector3().crossVectors(b.clone().sub(a), d.clone().sub(a)).normalize();
    this.v(a, n, k, 0, u0, 0); this.v(b, n, k, 0, u1, 0); this.v(c, n, k, 0, u1, 1);
    this.v(a, n, k, 0, u0, 0); this.v(c, n, k, 0, u1, 1); this.v(d, n, k, 0, u0, 1);
    return this;
  }
  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new Float32BufferAttribute(this.N, 3));
    g.setAttribute('uv', new Float32BufferAttribute(this.UV, 2));
    g.setAttribute('aK', new Float32BufferAttribute(this.K, 1));
    g.setAttribute('aR', new Float32BufferAttribute(this.R, 1));
    return g;
  }
}

// A placement: at p, turned so local y runs along dir, then by roll about it.
export function along(p: Vector3, dir: Vector3, roll = 0) {
  const y = dir.clone().normalize();
  const h = Math.abs(y.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0);
  const x = new Vector3().crossVectors(y, h).normalize(), z = new Vector3().crossVectors(x, y);
  const m = new Matrix4().makeBasis(x, y, z).setPosition(p);
  if (roll) m.multiply(new Matrix4().makeRotationY(roll));
  return m;
}
