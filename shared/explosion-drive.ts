// Explosion's drive: the timelines of every kind, and what they set, with no renderer.
// explosion.ts (WebGL2) and explosion-tsl.ts (WebGPU) both run on it, so a kind plays the same on each.
// It writes plain { value } boxes. Each backend reads them in its own way.
import type * as Three from 'three';
import { EXPLOSION_FX, EXPLOSION_KINDS, EXPLOSION_SMOKE, paceOf, type ExplosionKind, type ExplosionValues, type ExplosionVersion } from './explosion-fx.js';

type V3 = readonly [number, number, number];

/** The fire's own light, before its strength. */
const FIRE: V3 = [1, 0.33, 0.07];
const FAR = 1e9;

// OKLCH to linear sRGB, for Fire's ramp stops.
export function oklch(L: number, C: number, h: number): V3 {
  const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    Math.max(0, 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    Math.max(0, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    Math.max(0, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)];
}

export type Vent = { radius: number; length: number; speed: number; heat: number; smoke: number };

/** The vent's jet for a burst of size s from 0 to 1, with a share k of it still to come. World units are metres. */
export function ventJet(s: number, k: number): Vent {
  const R = Math.sqrt(3.5);
  return { radius: 80 + 70 * s, length: 450 + 500 * s * k, speed: (35 + 75 * s) * R * (0.5 + 0.5 * k), heat: 2 + 8 * k, smoke: (1.5 + 3 * s) * (0.3 + 0.7 * k) };
}

/** Seconds that a burst of size s feeds the column. */
export const ventTime = (s: number): number => 6 + 234 * s * s;

/** Seconds that a giant eruption feeds its column. */
export const GIANT_TIME = 330;
/** The vent of a giant eruption t seconds after it opens, for power p from 0 to 1. unit is a length unit in world units: the jet is 1.4 to 5.4 of them wide. */
export function giantVent(p: number, t: number, unit = 70): Vent {
  const k = ease(0, 11, t) * (1 - 0.65 * ease(87, 217, t)), on = 1 - ease(230, GIANT_TIME, t), size = 0.65 + 0.35 * p;
  // Heaves, each some six seconds long.
  const heave = 1 + 0.35 * Math.sin(t * 1.1) * Math.sin(t * 0.41 + 1);
  if (on <= 0) return { radius: unit, length: 0, speed: 0, heat: 0, smoke: 0 };
  return { radius: unit * (1.4 + 4 * k) * size, length: unit * (3.7 + 4.7 * k) * size, speed: unit * (0.68 + 1.05 * k) * size * heave * on, heat: (4 + 6 * k) * on, smoke: (1.5 + 3.2 * k) * heave * on };
}

/** One moment of a blast. Lengths are in units, speeds in world units a second. */
export type BlastFrame = {
  /** The ball of hot smoke: radius, height, how it pushes out, its heat and smoke. on is 0 once it has gone off. */
  radius: number; height: number; on: number; out: number; hot: number; smoke: number;
  /** Where the ball stands from the middle, in x and z; then how flat it is, how much it breaks into rays, and its push upward. */
  shift: readonly [number, number]; shape: readonly [number, number, number];
  /** A bursting wall: half its length, its height, how far along it has gone, dust a second; then its push outward and up. */
  wall: readonly [number, number, number, number]; wallPush: readonly [number, number];
  /** How far the column leans out for each unit of height; air drawn in a second; the height the shock starts at, in units. */
  flare: number; sink: number; burst: number;
  /** When the shock starts. */
  start: number;
  /** How far the smoke's colour goes to another, and that colour. */
  pale: number; other: V3;
  /** Dust or spray on the ground: radius, how much, and its push outward. */
  dustRadius: number; dust: number; push: number;
  /** A hollow column of water: radius, wall, speed, smoke. */
  tube: readonly [number, number, number, number];
  /** How high that column stands, in units; then how much its crown curls out, 0 to 1. */
  tubeTop: number; crown: number;
  /** The gas that breaks out through the column, as jet 0; then how far along x it stands from the middle, in units. */
  jet: Vent | null; jetX: number;
  /** The shock's cloud: radius, depth, density. */
  dome: readonly [number, number, number];
  /** How much of the smoke's weight pulls. */
  pull: number;
  /** Light: the flash, the fire's heat, and its height. */
  flash: number; heat: number; rise: number;
};
const ease = (a: number, b: number, t: number) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

/** Every kind that goes off at once. */
export type Blast = Exclude<ExplosionKind, 'eruption' | 'giant'>;

/** A blast t seconds on its own clock after it goes off, for power p from 0 to 1. unit is a length unit in world units. */
export function blastAt(kind: Blast, t: number, p: number, unit = 70, version: ExplosionVersion = 2): BlastFrame {
  const s = Math.cbrt(0.2 + 0.8 * p);
  const none = { tube: [1, 1, 0, 0], jet: null, jetX: 0, dome: [0, 1, 0], pull: 1, tubeTop: 5, crown: 0, shift: [0, 0], shape: [1, 0, 0], start: 0, pale: 0, other: [0.9, 0.88, 0.84], wall: [1, 1, 0, 0], wallPush: [0, 0], flare: 0, sink: 0, burst: 0 } as const;
  const rise = s * (6 + 34 * (1 - Math.exp(-t / 26)));
  if (kind === 'desert') return {
    ...none, radius: 8 * s, height: 6.4 * s, on: t < 0.35 ? 1 : 0, out: 45 * s, hot: 8, smoke: 4.5,
    // Dust runs out at once, then the updraft lifts it into the stem.
    dustRadius: (t < 5 ? 14 : 9.5) * s, dust: t < 5 ? 0.6 : 0.8 * Math.max(0, 1 - (t - 5) / 42), push: 70 * s * Math.max(0, 1 - t / 3),
    flash: Math.exp(-t / 0.9), heat: 2.2 * Math.exp(-t / 9), rise,
  };
  if (kind === 'ocean') return {
    ...none, radius: 8.4 * s, height: 6.6 * s, on: t < 0.4 ? 1 : 0, out: 40 * s, hot: 8, smoke: 4,
    dustRadius: (t < 6 ? 15 : 7.5) * s, dust: t < 6 ? 0.35 : 0.55 * Math.max(0, 1 - (t - 6) / 45), push: 60 * s * Math.max(0, 1 - t / 4),
    flash: Math.exp(-t / 1.4), heat: 2.8 * Math.exp(-t / 12), rise,
  };
  if (kind === 'fertilizer') {
    // A shed burns with grey smoke. Then the whole store goes off at once.
    const FROM = 5, lit = t - FROM, quiet = lit < 0, u = Math.max(0, lit);
    const ruin = quiet ? 0 : ease(9, 14, u) * Math.max(0, 1 - u / 60);
    return {
      ...none, start: FROM, pale: 1 - ease(0.5, 2.2, lit), other: quiet ? [0.36, 0.345, 0.33] : [0.11, 0.075, 0.055], radius: 8 * s, height: 4.6 * s, on: !quiet && lit < 0.3 ? 1 : 0, out: 85 * s, hot: 4.9, smoke: 5.5, shape: [1, 0.9, 30 * s],
      dustRadius: (u < 4 ? 14 : 9) * s, dust: quiet ? 0 : u < 4 ? 0.9 : Math.max(0.85 * Math.max(0, 1 - (u - 4) / 30), 0.22 * ruin), push: quiet ? 0 : 110 * s * Math.max(0, 1 - u / 3),
      jet: quiet ? { radius: 1.9 * unit, length: 3 * unit, speed: 85 + 25 * Math.sin(t * 5), heat: 5, smoke: 2.2 } : ruin > 0 ? { radius: 2.2 * unit, length: 2.5 * unit, speed: 50, heat: 1.6 * ruin, smoke: 0 } : null,
      // Damp sea air: a white dome swells and is gone in a moment.
      dome: quiet ? [0, 1, 0] : [s * (6 + 25 * (1 - Math.exp(-u / 0.8))), s * (3 + 4 * ease(0.2, 1.6, u)), 1.1 * ease(0.22, 0.5, u) * (1 - ease(1.3, 2.7, u))],
      flash: quiet ? 0 : 0.42 * Math.exp(-u / 0.24), heat: quiet ? 0.25 : 1.7 * Math.exp(-u / 2.6), rise: quiet ? 2 : s * (6 + 34 * (1 - Math.exp(-u / 26))),
    };
  }
  if (kind === 'bomb') return {
    ...none, radius: 5.5 * s, height: 2.4 * s, on: t < 0.55 ? 1 : 0, out: 330 * s, hot: 7 * (1 - ease(0.1, 0.3, t)), smoke: 6, shape: [1, 1, 330 * s],
    dustRadius: (t < 1.5 ? 10 : 6) * s, dust: 2.4 * Math.max(0, 1 - t / 6), push: 80 * s * Math.max(0, 1 - t / 1.5),
    flash: 0.7 * Math.exp(-t / 0.12), heat: 1.7 * Math.exp(-t / 0.7), rise: s * (3 + 14 * (1 - Math.exp(-t / 12))),
  };
  if (kind === 'oil') {
    // The tank keeps burning after the first ball has gone up.
    const k = Math.max(0, 1 - t / 75);
    return {
      ...none, radius: 7 * s, height: 5 * s, on: t < 0.5 ? 1 : 0, out: 60 * s, hot: 8, smoke: 3, shape: [1, 0.8, 45 * s],
      dustRadius: 5 * s, dust: 0, push: 0,
      jet: k > 0 ? { radius: 5.2 * s * unit, length: 5 * unit, speed: 75 * s * (0.45 + 0.55 * k), heat: 9 * k, smoke: 5 * k } : null,
      flash: 0.35 * Math.exp(-t / 0.4), heat: 2.2 * Math.exp(-t / 9) + 1.1 * k * k, rise: 5 + 12 * Math.exp(-(((t - 9) / 9) ** 2)),
    };
  }
  if (kind === 'gas') return {
    ...none, radius: 9 * s, height: 6 * s, on: t < 0.5 ? 1 : 0, out: 60 * s, hot: 8, smoke: 1.7, shape: [1, 0.7, 25 * s],
    dustRadius: 9 * s, dust: 0.22 * Math.max(0, 1 - t / 14), push: 40 * s * Math.max(0, 1 - t / 2),
    flash: 0.45 * Math.exp(-t / 0.5), heat: 3 * Math.exp(-t / 9), rise,
  };
  if (kind === 'fuelair') {
    // First the fuel drifts out as a low, pale mist. Then all of it burns at once.
    const lit = t - 2.6, mist = lit < 0;
    return {
      ...none, start: 2.6, pale: mist ? 1 : 0, radius: s * (mist ? 3 + 11 * ease(0, 2.4, t) : 14), height: mist ? 1.2 : 2.6, on: lit < 0.4 ? 1 : 0, out: mist ? 24 : 70 * s, hot: mist ? 0 : 8, smoke: mist ? 0.55 : 2.2,
      shape: mist ? [3.2, 0.9, 0] : [2.1, 0.8, 60 * s],
      dustRadius: 14 * s, dust: mist ? 0 : 0.5 * Math.max(0, 1 - lit / 12), push: mist ? 0 : 90 * s * Math.max(0, 1 - lit / 2),
      flash: mist ? 0 : 0.75 * Math.exp(-lit / 0.35), heat: mist ? 0 : 2.8 * Math.exp(-lit / 5), rise: s * (3 + 28 * (1 - Math.exp(-Math.max(0, lit) / 20))),
    };
  }
  if (kind === 'quarry') {
    // Each hole blows its plug up as a thin geyser, one after the next. The face behind it bursts out and the rock slides down.
    const HOLES = 9, GAP = 0.3, end = HOLES * GAP, n = Math.min(HOLES - 1, Math.floor(t / GAP)), since = t - n * GAP;
    const odd = (k: number) => { const x = Math.sin((n + 1) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
    const half = 15.5 * s, face = Math.min(1, Math.max(0, t - 0.25) / end), late = t - end;
    return {
      ...none, radius: (1.15 + 0.5 * odd(1)) * (0.8 + 0.3 * p), height: 6.6, on: t < end && since < 0.15 ? 1 : 0, out: 16, hot: 0.1, smoke: 4.5,
      shape: [0.45, 0, (700 + 620 * odd(2)) * (0.75 + 0.35 * p)], shift: [(-1 + (2 * (n + 0.5)) / HOLES) * half + (odd(3) - 0.5) * 0.8, -3.9],
      dustRadius: 1, dust: 0, push: 0,
      wall: [half, 6.2, face, 4 * Math.max(0, 1 - Math.max(0, late) / 3)], wallPush: [250 * (0.7 + 0.5 * p) * Math.max(0, 1 - Math.max(0, late) / 2.4), 46 * Math.max(0, 1 - Math.max(0, late) / 0.8)],
      pull: 0.25 + 0.75 * ease(end, end + 3, t), flash: 0.02 * Math.exp(-t / 0.2), heat: 0.05 * Math.exp(-t / 0.5), rise: 5,
    };
  }
  if (kind === 'fireworks') {
    // The store burns with thick white smoke. A few big puffs follow the first; the coloured shells are the host's.
    const PUFFS = [[0, 0], [3.4, -7], [6.8, 6], [10.5, -2], [15, 8]] as const, k = Math.max(0, 1 - t / 34);
    const [at, x] = PUFFS.findLast(q => t >= q[0]) ?? PUFFS[0], u = t - at, first = at === 0;
    return {
      ...none, radius: (first ? 6 : 3.6) * s, height: 3, on: u < 0.3 ? 1 : 0, out: first ? 110 * s : 80 * s, hot: 5.5, smoke: 5.5, shape: [1, 0.9, 90 * s], shift: [x * s, 0],
      dustRadius: 11 * s, dust: 0.5 * k, push: 30 * s * k,
      jet: k > 0 ? { radius: 6 * s * unit, length: 4 * unit, speed: 95 * s * (0.4 + 0.6 * k), heat: 3.6 * k, smoke: 5.5 * k } : null,
      flash: 0.4 * Math.exp(-t / 0.3), heat: 1.5 * Math.exp(-t / 5) + 1.1 * k, rise: 4,
    };
  }
  if (kind === 'grain') {
    // The flame runs along the roof from silo to silo. The tall house at the end goes last, and hardest.
    const SILOS = 8, GAP = 0.45, last = SILOS * GAP + 0.35, n = Math.min(SILOS - 1, Math.floor(t / GAP)), since = t - n * GAP, end = t - last, big = end >= 0, k = Math.max(0, 1 - Math.max(0, end) / 45);
    return {
      ...none, start: last, radius: big ? 6.4 * s : 2.7 * (0.8 + 0.3 * p), height: big ? 9 : 9.8, on: big ? (end < 0.35 ? 1 : 0) : since < 0.16 ? 1 : 0, out: big ? 95 * s : 45, hot: big ? 7 : 6, smoke: big ? 5 : 3.2,
      shape: [big ? 0.8 : 0.9, 0.9, big ? 110 * s : 230], shift: [big ? -18.1 : (4 - n) * 4.01, 0],
      dustRadius: 10, dust: big ? 0.5 * k * k : 0, push: big ? 60 * s * Math.max(0, 1 - end / 3) : 0,
      jet: big && k > 0 ? { radius: 2.6 * unit, length: 9 * unit, speed: 70 * (0.4 + 0.6 * k), heat: 3 * k * k, smoke: 2.4 * k } : null, jetX: -18.1,
      flash: big ? 0.45 * Math.exp(-end / 0.3) : 0, heat: big ? 2.2 * Math.exp(-end / 4) + 0.35 * k : 0.9 * Math.exp(-since / 0.25), rise: big ? 12 : 11,
    };
  }
  if (kind === 'rocket') {
    // The engines light and steam runs out. Then the tanks give way.
    const FROM = 2.4, u = t - FROM, lit = u >= 0, k = Math.max(0, 1 - Math.max(0, u) / 40);
    return {
      ...none, start: FROM, radius: 8 * s, height: 7.5 * s, on: lit && u < 0.4 ? 1 : 0, out: 85 * s, hot: 8, smoke: 2.6, shape: [0.85, 0.9, 45 * s],
      dustRadius: (lit ? 13 : 5 + 4 * ease(0, FROM, t)) * s, dust: lit ? 1.1 * k * k : 1.5 * ease(0.2, 1.2, t), push: lit ? 130 * s * Math.max(0, 1 - u / 4) : 120 * ease(0, 1, t),
      jet: lit ? (k > 0 ? { radius: 3.4 * s * unit, length: 4 * unit, speed: 60 * k, heat: 5 * k * k, smoke: 2.2 * k } : null) : { radius: 1.2 * unit, length: 2 * unit, speed: 30, heat: 6, smoke: 0.4 },
      flash: lit ? 0.6 * Math.exp(-u / 0.35) : 0, heat: lit ? 2.8 * Math.exp(-u / 6) + 0.5 * k * k : 0.8, rise: lit ? s * (6 + 30 * (1 - Math.exp(-u / 20))) : 1.5,
    };
  }
  if (kind === 'meteor') {
    // A stone crosses the sky, breaks up high over the ground, and a last piece falls on.
    const FROM = 3.6, u = t - FROM, there = Math.min(1, t / FROM), on = Math.min(1, Math.max(0, u) / 1.1);
    // Two strands side by side: step by step the smoke goes to one, then to the other.
    const twin = (Math.floor(t * 30) % 2 ? 1 : -1) * (0.8 + 1.1 * there), x = u < 0 ? 29 - 25 * there : 4 - 11 * on, y = u < 0 ? 58 - 22 * there : 36 - 10 * on, ball = u >= 0 && u < 0.4;
    return {
      ...none, start: FROM, burst: 36, radius: ball ? 3.8 * s : u < 0 ? (0.62 + 0.4 * there * there) * (0.8 + 0.3 * p) : 0.85, height: ball ? 36 : y + twin, shift: [ball ? 4 : x, 0], on: u < 1.1 ? 1 : 0, out: ball ? 70 * s : 6, hot: ball ? 8 : 6, smoke: ball ? 4 : 3, shape: [1, ball ? 0.7 : 0, 0],
      dustRadius: 1, dust: 0, push: 0, flash: u < 0 ? 0 : Math.exp(-u / 0.55), heat: u < 0 ? 0.25 + 1.2 * there * there : 2.6 * Math.exp(-u / 3.5), rise: u < 0 ? y : 36,
    };
  }
  if (kind === 'asteroid') {
    // It comes in steeply. The hole glows; the cone of rock that flies up is the fan's.
    const FROM = 1.2, u = t - FROM, hit = u >= 0, k = Math.max(0, 1 - Math.max(0, u) / 60);
    return {
      ...none, start: FROM, radius: hit ? 6 * s : 1.2 * (0.8 + 0.3 * p), height: hit ? 2.5 : 80 * (1 - t / FROM) + 2, shift: hit ? [0, 0] : [22 * (1 - t / FROM), 0], on: u < 0.4 ? 1 : 0, out: hit ? 120 * s : 0, hot: 8, smoke: hit ? 5 : 0.3, shape: [1, hit ? 0.9 : 0, hit ? 140 * s : 0],
      dustRadius: 15 * s, dust: hit ? 0.8 * Math.max(0, 1 - u / 30) : 0, push: hit ? 120 * s * Math.max(0, 1 - u / 6) : 0,
      jet: hit && k > 0 ? { radius: 4.2 * s * unit, length: 4 * unit, speed: 110 * k * s, heat: 6.5 * k, smoke: 2.6 * k } : null,
      flash: hit ? Math.exp(-u / 0.8) : 0, heat: hit ? 2.8 * Math.exp(-u / 10) + 1.2 * k : 0.7, rise: hit ? 3 : 80 * (1 - t / FROM) + 2,
    };
  }
  // No air: a flash of vapour, and the dust is the fan's.
  if (kind === 'moon') return { ...none, radius: 1 + s, height: 1, on: 0, out: 0, hot: 0, smoke: 0, dustRadius: 1, dust: 0, push: 0, flash: 0.9 * Math.exp(-t / 0.14), heat: 1.6 * Math.exp(-t / 0.5), rise: 1 };
  if (kind === 'implosion') {
    // The air rushes in and drags the ground's dust along. A dark knot stands still. Then it lets go.
    const FROM = 5.2, u = t - FROM, lit = u >= 0, draw = ease(0.2, 2.2, t) * (1 - ease(4, 4.5, t)), knot = t > 3.4 && !lit;
    return {
      ...none, start: FROM, sink: 13 * draw * s, radius: lit ? 6 * s : (2.2 + 0.7 * ease(3.4, 4.6, t)) * (0.8 + 0.3 * p), height: 6, on: knot || (lit && u < 0.35) ? 1 : 0, out: lit ? 210 * s : 0, hot: lit ? 6.5 : 0, smoke: lit ? 6 : 4.5, shape: [1, lit ? 1 : 0.35, lit ? 60 * s : 0],
      pale: lit ? 0 : 0.8, other: [0.03, 0.028, 0.032],
      dustRadius: lit ? 11 : 19 - 9 * ease(1, 4.4, t), dust: lit ? 1 * Math.max(0, 1 - u / 8) : 0.3 * draw, push: lit ? 190 * s * Math.max(0, 1 - u / 2.5) : -150 * draw,
      flash: lit ? 0.8 * Math.exp(-u / 0.3) : 0, heat: lit ? 2 * Math.exp(-u / 1.8) : 0, rise: 6 + (lit ? 16 * (1 - Math.exp(-u / 14)) : 0),
    };
  }
  if (kind === 'paint') return {
    ...none, radius: 6.6 * s, height: 5.2 * s, on: t < 0.5 ? 1 : 0, out: 190 * s, hot: 0, smoke: 6, shape: [1, 1, 170 * s],
    dustRadius: 1, dust: 0, push: 0, pull: 0.35 + 0.65 * ease(3, 12, t), flash: 0.02 * Math.exp(-t / 0.2), heat: 0, rise: 6,
  };
  if (kind === 'frozen') return {
    ...none, radius: 6 * s, height: 3.6 * s, on: t < 0.45 ? 1 : 0, out: 190 * s, hot: 8, smoke: 4, shape: [1, 1, 150 * s],
    dustRadius: 9 * s, dust: 1.4 * Math.max(0, 1 - t / 7), push: 90 * s * Math.max(0, 1 - t / 1.6),
    flash: 0.6 * Math.exp(-t / 0.18), heat: 2.6 * Math.exp(-t / 3.2), rise: s * (4 + 22 * (1 - Math.exp(-t / 14))),
  };
  // Underwater: no ball in the air. A tube of water breaks out, the shock's cloud hides it, then the water falls.
  const go = 1 - ease(8.5, 12.5, t), out = 1 - ease(7, 11, t);
  const frame = {
    ...none,
    radius: 5 * s, height: 1, on: 0, out: 0, hot: 0, smoke: 0,
    // The falling water drives the surge out over the sea.
    dustRadius: 9 * s, dust: 0.9 * (go + ease(11, 14, t) * (1 - ease(18, 26, t))), push: 200 * s * ease(11, 14, t) * (1 - ease(20, 34, t)),
    // Test Baker: a thin column under a cloud three times as wide.
    tube: [2.4 * s, 1.6 * s, 260 * Math.sqrt(s) * go, 7 * out], tubeTop: s * (5 + 29 * ease(0, 10, t)), crown: 1,
    jet: go > 0 ? { radius: 2.4 * s * unit, length: s * (6 + 14 * ease(0, 7, t)) * unit, speed: 280 * Math.sqrt(s) * go, heat: 2.2 * out, smoke: 1.2 * out } : null,
    dome: [s * (4 + 26 * (1 - Math.exp(-t / 1.5))), s * (3 + 5 * ease(0.2, 2.5, t)), 1.1 * ease(0.15, 0.6, t) * (1 - ease(2.6, 5.2, t))],
    // The water hangs, then falls back all at once.
    pull: 0.1 + 0.9 * ease(11, 17, t),
    flash: 0.5 * Math.exp(-t / 0.35), heat: 0.25 * Math.exp(-t / 3), rise: 3,
  } satisfies BlastFrame;
  // Version 1: a column twice as wide, with no crown and no push from the falling water.
  return version === 1 ? { ...frame, dust: 0.9 * go, push: 0, tube: [5 * s, 2.4 * s, frame.tube[2], frame.tube[3]], crown: 0, jet: frame.jet && { ...frame.jet, radius: 4.6 * s * unit } } : frame;
}

/**
 * The shock front t real seconds after a blast of power p, in metres and seconds.
 * It starts faster than sound, then runs at the speed of sound.
 */
export function shockAt(t: number, p: number, sound = 340) {
  const s = Math.cbrt(0.2 + 0.8 * p), radius = 520 * s + sound * t + 480 * s * (1 - Math.exp(-t / 0.7));
  const thin = 1 / (1 + (radius / (3200 * s)) ** 2), start = Math.min(1, t / 0.25);
  return { radius, shell: start * thin, dust: start * Math.min(1, 1.5 * thin) * Math.max(0, 1 - t / 26) };
}

type Band = { lo: number; hi: number; rate: number };
export type DriveOptions = { unit: number; floor: number; cell: number; ceiling?: Band; drain?: Band };
/** What a backend does for the drive. */
export type DriveHooks = {
  /** New knob values for the gas, and for the lobes and the march. */
  gas(values: Readonly<Record<string, number>>): void; lobes(values: ExplosionValues): void;
  /** Moves the gas and its lobes by dt seconds, then shows the newest grids. */
  move(dt: number, moist: boolean): void;
  /** Empties every grid. */
  wipe(): void;
};

export function createDrive(THREE: Pick<typeof Three, 'Vector2' | 'Vector3' | 'Vector4'>, { unit, floor, cell, ceiling: ceil = { lo: FAR, hi: 2 * FAR, rate: 0 }, drain = { lo: FAR, hi: 2 * FAR, rate: 0 } }: DriveOptions, on: DriveHooks) {
  const vec4 = () => new THREE.Vector4(), vec3 = (v: V3 = [0, 0, 0]) => new THREE.Vector3(...v);
  /** What the gas passes read. */
  const G = {
    uJetP: { value: [vec4(), vec4()] }, uJetA: { value: [new THREE.Vector4(0, 1, 0, 0), new THREE.Vector4(0, 1, 0, 0)] }, uJetK: { value: [vec4(), vec4()] },
    uBall: { value: new THREE.Vector4(0, floor, 0, 1) }, uBallK: { value: vec4() }, uGround: { value: new THREE.Vector4(1, unit * 2.5, 0, 0) }, uFloor: { value: floor }, uUnit: { value: unit }, uTube: { value: new THREE.Vector4(1, 1, 0, 0) }, uTubeTop: { value: 5 }, uCrown: { value: 0 }, uFlare: { value: 0 }, uSink: { value: 0 }, uPaint: { value: 0 }, uBoil: { value: 0 }, uShape: { value: vec3([1, 0, 0]) }, uWall: { value: vec4() }, uWallPush: { value: new THREE.Vector2() }, uLift: { value: null as Three.Texture | null }, uMoist: { value: 0 }, uDome: { value: vec3() },
    uStep: { value: 0 }, uWind: { value: new THREE.Vector2() }, uSwell: { value: 0 }, uDiss: { value: 0 }, uCool: { value: 0 },
    uCeil: { value: vec4() }, uDrain: { value: vec3([drain.lo, drain.hi, drain.rate]) },
  };
  /** What the march reads. */
  const uniforms = {
    uExSm: { value: vec4() }, uExSmG: { value: 0 }, uExK: { value: vec3() },
    // Fire's wood ramp and smoke tint, at the middle Temperature.
    uExRampS: { value: vec3(oklch(0.93, 0.11, 95)) }, uExRampM: { value: vec3(oklch(0.72, 0.19, 52)) }, uExRampE: { value: vec3(oklch(0.6, 0.24, 30)) },
    uExTint: { value: vec3() }, uExDust: { value: vec3() }, uExSteam: { value: vec3([0.95, 0.96, 0.98]) }, uExUnit: { value: unit / cell },
    uExNitro: { value: 0 }, uExTongue: { value: 0 }, uExPaint: { value: 0 }, uExThird: { value: vec3() }, uExFloor: { value: floor }, uExBounce: { value: vec3() },
    uExAt: { value: vec3() }, uExGlow: { value: vec3() }, uExUnder: { value: vec3() }, uExReach: { value: 28.571 * unit },
    uExSky: { value: vec3([0.085, 0.1, 0.155]) }, uExSun: { value: vec3() }, uExSunD: { value: vec3([0, 1, 0]) },
  };

  const own = vec3(), other = vec3();
  let shot: { kind: ExplosionKind; at: V3; power: number; age: number; version: ExplosionVersion } | null = null;
  const v: ExplosionValues = { ...EXPLOSION_FX.defaults };
  /** New knob values; the next step and the next frame read them. */
  function set(next: Readonly<Partial<Record<string, number>>> = {}) {
    for (const k of Object.keys(v) as (keyof ExplosionValues)[]) { const x = next[k]; if (typeof x === 'number') v[k] = x; }
    on.gas({ buoyancy: v.buoyancy, weight: v.weight, turbulence: v.turbulence, vorticity: v.vorticity });
    G.uSwell.value = v.swell; G.uCool.value = v.cooling; G.uDiss.value = v.fallout; G.uMoist.value = v.moist; G.uBoil.value = v.boil;
    // The knob's ceiling is a share of its height deep; the host's own ceiling stands when the knob is 0.
    if (v.ceiling > 0) G.uCeil.value.set(floor + v.ceiling * unit, floor + v.ceiling * 1.35 * unit, 1.2 * v.lid, 0.5 * v.lid);
    else G.uCeil.value.set(ceil.lo, ceil.hi, ceil.rate, 0);
    on.lobes(v);
    uniforms.uExNitro.value = v.nitro; uniforms.uExTongue.value = v.tongue;
    uniforms.uExK.value.set(v.extinction, v.flame, v.flameAt);
    dye();
  }
  /** Ash is warm, and a blast's smoke is near grey. The ground's dust is brown; the sea's is white spray. */
  function dye() {
    const look = shot && EXPLOSION_KINDS[shot.kind], sea = look?.ground === 'sea';
    uniforms.uExTint.value.set(...oklch(...(shot ? EXPLOSION_KINDS[shot.kind].smoke : [0.8, 0.03, 50] as const))).multiplyScalar(v.albedo);
    own.copy(uniforms.uExTint.value);
    uniforms.uExDust.value.set(...(sea ? oklch(0.86, 0.012, 230) : oklch(...(look && 'dirt' in look ? look.dirt : [0.62, 0.05, 62] as const)))).multiplyScalar(v.dust);
    const third = look && 'third' in look ? look.third : null;
    uniforms.uExPaint.value = G.uPaint.value = third ? 1 : 0;
    if (third) uniforms.uExThird.value.set(...oklch(...third)).multiplyScalar(v.albedo);
  }
  /** The smoke light's numbers, in the keys of SMOKE_FX. */
  function smoke(s: Readonly<Record<keyof typeof EXPLOSION_SMOKE, number>>) {
    uniforms.uExSm.value.set(s.absorb, s.multi, s.powder, s.ambient);
    uniforms.uExSmG.value = s.g;
  }

  /** Sets jet 0 or 1: the nozzle, its axis, then its flow. */
  function jet(i: 0 | 1, at: V3, axis: V3, j: Vent) {
    G.uJetP.value[i]!.set(at[0], at[1], at[2], j.radius);
    G.uJetA.value[i]!.set(axis[0], axis[1], axis[2], j.length);
    G.uJetK.value[i]!.set(j.speed, j.heat, j.smoke, 0);
  }
  const STILL: Vent = { radius: 1, length: 0, speed: 0, heat: 0, smoke: 0 };

  /** The fire's light on the smoke: its place, its steady heat, its flash and the flash's colour. */
  function glow(at: V3, heat: number, flash: number, hot: V3 = FIRE) {
    uniforms.uExAt.value.set(...at);
    uniforms.uExGlow.value.set(...FIRE).multiplyScalar(heat * 2.2).addScaledVector(tint.set(...hot), flash * 6);
    uniforms.uExUnder.value.set(...FIRE).multiplyScalar(heat * 0.35).addScaledVector(tint, flash * 1.5);
    light.at = at; light.heat = heat; light.flash = flash;
  }
  const tint = vec3();
  /** What SHOCK_GLSL reads. */
  const shock = { uExFront: { value: vec4() }, uExFrontK: { value: new THREE.Vector2() }, uExFrontY: { value: floor } };
  /** What FAN_GLSL reads. */
  const fan = { uExFan: { value: vec4() } };
  /** Seconds that a stopped shot has stood still. */
  let held = 0;
  /** The fire's light now, for the host's own ground and sky. */
  const light = { at: [0, 0, 0] as V3, heat: 0, flash: 0 };

  /** Sets a whole eruption or blast off. at is on the ground; power runs from 0 to 1. version 1 is the kind before its match with the test papers. */
  function fire(kind: ExplosionKind, { at = [0, floor, 0], power = 0.6, version = 2 }: { at?: V3; power?: number; version?: ExplosionVersion } = {}) {
    shot = { kind, at, power: Math.min(1, Math.max(0, power)), age: 0, version };
    held = 0;
    dye();
  }
  function play(dt: number) {
    if (!shot) return;
    const { kind, at, power: p, age: t } = shot;
    if (kind === 'giant') {
      uniforms.uExK.value.y = v.flame;
      const secs = t / EXPLOSION_KINDS.giant.pace, j = giantVent(p, secs, unit), strong = Math.min(1, j.heat / 10);
      jet(0, at, [0.08 * Math.sin(secs * 0.7), 1, 0.08 * Math.cos(secs * 0.5)], j);
      glow([at[0], at[1] + 3 * unit, at[2]], 0.25 * strong + 1.1 * strong, Math.exp(-t / 0.5) * v.flash);
      const f = shockAt(secs, p, 340 / EXPLOSION_KINDS.giant.scale);
      shock.uExFront.value.set(at[0], at[1], at[2], f.radius);
      shock.uExFrontY.value = at[1] - 0.6 * f.radius;
      shock.uExFrontK.value.set(f.shell, f.dust).multiplyScalar(v.shock);
    } else if (kind === 'eruption') {
      uniforms.uExK.value.y = v.flame;
      const all = ventTime(p), k = Math.max(0, 1 - t / all);
      // It comes in heaves: each push sends up a new round of ash.
      const j = ventJet(p, k), heave = 1 + 0.45 * Math.sin(t * 1.9) * Math.sin(t * 0.61 + 1);
      jet(0, at, [0.05 * Math.sin(t * 0.9), 1, 0.05 * Math.cos(t * 0.7)], k > 0 ? { ...j, radius: j.radius * 1.45, speed: j.speed * 1.35 * heave, heat: j.heat, smoke: j.smoke * heave } : STILL);
      const heat = 0.25 * k + 1.3 * Math.max(0, 1 - t / (2 + 8.5 * p));
      glow([at[0], at[1] + 140 + 280 * Math.min(1.4, Math.max(0, heat - 0.2)), at[2]], heat, (0.3 + 0.7 * p) * Math.exp(-t / 0.5) * v.flash);
      // The front starts at the vent; the mountain hides the shell below its slopes.
      const f = shockAt(t, p);
      shock.uExFront.value.set(at[0], at[1], at[2], f.radius);
      shock.uExFrontY.value = at[1] - 0.6 * f.radius;
      shock.uExFrontK.value.set(f.shell, f.dust).multiplyScalar(v.shock);
    } else {
      const b = blastAt(kind, t, p, unit, shot.version), look = EXPLOSION_KINDS[kind];
      G.uBall.value.set(at[0] + b.shift[0] * unit, at[1] + b.height * unit, at[2] + b.shift[1] * unit, b.radius * unit);
      G.uShape.value.set(...b.shape);
      G.uWall.value.set(...b.wall); G.uWallPush.value.set(...b.wallPush);
      uniforms.uExTint.value.copy(own).lerp(other.set(...b.other), b.pale);
      G.uBallK.value.set(b.out, b.hot, b.smoke, b.on);
      G.uGround.value.set(b.dustRadius * unit, unit * 2.5, b.dust, b.push);
      G.uTube.value.set(b.tube[0] * unit, b.tube[1] * unit, b.tube[2], b.tube[3]);
      G.uTubeTop.value = b.tubeTop; G.uCrown.value = b.crown; G.uFlare.value = b.flare; G.uSink.value = b.sink;
      G.uDome.value.set(...b.dome);
      on.gas({ weight: v.weight * b.pull });
      jet(0, [at[0] + b.jetX * unit, at[1], at[2]], [0, 1, 0], b.jet ?? STILL);
      glow([at[0], at[1] + b.rise * unit, at[2]], b.heat, b.flash * v.flash, look.flash);
      // A sooty fireball hides most of its own light, so its flash lights the place and not its smoke.
      if (look.glare < 2) {
        uniforms.uExGlow.value.set(...FIRE).multiplyScalar(b.heat + b.flash * v.flash * 0.6);
        uniforms.uExUnder.value.set(...FIRE).multiplyScalar(b.heat * 0.35);
      }
      // The ball starts white-hot, then its fire shows.
      uniforms.uExK.value.y = v.flame * (1 + look.glare * b.flash);
      // The front runs in real time, whatever the pace of the cloud.
      const f = shockAt(Math.max(0, t - b.start) / paceOf(kind, shot.version), p, 340 / look.scale);
      shock.uExFront.value.set(at[0], at[1] + b.burst * unit, at[2], f.radius);
      shock.uExFrontY.value = at[1];
      if ('fan' in look) fan.uExFan.value.set(t < b.start ? 0 : t - b.start + 0.02, look.fan[0], look.fan[1] * Math.sqrt(0.6 + 0.57 * p), look.fan[2]);
      shock.uExFrontK.value.set(f.shell, f.dust * look.ring).multiplyScalar(v.shock);
    }
    shot.age += dt;
  }

  /** One step of dt seconds. A shot runs at its kind's pace. */
  function step(real: number) {
    const look = shot && EXPLOSION_KINDS[shot.kind], stop = look && 'stop' in look ? look.stop : null;
    // Time stands still for a while at the shot's peak.
    if (shot && stop && shot.age >= stop[0] && held < stop[1]) { held += real; return; }
    const dt = shot ? real * paceOf(shot.kind, shot.version) : real;
    play(dt);
    G.uStep.value = dt;
    on.move(dt, v.moist > 0);
  }
  let acc = 0;
  /** Banks dt seconds and takes fixed steps, `most` at once at most. */
  function tick(dt: number, fixed = 1 / 30, most = 2) {
    acc = Math.min(acc + dt, fixed * most);
    while (acc >= fixed) { step(fixed); acc -= fixed; }
  }

  /** Empties the grid and ends the shot. */
  function clear() {
    shot = null; acc = 0;
    jet(0, [0, 0, 0], [0, 1, 0], STILL); jet(1, [0, 0, 0], [0, 1, 0], STILL);
    G.uBallK.value.set(0, 0, 0, 0); G.uGround.value.set(1, unit * 2.5, 0, 0);
    glow([0, floor, 0], 0, 0);
    shock.uExFrontK.value.set(0, 0);
    G.uWall.value.set(1, 1, 0, 0); G.uWallPush.value.set(0, 0); G.uTube.value.set(1, 1, 0, 0); G.uDome.value.set(0, 1, 0); G.uCrown.value = 0; G.uFlare.value = 0; G.uSink.value = 0; fan.uExFan.value.set(0, 0, 0, 0); held = 0;
    on.wipe();
  }

  /** Loads the defaults and empties the grids. The backend calls it once its grids stand. */
  function start() { set(); smoke(EXPLOSION_SMOKE); clear(); }

  return {
    start,
    G, uniforms, shock, fan, light, wind: G.uWind.value,
    set, smoke, jet, glow, fire, step, tick, clear,
    /** How far a stopped shot is through its stop, 0 to 1. */
    get held() { const k = shot && EXPLOSION_KINDS[shot.kind]; return k && 'stop' in k ? Math.min(1, held / k.stop[1]) : 0; },
    /** Seconds on the shot's own clock since it went off, or -1 with none. */
    get age() { return shot ? shot.age : -1; },
  };
}
