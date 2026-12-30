// Debris: rigid boxes knocked loose by havoc. Semi-implicit motion, buoyancy on the
// solver's water, Coulomb friction on the terrain, and sleep when still.
import { heightAt, normalAt } from './terrain.ts';
import { depthAt, surfaceAt, velocityAt, displace, DRY } from './water.ts';
import { push } from './events.ts';
import { sampleAt, SAMPLE, SAMPLE_LEN } from './hazards.ts';
import { createRng } from './rng.ts';
import type { Shape, Vec3 } from './structures.ts';
import type { World } from './world.ts';
import type { Hasher } from './hash.ts';

export interface Debris {
  cap: number;
  count: number;
  next: number;
  awake: number;
  dirty: boolean;
  alive: Uint8Array;
  kind: Uint8Array;
  color: Uint16Array;
  px: Float32Array;
  py: Float32Array;
  pz: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  vz: Float32Array;
  qx: Float32Array;
  qy: Float32Array;
  qz: Float32Array;
  qw: Float32Array;
  wx: Float32Array;
  wy: Float32Array;
  wz: Float32Array;
  // Half sizes in metres.
  hx: Float32Array;
  hy: Float32Array;
  hz: Float32Array;
  invMass: Float32Array;
  kA: Float32Array;
  kW: Float32Array;
  rho: Float32Array;
  mu: Float32Array;
  owner: Int32Array;
  part: Int32Array;
  sleep: Uint8Array;
  still: Uint8Array;
  ttl: Uint16Array;
  rest: Uint16Array;
  wet: Uint8Array;
}

export interface SpawnSpec {
  pos: Vec3;
  half: Vec3;
  kind?: number;
  vel?: Vec3;
  quat?: [number, number, number, number];
  angVel?: Vec3;
  rho?: number;
  kA?: number;
  kW?: number;
  mu?: number;
  color?: number;
  owner?: number;
  part?: number;
  ttl?: number;
}

export const DEBRIS_CAP = 4096;
const G = 9.81;
const RHO_WATER = 1000;
// Drag toward the water's own velocity, per second, at full submersion.
const WATER_DRAG = 2.2;
const RESTITUTION = 0.25;
// Landings faster than this do not bounce.
const PANCAKE = 12;
const SLEEP_SPEED = 0.18, SLEEP_SPIN = 0.3, SLEEP_TICKS = 15;
const GROUND_EPS = 0.03;
// Ticks a body with a lifetime takes to sink away once it expires.
// A lifetime counts from spawn or the last shock, moving or not.
export const DEBRIS_FADE = 60;
// Ejecta glow at full heat for EJECTA_HOLD ticks, through the longest flights.
// They then cool to dark rock by DEBRIS_HOT ticks after spawn.
export const EJECTA_HOLD = 180;
export const DEBRIS_HOT = 480;

// Heat 1 to 0 for a body of this age in ticks; the view turns it into glow.
export function ejectaHeat(age: number) {
  const t = Math.min(1, Math.max(0, (age - EJECTA_HOLD) / (DEBRIS_HOT - EJECTA_HOLD)));
  return 1 - t * t * (3 - 2 * t);
}
// Bodies that hit water faster than this, in m/s, splash; a tick allows SPLASH_MAX.
const SPLASH_SPEED = 6, SPLASH_MAX = 4;

export function createDebris(cap = DEBRIS_CAP): Debris {
  const f = () => new Float32Array(cap);
  return {
    cap, count: 0, next: 0, awake: 0, dirty: true,
    alive: new Uint8Array(cap), kind: new Uint8Array(cap), color: new Uint16Array(cap),
    px: f(), py: f(), pz: f(), vx: f(), vy: f(), vz: f(),
    qx: f(), qy: f(), qz: f(), qw: f().fill(1), wx: f(), wy: f(), wz: f(),
    hx: f(), hy: f(), hz: f(), invMass: f(), kA: f(), kW: f(), rho: f(), mu: f(),
    owner: new Int32Array(cap).fill(-1), part: new Int32Array(cap).fill(-1),
    sleep: new Uint8Array(cap), still: new Uint8Array(cap),
    // ttl: ticks a body lives before it fades; 0 keeps it for good.
    ttl: new Uint16Array(cap), rest: new Uint16Array(cap),
    wet: new Uint8Array(cap),
  };
}

// Returns the slot, or -1 when the pool is full.
export function spawn(d: Debris, { kind = 0, pos, vel = [0, 0, 0], quat = [0, 0, 0, 1], angVel = [0, 0, 0], half, rho = 1000, kA = 0.05, kW = 0.6, mu = 0.7, color = 0, owner = -1, part = -1, ttl = 0 }: SpawnSpec) {
  let i = -1;
  for (let k = 0; k < d.cap; k++) {
    const j = (d.next + k) % d.cap;
    if (!d.alive[j]) { i = j; break; }
  }
  if (i < 0) return -1;
  d.next = (i + 1) % d.cap;
  d.alive[i] = 1; d.kind[i] = kind; d.color[i] = color;
  [d.px[i], d.py[i], d.pz[i]] = pos; [d.vx[i], d.vy[i], d.vz[i]] = vel;
  [d.qx[i], d.qy[i], d.qz[i], d.qw[i]] = quat; [d.wx[i], d.wy[i], d.wz[i]] = angVel;
  [d.hx[i], d.hy[i], d.hz[i]] = half;
  d.rho[i] = rho; d.kA[i] = kA; d.kW[i] = kW; d.mu[i] = mu;
  d.invMass[i] = 1 / Math.max(1e-3, rho * 8 * half[0] * half[1] * half[2]);
  d.owner[i] = owner; d.part[i] = part;
  d.sleep[i] = 0; d.still[i] = 0;
  d.ttl[i] = Math.min(ttl, 65535 - DEBRIS_FADE); d.rest[i] = 0; d.wet[i] = 0;
  d.count++;
  d.dirty = true;
  return i;
}

export function wake(d: Debris, x: number, z: number, r: number) {
  for (let i = 0; i < d.cap; i++) {
    if (d.alive[i] && d.sleep[i] && (d.px[i] - x) * (d.px[i] - x) + (d.pz[i] - z) * (d.pz[i] - z) < r * r) { d.sleep[i] = 0; d.still[i] = 0; }
  }
}

export function awakeCount(d: Debris) {
  let n = 0;
  for (let i = 0; i < d.cap; i++) if (d.alive[i] && !d.sleep[i]) n++;
  return n;
}

const nrm = [0, 1, 0], wv = [0, 0], probe = new Float32Array(SAMPLE_LEN);

export function stepDebris(d: Debris, w: World, dt: number) {
  const { terrain, fluid } = w;
  const kicks = w.bus?.emitters.length > 0;
  let awake = 0, changed = false, splashes = 0;
  for (let i = 0; i < d.cap; i++) {
    if (!d.alive[i]) continue;
    // A passing shock wakes and throws sleepers too.
    if (kicks) {
      sampleAt(w.bus, w, d.px[i], d.py[i], d.pz[i], probe);
      const imp = probe[SAMPLE.IMP];
      if (imp > 0) {
        d.sleep[i] = 0; d.still[i] = 0; d.rest[i] = 0;
        d.vx[i] += probe[SAMPLE.IX] * imp * 0.6; d.vz[i] += probe[SAMPLE.IZ] * imp * 0.6; d.vy[i] += imp * 0.35;
      }
    }
    // A body with a lifetime counts down, sinks, then frees its slot.
    if (d.ttl[i]) {
      d.rest[i]++;
      if (d.rest[i] > d.ttl[i] || d.rest[i] <= DEBRIS_HOT) changed = true;
      if (d.rest[i] >= d.ttl[i] + DEBRIS_FADE) { d.alive[i] = 0; d.sleep[i] = 0; d.owner[i] = -1; d.count--; continue; }
    }
    if (d.sleep[i]) continue;
    awake++;
    const x = d.px[i], z = d.pz[i], hy = d.hy[i];
    // Buoyancy lifts by the share of the body under the surface.
    let sub = 0, uw = 0, ww = 0;
    if (fluid && depthAt(fluid, x, z) > DRY) {
      const s = surfaceAt(fluid, x, z);
      sub = Math.min(1, Math.max(0, (s - (d.py[i] - hy)) / (2 * hy)));
      if (sub > 0) { velocityAt(fluid, x, z, wv); uw = wv[0]; ww = wv[1]; }
    }
    // A fast entry splashes and pushes a small ring through the water.
    if (sub > 0 && !d.wet[i] && d.vy[i] < -SPLASH_SPEED && splashes < SPLASH_MAX && w.events) {
      splashes++;
      const size = Math.max(d.hx[i], hy, d.hz[i]);
      push(w, 'debris.splash', size, x, z);
      // Tom asked for small rings: a third of the old reach, a fifth of the depth.
      displace(fluid, x, z, Math.max(1.5, size), Math.min(0.1, 0.006 * -d.vy[i] * size));
    }
    d.wet[i] = sub > 0 ? 1 : 0;
    const ay = -G + G * (RHO_WATER / d.rho[i]) * sub;
    const kw = WATER_DRAG * sub, k = d.kA[i] + kw;
    // Implicit drag pulls toward still air or moving water; it never overshoots.
    let vx = (d.vx[i] + kw * dt * uw) / (1 + k * dt);
    let vy = (d.vy[i] + ay * dt) / (1 + k * dt);
    let vz = (d.vz[i] + kw * dt * ww) / (1 + k * dt);

    const floor = heightAt(terrain, x, z);
    const grounded = d.py[i] - hy <= floor + GROUND_EPS;
    if (grounded) {
      normalAt(terrain, x, z, nrm);
      const vn = vx * nrm[0] + vy * nrm[1] + vz * nrm[2];
      if (vn < 0) {
        const bounce = -vn > PANCAKE ? 0 : -vn > 1 ? RESTITUTION : 0;
        const jn = -vn * (1 + bounce);
        vx += nrm[0] * jn; vy += nrm[1] * jn; vz += nrm[2] * jn;
        // Coulomb friction: the tangential change is at most mu times the normal one.
        const tn = vx * nrm[0] + vy * nrm[1] + vz * nrm[2];
        const tx = vx - nrm[0] * tn, ty = vy - nrm[1] * tn, tz = vz - nrm[2] * tn;
        const tl = Math.sqrt(tx * tx + ty * ty + tz * tz), budget = d.mu[i] * jn;
        const keep = tl <= budget ? 0 : (tl - budget) / tl;
        vx = nrm[0] * tn + tx * keep; vy = nrm[1] * tn + ty * keep; vz = nrm[2] * tn + tz * keep;
      }
    }
    // Trapezoid position update: exact for constant acceleration in the air.
    if (grounded) { d.px[i] += vx * dt; d.py[i] += vy * dt; d.pz[i] += vz * dt; }
    else { d.px[i] += 0.5 * (d.vx[i] + vx) * dt; d.py[i] += 0.5 * (d.vy[i] + vy) * dt; d.pz[i] += 0.5 * (d.vz[i] + vz) * dt; }
    d.vx[i] = vx; d.vy[i] = vy; d.vz[i] = vz;
    const after = heightAt(terrain, d.px[i], d.pz[i]);
    if (d.py[i] - hy < after) d.py[i] = after + hy;

    // Spin: implicit damping, stronger in water and on the ground.
    const kwSpin = d.kW[i] + (grounded ? 6 : 0) + kw;
    const damp = 1 / (1 + kwSpin * dt);
    d.wx[i] *= damp; d.wy[i] *= damp; d.wz[i] *= damp;
    integrateQuat(d, i, dt);

    const speed2 = vx * vx + vy * vy + vz * vz, spin2 = d.wx[i] * d.wx[i] + d.wy[i] * d.wy[i] + d.wz[i] * d.wz[i];
    const settled = (grounded || (sub > 0 && uw * uw + ww * ww < 0.0025)) && speed2 < SLEEP_SPEED * SLEEP_SPEED && spin2 < SLEEP_SPIN * SLEEP_SPIN;
    d.still[i] = settled ? Math.min(255, d.still[i] + 1) : 0;
    if (d.still[i] >= SLEEP_TICKS) {
      d.sleep[i] = 1;
      d.vx[i] = d.vy[i] = d.vz[i] = 0;
      d.wx[i] = d.wy[i] = d.wz[i] = 0;
    }
  }
  d.awake = awake;
  // A pool at rest keeps its last instance data; the view skips the upload.
  if (awake > 0 || changed) d.dirty = true;
}

// 0 while a body lives; rises to 1 as an expired body sinks away.
export function fadeOf(d: Debris, i: number) {
  if (!d.ttl[i] || d.rest[i] <= d.ttl[i]) return 0;
  return Math.min(1, (d.rest[i] - d.ttl[i]) / DEBRIS_FADE);
}

// q += 0.5 * (w as a pure quaternion) * q * dt, then renormalise.
function integrateQuat(d: Debris, i: number, dt: number) {
  const wx = d.wx[i], wy = d.wy[i], wz = d.wz[i];
  if (wx === 0 && wy === 0 && wz === 0) return;
  const qx = d.qx[i], qy = d.qy[i], qz = d.qz[i], qw = d.qw[i], h = 0.5 * dt;
  let nx = qx + h * (wx * qw + wy * qz - wz * qy);
  let ny = qy + h * (wy * qw + wz * qx - wx * qz);
  let nz = qz + h * (wz * qw + wx * qy - wy * qx);
  let nw = qw - h * (wx * qx + wy * qy + wz * qz);
  const l = Math.sqrt(nx * nx + ny * ny + nz * nz + nw * nw) || 1;
  d.qx[i] = nx / l; d.qy[i] = ny / l; d.qz[i] = nz / l; d.qw[i] = nw / l;
}

// Densities by palette key: timber floats, stone and roof tiles sink.
const RHO: Record<string, number> = { timber: 600, wood: 600, thatch: 300, stone: 2000, wallCream: 1900, wallWhite: 1900, roofTerracotta: 1700, roofSlate: 2400, glass: 1300, canvas: 400 };

// Moves parts the structures released into the pool.
export function drainDetached(w: World) {
  const S = w.structures, d = w.debris;
  if (!S.detached.length) return;
  const rng = w.debrisRng ??= createRng(`${w.seed}/debris`);
  for (const { part: k, ix, iz, imp } of S.detached) {
    const b = S.parts.bld[k], plan = S.plans[b], p = plan.parts[k - S.partStart[b]];
    const o = k * 7, home = S.parts.home;
    const up = 0.4 * imp, out = 0.6 * imp;
    const spin = () => rng.range(-1, 1) * Math.min(8, 0.5 + imp * 0.4);
    spawn(d, {
      kind: SHAPES.indexOf(p.shape) < 0 ? 0 : SHAPES.indexOf(p.shape),
      pos: [home[o], home[o + 1], home[o + 2]],
      vel: [ix * out + rng.range(-1, 1), up + rng.range(0, 1.5), iz * out + rng.range(-1, 1)],
      quat: [home[o + 3], home[o + 4], home[o + 5], home[o + 6]],
      angVel: [spin(), spin(), spin()],
      half: [p.size[0] / 2, Math.max(0.05, p.size[1] / 2), p.size[2] / 2],
      rho: RHO[p.color] ?? 1000,
      color: PALETTE_KEYS.indexOf(p.color) < 0 ? 0 : PALETTE_KEYS.indexOf(p.color),
      owner: b, part: k,
    });
  }
  S.detached.length = 0;
}

// Part shapes the view draws, and palette keys it colours by; indices travel in the pool.
export const SHAPES: Shape[] = ['rbox', 'wedge', 'cyl', 'cone', 'sails'];
export const PALETTE_KEYS = ['timber', 'stone', 'wallCream', 'wallWhite', 'roofTerracotta', 'roofSlate', 'thatch', 'glass', 'canvas', 'wood'];

export function hashDebris(d: Debris, h: Hasher) {
  h.array(d.alive);
  h.array(d.px); h.array(d.py); h.array(d.pz);
  h.array(d.qx); h.array(d.qy); h.array(d.qz); h.array(d.qw);
  h.array(d.sleep);
  h.array(d.rest);
}
