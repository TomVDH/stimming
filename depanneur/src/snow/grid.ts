// The snow as a height grid: metres of snow over the bare ground.
// Pure: no three.js and no DOM.
import { BAGS, BANKS, BOARDS, CUT, EMPTIES, FOOT, HYDRANT, NEWS, PARKED, POST_BASES, ROAD_Y, SIGNPOST, SNOW, STEPS, WALK } from '../measures.ts';

/** The blade leaves this much snow: the ground shows. */
export const PACKED = 0.002;
/** A boot leaves this much snow, pressed flat. */
const TRODDEN = 0.012;
/** The steepest slopes that hold, rise over run: snow as it fell, and dumped snow. */
export const REPOSE = 2.6;
export const SLUMP = 0.95;

/** A range of cells. The upper ends are not in it. */
export interface Box { i0: number; j0: number; i1: number; j1: number }
export interface Snow {
  /** Metres of snow per cell, row by row from the back. */
  readonly h: Float32Array;
  /** The bare ground's height per cell. */
  readonly ground: Float32Array;
  /** 1 where buildings, steps, the car or street fixtures block the blade. */
  readonly solid: Uint8Array;
  /** 0 for snow as it fell, 1 for dumped snow at rest; over 1 counts the passes it still rounds off. */
  readonly loose: Uint8Array;
  /** How churned each cell is, 0 to 1. It fades as the snow settles. */
  readonly rough: Float32Array;
  /** Metres of dumped snow on each cell: it slides off snow that stands. */
  readonly dumped: Float32Array;
  /** The depth that the snowfall comes back to. */
  readonly full: Float32Array;
  /** The cells changed since takeBox. */
  box: Box | null;
  readonly nx: number;
  readonly nz: number;
}

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hash = (x: number, z: number, seed: number) => {
  const s = Math.sin(x * 127.1 + z * 311.7 + seed * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
/** Value noise, 0 to 1. */
export const noise = (x: number, z: number, seed: number) => {
  const i = Math.floor(x), j = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, z - j);
  const a = hash(i, j, seed), b = hash(i + 1, j, seed), c = hash(i, j + 1, seed), d = hash(i + 1, j + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};

/** Metres from the building line, round the corner. Under 0 is behind it. */
export const out = (x: number, z: number) => (x > 0 && z > 0 ? Math.hypot(x, z) : Math.max(x, z));
/** True where a building stands: no snow and no shovel. */
export const inside = (x: number, z: number) => x < -0.1 && z < -0.1 && x + z < -CUT;

const round = [HYDRANT, SIGNPOST, ...POST_BASES, ...BAGS];
const fixtures = [NEWS, EMPTIES, ...BOARDS];
const isSolid = (x: number, z: number) => inside(x, z)
  || fixtures.some(p => Math.abs(x - p.x) < p.width / 2 && Math.abs(z - p.z) < p.depth / 2)
  || round.some(p => (x - p.x) ** 2 + (z - p.z) ** 2 < p.r ** 2)
  || (Math.abs(x - PARKED.x) < PARKED.wide / 2 && Math.abs(z - PARKED.z) < PARKED.long / 2)
  || (Math.abs(x - z) * Math.SQRT1_2 < STEPS.half && (x + z + CUT) * Math.SQRT1_2 < STEPS.out && x + z > -CUT - 0.2);

/** The bare ground: the walk, the kerb's drop, the road. */
export const groundAt = (x: number, z: number) => ROAD_Y * smooth(WALK + 0.1, WALK + 0.25, out(x, z));

/** The plough leaves a long apron inside and a steep roadside face. */
function windrow(x: number, z: number, d: number, seed: number) {
  if (d < 1.8 || d > 5.25) return 0;
  const along = x - z, roll = noise(along * .55, 3, seed + 9);
  const broken = noise(x * 2.4, z * 2.4, seed + 12) - .5;
  const grit = noise(x * 6, z * 6, seed + 13) - .5;
  const crest = WALK + .52 + .42 * (noise(along * .76, 1, seed + 8) - .5);
  const a = d - crest + .25 * broken + .08 * grit;
  const row = smooth(-1.24, .05, a) * (1 - smooth(.04, 1.03, a));
  let load = 0;
  for (const [cx, cz, rx, rz, h] of BANKS) {
    const u = (x - cx) / rx, v = (z - cz) / rz;
    load += h * Math.max(0, 1 - u * u - v * v) ** 2;
  }
  const chunks = .16 * broken + .086 * grit + .045 * (noise(x * 10, z * 10, seed + 17) - .5);
  const toe = smooth(.51, .91, a) * (1 - smooth(.91, 1.32, a));
  const rubble = toe * Math.max(0, broken + grit * .8) ** 2 * .32;
  const bank = row * (.21 + .23 * roll) + load + rubble;
  // Leave the hydrant outlets and the parked car's lights clear.
  const hydrant = smooth(.27, .96, Math.hypot(x - HYDRANT.x, z - HYDRANT.z));
  const car = smooth(0, .68, Math.max(Math.abs(x - PARKED.x) - PARKED.wide / 2, Math.abs(z - PARKED.z) - PARKED.long / 2));
  return (bank + chunks * smooth(0, .21, bank)) * (.18 + .82 * hydrant) * (.46 + .54 * car);
}

/** Metres between the middles of the two lanes. */
const LANE = 3.15;
/** The share of the snow's depth that the wheels press down. */
const PRESS = .72;
/** Metres from the nearest wheel path of either lane. half: half the axle. */
const wheels = (v: number, half: number) => Math.min(Math.abs(Math.abs(v) - half), Math.abs(Math.abs(v - LANE) - half));

/** Front wheels swing wide. The rear pair cut inside the bend. */
function tracks(x: number, z: number, seed: number, h: number) {
  const d = out(x, z);
  if (d < 4.8) return h;
  const along = x - z, churn = noise(x * 5, z * 5, seed + 29);
  const fleck = noise(x * 13, z * 13, seed + 31);
  const turn = d - .26 * (noise(along * .16, 1, seed + 23) - .5) - .064 * (churn - .5);
  const bend = smooth(-1.8, 3.3, Math.min(x, z));
  const front = wheels(turn - 6.37 - .14 * bend, .81);
  const rear = wheels(turn - 6.33 + .31 * bend, .78);
  // Older pairs continue along each street, across the fresh turn.
  const east = wheels(z - 6.32 + .115 * Math.sin(x * .7), .79);
  const north = wheels(x - 6.53 - .14 * Math.sin(z * .57 + .9), .83);
  const worn = Math.min(east, north) + .065 * (fleck - .5);
  const tyre = Math.min(front, rear);
  const cut = 1 - smooth(.075, .29 + .19 * churn, tyre);
  const old = 1 - smooth(.07, .32 + .17 * fleck, worn);
  const wash = noise(along * .86, d, seed + 30);
  const slush = .005 + .019 * churn + .022 * wash + .013 * fleck;
  // Broken ridges of slush squeeze out between overlapping wheel paths.
  const ridge = smooth(.12, .28, tyre) * (1 - smooth(.28, .47, tyre));
  const tread = Math.max(0, Math.sin(37 * along + 23 * front + 2 * wash)) ** 2;
  const pressed = Math.min(h, slush + .011 * tread + .046 * ridge * fleck);
  const older = Math.min(h, slush + .008 + .018 * fleck);
  // Several passes knead a wider, ragged apron around the tyre.
  const apron = 1 - smooth(.16, .48 + .36 * wash, Math.min(tyre, worn));
  const broken = h * (1 - apron * (.14 + .24 * churn + .22 * fleck));
  const deep = Math.min(broken - (broken - pressed) * cut, broken - (broken - older) * old);
  return h - (h - deep) * PRESS;
}

/** Without traffic, the depth that the snowfall fills to. */
export function firstSnow(x: number, z: number, seed = 1, ruts = true): number {
  const d = Math.max(0, out(x, z));
  const walk = .143 + noise(x * .67, z * .8, seed) * .078 + noise(x * 3.1, z * 3.1, seed + 5) * .018;
  const drift = (.055 + .143 * noise((x - z) * 1.2, d, seed + 7)) * (1 - smooth(0, .78, d));
  const h = Math.min(.925, walk + drift + windrow(x, z, d, seed));
  return ruts ? tracks(x, z, seed, h) : h;
}

type Line = [number, number][];
/** The lanes already cleared at 21:00: the door to the road, the door to the stair. */
const CROSSING: Line = [[-.86, -.86], [.61, .63], [1.63, 1.44], [2.3, 2.2], [3.68, 3.45]];
const FRONT: Line = [[.83, .84], [-1.95, 1.43], [-4.85, 1.62], [FOOT.x, FOOT.z]];
/** Metres from a point to a line of points. */
function away(x: number, z: number, line: Line): number {
  let best = 1e9;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return best;
}
/** The blade cuts into the bank and spills on both sides. */
function dug(x: number, z: number, h: number, seed: number): number {
  const gap = Math.min(away(x, z, CROSSING) - .49, away(x, z, FRONT) - .4);
  if (gap > .85) return h;
  const grain = noise(x * 6, z * 6, seed + 24), scoop = noise(x * 1.7, z * 1.7, seed + 18);
  const edge = gap + .12 * (scoop - .5) + .068 * (grain - .5);
  const packed = .003 + .009 * grain + .012 * scoop ** 3;
  const wall = smooth(-.1, .16 + h * .55, edge);
  const loose = (.018 + .115 * scoop + .084 * grain ** 2) * (1 - smooth(.11, .53, edge));
  return packed + (Math.min(.925, h + loose) - packed) * wall;
}

export function createSnow(seed = 1): Snow {
  const { nx, nz, x0, z0, cell } = SNOW, n = nx * nz;
  const s: Snow = { h: new Float32Array(n), ground: new Float32Array(n), solid: new Uint8Array(n), loose: new Uint8Array(n), rough: new Float32Array(n), dumped: new Float32Array(n), full: new Float32Array(n), box: null, nx, nz };
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
    const x = x0 + (i + 0.5) * cell, z = z0 + (j + 0.5) * cell;
    s.ground[k] = groundAt(x, z);
    s.solid[k] = isSolid(x, z) ? 1 : 0;
    if (inside(x, z)) continue;
    s.full[k] = firstSnow(x, z, seed, false);
    s.h[k] = dug(x, z, tracks(x, z, seed, s.full[k]), seed);
  }
  // A customer has come up the unshovelled side of the shop.
  for (let i = 0; i < 18; i++) {
    const foot = i % 2 ? 1 : -1, z = -9.24 + i * .55 + .13 * (hash(i, 1, seed) - .5);
    const x = 1.36 + .17 * Math.sin(z * .83) + foot * .12 - .46 * smooth(-1.6, 0, z);
    stamp(s, x, z, .14 * foot + .14 * Math.cos(z * .83) - .38 * smooth(-1.6, 0, z));
  }
  s.box = null;
  return s;
}

/* ---------- reading ---------- */
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const cellAt = (s: Snow, x: number, z: number) =>
  clamp(Math.floor((z - SNOW.z0) / SNOW.cell), 0, s.nz - 1) * s.nx + clamp(Math.floor((x - SNOW.x0) / SNOW.cell), 0, s.nx - 1);
/** Metres of snow at a place. */
export const heightAt = (s: Snow, x: number, z: number) => s.h[cellAt(s, x, z)];
/** The snow's top at a place. */
export const topAt = (s: Snow, x: number, z: number) => { const k = cellAt(s, x, z); return s.ground[k] + s.h[k]; };
export const solidAt = (s: Snow, x: number, z: number) => s.solid[cellAt(s, x, z)] === 1;

/** Stop a fast stroke before it crosses a solid cell. */
export function clearRun(s: Snow, x: number, z: number, dx: number, dz: number): number {
  const steps = Math.ceil(Math.hypot(dx, dz) / (SNOW.cell * .5));
  for (let i = 1; i <= steps; i++) {
    if (solidAt(s, x + dx * i / steps, z + dz * i / steps)) return (i - 1) / steps;
  }
  return 1;
}
/** Cubic metres of snow on the grid. */
export function volume(s: Snow): number {
  let sum = 0;
  for (const h of s.h) sum += h;
  return sum * SNOW.cell ** 2;
}

/* ---------- the changed cells ---------- */
export const joinBox = (a: Box | null, b: Box | null): Box | null => !a || !b ? a ?? b
  : { i0: Math.min(a.i0, b.i0), j0: Math.min(a.j0, b.j0), i1: Math.max(a.i1, b.i1), j1: Math.max(a.j1, b.j1) };
/** A box with a margin of m cells, kept on the grid. */
export const growBox = (b: Box, m: number): Box =>
  ({ i0: Math.max(0, b.i0 - m), j0: Math.max(0, b.j0 - m), i1: Math.min(SNOW.nx, b.i1 + m), j1: Math.min(SNOW.nz, b.j1 + m) });
/** The cells within r metres of a place. */
export function boxAt(x: number, z: number, r: number): Box {
  const i = (x - SNOW.x0) / SNOW.cell, j = (z - SNOW.z0) / SNOW.cell, n = r / SNOW.cell;
  return growBox({ i0: Math.floor(i - n), j0: Math.floor(j - n), i1: Math.ceil(i + n), j1: Math.ceil(j + n) }, 0);
}
/** Gives the cells changed since the last call, and forgets them. */
export function takeBox(s: Snow): Box | null {
  const b = s.box;
  s.box = null;
  return b;
}

/* ---------- moving ---------- */
/** Churned snow settles into the layer over about this many seconds. */
export const AGE = { smooths: 40 };
/** New snow on the open ground of rows j0 to j1, and the time since the last one, in seconds. Cleared ground fills back up; a heap sinks back down. */
export function fall(s: Snow, metres: number, j0 = 0, j1 = s.nz, secs = 0): void {
  const { h, ground, full, solid, loose, rough, dumped, nx } = s, fade = secs / AGE.smooths, sink = Math.min(1, fade * 0.7), blend = Math.min(0.2, secs * 0.12);
  for (let k = j0 * nx; k < j1 * nx; k++) {
    if (solid[k]) continue;
    const room = full[k] - h[k];
    // The last centimetre comes slowly, so a filled lane leaves no edge.
    if (room > 0) h[k] += Math.min(room, metres * Math.min(1, 0.1 + room / 0.01));
    else h[k] += room * sink;
    if (!rough[k]) continue;
    // Churned snow evens out with the snow beside it.
    for (const n of [k + 1, k + nx]) {
      if (n >= h.length || solid[n] || (n === k + 1 && n % nx === 0)) continue;
      const d = (ground[k] + h[k] - ground[n] - h[n]) * blend * Math.max(rough[k], rough[n]), move = d > 0 ? Math.min(d, h[k] - PACKED) : Math.max(d, PACKED - h[n]);
      if (d > 0 === move > 0) { h[k] -= move; h[n] += move; }
    }
    rough[k] = Math.max(0, rough[k] - fade);
    if (!rough[k]) { loose[k] = 0; dumped[k] = 0; }
  }
}
/** How lumpy a cell looks: 1 for deep snow just dumped, 0 for snow as it fell. */
export const lumpy = (s: Snow, k: number) => smooth(0, 1, s.rough[k]);

/** Snow off the grid, in cubic metres: on the blade, and knocked off its ends as lumps. */
export interface Load { held: number; off: number; /** Metres of snow under the blade; under 0 the blade is not down yet. */ level?: number }
/**
 * holds: the most snow that the blade holds, in cubic metres.
 * bite: metres of snow that one scoop takes off.
 * keep: the part of thin snow that one scoop leaves.
 * dig: metres that the blade goes down in one metre of way.
 */
export const BLADE = { holds: 0.045, bite: 0.1, keep: 0.4, dig: 0.6 };
/** A scoop takes snow thinner than this down to the ground. */
const THIN = 0.025;
/** The share of a spill that comes off as lumps, and the most of it per cell of way. */
const LUMPS = 0.75, MANY = 0.0025;
// A full blade spills into a strip on each side. The strip widens when it is full.
const ASIDE = [0.6, 1, 1.6, 2.4, 3.2], CLEAR = 0.2;
/** Metres that spilled snow, and thrown snow, stand over the snow that fell there. */
export const MOUND = { spilled: 0.16, thrown: 0.26 };
/** The cut's walls lean out at this slope, as far as LEAN. Over SLUMP they slide into steps. */
const CUTS = 0.9, LEAN = 0.55;
/** How churned a cut leaves the snow, and the depth of dumped snow that counts as fully churned. */
const SCRAPED = 0.35, CHURN = 0.07;
/** The wall's foot is round over this many metres. */
const TOE = 0.09;
/** A pile takes no more snow from here on up. */
const FULL = 0.95;
/** Fresh snow rounds off over this many passes; a fallen lump keeps more of its shape. */
const SOFT = 60, FIRM = 14;
// Cells that take snow: their index, their weight, and the height that they fill to.
const near = { k: new Int32Array(8192), w: new Float32Array(8192), top: new Float32Array(8192) };
/** Snow takes no more as it nears its top: this many metres below, it slows. */
const EASE = 0.1;
const clampBox = (x: number, z: number, r: number): Box => {
  const { x0, z0, nx, nz, cell } = SNOW;
  return { i0: Math.max(0, Math.floor((x - r - x0) / cell)), j0: Math.max(0, Math.floor((z - r - z0) / cell)), i1: Math.min(nx, Math.ceil((x + r - x0) / cell)), j1: Math.min(nz, Math.ceil((z + r - z0) / cell)) };
};

/** The mean depth just ahead of the blade, where it has not cut yet; -1 with no snow there. */
function before(s: Snow, x: number, z: number, ux: number, uz: number, half: number): number {
  const { x0, z0, cell } = SNOW, b = clampBox(x, z, half + cell * 5);
  let sum = 0, n = 0;
  for (let j = b.j0; j < b.j1; j++) for (let i = b.i0; i < b.i1; i++) {
    const k = j * s.nx + i, dx = x0 + (i + 0.5) * cell - x, dz = z0 + (j + 0.5) * cell - z, f = dx * ux + dz * uz;
    if (s.solid[k] || f < cell || f > cell * 4 || Math.abs(dz * ux - dx * uz) > half * 0.85) continue;
    sum += s.h[k]; n++;
  }
  return n ? sum / n : -1;
}
/** Moves the blade's edge down into the snow, one bite under its top. */
function dig(s: Snow, load: Load, x: number, z: number, ux: number, uz: number, half: number, way: number): number {
  const deep = before(s, x, z, ux, uz, half), was = load.level ?? -1, from = was < 0 ? Math.max(PACKED, deep) : was;
  const to = deep < 0 ? from : deep < THIN ? PACKED : Math.max(PACKED, deep - BLADE.bite, deep * BLADE.keep);
  // Up is easier than down: the blade rides over a heap.
  return load.level = Math.min(from + way * BLADE.dig * 2, Math.max(from - way * BLADE.dig, to));
}

/** Scrapes what is under the blade at one place, down to a level. Gives the cubic metres. */
function cut(s: Snow, x: number, z: number, ux: number, uz: number, half: number, level: number): number {
  const { x0, z0, cell } = SNOW, b = clampBox(x, z, half + LEAN + cell), edge = cell * 0.9;
  if (b.i0 >= b.i1 || b.j0 >= b.j1) return 0;
  let sum = 0;
  for (let j = b.j0; j < b.j1; j++) for (let i = b.i0; i < b.i1; i++) {
    const k = j * s.nx + i, dx = x0 + (i + 0.5) * cell - x, dz = z0 + (j + 0.5) * cell - z, a = Math.abs(dz * ux - dx * uz);
    if (s.solid[k] || a > half + LEAN || Math.abs(dx * ux + dz * uz) > edge) continue;
    const take = s.h[k] - level - CUTS * (Math.hypot(Math.max(0, a - half), TOE) - TOE);
    if (take <= 0) continue;
    s.h[k] -= take; s.loose[k] = 0; s.dumped[k] = Math.max(0, s.dumped[k] - take); sum += take;
    // A scraped face is a little rough.
    s.rough[k] = Math.max(s.rough[k] * 0.7, SCRAPED);
  }
  if (sum > 0) s.box = joinBox(s.box, b);
  return sum * cell ** 2;
}

/** Lays cubic metres on the first n cells of near, by weight. soft is the passes that round it off. Gives what finds no room. */
function lay(s: Snow, n: number, cubic: number, soft: number): number {
  let left = cubic / SNOW.cell ** 2, i0 = s.nx, j0 = s.nz, i1 = -1, j1 = -1;
  // A full cell passes its share on to the cells with room.
  for (let turn = 0; turn < 6 && left > 1e-7; turn++) {
    let room = 0;
    for (let q = 0; q < n; q++) room += near.w[q] * Math.min(1, Math.max(0, near.top[q] - s.h[near.k[q]]) / EASE);
    // A weight near 0 divides into a bad number.
    if (room < 1e-9) break;
    const load = left / room;
    for (let q = 0; q < n; q++) {
      const k = near.k[q], free = near.top[q] - s.h[k];
      if (free <= 0) continue;
      const add = Math.min(free, load * near.w[q] * Math.min(1, free / EASE));
      s.h[k] += add; s.dumped[k] += add; left -= add;
      if (add > 1e-4) s.loose[k] = Math.max(s.loose[k], soft);
      s.rough[k] = Math.min(1, s.rough[k] + add / CHURN);
      const i = k % s.nx, j = (k - i) / s.nx;
      if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j;
    }
  }
  // Only the cells that took snow: a wide box is slow to settle.
  if (i1 >= 0) s.box = joinBox(s.box, { i0, j0, i1: i1 + 1, j1: j1 + 1 });
  return Math.max(0, left) * SNOW.cell ** 2;
}

/** Lays cubic metres beside each end of the blade: near it first, farther out when that is full. Gives what finds no room. */
function spill(s: Snow, x: number, z: number, ux: number, uz: number, half: number, cubic: number): number {
  const { x0, z0, cell } = SNOW;
  let left = cubic;
  // The last turn lets the mounds grow: snow with no place left to go.
  for (let turn = 0; turn <= ASIDE.length && left > 1e-9; turn++) {
    const wide = ASIDE[Math.min(turn, ASIDE.length - 1)], b = clampBox(x, z, half + CLEAR + wide + cell);
    let n = 0;
    for (let j = b.j0; j < b.j1; j++) for (let i = b.i0; i < b.i1; i++) {
      const k = j * s.nx + i, dx = x0 + (i + 0.5) * cell - x, dz = z0 + (j + 0.5) * cell - z, f = Math.abs(dx * ux + dz * uz), a = (Math.abs(dz * ux - dx * uz) - half - CLEAR) / wide;
      if (s.solid[k] || a <= 0 || a >= 1 || f >= 0.2 || n >= near.k.length) continue;
      // Ground that is clear farther out stays clear.
      if (turn && s.h[k] < s.full[k] * 0.5) continue;
      near.k[n] = k;
      near.top[n] = turn === ASIDE.length ? FULL : Math.min(FULL, s.full[k] + MOUND.spilled * (1 - a * a));
      // The weight fades at every side of the strip: a hard end leaves notches.
      near.w[n++] = Math.sin(Math.PI * a) ** 2 * Math.cos(Math.PI / 2 * f / 0.2) ** 2;
    }
    if (n) left = lay(s, n, left, SOFT);
  }
  return left;
}

/** Drops cubic metres as a small heap, at most high metres over the snow that fell there. It spreads until all of it finds room. */
export function drop(s: Snow, x: number, z: number, r: number, cubic: number, high = MOUND.thrown): void {
  const { x0, z0, cell, nx, nz } = SNOW;
  const px = clamp(x, x0 + cell, x0 + (nx - 1) * cell), pz = clamp(z, z0 + cell, z0 + (nz - 1) * cell);
  for (let wide = Math.max(r, cell * 2.2); cubic > 1e-9 && wide < 4; wide *= 1.5) {
    const b = clampBox(px, pz, wide);
    let n = 0;
    for (let j = b.j0; j < b.j1; j++) for (let i = b.i0; i < b.i1; i++) {
      const k = j * s.nx + i, d = Math.hypot(x0 + (i + 0.5) * cell - px, z0 + (j + 0.5) * cell - pz) / wide;
      if (s.solid[k] || d >= 1 || n >= near.k.length) continue;
      near.k[n] = k; near.top[n] = wide > 2 ? FULL : Math.min(FULL, s.full[k] + high); near.w[n++] = (1 - d * d) ** 2;
    }
    if (n) cubic = lay(s, n, cubic, FIRM);
  }
}

/** Pushes the blade from one place to another: the snow goes on the blade, and over its ends when it is full. Gives the cubic metres scraped. */
export function push(s: Snow, x0: number, z0: number, x1: number, z1: number, width: number, load: Load): number {
  const len = Math.hypot(x1 - x0, z1 - z0);
  if (len < 1e-6) return 0;
  const n = Math.ceil(len / SNOW.cell), ux = (x1 - x0) / len, uz = (z1 - z0) / len, most = BLADE.holds, half = width / 2;
  let sum = 0;
  for (let k = 0; k <= n; k++) {
    const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n, got = cut(s, x, z, ux, uz, half, dig(s, load, x, z, ux, uz, half, len / n));
    if (!got) continue;
    const share = smooth(0.45, 1, load.held / most);
    sum += got; load.held += got;
    const over = Math.max(load.held - most, got * share), lumps = Math.min(MANY, over * LUMPS);
    load.off += lumps;
    load.held += spill(s, x, z, ux, uz, half, over - lumps) - over;
  }
  return sum;
}

/** The blade while it pushes: snow does not slide through it. */
export interface Wall { x: number; z: number; ux: number; uz: number; half: number }
/** Marks the cells under the blade as solid. Gives their indexes. */
function block(s: Snow, w: Wall): number[] {
  const { x0, z0, cell } = SNOW, r = w.half + cell * 2, held: number[] = [];
  const i0 = Math.max(0, Math.floor((w.x - r - x0) / cell)), i1 = Math.min(s.nx, Math.ceil((w.x + r - x0) / cell));
  const j0 = Math.max(0, Math.floor((w.z - r - z0) / cell)), j1 = Math.min(s.nz, Math.ceil((w.z + r - z0) / cell));
  for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
    const k = j * s.nx + i, dx = x0 + (i + 0.5) * cell - w.x, dz = z0 + (j + 0.5) * cell - w.z;
    if (!s.solid[k] && Math.abs(dx * w.ux + dz * w.uz) <= cell * 1.1 && Math.abs(dz * w.ux - dx * w.uz) <= w.half + cell) { s.solid[k] = 1; held.push(k); }
  }
  return held;
}

/** Lets steep snow slide and fresh snow round off. Gives the cubic metres that moved; 0 is rest. */
export function settle(s: Snow, passes: number, box: Box = { i0: 0, j0: 0, i1: s.nx, j1: s.nz }, wall: Wall | null = null): number {
  const { h, ground, solid, loose, dumped, rough, nx } = s, b = growBox(box, 0), held = wall ? block(s, wall) : [];
  let moved = 0, ci0 = nx, cj0 = s.nz, ci1 = -1, cj1 = -1;
  const pair = (k: number, n: number, i: number, j: number, run: number) => {
    if (solid[k] || solid[n]) return;
    const d = ground[k] + h[k] - ground[n] - h[n], steep = Math.abs(d);
    const from = d > 0 ? k : n, to = d > 0 ? n : k, gentle = steep - run * SLUMP, hard = steep - run * REPOSE;
    let take = 0;
    if (hard > run * REPOSE * 0.02) take = hard * 0.3;
    // Over a gentle slope only the dumped snow slides: the old snow under it stands.
    if (loose[from] && gentle > run * SLUMP * 0.02) take = Math.max(take, Math.min(gentle * 0.3, dumped[from]));
    if (take > 0) { if (loose[to] < 20) loose[to] = 20; }
    // Only dumped snow rounds off: in a fresh cut this leaves steps.
    else if (loose[k] > 1 && loose[n] > 1) take = Math.min(steep * 0.1, dumped[from]);
    take = Math.min(take, h[from] - PACKED);
    if (take <= 1e-5) return;
    h[from] -= take; h[to] += take;
    dumped[to] += take;
    rough[to] = Math.min(1, rough[to] + take / CHURN * 0.5);
    if ((dumped[from] = Math.max(0, dumped[from] - take)) < 1e-4) loose[from] = 0;
    moved += take;
    if (i < ci0) ci0 = i; if (i > ci1) ci1 = i; if (j < cj0) cj0 = j; if (j > cj1) cj1 = j;
  };
  const near = SNOW.cell, across = near * Math.SQRT2;
  for (let p = 0; p < passes; p++) {
    // Each pass runs the other way, so a pile slides evenly.
    const back = p & 1;
    for (let q = b.j0; q < b.j1; q++) {
      const j = back ? b.j1 - 1 - (q - b.j0) : q, down = j + 1 < b.j1;
      for (let r = b.i0; r < b.i1; r++) {
        const i = back ? b.i1 - 1 - (r - b.i0) : r, k = j * nx + i, right = i + 1 < b.i1;
        if (right) pair(k, k + 1, i, j, near);
        if (down) pair(k, k + nx, i, j, near);
        if (right && down) { pair(k, k + nx + 1, i, j, across); pair(k + 1, k + nx, i, j, across); }
        if (loose[k] > 1) loose[k]--;
      }
    }
  }
  for (const k of held) solid[k] = 0;
  if (ci1 >= 0) s.box = joinBox(s.box, { i0: ci0, j0: cj0, i1: Math.min(nx, ci1 + 2), j1: Math.min(s.nz, cj1 + 2) });
  return moved * SNOW.cell ** 2;
}

/** Presses one footprint. yaw 0 points to +z. */
export function stamp(s: Snow, x: number, z: number, yaw: number): void {
  const { x0, z0, cell } = SNOW, sin = Math.sin(yaw), cos = Math.cos(yaw), r = 0.2;
  const i0 = Math.max(0, Math.floor((x - r - x0) / cell)), i1 = Math.min(s.nx, Math.ceil((x + r - x0) / cell));
  const j0 = Math.max(0, Math.floor((z - r - z0) / cell)), j1 = Math.min(s.nz, Math.ceil((z + r - z0) / cell));
  for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
    const k = j * s.nx + i, dx = x0 + (i + 0.5) * cell - x, dz = z0 + (j + 0.5) * cell - z;
    if (!s.solid[k] && Math.abs(dx * sin + dz * cos) < 0.15 && Math.abs(dx * cos - dz * sin) < 0.06 && s.h[k] > TRODDEN) s.h[k] = Math.max(TRODDEN, s.h[k] * 0.35);
  }
  if (i0 < i1 && j0 < j1) s.box = joinBox(s.box, { i0, j0, i1, j1 });
}
