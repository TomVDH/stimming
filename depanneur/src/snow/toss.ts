// Snow in the air: lumps and crumbs that fly, hop and come down on the grid.
// Pure: no three.js and no DOM. A lump carries cubic metres, a crumb none.
import { HOUSE } from '../measures.ts';
import { drop, inside, MOUND, solidAt, topAt, type Load, type Snow } from './grid.ts';

/** The heap on the blade, in metres. */
export interface Heap { wide: number; deep: number; high: number }
/** The size of a heap of this many cubic metres. */
export function heapOf(cubic: number): Heap {
  const q = Math.cbrt(Math.min(1.5, Math.max(0, cubic) / 0.045));
  return { wide: 0.19 + 0.18 * q, deep: 0.06 + 0.42 * q, high: 0.3 * q };
}
/** Where the blade is: its place, its height and its heading. */
export interface Pose { x: number; y: number; z: number; yaw: number }
export interface Toss {
  /** Pieces in the pool. A piece of size 0 is not there. */
  readonly n: number;
  /** x, y, z per piece, in metres. */
  readonly at: Float32Array;
  /** Turns about x and y per piece, in radians. */
  readonly turn: Float32Array;
  /** Radius per piece, in metres. */
  readonly size: Float32Array;
  /** Cubic metres in the air. */
  readonly air: number;
  readonly live: boolean;
  /** True while any piece shows, in the air or at rest. */
  readonly seen: boolean;
  /** Throws a heap off the blade at this many metres a second along x and z. */
  fling(cubic: number, heap: Heap, from: Pose, vx: number, vz: number): void;
  /** Lets lumps fall off both ends of the blade. */
  shed(cubic: number, heap: Heap, from: Pose, pace: number): void;
  step(dt: number): void;
}

/** Places for lumps, and for crumbs. Each kind takes its own oldest place again. */
const LUMPS = 3000, CRUMBS = 900, N = LUMPS + CRUMBS, G = 9.81;
/** Cubic metres in a lump of middle size. */
const LUMP = 4e-4;
/** A lump at rest sinks into the snow: metres of its radius a second. */
const SINKS = 0.0012;
/** The next places to be taken empty first: their lumps sink this fast, and none pops off. */
const SOON = 1000, HASTE = 0.03;
/** A lump that the blade takes goes this fast. */
const TAKEN = 0.3;
/** A landed lump gives its snow to the grid over this many seconds. */
const MELDS = 0.3;
/** The walls that a lump flies against: the shop, the car, the steps. */
const wall = (x: number, z: number) => inside(x, z) ? HOUSE.h : x > 2 ? 1.4 : 0.4;

/** The highest snow on the first 0.8 m of a way. */
export function ahead(snow: Snow, x: number, z: number, ux: number, uz: number): number {
  let top = topAt(snow, x, z);
  for (let d = 0.1; d < 0.85; d += 0.1) if (!solidAt(snow, x + ux * d, z + uz * d)) top = Math.max(top, topAt(snow, x + ux * d, z + uz * d));
  return top;
}

export function createToss(snow: Snow, seed = 7): Toss {
  const at = new Float32Array(N * 3), v = new Float32Array(N * 3), turn = new Float32Array(N * 2), spin = new Float32Array(N * 2);
  const size = new Float32Array(N), cubic = new Float64Array(N), hops = new Uint8Array(N), rest = new Uint8Array(N), high = new Float32Array(N), given = new Float64Array(N), taken = new Uint8Array(N);
  let next = 0, crumb = 0, air = 0, live = 0, lying = 0;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const about = (mid: number, part: number) => mid * (1 + (rnd() * 2 - 1) * part);
  const bell = () => rnd() + rnd() + rnd() - 1.5;
  const gone = (k: number) => {
    if (rest[k]) lying--; else if (size[k]) live--;
    size[k] = rest[k] = 0;
  };
  /** The grid takes some of a lump's snow. */
  const give = (k: number, m3: number) => {
    drop(snow, at[k * 3], at[k * 3 + 2], size[k] * 2 + 0.06, m3, high[k]);
    air -= m3; cubic[k] -= m3;
    if (cubic[k] < 1e-12) { air -= cubic[k]; cubic[k] = 0; }
  };
  /** The lump lies on the snow, and melds with it. */
  const land = (k: number) => {
    if (!cubic[k] && size[k] < 0.011) { gone(k); return; }
    live--; lying++; rest[k] = 1; taken[k] = 0; given[k] = cubic[k] / MELDS;
  };
  const add = (x: number, y: number, z: number, vx: number, vy: number, vz: number, r: number, m3: number, most: number) => {
    let k = LUMPS + crumb;
    if (m3) { k = next; next = (next + 1) % LUMPS; } else crumb = (crumb + 1) % CRUMBS;
    // The oldest piece comes down early: no snow is lost.
    if (cubic[k]) give(k, cubic[k]);
    gone(k);
    at.set([x, y, z], k * 3); v.set([vx, vy, vz], k * 3);
    turn[k * 2] = rnd() * 6.3; turn[k * 2 + 1] = rnd() * 6.3;
    spin[k * 2] = (rnd() - 0.5) * 14; spin[k * 2 + 1] = (rnd() - 0.5) * 9;
    size[k] = r; cubic[k] = m3; hops[k] = 0; high[k] = most;
    air += m3; live++;
  };
  /** Splits cubic metres into lumps: many small, a few big. */
  const split = (m3: number, most: number) => {
    const n = Math.min(most, Math.max(1, Math.round(m3 / LUMP))), w = Array.from({ length: n }, () => 0.06 + rnd() ** 4 * 3), sum = w.reduce((a, b) => a + b, 0);
    return w.map(x => m3 * x / sum);
  };
  // A bigger lump breaks: it shows at this radius at most.
  const radius = (m3: number) => Math.min(0.058, Math.cbrt(m3 * 0.75 / Math.PI));
  return {
    n: N, at, turn, size,
    get air() { return air; },
    get live() { return live > 0 || air > 1e-9; },
    get seen() { return live + lying > 0; },
    fling(m3, heap, from, vx, vz) {
      const pace = Math.hypot(vx, vz), way = Math.atan2(vx, vz), sin = Math.sin(from.yaw), cos = Math.cos(from.yaw), up = 0.35 + 0.62 * pace;
      // In a deep bank the load starts over the snow ahead, or it hits the cut's wall.
      const base = Math.max(from.y, ahead(snow, from.x, from.z, vx / (pace || 1), vz / (pace || 1)));
      const piece = (fan: number, rough: number, r: number, vol: number) => {
        const u = rnd() * 2 - 1, f = rnd() * heap.deep, y = rnd() * heap.high * (1 - 0.6 * f / heap.deep), l = u * heap.wide * 0.9;
        const a = way + u * fan + bell() * fan, go = about(pace, rough), px = from.x + sin * f + cos * l, pz = from.z + cos * f - sin * l;
        add(px, base + 0.05 + y, pz, Math.sin(a) * go, about(up, rough), Math.cos(a) * go, r, vol, MOUND.thrown);
      };
      for (const part of split(m3, 110)) piece(0.11, 0.2, radius(part), part);
      // The crumbs fan out wider than the lumps.
      const crumbs = Math.round(Math.min(1, m3 / 0.02) * (120 + 90 * pace));
      for (let k = 0; k < crumbs; k++) piece(0.34, 0.5, 0.004 + rnd() ** 4 * 0.022, 0);
    },
    shed(m3, heap, from, pace) {
      const sin = Math.sin(from.yaw), cos = Math.cos(from.yaw);
      const piece = (r: number, vol: number) => {
        const side = rnd() < 0.5 ? -1 : 1, l = side * heap.wide * about(1, 0.12), f = rnd() * heap.deep * 0.8, out = side * about(0.75 + 0.22 * Math.min(8, pace), 0.6), on = pace * about(0.4, 0.5);
        add(from.x + sin * f + cos * l, from.y + heap.high * about(0.6, 0.4), from.z + cos * f - sin * l, sin * on + cos * out, about(0.6, 0.6), cos * on - sin * out, r, vol, MOUND.spilled);
      };
      for (const part of split(m3, 6)) piece(radius(part), part);
      for (let k = 0; k < 3; k++) piece(0.004 + rnd() ** 2 * 0.014, 0);
    },
    step(dt) {
      if (!live && !lying) return;
      for (let k = 0; lying && k < N; k++) if (rest[k]) {
        if (cubic[k]) give(k, Math.min(cubic[k], given[k] * dt));
        const y = topAt(snow, at[k * 3], at[k * 3 + 2]) + size[k] * 0.25, was = at[k * 3 + 1];
        // The blade takes the snow under a lump, and the lump with it.
        if (y < was - 0.08) taken[k] = 1;
        size[k] -= (taken[k] ? TAKEN : k >= LUMPS || (k - next + LUMPS) % LUMPS < SOON ? HASTE : SINKS) * dt;
        at[k * 3 + 1] = Math.max(y, was - 2 * dt);
        if (size[k] < 0.004) { if (cubic[k]) give(k, cubic[k]); gone(k); }
      }
      if (!live) return;
      const n = Math.max(1, Math.ceil(dt * 60)), h = dt / n;
      for (let q = 0; q < n; q++) for (let k = 0; k < N; k++) {
        const r = size[k];
        if (!r || rest[k]) continue;
        const a = k * 3, b = k * 2;
        // The air slows a crumb far more than a lump.
        const drag = Math.exp(-h * 0.014 / r);
        v[a] *= drag; v[a + 1] = (v[a + 1] - G * h) * drag; v[a + 2] *= drag;
        const x = at[a] + v[a] * h, z = at[a + 2] + v[a + 2] * h;
        at[a + 1] += v[a + 1] * h;
        if (solidAt(snow, x, z) && at[a + 1] < wall(x, z)) { v[a] *= -0.15; v[a + 2] *= -0.15; }
        else { at[a] = x; at[a + 2] = z; }
        turn[b] += spin[b] * h; turn[b + 1] += spin[b + 1] * h;
        const floor = topAt(snow, at[a], at[a + 2]) + r * 0.4;
        if (at[a + 1] > floor) continue;
        // A fast lump hops on before it rests.
        if (cubic[k] && hops[k] < 2 && Math.hypot(v[a], v[a + 2]) > 0.9) {
          hops[k]++;
          at[a + 1] = floor; v[a] *= 0.5; v[a + 1] *= -0.22; v[a + 2] *= 0.5;
          continue;
        }
        land(k);
      }
    },
  };
}

/** The snow over the blade's ends comes off as lumps: once a frame, or the pool runs out. */
export function shake(snow: Snow, toss: Toss, load: Load, x: number, z: number, pace: number, yaw: number): void {
  if (load.off < 1.5e-4) return;
  toss.shed(load.off, heapOf(load.held), { x, y: topAt(snow, x, z), z, yaw }, pace);
  load.off = 0;
}
