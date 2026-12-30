// Military supports: shells and barrages from an off-map battery, the orbital rod,
// the cluster bomb and the laser-guided bomb from a jet.
// Each object queues strikes in w.strikes and jets in w.aircraft; the director runs them on time.
import { emit, CH, SHAPE } from './hazards.ts';
import { stamp, GC } from './ground.ts';
import { beginHavoc } from './director.ts';
import { push } from './events.ts';
import { displace, depthAt } from './water.ts';
import { stampCrater, heightAt } from './terrain.ts';
import { throwEjecta } from './meteor.ts';
import { createRng } from './rng.ts';
import { fsin, fcos } from './fmath.ts';
import { TICK } from './clock.ts';
import type { Point } from './grid.ts';
import type { World } from './world.ts';
import type { Hasher } from './hash.ts';

export type Vec = Point & { y: number };
type Range = [number, number];

export interface StrikeKind {
  kind: string;
  r: number;
  flight?: number;
  flightReal?: Range;
  delay?: number;
  crater: number;
  depth: number;
  strip: number;
  scorch: number;
  flatten: number;
  ash: number;
  heat: [number, number, number];
  ring: { speed: number; s: number; duration: number };
  shake: Range;
  alarm: boolean;
  splash: number;
  ejecta: { count: number; from: Range; out: Range; up: Range; size: Range; burn: number };
  screen?: { r: number; life: number };
}

export interface Barrage { shell: ShellId; count: Range; duration: number; along: number; across: number }

export type ShellId = 'shell-105' | 'shell-300' | 'smoke';
type KindId = ShellId | 'rod' | 'bomblet' | 'lgb';
export type BarrageId = 'barrage-light' | 'barrage-heavy' | 'precision' | 'barrage-smoke';
export type StrikeId = BarrageId | 'shell-105' | 'shell-300' | 'rod' | 'cluster' | 'lgb';

interface StrikeBase extends Point {
  id: number;
  r: number;
  t0: number;
  t1: number;
  seed: number;
  done: boolean;
}
// Strikes without sound cues leave these two out.
interface Quiet { fired?: undefined; whistled?: undefined }

export interface ShellStrike extends StrikeBase {
  kind: ShellId;
  from: Vec;
  // Ground height at the target.
  gy: number;
  apex: number;
  fired: boolean;
  whistled: boolean;
}
export interface BombStrike extends StrikeBase {
  kind: 'lgb';
  from: Vec;
  gy: number;
  dir: Point;
  lead: number;
  fired: boolean;
  whistled?: undefined;
  // The id of the jet that carried the bomb.
  jet: number;
}
export interface RodStrike extends StrikeBase, Quiet { kind: 'rod'; from: Vec }
// az is the flight line.
export interface CanisterStrike extends StrikeBase, Quiet { kind: 'canister'; az: number }
export interface BombletStrike extends StrikeBase, Quiet { kind: 'bomblet' }
export type Strike = ShellStrike | BombStrike | RodStrike | CanisterStrike | BombletStrike;

export interface Jet {
  id: number;
  kind: string;
  from: Vec;
  to: Vec;
  t0: number;
  t1: number;
  done: boolean;
  seed: number;
  bomb?: number;
}

interface Aim extends Point { seed: number }
export interface BarrageShot extends Aim { at: number }
export interface Bomblet extends Aim { r: number; land: number }

// Strike values. r is the blast radius in metres.
// flight: seconds from firing to impact (shells); delay: seconds to impact (others).
// flight is short on purpose: a toy answers a tap at once.
// flightReal: what a real gun takes, for reference.
// crater, depth, strip, scorch, flatten and ash are shares of r.
// heat: disc radius share, strength and life. ring: front speed, peak impulse, life.
// ejecta.from is a share of the crater radius; out and up are speeds in m/s.
// splash: water ring depth is r over this number.
export const KINDS: Record<ShellId, StrikeKind & { flight: number }> & Record<'rod', StrikeKind & { delay: number }> & Record<'bomblet' | 'lgb', StrikeKind> = {
  // A sharp, small blast that throws a dark dirt fountain.
  'shell-105': {
    kind: 'shell-105', r: 25, flight: 3, flightReal: [15, 20], crater: 0.32, depth: 0.06, strip: 0.35, scorch: 0.5, flatten: 1.6, ash: 1.2,
    heat: [0.5, 0.4, 0.5], ring: { speed: 300, s: 22, duration: 1 }, shake: [0.5, 1], alarm: true, splash: 15,
    ejecta: { count: 50, from: [0.2, 0.9], out: [5, 14], up: [16, 32], size: [0.25, 0.7], burn: 0.2 },
  },
  'shell-300': {
    kind: 'shell-300', r: 55, flight: 3, flightReal: [20, 25], crater: 0.35, depth: 0.1, strip: 0.5, scorch: 0.7, flatten: 2, ash: 1.4,
    heat: [0.6, 0.8, 0.8], ring: { speed: 280, s: 35, duration: 2 }, shake: [1, 2.5], alarm: true, splash: 12,
    ejecta: { count: 110, from: [0.2, 0.9], out: [8, 22], up: [18, 38], size: [0.3, 1], burn: 0.25 },
  },
  // A smoke shell: a small pop, then a thick white screen that lasts.
  // screen: the smoke radius in metres and its life in seconds.
  smoke: {
    kind: 'smoke', r: 12, flight: 3, flightReal: [15, 20], crater: 0.15, depth: 0.03, strip: 0.1, scorch: 0.2, flatten: 0.6, ash: 0.3,
    heat: [0.2, 0.1, 0.3], ring: { speed: 200, s: 5, duration: 0.6 }, shake: [0.15, 0.5], alarm: true, splash: 30,
    ejecta: { count: 0, from: [0.2, 0.9], out: [2, 4], up: [4, 8], size: [0.2, 0.4], burn: 0 },
    screen: { r: 45, life: 45 },
  },
  // Kinetic only: a deep narrow hole and a tall narrow column of rock.
  rod: {
    kind: 'rod', r: 30, delay: 0.7, crater: 0.4, depth: 0.42, strip: 0.65, scorch: 0.45, flatten: 2, ash: 1.5,
    heat: [0.3, 0.3, 0.3], ring: { speed: 450, s: 45, duration: 1.2 }, shake: [1, 1.5], alarm: true, splash: 7,
    ejecta: { count: 120, from: [0.1, 0.7], out: [1, 6], up: [45, 85], size: [0.3, 1], burn: 0.2 },
  },
  // One bomblet of the cluster bomb; the canister sets its r.
  bomblet: {
    kind: 'cluster', r: 10, crater: 0.3, depth: 0.05, strip: 0.3, scorch: 0.8, flatten: 1.5, ash: 1,
    heat: [0.6, 0.6, 0.4], ring: { speed: 250, s: 14, duration: 0.6 }, shake: [0.3, 0.6], alarm: false, splash: 20,
    ejecta: { count: 6, from: [0.2, 0.9], out: [3, 8], up: [8, 16], size: [0.2, 0.5], burn: 0.3 },
  },
  // The laser-guided bomb: one big, precise blast and a deep crater.
  lgb: {
    kind: 'lgb', r: 45, crater: 0.3, depth: 0.25, strip: 0.55, scorch: 0.8, flatten: 2, ash: 1.4,
    heat: [0.6, 1, 0.8], ring: { speed: 320, s: 40, duration: 2.5 }, shake: [1.4, 3], alarm: true, splash: 10,
    ejecta: { count: 130, from: [0.2, 0.9], out: [6, 18], up: [24, 48], size: [0.3, 1.1], burn: 0.25 },
  },
};

// The battery stands off the map on a seeded bearing, range metres from the centre.
// A shell's arc rises apex = apexK x flight squared above the line to the target.
// whistle: seconds before impact when the shell starts to whistle.
export const BATTERY = { range: 2600, height: 30, apexK: 48, whistle: 1.5 };

// Barrages: shell kind, shell count, impact window (s), ellipse half-axes (m).
// The ellipse lies along the firing line.
export const BARRAGES: Record<BarrageId, Barrage> = {
  'barrage-light': { shell: 'shell-105', count: [8, 12], duration: 10, along: 45, across: 25 },
  'barrage-heavy': { shell: 'shell-300', count: [6, 8], duration: 10, along: 60, across: 35 },
  precision: { shell: 'shell-300', count: [3, 3], duration: 1.5, along: 8, across: 5 },
  'barrage-smoke': { shell: 'smoke', count: [6, 8], duration: 6, along: 70, across: 30 },
};

// The jet: height above the sea, speed (m/s), start and end distance from the target.
// glide: seconds the bomb glides; keep: share of the jet speed the bomb keeps at impact.
export const JET = { height: 320, speed: 400, reach: 2400, glide: 3, keep: 0.75 };

// The rod enters near vertical from the meteor entry height.
// slant: horizontal run per metre of fall.
export const ROD = { entry: 2000, slant: 0.1 };
// The cluster canister: seconds to opening, height above the aim, bomblet plan.
// The ellipse is 120 m along the flight line and 60 m across.
export const CANISTER: { delay: number; height: number; count: Range; along: number; across: number; land: Range; r: Range } = { delay: 1.2, height: 150, count: [20, 40], along: 60, across: 30, land: [0.5, 1.5], r: [8, 12] };

// The object ids that queue a strike.
export const STRIKE_CARDS: StrikeId[] = ['shell-105', 'shell-300', 'rod', 'cluster', 'barrage-light', 'barrage-heavy', 'precision', 'barrage-smoke', 'lgb'];
const SHELLS: string[] = ['shell-105', 'shell-300', 'smoke'];

// The tick that lies this many seconds ahead.
const due = (w: World, seconds: number) => w.tick + Math.round(seconds / TICK);

// The battery for a world: the same bearing for every shell and every jet.
export function worldBattery(seed: string): Vec & { bearing: number } {
  const b = createRng(`${seed}/battery`).range(0, Math.PI * 2);
  return { bearing: b, x: fsin(b) * BATTERY.range, y: BATTERY.height, z: fcos(b) * BATTERY.range };
}

export function startStrike(w: World, id: StrikeId, { x, z }: Point) {
  if (!STRIKE_CARDS.includes(id)) throw new Error(`unknown strike "${id}"`);
  beginHavoc(w);
  const rng = createRng(`${w.seed}/strike/${w.tick}/${w.strikes.length}`);
  const seed = rng.u32();
  if (id === 'cluster') {
    const az = rng.range(0, Math.PI * 2);
    const s = queue<CanisterStrike>(w, { ...entry(w), kind: 'canister', x, z, r: 0, t1: due(w, CANISTER.delay), seed, az });
    push(w, 'cluster.incoming', CANISTER.delay, x, z, { az });
    return s;
  }
  if (id === 'rod') {
    // The streak runs from the entry point down to the ground at the target.
    const K = KINDS.rod, a = rng.range(0, Math.PI * 2), run = ROD.entry * ROD.slant;
    const from = { x: x + fsin(a) * run, y: ROD.entry, z: z + fcos(a) * run };
    const s = queue<RodStrike>(w, { ...entry(w), kind: 'rod', x, z, r: K.r, t1: due(w, K.delay), seed, from });
    push(w, 'rod.streak', K.delay, x, z, { y: heightAt(w.terrain, x, z), fx: s.from.x, fy: s.from.y, fz: s.from.z, t0: w.tick, t1: s.t1 });
    return s;
  }
  if (id === 'lgb') return startJet(w, { x, z, seed });
  if (id === 'shell-105' || id === 'shell-300') return fireShell(w, id, { x, z, fire: w.tick, seed });
  return startBarrage(w, id, { x, z, seed });
}

// The fields each new strike starts with.
const entry = (w: World) => ({ id: w.strikes.length, t0: w.tick, done: false });

function queue<S extends Strike>(w: World, s: S): S {
  w.strikes.push(s);
  return s;
}

// One shell, fired at tick `fire` from the battery, landing flight seconds later.
function fireShell(w: World, kind: ShellId, { x, z, fire, seed }: Aim & { fire: number }) {
  const K = KINDS[kind], bat = worldBattery(w.seed);
  const s = queue<ShellStrike>(w, {
    ...entry(w), kind, x, z, r: K.r, t0: fire, t1: fire + Math.round(K.flight / TICK), seed,
    from: { x: bat.x, y: bat.y, z: bat.z }, gy: heightAt(w.terrain, x, z), apex: BATTERY.apexK * K.flight * K.flight,
    fired: false, whistled: false,
  });
  return s;
}

// Where a shell is t seconds after firing: a parabola from the battery to the target.
export function shellAt(s: ShellStrike, t: number, out: Vec = { x: 0, y: 0, z: 0 }): Vec {
  const T = (s.t1 - s.t0) * TICK, u = Math.min(1, Math.max(0, t / T));
  out.x = s.from.x + (s.x - s.from.x) * u;
  out.z = s.from.z + (s.z - s.from.z) * u;
  out.y = s.from.y + (s.gy - s.from.y) * u + 4 * s.apex * u * (1 - u);
  return out;
}

// The shell plan of a barrage: targets in the ellipse and firing offsets in ticks.
export function planBarrage(seed: number, id: BarrageId, x: number, z: number, bearing: number): BarrageShot[] {
  const B = BARRAGES[id], rng = createRng(`barrage/${seed}`);
  const count = rng.int(B.count[0], B.count[1] + 1);
  const span = Math.round(B.duration / TICK);
  // The along axis points from the battery to the target.
  const ux = -fsin(bearing), uz = -fcos(bearing), out: BarrageShot[] = [];
  for (let k = 0; k < count; k++) {
    // A square root spreads the points evenly over the ellipse.
    const b = rng.range(0, Math.PI * 2), q = Math.sqrt(rng.float());
    const u = B.along * q * fcos(b), v = B.across * q * fsin(b);
    out.push({ x: x + ux * u + uz * v, z: z + uz * u - ux * v, at: rng.int(0, span + 1), seed: rng.u32() });
  }
  // The first shell fires at once, so the barrage opens on time.
  out.sort((a, b) => a.at - b.at);
  const first = out[0].at;
  for (const p of out) p.at -= first;
  return out;
}

function startBarrage(w: World, id: BarrageId, { x, z, seed }: Aim): ShellStrike[] {
  const B = BARRAGES[id], plan = planBarrage(seed, id, x, z, worldBattery(w.seed).bearing);
  const shells = plan.map((p) => fireShell(w, B.shell, { x: p.x, z: p.z, fire: w.tick + p.at, seed: p.seed }));
  push(w, 'barrage.ordered', shells.length, x, z, { kind: id, shell: B.shell });
  return shells;
}

// The jet flies from the battery side over the target and off the far side.
// It releases the bomb early enough that the glide ends on the target.
export function planJet(w: World, x: number, z: number) {
  const bat = worldBattery(w.seed), J = JET;
  const dx = x - bat.x, dz = z - bat.z, len = Math.sqrt(dx * dx + dz * dz), ux = dx / len, uz = dz / len;
  // The bomb glides from the jet speed down to keep x that speed.
  const lead = J.speed * J.glide * (1 + J.keep) / 2;
  const total = (2 * J.reach) / J.speed;
  return {
    dir: { x: ux, z: uz },
    from: { x: x - ux * J.reach, y: J.height, z: z - uz * J.reach },
    to: { x: x + ux * J.reach, y: J.height, z: z + uz * J.reach },
    total, lead, release: (J.reach - lead) / J.speed,
  };
}

function startJet(w: World, { x, z, seed }: Aim): BombStrike {
  const p = planJet(w, x, z), t0 = w.tick;
  const jet: Jet = { id: w.aircraft.length, kind: 'jet', from: p.from, to: p.to, t0, t1: t0 + Math.round(p.total / TICK), done: false, seed };
  w.aircraft.push(jet);
  const rel = t0 + Math.round(p.release / TICK);
  const at = { x: p.from.x + p.dir.x * (JET.reach - p.lead), y: JET.height, z: p.from.z + p.dir.z * (JET.reach - p.lead) };
  const bomb = queue<BombStrike>(w, {
    ...entry(w), kind: 'lgb', x, z, r: KINDS.lgb.r, t0: rel, t1: rel + Math.round(JET.glide / TICK), seed,
    from: at, gy: heightAt(w.terrain, x, z), dir: p.dir, lead: p.lead, fired: false, jet: jet.id,
  });
  jet.bomb = bomb.id;
  push(w, 'jet.enter', p.total, p.from.x, p.from.z, { id: jet.id, tx: x, tz: z });
  return bomb;
}

// Where the jet is at tick t (fractional ticks are fine).
export function jetAt(jet: Jet, t: number, out: Vec = { x: 0, y: 0, z: 0 }): Vec {
  const u = Math.min(1, Math.max(0, (t - jet.t0) / (jet.t1 - jet.t0)));
  out.x = jet.from.x + (jet.to.x - jet.from.x) * u;
  out.y = jet.from.y + (jet.to.y - jet.from.y) * u;
  out.z = jet.from.z + (jet.to.z - jet.from.z) * u;
  return out;
}

// Where the guided bomb is t seconds after release.
// It leaves at the jet speed, slows to keep x that speed and dives onto the target.
export function bombAt(s: BombStrike, t: number, out: Vec = { x: 0, y: 0, z: 0 }): Vec {
  const G = (s.t1 - s.t0) * TICK, u = Math.min(1, Math.max(0, t / G));
  // d(u) = lead x (a u + (1 - a) u^2) starts at the jet speed.
  const a = (JET.speed * G) / s.lead, d = s.lead * (a * u + (1 - a) * u * u);
  out.x = s.from.x + s.dir.x * d;
  out.z = s.from.z + s.dir.z * d;
  out.y = s.from.y + (s.gy - s.from.y) * u * u;
  return out;
}

// Bomblet targets and landing ticks after the opening, from the canister seed.
export function planBomblets(seed: number, x: number, z: number, az: number): Bomblet[] {
  const C = CANISTER, rng = createRng(`bomblets/${seed}`);
  const count = rng.int(C.count[0], C.count[1] + 1);
  // Landing gaps are whole ticks, so they stay inside the window after rounding.
  const g0 = Math.ceil(C.land[0] / TICK - 1e-9), g1 = Math.floor(C.land[1] / TICK + 1e-9);
  const ax = fsin(az), az2 = fcos(az), out: Bomblet[] = [];
  for (let k = 0; k < count; k++) {
    // A square root spreads the points evenly over the ellipse.
    const b = rng.range(0, Math.PI * 2), q = Math.sqrt(rng.float());
    const u = C.along * q * fcos(b), v = C.across * q * fsin(b);
    out.push({ x: x + ax * u + az2 * v, z: z + az2 * u - ax * v, r: rng.range(C.r[0], C.r[1]), land: rng.int(g0, g1 + 1), seed: rng.u32() });
  }
  return out;
}

export function stepStrikes(w: World) {
  const list = w.strikes;
  if (!list) return;
  const whistle = Math.round(BATTERY.whistle / TICK);
  // Bomblets join the list while it runs; they land later, never this tick.
  for (let i = 0; i < list.length; i++) {
    const s = list[i];
    if (s.done) continue;
    // Sound cues: the gun fires, the shell whistles in, the bomb leaves the jet.
    if (s.fired === false && w.tick >= s.t0) {
      s.fired = true;
      if (s.kind === 'lgb') push(w, 'lgb.release', JET.glide, s.from.x, s.from.z, { y: s.from.y, id: s.id });
      else push(w, 'shell.fired', (s.t1 - s.t0) * TICK, s.from.x, s.from.z, { kind: s.kind, id: s.id, tx: s.x, tz: s.z });
    }
    if (s.whistled === false && w.tick >= s.t1 - whistle) {
      s.whistled = true;
      push(w, 'shell.whistle', BATTERY.whistle, s.x, s.z, { kind: s.kind, id: s.id });
    }
    if (w.tick + 1 < s.t1) continue;
    s.done = true;
    if (s.kind === 'canister') open(w, s);
    else detonate(w, s);
  }
}

// The jets cross the map and leave; the director marks them done.
export function stepAircraft(w: World) {
  for (const jet of w.aircraft ?? []) {
    if (jet.done || w.tick + 1 < jet.t1) continue;
    jet.done = true;
    push(w, 'jet.exit', 0, jet.to.x, jet.to.z, { id: jet.id });
  }
}

// The canister opens above the aim point and drops its bomblets.
function open(w: World, s: CanisterStrike) {
  const y = heightAt(w.terrain, s.x, s.z) + CANISTER.height;
  const plan = planBomblets(s.seed, s.x, s.z, s.az);
  push(w, 'cluster.open', plan.length, s.x, s.z, { y, az: s.az });
  emit(w.bus, { ch: CH.ALARM, shape: SHAPE.DISC, x: s.x, z: s.z, r: 240, s: 1, duration: 6, fear: 1, fearR: 240 });
  // The opening counts as tick w.tick + 1, so each bomblet lands b.land ticks later.
  for (const b of plan) queue<BombletStrike>(w, { ...entry(w), kind: 'bomblet', x: b.x, z: b.z, r: b.r, t1: w.tick + 1 + b.land, seed: b.seed });
}

function detonate(w: World, s: Exclude<Strike, CanisterStrike>) {
  const K: StrikeKind = KINDS[s.kind], { x, z, r } = s, bus = w.bus;
  emit(bus, { ch: CH.HEAT, shape: SHAPE.DISC, x, z, r: K.heat[0] * r, s: K.heat[1], duration: K.heat[2] });
  emit(bus, { ch: CH.BLAST, shape: SHAPE.RING, x, z, r, r0: 0, speed: K.ring.speed, s: K.ring.s, duration: K.ring.duration });
  emit(bus, { ch: CH.SHAKE, shape: SHAPE.GLOBAL, x, z, r: 1, s: K.shake[0], duration: K.shake[1] });
  if (K.alarm) emit(bus, { ch: CH.ALARM, shape: SHAPE.DISC, x, z, r: 6 * r, s: 1, duration: 6, fear: 1, fearR: 6 * r });
  if (depthAt(w.fluid, x, z) > 0.4) {
    // Over water the blast throws a ring wave; nothing marks the seabed.
    displace(w.fluid, x, z, r, r / K.splash);
  } else {
    const crater = K.crater * r, E = K.ejecta;
    stampCrater(w.terrain, x, z, crater, K.depth * r, true);
    stamp(w.ground, GC.SCORCH, x, z, K.scorch * r, 255, 'max', 0.5);
    stamp(w.ground, GC.FLATTEN, x, z, K.flatten * r, 220, 'max', 0.5);
    stamp(w.ground, GC.ASH, x, z, K.ash * r, 200, 'max', 0.7);
    // The crater and its rim lose yards, roads, props and trees.
    stamp(w.ground, GC.STRIPPED, x, z, K.strip * r, 255, 'max', 0.3);
    if (E.count > 0) {
      throwEjecta(w, {
        x, z, seed: s.seed, count: E.count, from: [E.from[0] * crater, E.from[1] * crater], out: E.out, up: E.up, size: E.size, burn: E.burn,
      });
    }
  }
  if (s.kind === 'rod') push(w, 'rod.impact', r, x, z);
  // A smoke shell leaves a white screen for the smoke look.
  if (K.screen) push(w, 'smoke.screen', K.screen.r, x, z, { life: K.screen.life });
  push(w, 'blast', r, x, z, { kind: K.kind });
}

export function hashStrikes(w: World, h: Hasher) {
  for (const s of w.strikes ?? []) { h.f32(s.x); h.f32(s.z); h.f32(s.r); h.u32(s.t0); h.u32(s.t1); h.u32(s.done ? 1 : 0); }
  for (const j of w.aircraft ?? []) { h.u32(j.t0); h.u32(j.t1); h.u32(j.done ? 1 : 0); }
}

// Shell kinds a view draws in flight.
export const isShell = (s: Strike): s is ShellStrike => SHELLS.includes(s.kind);
