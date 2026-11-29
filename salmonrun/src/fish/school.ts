// Load order: fish/body runs first.
import './body.ts';
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { reduced } from '../../../shared/stim.js';
import { DX, LENGTH, STEP_LOGS, WIDTH } from '../sim/bed.ts';
import { bed, field, readBack, sample, touch } from '../sim/solve.ts';
import { PER_SHOAL, SHOAL_IDS, shoals } from './body.ts';

// A steady run below the lower step log: fish hold, push and leap it.
// x runs downstream, z across; upstream is -x.
export type Mode = 'off' | 'hold' | 'push' | 'jump' | 'up';
export interface Fish {
  // 0 chum, 1 pink.
  kind: number;
  // The shoal index in SHOAL_IDS, and the fish's slot in it.
  shoal: number;
  slot: number;
  len: number;
  x: number; z: number; y: number;
  vx: number; vz: number; vy: number;
  head: number;
  mode: Mode;
  timer: number;
  phase: number;
  effort: number;
  roll: number;
  pitch: number;
}

const N = SHOAL_IDS.length * PER_SHOAL;
// This many fish are in the water at once.
const RUN = 36;
// Cruise and burst speeds through the water, in metres per second.
const CRUISE = 1.3;
const BURST = 2.6;
// The turn rate in radians per second; big fish turn slowly.
const TURN = 1.3;
// Fish keep this much clear water from each other, in metres.
const SPACE = 0.55;
// Holding fish drift toward neighbours within this reach, so groups form.
const GROUP = 2;
// Seconds between readbacks of the flow.
const READ_EVERY = 0.2;
// The weir in world x: the lower step log's line.
const WEIR = STEP_LOGS[0].ys - LENGTH / 2;
// A fish over the weir swims on and leaves this far upstream of it.
const GONE = 8;
// A pushing fish this close below the weir leaps it about once in this many seconds.
const LEAP_EVERY = 12;

const ci = (z: number): number => (z + WIDTH / 2) / DX;
const cj = (x: number): number => (x + LENGTH / 2) / DX;
const depthAt = (x: number, z: number): number => sample(field.at >= 0 ? field.h : bed.h0, ci(z), cj(x));
const bedAt = (x: number, z: number): number => sample(bed.z, ci(z), cj(x));

// Every fish; main.ts hands it to the Dev test hooks.
export const fish: Fish[] = [];

for (let i = 0; i < N; i++) {
  const shoal = Math.floor(i / PER_SHOAL), kind = shoal < 2 ? 0 : 1, sex = shoal % 2;
  // Males run a little larger than females.
  const size = sex === 0 ? 1.06 : 0.95;
  fish.push({
    kind, shoal, slot: i % PER_SHOAL,
    len: (kind === 0 ? 0.66 + Math.random() * 0.16 : 0.48 + Math.random() * 0.12) * size,
    x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, head: Math.PI, mode: 'off', timer: 0,
    phase: Math.random() * 6.28, effort: 0, roll: 0, pitch: 0,
  });
}

// A wet place below the weir with at least this much water, or null.
function wetSpot(minDepth: number): [number, number] | null {
  for (let t = 0; t < 60; t++) {
    const x = WEIR + 1.5 + Math.random() * 5;
    const z = (Math.random() - 0.5) * WIDTH * 0.6;
    if (depthAt(x, z) > minDepth) return [x, z];
  }
  return null;
}

// Brings an idle fish into the pool below the weir: chum 55 %, half of each sex.
function arrive(): void {
  const shoal = (Math.random() < 0.55 ? 0 : 2) + (Math.random() < 0.5 ? 0 : 1);
  const f = fish.find(g => g.mode === 'off' && g.shoal === shoal) ?? fish.find(g => g.mode === 'off');
  const p = wetSpot(0.3) ?? wetSpot(0.12);
  if (!f || !p) return;
  f.x = p[0]; f.z = p[1];
  f.vx = 0; f.vz = 0; f.vy = 0;
  f.head = Math.PI + (Math.random() - 0.5) * 0.4;
  f.mode = 'hold';
  f.timer = 4 + Math.random() * 20;
  f.roll = 0; f.pitch = 0;
  f.y = swimY(f);
}
const live = (f: Fish): boolean => f.mode !== 'off';

// The water's own speed at a point, in world x and z.
function flowAt(x: number, z: number): [number, number] {
  if (field.at < 0) return [0.4, 0];
  return [sample(field.v, ci(z), cj(x)), sample(field.u, ci(z), cj(x))];
}

// Holding water: slow and deep is cheap; fast and thin is dear.
function cost(x: number, z: number): number {
  const h = depthAt(x, z);
  if (h < 0.1) return 5;
  const [u, w] = flowAt(x, z);
  // Water under 30 cm leaves the back bare, so it costs extra.
  return Math.hypot(u, w) - 1.6 * Math.min(h, 0.9) + Math.max(0, 0.3 - h) * 8;
}

const angleTo = (a: number, b: number): number => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// The ground speed a fish wants now, by its mode.
function wanted(f: Fish): [number, number] {
  // Slide across toward cheaper water: the near water and the far side.
  const near = cost(f.x, f.z - 0.5) - cost(f.x, f.z + 0.5);
  const far = cost(f.x, f.z - 1.4) - cost(f.x, f.z + 1.4);
  const slide = Math.max(-0.35, Math.min(0.35, near * 0.5 + far * 0.25));
  switch (f.mode) {
    case 'push': return [depthAt(f.x - 0.5, f.z) < 0.12 ? 0 : -0.3, slide];
    case 'up': return [-0.5, slide];
    default: return [0.03 * Math.sin(f.phase * 0.05 + f.slot), slide];
  }
}

function steer(f: Fish, dt: number): void {
  const [wu, ww] = flowAt(f.x, f.z);
  const wspeed = Math.hypot(wu, ww);
  f.timer -= dt;
  if (f.mode === 'hold' && f.timer <= 0) { f.mode = 'push'; f.timer = 6 + Math.random() * 14; }
  else if (f.mode === 'push' && f.timer <= 0) { f.mode = 'hold'; f.timer = 6 + Math.random() * 20; }

  const [gx, gz] = wanted(f);
  // The swim through the water makes that ground speed, within the fish's power.
  let sx = gx - wu, sz = gz - ww;
  // A fish working upstream bursts through fast water.
  const fast = wspeed > 1.1 && (f.mode !== 'hold' || gx < -0.05);
  const cap = fast ? BURST : CRUISE;
  const sp = Math.hypot(sx, sz);
  if (sp > cap) { sx *= cap / sp; sz *= cap / sp; }
  // A salmon faces upstream and ferries across at a slant.
  const want = Math.atan2(sz * 0.5, Math.min(sx, -0.3));
  const turn = Math.max(-TURN * dt, Math.min(TURN * dt, angleTo(f.head, want)));
  f.head += turn;
  f.roll += (-turn / Math.max(dt, 1e-3) * 0.12 - f.roll) * Math.min(1, dt * 3);
  // Heavy bodies ease toward the new speed.
  const k = Math.min(1, dt * (fast ? 2.5 : 1.2));
  f.vx += (wu + sx - f.vx) * k;
  f.vz += (ww + sz - f.vz) * k;
  f.effort += (Math.min(1, Math.hypot(sx, sz) / CRUISE) - f.effort) * Math.min(1, dt * 2);

  // A pushing fish below the weir leaps it now and then.
  const d = f.x - WEIR;
  if (f.mode === 'push' && !reduced() && d > 0.6 && d < 1.8 && Math.random() < dt / LEAP_EVERY) {
    f.mode = 'jump';
    f.vx = -1.7 - Math.random() * 0.4; f.vz *= 0.3; f.vy = 2.4 + Math.random() * 0.7;
    splash(f.x, f.z);
  }
}

function splash(x: number, z: number): void { touch(ci(z) - 0.5, cj(x) - 0.5, 0.03); }

// The swimming depth: under the surface, clear of the bed.
function swimY(f: Fish): number {
  const b = bedAt(f.x, f.z), h = depthAt(f.x, f.z);
  // Under 25 cm of water the back and dorsal fin break the surface.
  if (h < 0.25) return Math.max(b + 0.05, b + h - 0.06);
  return Math.max(b + 0.05, b + h - Math.min(Math.max(0.25 * h, 0.07), 0.14));
}

function separate(dt: number): void {
  for (let a = 0; a < N; a++) {
    const p = fish[a];
    if (!live(p) || p.mode === 'jump') continue;
    for (let b = a + 1; b < N; b++) {
      const q = fish[b];
      if (!live(q) || q.mode === 'jump') continue;
      const dx = q.x - p.x, dz = q.z - p.z;
      const d2 = dx * dx + dz * dz;
      if (d2 > GROUP * GROUP || d2 < 1e-6) continue;
      const d = Math.sqrt(d2);
      if (d < SPACE) {
        const push = ((SPACE - d) / d) * dt * 1.5;
        p.x -= dx * push; p.z -= dz * push;
        q.x += dx * push; q.z += dz * push;
        // Close fish jostle.
        if (d < 0.5 && Math.random() < dt * 2) { p.vz += (Math.random() - 0.5) * 0.3; q.vz += (Math.random() - 0.5) * 0.3; }
      } else if (p.mode === 'hold' && q.mode === 'hold') {
        // Holding fish drift together into loose groups.
        const pull = 0.04 * dt / d;
        p.x += dx * pull; p.z += dz * pull;
        q.x -= dx * pull; q.z -= dz * pull;
      }
    }
  }
}

let sinceRead = 0;
const m = new Matrix4(), qt = new Quaternion(), e = new Euler(0, 0, 0, 'YZX'), v = new Vector3(), sc = new Vector3();

// dt: the simulated seconds since the last call.
export function stepFish(dt: number): void {
  if (dt <= 0) return;
  sinceRead += dt;
  if (sinceRead > READ_EVERY) { sinceRead = 0; readBack(); }
  // A fish that leaves is replaced, one at a time.
  if (fish.filter(live).length < RUN && Math.random() < dt / 2) arrive();
  for (const f of fish) {
    if (f.mode === 'off') continue;
    if (f.mode === 'jump') {
      f.vy -= 9.81 * dt;
      f.x += f.vx * dt; f.z += f.vz * dt; f.y += f.vy * dt;
      f.pitch = Math.atan2(f.vy, Math.hypot(f.vx, f.vz));
      f.effort = 1;
      if (f.vy < 0 && f.y < swimY(f)) {
        // Over the log, it swims on upstream; short of it, it falls back to push again.
        f.mode = f.x < WEIR - 0.3 ? 'up' : 'push';
        f.timer = 5; f.vy = 0; f.pitch = 0;
        splash(f.x, f.z);
      }
    } else {
      steer(f, dt);
      const nx = f.x + f.vx * dt, nz = f.z + f.vz * dt;
      // A fish never swims onto dry ground.
      if (depthAt(nx, f.z) > 0.12) f.x = nx; else f.vx = 0;
      if (depthAt(f.x, nz) > 0.12) f.z = nz; else f.vz = 0;
      // Below the weir, only a leap takes a fish over the log.
      if (f.mode !== 'up' && f.x < WEIR + 0.5) { f.x = WEIR + 0.5; f.vx = Math.max(f.vx, 0); }
      f.y += (swimY(f) - f.y) * Math.min(1, dt * 2);
      f.pitch *= 1 - Math.min(1, dt * 3);
      if (f.mode === 'up' && f.x < WEIR - GONE) f.mode = 'off';
      // Swept to the foot of the reach, it leaves.
      if (f.x > LENGTH / 2 - 0.3) f.mode = 'off';
    }
    // The tail beats faster with effort.
    f.phase += dt * 6.2832 * (0.9 + 2.6 * f.effort);
  }
  separate(dt);
  write();
}

function write(): void {
  for (const f of fish) {
    const s = shoals[SHOAL_IDS[f.shoal]];
    if (f.mode === 'off') {
      sc.setScalar(0);
      m.compose(v.set(0, -50, 0), qt.identity(), sc);
      s.mesh.setMatrixAt(f.slot, m);
      continue;
    }
    // Holding fish sway: a little yaw and a nose that lifts and dips.
    const sway = f.mode === 'hold' ? 1 : 0;
    const yaw = sway * 0.1 * Math.sin(f.phase * 0.13 + f.slot);
    const nod = sway * 0.07 * Math.sin(f.phase * 0.09 + f.slot * 1.7);
    // The body's +x is its head; head 0 points downstream.
    e.set(f.roll, -(f.head + yaw), f.pitch + nod);
    qt.setFromEuler(e);
    v.set(f.x, f.y, f.z);
    sc.setScalar(f.len);
    m.compose(v, qt, sc);
    s.mesh.setMatrixAt(f.slot, m);
    s.phase.setX(f.slot, f.phase);
    s.amp.setX(f.slot, 0.035 + 0.05 * f.effort);
    s.spent.setX(f.slot, 0);
  }
  for (const s of Object.values(shoals)) {
    s.mesh.instanceMatrix.needsUpdate = true;
    s.phase.needsUpdate = true;
    s.amp.needsUpdate = true;
    s.spent.needsUpdate = true;
  }
}

// The run starts half in.
for (let k = 0; k < RUN / 2; k++) arrive();
write();
