// Street life: walkers on the pavements all round the junction.
// Each walks one pavement run from end to end, then fades and starts again elsewhere.
import { Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import type { InstancedMesh } from 'three';
import type { Run } from '../city/pavement.ts';
import { bodies } from './crowd.ts';

// Most street walkers, and the pavement length per walker beside a 12 m road.
const MAX = 2400;
const SPACING = 8;
// Fade rate, per second.
const FADE = 1.6;

const rnd = Math.random;
// An index picked from cumulative weights.
const pick = (cum: Float32Array) => {
  const t = rnd() * cum[cum.length - 1];
  let lo = 0, hi = cum.length - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < t) lo = m + 1; else hi = m; }
  return lo;
};

export class Street {
  readonly mesh: InstancedMesh;
  readonly n: number;
  private run: Uint16Array;
  private seg: Uint16Array;
  private dir: Int8Array;
  private s: Float32Array;
  private speed: Float32Array;
  // Offset to the walker's right, in metres; most keep to their left.
  private lat: Float32Array;
  private size: Float32Array;
  private x: Float32Array;
  private z: Float32Array;
  private hx: Float32Array;
  private hz: Float32Array;
  private m = new Matrix4();
  private q = new Quaternion();
  private p = new Vector3();
  private sc = new Vector3();
  private up = new Vector3(0, 1, 0);

  // Cumulative pick weights: starts by road width, places by width times length.
  private starts: Float32Array;
  private places: Float32Array;

  constructor(private runs: Run[]) {
    this.starts = new Float32Array(runs.length);
    this.places = new Float32Array(runs.length);
    let a = 0, b = 0;
    runs.forEach((r, i) => { a += r.w; b += r.w * r.len; this.starts[i] = a; this.places[i] = b; });
    this.n = runs.length ? Math.min(MAX, Math.round(b / 12 / SPACING)) : 0;
    const n = this.n;
    this.run = new Uint16Array(n); this.seg = new Uint16Array(n); this.dir = new Int8Array(n);
    this.s = new Float32Array(n); this.speed = new Float32Array(n); this.lat = new Float32Array(n);
    this.size = new Float32Array(n); this.x = new Float32Array(n); this.z = new Float32Array(n);
    this.hx = new Float32Array(n); this.hz = new Float32Array(n);
    this.mesh = bodies(Math.max(1, n));
    for (let i = 0; i < n; i++) this.place(i, true);
  }

  // Puts walker i on a random run: anywhere at the start, else at one end.
  private place(i: number, anywhere: boolean) {
    // Starts per run follow the road width, so wide roads have busy pavements.
    const r = pick(anywhere ? this.places : this.starts), run = this.runs[r];
    const dir = rnd() < 0.5 ? 1 : -1;
    this.run[i] = r;
    this.dir[i] = dir;
    this.s[i] = anywhere ? rnd() * run.len : dir > 0 ? 0 : run.len;
    let k = 0;
    while (k < run.at.length - 2 && run.at[k + 1] < this.s[i]) k++;
    this.seg[i] = k;
    this.speed[i] = 0.95 + rnd() * 0.6;
    this.lat[i] = (rnd() < 0.85 ? -1 : 1) * (0.25 + rnd() * 0.9);
    this.size[i] = anywhere ? 1 : 0;
    const [x, z, tx, tz] = this.spot(i);
    this.x[i] = x; this.z[i] = z;
    this.hx[i] = tx * dir; this.hz[i] = tz * dir;
  }

  // The lane point of walker i and the run's direction there.
  private spot(i: number): [number, number, number, number] {
    const run = this.runs[this.run[i]], k = this.seg[i], p = run.pts;
    const ax = p[2 * k], az = p[2 * k + 1], bx = p[2 * k + 2], bz = p[2 * k + 3];
    const L = run.at[k + 1] - run.at[k] || 1;
    const t = Math.max(0, Math.min(1, (this.s[i] - run.at[k]) / L));
    const tx = (bx - ax) / L, tz = (bz - az) / L, d = this.dir[i], lat = this.lat[i];
    // (-tz, tx) times the walking way points to the walker's right.
    return [ax + (bx - ax) * t - tz * d * lat, az + (bz - az) * t + tx * d * lat, tx, tz];
  }

  step(dt: number) {
    const ease = Math.min(1, dt * 8), turn = Math.min(1, dt * 6);
    for (let i = 0; i < this.n; i++) {
      const run = this.runs[this.run[i]], d = this.dir[i], last = run.at.length - 2;
      const s = Math.max(0, Math.min(run.len, this.s[i] + d * this.speed[i] * dt));
      this.s[i] = s;
      let k = this.seg[i];
      while (d > 0 && k < last && s > run.at[k + 1]) k++;
      while (d < 0 && k > 0 && s < run.at[k]) k--;
      this.seg[i] = k;
      // Fade out over the last steps of the run, else fade in.
      const left = d > 0 ? run.len - s : s;
      if (left < this.speed[i] / FADE) {
        this.size[i] -= dt * FADE;
        if (this.size[i] <= 0) { this.place(i, false); continue; }
      } else this.size[i] = Math.min(1, this.size[i] + dt * FADE);
      const [x, z] = this.spot(i);
      // The body eases to its lane point, so a bend does not jump.
      const mx = (x - this.x[i]) * ease, mz = (z - this.z[i]) * ease;
      this.x[i] += mx; this.z[i] += mz;
      const ml = Math.hypot(mx, mz);
      if (ml > 1e-4) {
        this.hx[i] += (mx / ml - this.hx[i]) * turn;
        this.hz[i] += (mz / ml - this.hz[i]) * turn;
        const hl = Math.hypot(this.hx[i], this.hz[i]) || 1;
        this.hx[i] /= hl; this.hz[i] /= hl;
      }
    }
  }

  // Writes the instance matrices for the draw.
  sync() {
    for (let i = 0; i < this.n; i++) {
      const s = this.size[i] * (0.92 + 0.16 * ((i * 0.618) % 1));
      this.p.set(this.x[i], 0, this.z[i]);
      this.q.setFromAxisAngle(this.up, Math.atan2(this.hx[i], this.hz[i]));
      this.sc.set(1.2 * s, s, 0.78 * s);
      this.m.compose(this.p, this.q, this.sc);
      this.mesh.setMatrixAt(i, this.m);
    }
    this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as MeshStandardMaterial).dispose();
    this.mesh.dispose();
  }
}
