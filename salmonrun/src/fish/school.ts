// Load order: fish/body runs first.
import './body.ts';
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { reduced } from '../../../shared/stim.js';
import { DX, LENGTH, NX, NY, STEPS, WIDTH } from '../sim/bed.ts';
import { bed, field, readBack, sample, touch } from '../sim/solve.ts';
import { EGGS, makeRedds, reddSiteOk } from '../keeper/redds.ts';
import type { Season, YearState } from '../keeper/year.ts';
import { PER_SHOAL, SHOAL_IDS, shoals } from './body.ts';

// Each fish swims against the solved flow, steered by depth and speed.
// x runs downstream, z across; upstream is -x.
export type Mode = 'off' | 'hold' | 'push' | 'flee' | 'jump' | 'pair' | 'dig' | 'spawn' | 'spent' | 'dead';
export interface Fish {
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
  // Seconds since it arrived in the reach.
  age: number;
  // The redd a female digs, or a male attends; 0 for none.
  redd: number;
  // The female a male attends, as an index in fish; -1 for none.
  mate: number;
  // True once it has spawned; it then goes spent.
  done: boolean;
}

const N = SHOAL_IDS.length * PER_SHOAL;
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
// The log steps in world x.
const STEP_X = STEPS.map(s => s - LENGTH / 2);
// The run arrives over this share of fall.
const ARRIVE_BY = 0.6;
// Early fish that hold in the pools through summer.
const EARLY = 8;
// A spent fish fades over this many seconds, then dies.
const SPENT_S = 30;
// A carcass washes away in water faster than this.
const WASH = 1;
// The female's roll in a dig bout, in radians.
const DIG_ROLL = 1.22;

const ci = (z: number): number => (z + WIDTH / 2) / DX;
const cj = (x: number): number => (x + LENGTH / 2) / DX;
const depthAt = (x: number, z: number): number => sample(field.at >= 0 ? field.h : bed.h0, ci(z), cj(x));
const bedAt = (x: number, z: number): number => sample(bed.z, ci(z), cj(x));
const gravelAt = (x: number, z: number): number => {
  const i = Math.floor(ci(z)), j = Math.floor(cj(x));
  return i >= 0 && i < NX && j >= 0 && j < NY ? bed.gravel[j * NX + i] : 0;
};

// Leap listeners; view/director cuts to a leap.
const leapFns: ((x: number, y: number, z: number) => void)[] = [];
export const onLeap = (fn: (x: number, y: number, z: number) => void): void => { leapFns.push(fn); };
// Dig listeners; fish/plume lifts gravel with each tail beat.
const digFns: ((x: number, z: number) => void)[] = [];
export const onDig = (fn: (x: number, z: number) => void): void => { digFns.push(fn); };

// Every redd of this year; stage 10 draws them and counts their eggs.
export const redds = makeRedds();

// The fall run's size; the tally sets it each year.
let runSize = 90;
export function setRunSize(n: number): void { runSize = n; }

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

// Brings a fish into the reach between xMin and xMax.
function arrive(f: Fish, xMin: number, xMax: number, mode: Mode): void {
  const p = wetSpot(xMin, xMax, 0.3) ?? wetSpot(xMin, xMax, 0.12) ?? [xMax, 0];
  f.x = p[0]; f.z = p[1];
  f.vx = 0; f.vz = 0; f.vy = 0;
  f.head = Math.PI + (Math.random() - 0.5) * 0.4;
  f.mode = mode;
  f.timer = mode === 'push' ? 10 + Math.random() * 20 : 4 + Math.random() * 30;
  f.age = 0; f.spent = 0; f.redd = 0; f.mate = -1; f.done = false; f.roll = 0; f.pitch = 0;
  f.y = swimY(f);
}

for (let i = 0; i < N; i++) {
  const shoal = Math.floor(i / PER_SHOAL), kind = shoal < 2 ? 0 : 1, sex = shoal % 2;
  // Males run a little larger than females.
  const size = sex === 0 ? 1.06 : 0.95;
  fish.push({
    kind, sex, shoal, slot: i % PER_SHOAL, spent: 0,
    len: (kind === 0 ? 0.66 + Math.random() * 0.16 : 0.48 + Math.random() * 0.12) * size,
    x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, head: Math.PI, mode: 'off', timer: 0,
    phase: Math.random() * 6.28, effort: 0, roll: 0, pitch: 0, age: 0, redd: 0, mate: -1, done: false,
  });
}

// The next idle fish of a shoal picked by the run's mix: chum 55 %, half of each sex.
function idleFish(): Fish | null {
  const shoal = (Math.random() < 0.55 ? 0 : 2) + (Math.random() < 0.5 ? 0 : 1);
  return fish.find(f => f.mode === 'off' && f.shoal === shoal) ?? fish.find(f => f.mode === 'off') ?? null;
}
const live = (f: Fish): boolean => f.mode !== 'off' && f.mode !== 'dead';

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

// Gravel patches, as world points, refreshed every few seconds.
// A ripe female swims toward the nearest free one within 10 m.
let gravelSpots: [number, number][] = [];
let gravelAge = 1e9;
function refreshGravel(): void {
  gravelSpots = [];
  // One point per 4 x 4 cells is enough to steer by.
  for (let j = 0; j < NY; j += 4) for (let i = 0; i < NX; i += 4) {
    if (bed.gravel[j * NX + i] > 0) gravelSpots.push([(j + 0.5) * DX - LENGTH / 2, (i + 0.5) * DX - WIDTH / 2]);
  }
}
// Only gravel that suits a redd at today's flow draws her.
function nearGravel(f: Fish): [number, number] | null {
  let best: [number, number] | null = null, bestD = 10;
  for (const g of gravelSpots) {
    const d = Math.hypot(g[0] - f.x, g[1] - f.z);
    if (d >= bestD) continue;
    const [u, w] = flowAt(g[0], g[1]);
    if (!reddSiteOk(depthAt(g[0], g[1]), Math.hypot(u, w), 1, redds.near(ci(g[1]) * DX, cj(g[0]) * DX, 1) !== null)) continue;
    bestD = d; best = g;
  }
  return best;
}
const ripe = (f: Fish, s: YearState): boolean => f.sex === 1 && s.season === 'fall' && f.age > 15 && s.t > 0.15;

// A ripe female looks for a redd site within 3 m.
function seekSite(f: Fish): boolean {
  for (let t = 0; t < 10; t++) {
    const a = Math.random() * 6.28, r = Math.random() * 3;
    const x = f.x + Math.cos(a) * r, z = f.z + Math.sin(a) * r;
    const [u, w] = flowAt(x, z);
    const xs = ci(z) * DX, ys = cj(x) * DX;
    if (!reddSiteOk(depthAt(x, z), Math.hypot(u, w), gravelAt(x, z), redds.near(xs, ys, 1) !== null)) continue;
    f.redd = redds.add(xs, ys).id;
    f.mode = 'pair';
    f.timer = 25 + Math.random() * 15;
    return true;
  }
  return false;
}
const reddOf = (f: Fish) => redds.all().find(r => r.id === f.redd) ?? null;
const reddWorld = (id: number): [number, number] | null => {
  const r = redds.all().find(q => q.id === id);
  return r ? [r.ys - LENGTH / 2, r.xs - WIDTH / 2] : null;
};

// A male near a pairing female attends her; two at most.
function seekMate(m: Fish): void {
  let best = -1, bestD = 4;
  fish.forEach((g, k) => {
    if (g.sex !== 1 || (g.mode !== 'pair' && g.mode !== 'dig') || g.kind !== m.kind) return;
    const d = Math.hypot(g.x - m.x, g.z - m.z);
    if (d >= bestD) return;
    if (fish.filter(h => h.mate === k).length >= 2) return;
    best = k; bestD = d;
  });
  if (best >= 0) { m.mate = best; m.mode = 'pair'; m.redd = fish[best].redd; }
}

// The ground speed a fish wants now, by its mode.
function wanted(f: Fish, s: YearState): [number, number] {
  // Slide across toward cheaper water: the near water and the far side.
  const near = cost(f.x, f.z - 0.5) - cost(f.x, f.z + 0.5);
  const far = cost(f.x, f.z - 1.4) - cost(f.x, f.z + 1.4);
  const slide = Math.max(-0.35, Math.min(0.35, near * 0.5 + far * 0.25));
  const toward = (x: number, z: number, speed: number): [number, number] => {
    const dx = x - f.x, dz = z - f.z, d = Math.hypot(dx, dz);
    return d < 0.05 ? [0, 0] : [dx / d * Math.min(speed, d), dz / d * Math.min(speed, d)];
  };
  if ((f.mode === 'hold' || f.mode === 'push') && ripe(f, s)) {
    const g = nearGravel(f);
    if (g) return toward(g[0], g[1], 0.35);
  }
  switch (f.mode) {
    case 'push': return [depthAt(f.x - 0.5, f.z) < 0.12 ? 0 : -0.3, slide];
    case 'flee': return [f.vx * 1.5, f.vz * 1.5];
    case 'pair':
    case 'dig':
    case 'spawn': {
      const site = reddWorld(f.redd);
      if (!site) return [0, slide];
      if (f.sex === 1) return toward(site[0], site[1], 0.4);
      // A male holds just downstream of her, a little to the side.
      const rank = fish.filter(h => h.mate === f.mate).indexOf(f);
      const side = f.mode === 'spawn' ? 0.15 : 0.35;
      return toward(site[0] + 0.5 + rank * 1.0, site[1] + side * (rank ? -1 : 1), 0.6);
    }
    case 'spent': return [0.05, slide * 1.4];
    default: return [0.03 * Math.sin(f.phase * 0.05 + f.slot), slide];
  }
}

function steer(f: Fish, dt: number, s: YearState): void {
  const [wu, ww] = flowAt(f.x, f.z);
  const wspeed = Math.hypot(wu, ww);
  f.timer -= dt;
  f.age += dt;
  switch (f.mode) {
    case 'hold':
    case 'push': {
      if (s.season === 'fall' && f.age > 15 && s.t > 0.15) {
        if (ripe(f, s) && Math.random() < dt / 3 && seekSite(f)) break;
        if (f.sex === 0 && Math.random() < dt / 4) seekMate(f);
      }
      if (f.mode === 'hold' && f.timer <= 0) { f.mode = 'push'; f.timer = 6 + Math.random() * 14; }
      else if (f.mode === 'push' && f.timer <= 0) { f.mode = 'hold'; f.timer = 6 + Math.random() * 30; }
      break;
    }
    case 'flee':
      if (f.timer <= 0) { f.mode = f.redd ? 'pair' : 'hold'; f.timer = 3 + Math.random() * 10; }
      break;
    case 'pair': {
      const site = reddWorld(f.redd);
      if (f.sex === 1 && site && Math.hypot(site[0] - f.x, site[1] - f.z) < 0.3) { f.mode = 'dig'; f.timer = 20 + Math.random() * 20; }
      if (f.sex === 0) {
        const her = fish[f.mate];
        if (!her || (her.mode !== 'pair' && her.mode !== 'dig' && her.mode !== 'spawn')) { f.mate = -1; f.redd = 0; f.mode = 'hold'; }
        else if (her.mode === 'spawn') f.mode = 'spawn';
        // The larger male chases a rival off now and then.
        const rivals = fish.filter(h => h !== f && h.mate === f.mate);
        if (rivals.length && f.len > rivals[0].len && Math.random() < dt / 6) {
          const r = rivals[0];
          r.mode = 'flee'; r.timer = 2;
          const d = Math.hypot(r.x - f.x, r.z - f.z) || 1;
          r.vx = (r.x - f.x) / d * 1.6; r.vz = (r.z - f.z) / d * 1.6;
        }
      }
      break;
    }
    case 'dig': {
      const r = reddOf(f);
      if (r) r.dug = Math.min(1, r.dug + dt / Math.max(1, f.timer + r.dug * 30));
      // Bouts: a roll onto the side and fast tail beats, then a rest.
      const bout = Math.sin(f.age * 2.1) > 0.3;
      f.roll += ((bout ? DIG_ROLL : 0) - f.roll) * Math.min(1, dt * 4);
      f.effort = bout ? 1 : 0.2;
      if (bout && Math.sin(f.phase) > 0.95) for (const fn of digFns) fn(f.x, f.z);
      if (f.timer <= 0 || (r && r.dug >= 1)) { f.mode = 'spawn'; f.timer = 3; f.roll = 0; if (r) r.dug = 1; }
      break;
    }
    case 'spawn': {
      f.effort = 1;
      if (f.timer <= 0 && f.sex === 1) {
        const r = reddOf(f);
        if (r) r.eggs = EGGS;
        f.done = true; f.mode = 'spent';
        for (const m of fish) if (m.mate === fish.indexOf(f)) { m.done = true; m.mode = 'spent'; m.mate = -1; }
      }
      break;
    }
    case 'spent': {
      f.spent = Math.min(1, f.spent + dt / SPENT_S);
      if (f.spent >= 1) { f.mode = 'dead'; f.roll = Math.PI / 2; f.effort = 0; }
      break;
    }
  }

  if (f.mode === 'dead') return;
  const [gx, gz] = wanted(f, s);
  // The swim through the water makes that ground speed, within the fish's power.
  let sx = gx - wu, sz = gz - ww;
  // Any fish working upstream bursts through fast water, as a pushing one does.
  const fast = f.mode === 'flee' || (wspeed > 1.1 && (f.mode === 'push' || gx < -0.05));
  const cap = (fast ? BURST : CRUISE) * (1 - 0.65 * f.spent);
  const sp = Math.hypot(sx, sz);
  if (sp > cap) { sx *= cap / sp; sz *= cap / sp; }
  // A salmon faces upstream and ferries across at a slant; a fleeing fish faces where it goes.
  const want = f.mode === 'flee' ? Math.atan2(sz, sx) : Math.atan2(sz * 0.5, Math.min(sx, -0.3));
  const turn = Math.max(-TURN * dt, Math.min(TURN * dt, angleTo(f.head, want)));
  f.head += turn;
  if (f.mode !== 'dig') f.roll += (-turn / Math.max(dt, 1e-3) * 0.12 - f.roll) * Math.min(1, dt * 3);
  // Heavy bodies ease toward the new speed.
  const k = Math.min(1, dt * (fast ? 2.5 : 1.2));
  f.vx += (wu + sx - f.vx) * k;
  f.vz += (ww + sz - f.vz) * k;
  if (f.mode !== 'dig' && f.mode !== 'spawn') f.effort += (Math.min(1, Math.hypot(sx, sz) / CRUISE) - f.effort) * Math.min(1, dt * 2);

  // A pushing fish below a log step sometimes leaps it.
  if (f.mode === 'push' && !reduced()) {
    for (const x0 of STEP_X) {
      const d = f.x - x0;
      // The log is a real weir now, so the leap must clear it: 2.4 m, 55 cm high.
      if (d > 0.7 && d < 1.3 && Math.random() < dt / 12) {
        f.mode = 'jump';
        for (const fn of leapFns) fn(f.x, f.y, f.z);
        f.vx = -3.6; f.vz *= 0.3; f.vy = 3.1 + Math.random() * 0.4;
        splash(f.x, f.z);
      }
    }
  }
}

function splash(x: number, z: number): void { touch(ci(z) - 0.5, cj(x) - 0.5, 0.03); }

// The swimming depth: under the surface, clear of the bed.
function swimY(f: Fish): number {
  const b = bedAt(f.x, f.z), h = depthAt(f.x, f.z);
  // A carcass lies on the bed.
  if (f.mode === 'dead') return b + 0.04;
  // Under 25 cm of water the back and dorsal fin break the surface.
  if (h < 0.25) return Math.max(b + 0.05, b + h - 0.06);
  return Math.max(b + 0.05, b + h - Math.min(Math.max(0.25 * h, 0.07), 0.14));
}

function separate(dt: number): void {
  for (let a = 0; a < N; a++) {
    const p = fish[a];
    if (!live(p)) continue;
    for (let b = a + 1; b < N; b++) {
      const q = fish[b];
      if (!live(q)) continue;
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

// The season turns: the run arrives, dies off, and clears.
let lastSeason: Season | null = null;
function seasonTurn(s: Season): void {
  if (s === 'summer') {
    for (const f of fish) f.mode = 'off';
    redds.clear();
    for (let k = 0; k < EARLY; k++) { const f = idleFish(); if (f) arrive(f, -LENGTH / 2 + 3, LENGTH / 2 - 3, 'hold'); }
  } else if (s === 'winter') {
    // Every live fish goes spent; one mid-leap or mid-dig finishes first.
    for (const f of fish) if (live(f) && f.mode !== 'jump' && f.mode !== 'dig' && f.mode !== 'spawn' && f.mode !== 'spent') { f.mode = 'spent'; f.mate = -1; }
  } else if (s === 'spring') {
    for (const f of fish) if (f.mode === 'dead' || f.mode === 'spent') f.mode = 'off';
  }
}

let sinceRead = 0;
const m = new Matrix4(), qt = new Quaternion(), e = new Euler(0, 0, 0, 'YZX'), v = new Vector3(), sc = new Vector3();

// dt: the simulated seconds since the last call. s: the year now.
export function stepFish(dt: number, s: YearState): void {
  if (dt <= 0) return;
  if (s.season !== lastSeason) { if (lastSeason !== null || s.season !== 'summer') seasonTurn(s.season); lastSeason = s.season; }
  sinceRead += dt;
  if (sinceRead > READ_EVERY) { sinceRead = 0; readBack(); }
  gravelAge += dt;
  if (gravelAge > 3) { gravelAge = 0; refreshGravel(); }
  // The run arrives from downstream over the first part of fall.
  if (s.season === 'fall') {
    const due = Math.round(runSize * Math.min(1, s.t / ARRIVE_BY));
    let came = fish.filter(f => f.mode !== 'off').length - EARLY;
    while (came < due) { const f = idleFish(); if (!f) break; arrive(f, LENGTH / 2 - 4, LENGTH / 2 - 1, 'push'); came++; }
  }
  for (const f of fish) {
    if (f.mode === 'off') continue;
    if (f.mode === 'jump') {
      f.vy -= 9.81 * dt;
      f.x += f.vx * dt; f.z += f.vz * dt; f.y += f.vy * dt;
      f.pitch = Math.atan2(f.vy, Math.hypot(f.vx, f.vz));
      f.effort = 1;
      if (f.vy < 0 && f.y < swimY(f)) {
        // A fish that lands on the log slips on upstream into the pool.
        for (let k = 0; k < 12 && depthAt(f.x, f.z) < 0.15; k++) f.x -= 0.1;
        // Only winter ends a leaper; a summer or fall fish swims on.
        f.mode = s.season === 'winter' ? 'spent' : 'push'; f.timer = 5; f.vy = 0; f.pitch = 0; splash(f.x, f.z);
      }
    } else if (f.mode === 'dead') {
      // A carcass washes down when the water runs fast.
      const [u, w] = flowAt(f.x, f.z);
      if (Math.hypot(u, w) > WASH) { f.x += u * 0.6 * dt; f.z += w * 0.6 * dt; f.head += dt * 0.4; }
      f.y += (swimY(f) - f.y) * Math.min(1, dt * 2);
      if (f.x > LENGTH / 2 - 0.3) f.mode = 'off';
    } else {
      steer(f, dt, s);
      const nx = f.x + f.vx * dt, nz = f.z + f.vz * dt;
      // A fish never swims onto dry ground.
      if (depthAt(nx, f.z) > 0.12) f.x = nx; else f.vx = 0;
      if (depthAt(f.x, nz) > 0.12) f.z = nz; else f.vz = 0;
      f.y += (swimY(f) - f.y) * Math.min(1, dt * 2);
      f.pitch *= 1 - Math.min(1, dt * 3);
      // The top of the reach: a fish turns back and holds.
      if (f.x < -LENGTH / 2 + 1.5) { f.x = -LENGTH / 2 + 1.5; if (f.mode === 'push') { f.mode = 'hold'; f.timer = 20; } }
      // The foot of the reach: a spent fish drifts out of it.
      if (f.x > LENGTH / 2 - 0.3) {
        f.x = LENGTH / 2 - 0.3;
        if (f.mode === 'spent') f.mode = 'off';
      }
    }
    // The tail beats faster with effort; a carcass lies still.
    if (f.mode !== 'dead') f.phase += dt * 6.2832 * (0.9 + 2.6 * f.effort);
  }
  separate(dt);
  if (lineup) holdLineup(dt); else write();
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
    const sway = f.mode === 'hold' || f.mode === 'pair' ? 1 : 0;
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
    s.amp.setX(f.slot, f.mode === 'dead' ? 0 : 0.035 + 0.05 * f.effort);
    s.spent.setX(f.slot, f.mode === 'dead' ? 1 : f.spent);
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
    if (!live(f) || f.mode === 'jump' || f.mode === 'spent') continue;
    const dx = f.x - x, dz = f.z - z, d = Math.hypot(dx, dz);
    if (d > 2.5) continue;
    f.mode = 'flee';
    f.timer = 1.5 + Math.random();
    const k = 1.8 / Math.max(d, 0.2);
    f.vx = (dx / Math.max(d, 1e-3)) * Math.min(k, 2.2);
    f.vz = (dz / Math.max(d, 1e-3)) * Math.min(k, 2.2);
  }
}

// The first summer's early fish.
for (let k = 0; k < EARLY; k++) { const f = idleFish(); if (f) arrive(f, -LENGTH / 2 + 3, LENGTH / 2 - 3, 'hold'); }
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
    f.vx = f.vz = 0; f.head = Math.PI; f.mode = 'hold'; f.timer = 1e9; f.roll = 0; f.pitch = 0; f.spent = 0;
    f.y = swimY(f);
    f.phase += dt * 6.2832 * 0.8;
    f.effort = 0.15;
  });
  write();
}
