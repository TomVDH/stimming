// Meteorite: a slanted fall, then an impact. Land takes a crater and ejecta; water takes the splash.
// Three tiers: a small cluster, the medium rock and a heavy rock.
import { emit, CH, SHAPE } from './hazards.ts';
import { stamp, GC } from './ground.ts';
import { beginHavoc } from './director.ts';
import { push } from './events.ts';
import { displace, depthAt } from './water.ts';
import { stampCrater, heightAt } from './terrain.ts';
import { spawn, DEBRIS_FADE } from './debris.ts';
import { createRng } from './rng.ts';
import { fsin, fcos } from './fmath.ts';
import { TICK } from './clock.ts';
import type { Point } from './grid.ts';
import type { World } from './world.ts';
import type { Rng } from './rng.ts';
import type { Hasher } from './hash.ts';

export type TierId = 'small' | 'medium' | 'heavy';
export type Range = [number, number];

interface Ring { speed: number; s: number; duration: number; reach?: number }

// The fields every tier shares.
interface TierBase {
  approach?: number;
  crater: number;
  depth: number;
  strip: number;
  ring: Ring;
  shake: number;
  fog?: number;
  settle?: number;
  fragFrom?: number;
}
interface SmallTier extends TierBase { r: Range; count: Range; spread: Range; gap: Range }
interface MediumTier extends TierBase { r: number }
interface HeavyTier extends MediumTier { fragFrom: number; fragGap: Range; fragShare: Range; fragJitter: number }

export interface Heading { az: number; slant: number }

export interface Meteor extends Point, Heading {
  id: number;
  tier: TierId;
  r: number;
  from: Point & { y: number };
  t0: number;
  t1: number;
  done: boolean;
  seed: number;
  frags: number;
  // The tick of the next fragment; -1 means this rock sheds none.
  nextFrag: number;
  // Only the rocks of a cluster carry these.
  spread?: number;
  aim?: Point;
}

// How a crater throws its rocks.
export interface EjectaSpec extends Point {
  seed: number;
  count: number;
  from: Range;
  out: Range;
  up: Range;
  size: Range;
  burn: number;
}

// The Meteorite: approach time in seconds, entry height in metres, horizontal run per metre of fall.
// Entry sits far above any view, so the trail always starts off frame.
// rocks: ejecta count for a strike of radius 90 m.
export const METEOR = { approach: 3.6, entry: 2000, slant: 0.9, rocks: 120 };
// Ejecta carry this owner, so tests and views can tell them from building parts.
export const EJECTA = -2;
// Ejecta rest this many ticks, then sink away to free the pool.
export const EJECTA_TTL = 600;
// This share of ejecta burns out in the air and never lands.
export const EJECTA_BURN = 0.35;

// Tier values. r is the strike radius in metres.
// crater, depth and strip are shares of r; strip clears the crater and its rim.
// ring: the shock front speed (m/s), its peak impulse (m/s) and its life (s).
// ring.reach: the impulse falls to zero here, in metres; the default is 4 r.
export const TIERS: { small: SmallTier; medium: MediumTier; heavy: HeavyTier } = {
  small: {
    r: [35, 45], count: [2, 5], spread: [60, 160], gap: [0.4, 1.5],
    crater: 0.45, depth: 0.09, strip: 0.75, ring: { speed: 160, s: 30, duration: 3 }, shake: 2,
  },
  medium: { r: 100, crater: 0.45, depth: 0.09, strip: 0.75, ring: { speed: 160, s: 40, duration: 3.5 }, shake: 3 },
  heavy: {
    r: 180, approach: 6, crater: 0.3, depth: 0.14, strip: 0.5, shake: 5,
    // A long, flat falloff: collapse to about 380 m, heavy damage past 600 m.
    ring: { speed: 220, s: 23.4, duration: 5, reach: 1740 },
    // Fragments shed from this second of the descent, at these gaps in seconds.
    fragFrom: 0.5, fragGap: [0.12, 0.3], fragShare: [0.01, 0.04], fragJitter: 0.1,
    // Dust fog radius as a share of r, and its settle time in seconds.
    fog: 2.5, settle: 10,
  },
};

// Seconds from entry to impact for a tier.
export const approachOf = (tier: TierId) => TIERS[tier].approach ?? METEOR.approach;

// One heading per world: every rock of every tier comes from about here.
// slant: the range of the seeded base slant.
// az: the most a rock turns from the base azimuth, in radians.
// An az turn of 0.06 moves the entry sideways by 6 % of its run.
// slantShare: the most a rock's slant differs, as a share of the base.
// Tom allows 12 % on each; the rocks use half of that.
export const HEADING: { slant: Range; az: number; slantShare: number } = { slant: [0.75, 1.05], az: 0.06, slantShare: 0.06 };

// The world's base heading, from the seed alone.
export function worldHeading(seed: string): Heading {
  const rng = createRng(`${seed}/meteor-heading`);
  return { az: rng.range(0, Math.PI * 2), slant: rng.range(HEADING.slant[0], HEADING.slant[1]) };
}

// One rock's heading: the base heading plus a small seeded turn.
function rockHeading(w: World, rng: Rng): Heading {
  const h = worldHeading(w.seed);
  return { az: h.az + rng.range(-HEADING.az, HEADING.az), slant: h.slant * (1 + rng.range(-HEADING.slantShare, HEADING.slantShare)) };
}

function launch(w: World, { x, z, r, tier, heading, delay, seed }: Point & { r: number; tier: TierId; heading: Heading; delay: number; seed: number }) {
  const a = heading.az, run = METEOR.entry * heading.slant;
  const t0 = w.tick + delay;
  const m: Meteor = {
    id: w.meteors.length, tier, x, z, r, az: a, slant: heading.slant,
    from: { x: x + fsin(a) * run, y: METEOR.entry, z: z + fcos(a) * run },
    t0, t1: t0 + Math.round(approachOf(tier) / TICK), done: false, seed, frags: 0, nextFrag: -1,
  };
  const T: TierBase = TIERS[tier];
  if (T.fragFrom !== undefined) m.nextFrag = t0 + Math.round(T.fragFrom / TICK);
  w.meteors.push(m);
  return m;
}

// One rock of the medium or heavy tier.
export function startMeteor(w: World, { x, z, r, tier = 'medium' }: Point & { r?: number; tier?: TierId }) {
  if (tier !== 'medium' && tier !== 'heavy') throw new Error(`startMeteor takes medium or heavy, not "${tier}"`);
  beginHavoc(w);
  const rng = createRng(`${w.seed}/meteor/${w.tick}/${w.meteors.length}`);
  const heading = rockHeading(w, rng);
  const m = launch(w, { x, z, r: r ?? TIERS[tier].r, tier, heading, delay: 0, seed: rng.u32() });
  push(w, 'meteor.spotted', m.r, x, z, { tier });
  return m;
}

// The small tier: 2 to 5 rocks on near-parallel paths, landing one after another.
export function startCluster(w: World, { x, z }: Point) {
  beginHavoc(w);
  const T = TIERS.small;
  const rng = createRng(`${w.seed}/cluster/${w.tick}/${w.meteors.length}`);
  const count = rng.int(T.count[0], T.count[1] + 1);
  const spread = rng.range(T.spread[0], T.spread[1]);
  // Gaps are whole ticks, so they stay inside the range after rounding.
  const g0 = Math.ceil(T.gap[0] / TICK - 1e-9), g1 = Math.floor(T.gap[1] / TICK + 1e-9);
  const rocks: Meteor[] = [];
  let delay = 0;
  for (let k = 0; k < count; k++) {
    // A square root spreads the targets evenly over the disc.
    const b = rng.range(0, Math.PI * 2), d = spread * Math.sqrt(rng.float());
    const m = launch(w, { x: x + fsin(b) * d, z: z + fcos(b) * d, r: rng.range(T.r[0], T.r[1]), tier: 'small', heading: rockHeading(w, rng), delay, seed: rng.u32() });
    m.spread = spread;
    m.aim = { x, z };
    rocks.push(m);
    delay += rng.int(g0, g1 + 1);
  }
  push(w, 'meteor.spotted', T.r[1], x, z, { tier: 'small', count });
  return rocks;
}

export function stepMeteors(w: World) {
  if (!w.meteors) return;
  for (const m of w.meteors) {
    if (m.done) continue;
    if (m.nextFrag >= 0) shed(w, m);
    if (w.tick + 1 >= m.t1) { impact(w, m); m.done = true; }
  }
}

// The heavy rock breaks up as it falls; each piece is a fragment event.
function shed(w: World, m: Meteor) {
  const T = TIERS.heavy;
  // The last few ticks belong to the impact, not to fragments.
  while (w.tick >= m.nextFrag && m.nextFrag < m.t1 - 3) {
    const rng = createRng(`frag/${m.seed}/${m.frags}`);
    const span = m.t1 - m.t0, s = (w.tick - m.t0) / span, gy = heightAt(w.terrain, m.x, m.z);
    const j = T.fragJitter * m.r;
    const px = m.from.x + (m.x - m.from.x) * s + rng.range(-j, j);
    const py = m.from.y + (gy - m.from.y) * s + rng.range(-j, j);
    const pz = m.from.z + (m.z - m.from.z) * s + rng.range(-j, j);
    // A fragment leaves with the rock's own velocity in m/s.
    const k = 1 / (span * TICK);
    push(w, 'meteor.fragment', rng.range(T.fragShare[0], T.fragShare[1]), px, pz, {
      y: py, id: m.id, vx: (m.x - m.from.x) * k, vy: (gy - m.from.y) * k, vz: (m.z - m.from.z) * k,
    });
    m.frags++;
    m.nextFrag += Math.max(1, Math.round(rng.range(T.fragGap[0], T.fragGap[1]) / TICK));
  }
}

function impact(w: World, m: Meteor) {
  const { x, z, r } = m, bus = w.bus, T: TierBase = TIERS[m.tier];
  const wet = depthAt(w.fluid, x, z) > 0.4;
  emit(bus, { ch: CH.HEAT, shape: SHAPE.DISC, x, z, r: 0.8 * r, s: 1.5, duration: 1.5 });
  // The bus fades a ring's impulse to zero at 4 times its r.
  const ringR = (T.ring.reach ?? 4 * r) / 4;
  emit(bus, { ch: CH.BLAST, shape: SHAPE.RING, x, z, r: ringR, r0: 0, speed: T.ring.speed, s: T.ring.s, duration: T.ring.duration });
  emit(bus, { ch: CH.SHAKE, shape: SHAPE.GLOBAL, x, z, r: 1, s: 1, duration: T.shake });
  emit(bus, { ch: CH.ALARM, shape: SHAPE.DISC, x, z, r: 6 * r, s: 1, duration: 8, fear: 1, fearR: 6 * r });
  if (wet) {
    // A water strike throws a far bigger ring of water than a surface blast.
    displace(w.fluid, x, z, 0.9 * r, r / 7);
  } else {
    stampCrater(w.terrain, x, z, T.crater * r, T.depth * r, true);
    stamp(w.ground, GC.SCORCH, x, z, 0.9 * r, 255, 'max', 0.5);
    stamp(w.ground, GC.FLATTEN, x, z, 2.2 * r, 230, 'max', 0.5);
    stamp(w.ground, GC.ASH, x, z, 1.6 * r, 200, 'max', 0.7);
    // Nothing stands in the crater or on its rim: yards, roads, props and trees go.
    stamp(w.ground, GC.STRIPPED, x, z, T.strip * r, 255, 'max', 0.3);
    // Bigger strikes throw more rocks, and throw them faster.
    const crater = T.crater * r, v = Math.sqrt(r / 90);
    throwEjecta(w, {
      x, z, seed: m.seed, count: Math.round(METEOR.rocks * r / 90),
      from: [0.33 * crater, 0.9 * crater], out: [14 * v, 38 * v], up: [18 * v, 42 * v], size: [0.4, 1.4], burn: EJECTA_BURN,
    });
  }
  push(w, 'meteor.impact', r, x, z, { tier: m.tier });
  // The heavy strike raises a dust fog that settles slowly.
  if (T.fog) push(w, 'meteor.fog', T.fog * r, x, z, { settle: T.settle });
  // The blast event drives the flash, shake and particle bursts in the view.
  push(w, 'blast', r, x, z, { kind: TIER_KIND[m.tier] });
}

// The blast kind of each tier, for the views.
export const TIER_KIND: Record<TierId, string> = { small: 'meteor-small', medium: 'meteor', heavy: 'meteor-heavy' };

// Throws rocks out of a strike point; any blast with a crater uses this.
// from: start distance range in metres. out, up: speed ranges in m/s.
export function throwEjecta(w: World, { x, z, seed, count, from, out, up, size, burn }: EjectaSpec) {
  const rng = createRng(`ejecta/${seed}`);
  for (let k = 0; k < count; k++) {
    const a = rng.range(0, Math.PI * 2), d = rng.range(from[0], from[1]);
    const px = x + fsin(a) * d, pz = z + fcos(a) * d, s = rng.range(size[0], size[1]);
    const vo = rng.range(out[0], out[1]), vu = rng.range(up[0], up[1]);
    // A burning rock expires early, so its fade ends before it lands.
    const flight = (2 * vu) / 9.81 / TICK;
    const burns = rng.range(0, 1) < burn;
    const ttl = burns ? Math.max(4, Math.floor(Math.min(flight * rng.range(0.25, 0.5), flight - DEBRIS_FADE - 10))) : EJECTA_TTL;
    spawn(w.debris, {
      kind: 0, pos: [px, heightAt(w.terrain, px, pz) + s + 1, pz],
      vel: [fsin(a) * vo, vu, fcos(a) * vo],
      angVel: [rng.range(-6, 6), rng.range(-6, 6), rng.range(-6, 6)],
      half: [s, s * rng.range(0.6, 1), s * rng.range(0.7, 1.2)], rho: 2600, color: 1, owner: EJECTA, ttl,
    });
  }
}

export function hashMeteors(w: World, h: Hasher) {
  for (const m of w.meteors ?? []) {
    h.f32(m.x); h.f32(m.z); h.f32(m.r); h.u32(m.t0); h.u32(m.t1); h.u32(m.done ? 1 : 0); h.u32(m.frags ?? 0);
  }
}
