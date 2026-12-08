// Cars: they queue at the stop line on red, go on green, and wait while walkers are on the road.
// Each lane follows a leader by the intelligent driver model.
import { addBlob } from '../city/contact.ts';
import { BoxGeometry, Color, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshBasicMaterial, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { KINDS, kindGeometry } from './models.ts';
import type { Lane } from './lanes.ts';
import { Glints } from '../city/glints.ts';
import type { Car } from '../crowd/cycle.ts';

const MAX = 320;
// Driving: top speed m/s, acceleration, comfortable braking, the gap at rest, time headway.
const V0 = 11, A = 1.6, B = 2.6, S0 = 2.2, T = 1.3;
// Mean seconds between arrivals in one lane, the most cars in one lane, car length.
// A lane clears about five cars a green, so arrivals stay a little under that.
const ARRIVE = 15, QUEUE = 10, LEN = 4.5;
// Fade at the lane ends, metres.
const FADE = 14;
const rnd = Math.random;

export class Cars {
  readonly mesh = new Group();
  // One mesh per kind; a car shows in its own kind's mesh only.
  private bodies: InstancedMesh[];
  private kind = new Uint8Array(MAX);
  private colors: InstancedBufferAttribute;
  private signs: InstancedMesh;
  private signMat = new MeshBasicMaterial({ color: 0x000000, toneMapped: false });
  private heads: InstancedMesh;
  private tails: InstancedMesh;
  private headMat = new MeshBasicMaterial({ color: 0x000000, toneMapped: false });
  private tailMat = new MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  private n = 0;
  private lane = new Uint16Array(MAX);
  private s = new Float32Array(MAX);
  private v = new Float32Array(MAX);
  // Free to cross the stop line.
  private gone = new Uint8Array(MAX);
  private next: Float32Array;
  private night = 0;
  // Head and tail lights mirrored in the wet road, two per car.
  private glints = new Glints(MAX * 2);
  private m = new Matrix4();
  private q = new Quaternion();
  private p = new Vector3();
  private sc = new Vector3();
  private up = new Vector3(0, 1, 0);
  private col = new Color();
  private zero = new Matrix4().makeScale(0, 0, 0);
  private lm = new Matrix4();
  private tm = new Matrix4();

  constructor(private lanes: Lane[]) {
    // Glossy paint; the dark glass shares it.
    const mat = new MeshStandardMaterial({ roughness: 0.3, metalness: 0.35, vertexColors: true });
    this.colors = new InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
    this.bodies = KINDS.map((_, k) => {
      const m = new InstancedMesh(kindGeometry(k), mat, MAX);
      m.castShadow = true;
      m.count = 0;
      m.frustumCulled = false;
      m.instanceColor = this.colors;
      addBlob(m, KINDS[k].wid + 0.5, KINDS[k].len + 0.6, 0.6);
      this.mesh.add(m);
      return m;
    });
    // Lamps as thin bars, placed at each car's nose and tail; the taxi's roof sign.
    const head = new BoxGeometry(1.3, 0.13, 0.05);
    const tail = new BoxGeometry(1.4, 0.13, 0.05);
    const sign = new BoxGeometry(0.5, 0.18, 0.22);
    this.heads = new InstancedMesh(head, this.headMat, MAX);
    this.tails = new InstancedMesh(tail, this.tailMat, MAX);
    this.signs = new InstancedMesh(sign, this.signMat, MAX);
    this.tails.instanceColor = new InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
    for (const l of [this.heads, this.tails, this.signs]) { l.count = 0; l.frustumCulled = false; this.mesh.add(l); }
    this.mesh.add(this.glints.mesh);
    // Lanes start part full, so the first frame has traffic.
    this.next = new Float32Array(lanes.length).map(() => rnd() * ARRIVE);
    lanes.forEach((l, k) => {
      for (let s = l.stop - S0 - 1 - rnd() * 20; s > FADE && this.n < MAX; s -= LEN + S0 + rnd() * 25) this.add(k, s, 0);
    });
  }

  private add(k: number, s: number, v: number) {
    const i = this.n++;
    this.lane[i] = k; this.s[i] = s; this.v[i] = v; this.gone[i] = 0;
    // A kind by its share of the traffic, then a paint for that kind.
    let r = rnd(), kind = 0;
    while (kind < KINDS.length - 1 && r > KINDS[kind].share) { r -= KINDS[kind].share; kind++; }
    this.kind[i] = kind;
    const paint = KINDS[kind].paint;
    this.col.setHex(paint[Math.floor(rnd() * paint.length)]);
    this.colors.setXYZ(i, this.col.r, this.col.g, this.col.b);
    this.colors.needsUpdate = true;
  }
  private drop(i: number) {
    const j = --this.n;
    if (i === j) return;
    this.lane[i] = this.lane[j]; this.s[i] = this.s[j]; this.v[i] = this.v[j]; this.gone[i] = this.gone[j];
    this.kind[i] = this.kind[j];
    const c = this.colors;
    c.setXYZ(i, c.getX(j), c.getY(j), c.getZ(j));
    c.needsUpdate = true;
  }

  get count() { return this.n; }
  // Cars between their stop line and the far side, for QA.
  inJunction() { let k = 0; for (let i = 0; i < this.n; i++) { const l = this.lanes[this.lane[i]]; if (this.s[i] > l.stop - 1 && this.s[i] < l.at[2]) k++; } return k; }

  // lights: each group's car light; walkers: how many walkers are still on the road.
  step(dt: number, lights: [Car, Car], walkers: number) {
    // New arrivals at the far end of each lane, when the entry is clear.
    for (let k = 0; k < this.lanes.length; k++) {
      this.next[k] -= dt;
      if (this.next[k] > 0 || this.n >= MAX) continue;
      let clear = true, inLane = 0;
      for (let i = 0; i < this.n; i++) {
        if (this.lane[i] !== k) continue;
        inLane++;
        if (this.s[i] < LEN + S0 + 4) clear = false;
      }
      if (inLane >= QUEUE) clear = false;
      if (!clear) continue;
      this.add(k, 0, V0 * 0.8);
      this.next[k] = ARRIVE * (0.4 + 1.2 * rnd());
    }
    // The leader of each car: the nearest car ahead in its lane.
    for (let i = 0; i < this.n; i++) {
      const l = this.lanes[this.lane[i]], v = this.v[i];
      let gap = Infinity, dv = 0;
      for (let j = 0; j < this.n; j++) {
        if (j === i || this.lane[j] !== this.lane[i]) continue;
        const d = this.s[j] - this.s[i] - LEN;
        if (d > -LEN * 0.5 && d < gap) { gap = d; dv = v - this.v[j]; }
      }
      // The stop line acts as a car at rest until the car may go.
      const light = lights[l.group], toLine = l.stop - this.s[i];
      if (toLine <= 0) this.gone[i] = 1;
      else if (light === 'green' && walkers === 0) { if (toLine < 30) this.gone[i] = 1; }
      // Amber, red, or walkers on the road: stop if the car can, else go on.
      else this.gone[i] = toLine > v * v / (2 * B) + 0.5 ? 0 : 1;
      if (!this.gone[i] && toLine < gap) { gap = toLine; dv = v; }
      const want = S0 + v * T + v * dv / (2 * Math.sqrt(A * B));
      let acc = A * (1 - (v / V0) ** 4 - (want / Math.max(0.1, gap)) ** 2);
      acc = Math.max(-9, acc);
      this.v[i] = Math.max(0, v + acc * dt);
    }
    for (let i = this.n - 1; i >= 0; i--) {
      this.s[i] += this.v[i] * dt;
      if (this.s[i] > this.lanes[this.lane[i]].len) this.drop(i);
    }
  }

  // Lamps glow with the dark: 0 by day, 1 at night.
  setNight(lamps: number) {
    this.night = Math.min(1, Math.max(0, (lamps - 0.25) / 0.35));
    this.headMat.color.setRGB(1, 0.95, 0.85).multiplyScalar(0.15 + 2.2 * this.night);
    this.signMat.color.setRGB(1, 0.86, 0.55).multiplyScalar(0.5 + 1.2 * this.night);
    this.glints.gain = this.night;
  }

  // Writes the instance matrices and the brake lights.
  sync() {
    const tc = this.tails.instanceColor!;
    for (let i = 0; i < this.n; i++) {
      const l = this.lanes[this.lane[i]], s = this.s[i];
      let k = 0;
      while (k < 2 && l.at[k + 1] < s) k++;
      const L = l.at[k + 1] - l.at[k] || 1, t = (s - l.at[k]) / L;
      const ax = l.pts[2 * k], az = l.pts[2 * k + 1], bx = l.pts[2 * k + 2], bz = l.pts[2 * k + 3];
      const size = Math.min(1, s / FADE, (l.len - s) / FADE);
      this.p.set(ax + (bx - ax) * t, 0, az + (bz - az) * t);
      this.q.setFromAxisAngle(this.up, Math.atan2(bx - ax, bz - az));
      this.sc.setScalar(Math.max(0.001, size));
      this.m.compose(this.p, this.q, this.sc);
      const kd = KINDS[this.kind[i]], half = kd.len / 2;
      for (let b = 0; b < this.bodies.length; b++) this.bodies[b].setMatrixAt(i, b === this.kind[i] ? this.m : this.zero);
      // Lamps sit at the nose and tail of this kind, at its lamp height.
      this.heads.setMatrixAt(i, this.lm.copy(this.m).multiply(this.tm.makeTranslation(0, kd.lamp, half + 0.02)));
      this.tails.setMatrixAt(i, this.lm.copy(this.m).multiply(this.tm.makeTranslation(0, kd.lamp + 0.06, -half - 0.02)));
      this.signs.setMatrixAt(i, kd.sign ? this.lm.copy(this.m).multiply(this.tm.makeTranslation(0, kd.sign, -0.45)) : this.zero);
      // Tail lights: dim at night, bright when the car stands or brakes.
      const brake = this.v[i] < 2 ? 1 : 0;
      const r = 0.12 + 0.6 * this.night + 1.6 * brake * (0.4 + 0.6 * this.night);
      tc.setXYZ(i, r, r * 0.06, r * 0.05);
      const fx = (bx - ax) / L, fz = (bz - az) / L, ux = fx * size, uz = fz * size, x = this.p.x, z = this.p.z;
      this.glints.put(2 * i, x + ux * half, kd.lamp * size, z + uz * half, 1, 0.95, 0.85, 0.9 * size, fx, fz);
      this.glints.put(2 * i + 1, x - ux * half, (kd.lamp + 0.06) * size, z - uz * half, r * 0.5, r * 0.03, r * 0.025, 0.8 * size, -fx, -fz);
    }
    this.glints.show(2 * this.n);
    for (const m of [...this.bodies, this.heads, this.tails, this.signs]) { m.count = this.n; m.instanceMatrix.needsUpdate = true; }
    tc.needsUpdate = true;
  }

  dispose() {
    const all = [...this.bodies, this.heads, this.tails, this.signs];
    for (const m of all) m.geometry.dispose();
    (this.bodies[0].material as MeshStandardMaterial).dispose();
    this.headMat.dispose();
    this.signMat.dispose();
    this.glints.dispose();
    this.tailMat.dispose();
    for (const m of all) m.dispose();
  }
}
