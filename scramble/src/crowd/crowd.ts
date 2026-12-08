// The crowd: walkers wait at the kerbs, cross on a green and walk off.
// Each walker steers to its next point, keeps a little room and steps left
// round anyone who comes the other way, so lanes form by themselves.
import { addBlob } from '../city/contact.ts';
import { CapsuleGeometry, Color, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import type { Crossing } from './junction.ts';

// Most walkers at once.
export const MAX = 1600;

// Stages of one walker.
const GONE = 0, WAIT = 1, TO_KERB = 2, CROSS = 3, LEAVE = 4;

// Tuning; the Dev sheet edits some of these.
export const WALK = {
  // Walkers that gather at each kerb end per cycle.
  perEnd: 34,
  // Walking speed range, m/s.
  vMin: 1.05,
  vMax: 1.55,
  // Room each walker keeps, m.
  room: 0.75,
  // How hard a walker steps left round oncoming walkers.
  keepLeft: 1.1,
};

// Clothes: mostly dark and plain, some light, a few colours. sRGB.
const CLOTHES = [0x1d1e22, 0x2a2b30, 0x23262f, 0x3a3d44, 0x4d4f55, 0x6b6c70, 0x8d8b86, 0xb9b4a8, 0xd8d4cb, 0xe9e7e2, 0x2f3a4f, 0x5a4636, 0x7a2e2e, 0x3d5a4a, 0xa8865a, 0x8a3b5c];

// A tap this near a kerb end picks its corner; ends this near it share the corner. Metres.
const TAP_NEAR = 30, CORNER = 12;
// A tap adds this many walkers per kerb end of the corner, times perEnd.
const BOOST = 1.5;
// Speed factor for a walker who hurries.
const HURRY = 1.4;

const rnd = Math.random;
// A rough bell curve in -1..1.
const bell = () => (rnd() + rnd() + rnd()) / 1.5 - 1;

// Walker bodies: one instanced mesh with a clothes colour per walker.
export function bodies(max: number) {
  // A walker is a capsule 1.65 m tall, squashed to an oval seen from above.
  const geo = new CapsuleGeometry(0.21, 1.23, 2, 8);
  geo.translate(0, 0.825, 0);
  const mat = new MeshStandardMaterial({ roughness: 0.85, metalness: 0 });
  const mesh = new InstancedMesh(geo, mat, max);
  mesh.castShadow = true;
  mesh.receiveShadow = false;
  mesh.count = 0;
  mesh.frustumCulled = false;
  const col = new Color(), colors = new Float32Array(max * 3);
  for (let i = 0; i < max; i++) {
    col.setHex(CLOTHES[Math.floor(rnd() * CLOTHES.length)]).toArray(colors, i * 3);
  }
  mesh.instanceColor = new InstancedBufferAttribute(colors, 3);
  addBlob(mesh, 0.8, 0.8, 0.45);
  return mesh;
}

export class Crowd {
  readonly mesh: InstancedMesh;
  private n = 0;
  private stage = new Uint8Array(MAX);
  private x = new Float32Array(MAX);
  private z = new Float32Array(MAX);
  private vx = new Float32Array(MAX);
  private vz = new Float32Array(MAX);
  // Heading, for the body's turn.
  private hx = new Float32Array(MAX);
  private hz = new Float32Array(MAX);
  private speed = new Float32Array(MAX);
  // Size 0 to 1: walkers fade in and out by size.
  private size = new Float32Array(MAX);
  // The crossing, the way across (1: a to b, -1: b to a), the place in the band.
  private cross = new Uint16Array(MAX);
  private way = new Int8Array(MAX);
  private lane = new Float32Array(MAX);
  // The wait point, the far exit, and the delay before the walker steps off.
  private wx = new Float32Array(MAX);
  private wz = new Float32Array(MAX);
  private ex = new Float32Array(MAX);
  private ez = new Float32Array(MAX);
  private delay = new Float32Array(MAX);
  // Seconds spent nearly still while on the way; a stuck walker squeezes past.
  private stuck = new Float32Array(MAX);
  // A neighbour grid: 1.5 m cells over 200 m, as linked lists.
  private static readonly CELL = 1.5;
  private static readonly SIDE = 134;
  private head = new Int32Array(Crowd.SIDE * Crowd.SIDE);
  private next = new Int32Array(MAX);
  private m = new Matrix4();
  private q = new Quaternion();
  private p = new Vector3();
  private s = new Vector3();
  private up = new Vector3(0, 1, 0);

  constructor(private crossings: Crossing[]) {
    this.mesh = bodies(MAX);
  }

  // Adds one walker to the back of the crowd at a kerb end.
  private spawn(c: number, way: 1 | -1) {
    if (this.n >= MAX) return;
    const k = this.crossings[c];
    const i = this.n++;
    // d points across the road from this kerb; n points along the kerb.
    const dx = k.dx * way, dz = k.dz * way, nx = -dz, nz = dx;
    const [sx, sz] = way > 0 ? k.a : k.b;
    const [fx, fz] = way > 0 ? k.b : k.a;
    const back = 1.2 + rnd() * rnd() * 6, side = bell() * 3;
    this.wx[i] = sx - dx * back + nx * side;
    this.wz[i] = sz - dz * back + nz * side;
    // Walkers come from further back and fade in on the way.
    this.x[i] = this.wx[i] - dx * 3 + nx * bell() * 2;
    this.z[i] = this.wz[i] - dz * 3 + nz * bell() * 2;
    this.vx[i] = this.vz[i] = 0;
    this.hx[i] = dx; this.hz[i] = dz;
    // Most walkers take a lane on their own left; a few stray to the right.
    // n points to the walker's right, so a left lane is negative.
    const left = rnd() < 0.88 ? -1 : 1;
    this.lane[i] = left * (0.3 + rnd() * 2);
    const out = 3 + rnd() * 6, spread = bell() * 4;
    this.ex[i] = fx + dx * out + nx * spread;
    this.ez[i] = fz + dz * out + nz * spread;
    this.cross[i] = c; this.way[i] = way;
    this.speed[i] = WALK.vMin + (WALK.vMax - WALK.vMin) * rnd();
    this.size[i] = 0;
    this.stage[i] = WAIT;
    // Front walkers step off first; a ripple runs back through the crowd.
    this.delay[i] = back * 0.25 + rnd() * 0.8;
    this.stuck[i] = 0;
  }
  // Removes walker i by moving the last walker into its place.
  private drop(i: number) {
    const j = --this.n;
    if (i === j) return;
    for (const a of [this.stage, this.x, this.z, this.vx, this.vz, this.hx, this.hz, this.speed, this.size, this.cross, this.way, this.lane, this.wx, this.wz, this.ex, this.ez, this.delay, this.stuck]) a[i] = a[j];
    const c = this.mesh.instanceColor;
    // Swap the colours, so the mix of clothes stays the same.
    if (c) {
      const r = c.getX(i), g = c.getY(i), b = c.getZ(i);
      c.setXYZ(i, c.getX(j), c.getY(j), c.getZ(j));
      c.setXYZ(j, r, g, b);
      c.needsUpdate = true;
    }
  }

  // New walkers for this wait: each kerb end gets a share over t seconds.
  private queue: number[] = [];
  private qt = 0;
  private qGap = 0;
  // Taps: extra walkers for the next wait, or a quick feed during a wait.
  private extra: number[] = [];
  private fast: number[] = [];
  private gathering = false;
  // While the walk light flashes or shows red, walkers on the road hurry.
  hurry = false;
  // A tap near a corner sends a bigger crowd there at the next green.
  // It returns false when no kerb end lies near.
  boost(x: number, z: number) {
    let best = TAP_NEAR, bx = 0, bz = 0;
    for (const k of this.crossings) for (const [ex, ez] of [k.a, k.b]) {
      const d = Math.hypot(ex - x, ez - z);
      if (d < best) { best = d; bx = ex; bz = ez; }
    }
    if (best >= TAP_NEAR) return false;
    const add: number[] = [];
    this.crossings.forEach((k, c) => {
      for (const way of [1, -1] as const) {
        const [ex, ez] = way > 0 ? k.a : k.b;
        if (Math.hypot(ex - bx, ez - bz) > CORNER) continue;
        for (let n = Math.round(WALK.perEnd * BOOST); n > 0; n--) add.push(c, way);
      }
    });
    (this.gathering ? this.fast : this.extra).push(...add);
    return true;
  }
  gather(t: number) {
    this.gathering = true;
    this.queue = this.extra;
    this.extra = [];
    for (let c = 0; c < this.crossings.length; c++) {
      const per = Math.round(WALK.perEnd * (0.6 + 0.8 * rnd()));
      for (let k = 0; k < per; k++) { this.queue.push(c, 1); this.queue.push(c, -1); }
    }
    // Shuffle the pairs, so ends fill side by side.
    for (let i = this.queue.length / 2 - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [this.queue[2 * i], this.queue[2 * j]] = [this.queue[2 * j], this.queue[2 * i]];
      [this.queue[2 * i + 1], this.queue[2 * j + 1]] = [this.queue[2 * j + 1], this.queue[2 * i + 1]];
    }
    this.qGap = t / Math.max(1, this.queue.length / 2);
    this.qt = 0;
  }
  // The walk light turns green: every waiting walker gets ready to go.
  go() {
    this.gathering = false;
    this.queue = [];
    this.fast = [];
    for (let i = 0; i < this.n; i++) if (this.stage[i] === WAIT) this.stage[i] = TO_KERB;
  }
  get count() { return this.n; }
  // Walkers still on the road; cars wait at the line while any are.
  onRoad() { let k = 0; for (let i = 0; i < this.n; i++) if (this.stage[i] === CROSS) k++; return k; }
  // Walkers per stage, for QA: gone, wait, to kerb, cross, leave.
  stages() { const c = [0, 0, 0, 0, 0]; for (let i = 0; i < this.n; i++) c[this.stage[i]]++; return c; }

  step(dt: number) {
    // Feed the queue.
    if (this.queue.length) {
      this.qt += dt;
      while (this.qt >= this.qGap && this.queue.length) {
        this.qt -= this.qGap;
        const c = this.queue.shift() ?? 0, way = this.queue.shift() === 1 ? 1 : -1;
        this.spawn(c, way);
      }
    }
    // A tap mid-wait feeds two walkers a step.
    for (let k = 0; k < 2 && this.fast.length; k++) {
      const c = this.fast.shift() ?? 0, way = this.fast.shift() === 1 ? 1 : -1;
      this.spawn(c, way);
    }
    this.bin();
    const S = Crowd.SIDE, C = Crowd.CELL, H = S / 2, R = WALK.room;
    for (let i = 0; i < this.n; i++) {
      const st = this.stage[i];
      const k = this.crossings[this.cross[i]], w = this.way[i];
      const dx = k.dx * w, dz = k.dz * w, nx = -dz, nz = dx;
      const [sx, sz] = w > 0 ? k.a : k.b;
      const [fx, fz] = w > 0 ? k.b : k.a;
      let tx: number, tz: number, v = this.speed[i] * (this.hurry && st >= CROSS ? HURRY : 1);
      if (st === WAIT) { tx = this.wx[i]; tz = this.wz[i]; v *= 0.7; }
      else if (st === TO_KERB) {
        if (this.delay[i] > 0) { this.delay[i] -= dt; tx = this.wx[i]; tz = this.wz[i]; v *= 0.5; }
        else { tx = sx + nx * this.lane[i]; tz = sz + nz * this.lane[i]; }
      } else if (st === CROSS) { tx = fx + nx * this.lane[i]; tz = fz + nz * this.lane[i]; }
      else { tx = this.ex[i]; tz = this.ez[i]; }
      let ax = tx - this.x[i], az = tz - this.z[i];
      const dist = Math.hypot(ax, az) || 1;
      // Slow down near a stopping point.
      const stopping = st === WAIT || (st === TO_KERB && this.delay[i] > 0);
      const want = stopping ? Math.min(v, dist * 0.6) : v;
      let fxv = (ax / dist * want - this.vx[i]) * 2.2, fzv = (az / dist * want - this.vz[i]) * 2.2;
      // Neighbours: keep room, and step left round oncoming walkers.
      const cx = Math.floor(this.x[i] / C) + H, cz = Math.floor(this.z[i] / C) + H;
      const hx = this.hx[i], hz = this.hz[i];
      // A walker stuck for 2 s keeps half the room.
      const room = this.stuck[i] > 2 ? R * 0.5 : R;
      for (let gx = cx - 2; gx <= cx + 2; gx++) {
        if (gx < 0 || gx >= S) continue;
        for (let gz = cz - 2; gz <= cz + 2; gz++) {
          if (gz < 0 || gz >= S) continue;
          for (let j = this.head[gx * S + gz]; j >= 0; j = this.next[j]) {
            if (j === i) continue;
            const ox = this.x[i] - this.x[j], oz = this.z[i] - this.z[j];
            const d = Math.hypot(ox, oz);
            if (d < room && d > 1e-4) {
              const f = (room - d) / room * 4;
              fxv += ox / d * f; fzv += oz / d * f;
            }
            // Oncoming and ahead: step to own left.
            if (st >= TO_KERB && d < 3 && hx * this.hx[j] + hz * this.hz[j] < -0.3 && -(ox * hx + oz * hz) > 0) {
              const f = WALK.keepLeft * (1 - d / 3);
              fxv += hz * f; fzv += -hx * f;
            }
          }
        }
      }
      // On the zebra, a soft wall holds walkers inside the band.
      if (st === CROSS) {
        const lat = (this.x[i] - sx) * nx + (this.z[i] - sz) * nz;
        const over = Math.abs(lat) - 3;
        if (over > 0) { fxv -= Math.sign(lat) * nx * over * 3; fzv -= Math.sign(lat) * nz * over * 3; }
      }
      this.vx[i] += fxv * dt; this.vz[i] += fzv * dt;
      const sp = Math.hypot(this.vx[i], this.vz[i]), cap = v * 1.3;
      if (sp > cap) { this.vx[i] *= cap / sp; this.vz[i] *= cap / sp; }
      // The heading turns towards the motion; a still walker faces the road.
      if (sp > 0.25) {
        const blend = Math.min(1, dt * 6);
        this.hx[i] += (this.vx[i] / sp - this.hx[i]) * blend;
        this.hz[i] += (this.vz[i] / sp - this.hz[i]) * blend;
        const hl = Math.hypot(this.hx[i], this.hz[i]) || 1;
        this.hx[i] /= hl; this.hz[i] /= hl;
      }
      if (st >= TO_KERB && !stopping && sp < 0.3) this.stuck[i] += dt; else this.stuck[i] = Math.max(0, this.stuck[i] - dt * 2);
      // Next stage on arrival.
      if (st === TO_KERB && this.delay[i] <= 0 && dist < 1.4) this.stage[i] = CROSS;
      else if (st === CROSS && (this.x[i] - fx) * dx + (this.z[i] - fz) * dz > -0.8) this.stage[i] = LEAVE;
      // Fade in on arrival, out at the exit.
      if (st === LEAVE && (dist < 4 || this.stuck[i] > 1)) this.size[i] = Math.max(0, this.size[i] - dt * 1.6);
      else this.size[i] = Math.min(1, this.size[i] + dt * 1.6);
    }
    for (let i = 0; i < this.n; i++) {
      this.x[i] += this.vx[i] * dt; this.z[i] += this.vz[i] * dt;
    }
    for (let i = this.n - 1; i >= 0; i--) if (this.stage[i] === LEAVE && this.size[i] <= 0) { this.stage[i] = GONE; this.drop(i); }
  }
  // Sorts walkers into the neighbour grid.
  private bin() {
    const S = Crowd.SIDE, C = Crowd.CELL, H = S / 2;
    this.head.fill(-1);
    for (let i = 0; i < this.n; i++) {
      const gx = Math.floor(this.x[i] / C) + H, gz = Math.floor(this.z[i] / C) + H;
      if (gx < 0 || gx >= S || gz < 0 || gz >= S) { this.next[i] = -1; continue; }
      const c = gx * S + gz;
      this.next[i] = this.head[c];
      this.head[c] = i;
    }
  }
  // Writes the instance matrices for the draw.
  sync() {
    for (let i = 0; i < this.n; i++) {
      const s = this.size[i] * (0.92 + 0.16 * ((i * 0.618) % 1));
      this.p.set(this.x[i], 0, this.z[i]);
      this.q.setFromAxisAngle(this.up, Math.atan2(this.hx[i], this.hz[i]));
      this.s.set(1.2 * s, s, 0.78 * s);
      this.m.compose(this.p, this.q, this.s);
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
