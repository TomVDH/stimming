// Load order: fish/body runs first.
import './body.ts';
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { reduced } from '../../../shared/stim.js';
import { DX, LENGTH, STEPS, WIDTH } from '../sim/bed.ts';
import { bed, field, readBack, sample, touch } from '../sim/solve.ts';
import { PER_SHOAL, SHOAL_IDS, shoals } from './body.ts';

// Each fish swims against the solved flow, steered by depth and speed.
// x runs downstream, z across; upstream is -x.
type Mode = 'hold' | 'push' | 'flee' | 'jump';
interface Fish {
  // 0 chum, 1 pink.
  kind: number;
  // 0 male, 1 female.
  sex: number;
  // The shoal index in SHOAL_IDS, and the fish's slot in it.
  shoal: number;
  slot: number;
  // How spent the fish is, 0 to 1.
  spent: number;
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
// Cruise and burst speeds through the water, in metres per second.
const CRUISE = 1.3;
const BURST = 2.6;
// The turn rate in radians per second; big fish turn slowly.
const TURN = 1.3;
// Fish keep this much clear water from each other, in metres.
const SPACE = 0.55;
// Seconds between readbacks of the flow.
const READ_EVERY = 0.2;
// The log steps in world x.
const STEP_X = STEPS.map(s => s - LENGTH / 2);

const ci = (z: number): number => (z + WIDTH / 2) / DX;
const cj = (x: number): number => (x + LENGTH / 2) / DX;
const depthAt = (x: number, z: number): number => sample(field.at >= 0 ? field.h : bed.h0, ci(z), cj(x));
const bedAt = (x: number, z: number): number => sample(bed.z, ci(z), cj(x));

// Leap listeners; view/director cuts to a leap.
const leapFns: ((x: number, y: number, z: number) => void)[] = [];
export const onLeap = (fn: (x: number, y: number, z: number) => void): void => { leapFns.push(fn); };

// Every fish; main.ts hands it to the Dev test hooks.
export const fish: Fish[] = [];

// A wet place with at least this much water, or null.
function wetSpot(xMin: number, xMax: number, minDepth: number): [number, number] | null {
  for (let t = 0; t < 60; t++) {
    const x = xMin + Math.random() * (xMax - xMin);
    const z = (Math.random() - 0.5) * WIDTH * 0.8;
    if (depthAt(x, z) > minDepth) return [x, z];
  }
  return null;
}

function place(f: Fish, xMin: number, xMax: number): void {
  const p = wetSpot(xMin, xMax, 0.3) ?? wetSpot(xMin, xMax, 0.12) ?? [xMax, 0];
  f.x = p[0]; f.z = p[1];
  f.vx = 0; f.vz = 0; f.vy = 0;
  f.head = Math.PI + (Math.random() - 0.5) * 0.4;
  f.mode = 'hold';
  f.timer = 4 + Math.random() * 30;
}

for (let i = 0; i < N; i++) {
  const shoal = Math.floor(i / PER_SHOAL), kind = shoal < 2 ? 0 : 1, sex = shoal % 2;
  // Males run a little larger than females.
  const size = sex === 0 ? 1.06 : 0.95;
  const f: Fish = {
    kind, sex, shoal, slot: i % PER_SHOAL, spent: 0,
    len: (kind === 0 ? 0.66 + Math.random() * 0.16 : 0.48 + Math.random() * 0.12) * size,
    x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, head: Math.PI, mode: 'hold', timer: 0,
    phase: Math.random() * 6.28, effort: 0, roll: 0, pitch: 0,
  };
  place(f, -LENGTH / 2 + 2, LENGTH / 2 - 1);
  fish.push(f);
}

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

function steer(f: Fish, dt: number): void {
  const [wu, ww] = flowAt(f.x, f.z);
  const wspeed = Math.hypot(wu, ww);
  f.timer -= dt;
  if (f.mode === 'hold' && f.timer <= 0) { f.mode = 'push'; f.timer = 6 + Math.random() * 14; }
  else if (f.mode === 'push' && f.timer <= 0) { f.mode = 'hold'; f.timer = 6 + Math.random() * 30; }
  else if (f.mode === 'flee' && f.timer <= 0) { f.mode = 'hold'; f.timer = 3 + Math.random() * 10; }

  // The wanted speed over the ground: upstream when pushing, near still when holding.
  let gx = f.mode === 'push' ? -0.3 : 0.03 * Math.sin(f.phase * 0.05 + f.slot);
  let gz = 0;
  // Slide across toward cheaper water.
  // Two reaches: the near water and the far side of the channel.
  const near = cost(f.x, f.z - 0.5) - cost(f.x, f.z + 0.5);
  const far = cost(f.x, f.z - 1.4) - cost(f.x, f.z + 1.4);
  gz += Math.max(-0.35, Math.min(0.35, near * 0.5 + far * 0.25));
  // Keep clear of the shallows ahead.
  if (depthAt(f.x - 0.5, f.z) < 0.12) gx = Math.max(gx, 0);
  if (f.mode === 'flee') { gx = f.vx * 1.5; gz = f.vz * 1.5; }

  // The swim through the water makes that ground speed, within the fish's power.
  let sx = gx - wu, sz = gz - ww;
  const fast = f.mode === 'flee' || (f.mode === 'push' && wspeed > 1.1);
  const cap = fast ? BURST : CRUISE;
  const s = Math.hypot(sx, sz);
  if (s > cap) { sx *= cap / s; sz *= cap / s; }
  // A salmon faces upstream and ferries across at a slant.
  // A fleeing fish faces where it goes.
  const want = f.mode === 'flee' ? Math.atan2(sz, sx) : Math.atan2(sz * 0.5, Math.min(sx, -0.3));
  const turn = Math.max(-TURN * dt, Math.min(TURN * dt, angleTo(f.head, want)));
  f.head += turn;
  f.roll += (-turn / Math.max(dt, 1e-3) * 0.12 - f.roll) * Math.min(1, dt * 3);
  // Heavy bodies ease toward the new speed.
  const k = Math.min(1, dt * (fast ? 2.5 : 1.2));
  f.vx += (wu + sx - f.vx) * k;
  f.vz += (ww + sz - f.vz) * k;
  f.effort += (Math.min(1, Math.hypot(sx, sz) / CRUISE) - f.effort) * Math.min(1, dt * 2);

  // A pushing fish below a log step sometimes leaps it.
  if (f.mode === 'push' && !reduced()) {
    for (const sx0 of STEP_X) {
      const d = f.x - sx0;
      if (d > 0.6 && d < 1.8 && Math.random() < dt / 25) {
        f.mode = 'jump';
        for (const fn of leapFns) fn(f.x, f.y, f.z);
        f.vx = -1.7; f.vz *= 0.3; f.vy = 2.4 + Math.random() * 0.6;
        splash(f.x, f.z);
      }
    }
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
    for (let b = a + 1; b < N; b++) {
      const q = fish[b];
      const dx = q.x - p.x, dz = q.z - p.z;
      const d2 = dx * dx + dz * dz;
      if (d2 > SPACE * SPACE || d2 < 1e-6) continue;
      const d = Math.sqrt(d2), push = ((SPACE - d) / d) * dt * 1.5;
      p.x -= dx * push; p.z -= dz * push;
      q.x += dx * push; q.z += dz * push;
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
  for (const f of fish) {
    if (f.mode === 'jump') {
      f.vy -= 9.81 * dt;
      f.x += f.vx * dt; f.z += f.vz * dt; f.y += f.vy * dt;
      f.pitch = Math.atan2(f.vy, Math.hypot(f.vx, f.vz));
      f.effort = 1;
      if (f.vy < 0 && f.y < swimY(f)) { f.mode = 'push'; f.timer = 5; f.vy = 0; f.pitch = 0; splash(f.x, f.z); }
    } else {
      steer(f, dt);
      const nx = f.x + f.vx * dt, nz = f.z + f.vz * dt;
      // A fish never swims onto dry ground.
      if (depthAt(nx, f.z) > 0.12) f.x = nx; else f.vx = 0;
      if (depthAt(f.x, nz) > 0.12) f.z = nz; else f.vz = 0;
      f.y += (swimY(f) - f.y) * Math.min(1, dt * 2);
      f.pitch *= 1 - Math.min(1, dt * 3);
    }
    // A fish that leaves the reach comes back in at the far end.
    if (f.x < -LENGTH / 2 + 1.2) { place(f, LENGTH / 2 - 4, LENGTH / 2 - 1); f.y = swimY(f); }
    if (f.x > LENGTH / 2 - 0.3) f.x = LENGTH / 2 - 0.3;
    // The tail beats faster with effort.
    f.phase += dt * 6.2832 * (0.9 + 2.6 * f.effort);
  }
  separate(dt);
  if (lineup) holdLineup(dt); else write();
}

function write(): void {
  for (const f of fish) {
    const s = shoals[SHOAL_IDS[f.shoal]];
    // The body's +x is its head; head 0 points downstream.
    e.set(f.roll, -f.head, f.pitch);
    qt.setFromEuler(e);
    v.set(f.x, f.y, f.z);
    sc.setScalar(f.len);
    m.compose(v, qt, sc);
    s.mesh.setMatrixAt(f.slot, m);
    s.phase.setX(f.slot, f.phase);
    s.amp.setX(f.slot, 0.035 + 0.05 * f.effort);
    s.spent.setX(f.slot, f.spent);
  }
  for (const s of Object.values(shoals)) {
    s.mesh.instanceMatrix.needsUpdate = true;
    s.phase.needsUpdate = true;
    s.amp.needsUpdate = true;
    s.spent.needsUpdate = true;
  }
}

// A touch scares the fish near it; they burst away.
export function startle(x: number, z: number): void {
  for (const f of fish) {
    const dx = f.x - x, dz = f.z - z, d = Math.hypot(dx, dz);
    if (d > 2.5 || f.mode === 'jump') continue;
    f.mode = 'flee';
    f.timer = 1.5 + Math.random();
    const k = 1.8 / Math.max(d, 0.2);
    f.vx = (dx / Math.max(d, 1e-3)) * Math.min(k, 2.2);
    f.vz = (dz / Math.max(d, 1e-3)) * Math.min(k, 2.2);
  }
}

for (const f of fish) f.y = swimY(f);
write();

/* ---------- Dev: one fish of each kind, still, in a row ---------- */
// The lineup holds the first fish of each shoal side by side, heads upstream.
let lineup: [number, number] | null = null;
export function showLineup(at: [number, number] | null): void { lineup = at; }
export function holdLineup(dt: number): void {
  if (!lineup) return;
  SHOAL_IDS.forEach((_, k) => {
    const f = fish.find(g => g.shoal === k && g.slot === 0)!;
    f.x = lineup![0]; f.z = lineup![1] + (k - 1.5) * 0.45;
    f.vx = f.vz = 0; f.head = Math.PI; f.mode = 'hold'; f.timer = 1e9; f.roll = 0; f.pitch = 0;
    f.y = swimY(f);
    f.phase += dt * 6.2832 * 0.8;
    f.effort = 0.15;
  });
  write();
}
