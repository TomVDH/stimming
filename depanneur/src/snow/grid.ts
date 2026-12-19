// The snow as a height grid: metres of snow over the bare ground.
// Pure: no three.js and no DOM.
import { CUT, PARKED, ROAD_Y, SNOW, STEPS, WALK } from '../measures.ts';

/** The blade leaves this much snow: the ground shows. */
export const PACKED = 0.002;
/** A boot leaves this much snow, pressed flat. */
const TRODDEN = 0.012;
/** The steepest slopes that hold, rise over run: snow as it fell, and dumped snow. */
export const REPOSE = 2.6;
export const SLUMP = 1.2;

/** A range of cells. The upper ends are not in it. */
export interface Box { i0: number; j0: number; i1: number; j1: number }
export interface Snow {
  /** Metres of snow per cell, row by row from the back. */
  readonly h: Float32Array;
  /** The bare ground's height per cell. */
  readonly ground: Float32Array;
  /** 1 where snow cannot move: buildings, the steps, the parked car. */
  readonly solid: Uint8Array;
  /** 0 for snow as it fell, 1 for dumped snow at rest; over 1 counts the passes it still rounds off. */
  readonly loose: Uint8Array;
  /** Metres of new snow on each dumped cell. */
  readonly fresh: Float32Array;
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
const noise = (x: number, z: number, seed: number) => {
  const i = Math.floor(x), j = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, z - j);
  const a = hash(i, j, seed), b = hash(i + 1, j, seed), c = hash(i, j + 1, seed), d = hash(i + 1, j + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};

/** Metres from the building line, round the corner. Under 0 is behind it. */
export const out = (x: number, z: number) => (x > 0 && z > 0 ? Math.hypot(x, z) : Math.max(x, z));
/** True where a building stands: no snow and no shovel. */
export const inside = (x: number, z: number) => x < -0.1 && z < -0.1 && x + z < -CUT;

const isSolid = (x: number, z: number) => inside(x, z)
  || (Math.abs(x - PARKED.x) < PARKED.wide / 2 && Math.abs(z - PARKED.z) < PARKED.long / 2)
  || (Math.abs(x - z) * Math.SQRT1_2 < STEPS.half && (x + z + CUT) * Math.SQRT1_2 < STEPS.out && x + z > -CUT - 0.2);

/** The bare ground: the walk, the kerb's drop, the road. */
export const groundAt = (x: number, z: number) => ROAD_Y * smooth(WALK + 0.1, WALK + 0.25, out(x, z));

/** The snow at 21:00: a soft walk, a bank at the kerb, ruts in the road. Without ruts, the depth that the snowfall fills to. */
export function firstSnow(x: number, z: number, seed = 1, ruts = true): number {
  const s = (x - z) * 0.7, d = Math.max(0, out(x, z));
  const broad = noise(s * 0.7, d * 0.9, seed), fine = noise(s * 3.1, d * 3.1, seed + 5);
  const walk = 0.065 + broad * 0.045 + fine * 0.012;
  const drift = 0.08 * (1 - smooth(0, 0.6, d));
  const top = 0.28 + 0.16 * noise(s * 0.9, 3, seed + 9) + 0.08 * noise(s * 2.7, d * 2.2, seed + 12);
  const bank = top * smooth(WALK - 0.25, WALK + 0.55, d) * (1 - smooth(WALK + 0.9, WALK + 1.7, d));
  const road = smooth(WALK + 1, WALK + 1.8, d);
  // Tyres press two pairs of ruts.
  let rut = 0;
  if (ruts) for (const c of [5.5, 7.1]) rut = Math.max(rut, 1 - smooth(0.1, 0.28, Math.abs(d - c - 0.12 * (noise(s * 0.25, c, seed) - 0.5))));
  return Math.max(PACKED, (walk + drift + bank) * (1 - rut * road * 0.88));
}

type Line = [number, number][];
/** The lanes already cleared at 21:00: the door to the road, the door to the stair. */
const LANES: Line[] = [[[0.1, 0.1], [2.1, 2], [3.5, 3.3]], [[0.9, 0.9], [-2.2, 1.5], [-5.9, 1.9]]];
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
/** A shovelled strip: thin snow inside, a ridge along each side. */
function dug(h: number, d: number, half = 0.42): number {
  const ridge = 0.16 * smooth(half - 0.02, half + 0.14, d) * (1 - smooth(half + 0.2, half + 0.6, d));
  return 0.005 + (h - 0.005) * smooth(half - 0.1, half + 0.08, d) + ridge;
}

export function createSnow(seed = 1): Snow {
  const { nx, nz, x0, z0, cell } = SNOW, n = nx * nz;
  const s: Snow = { h: new Float32Array(n), ground: new Float32Array(n), solid: new Uint8Array(n), loose: new Uint8Array(n), fresh: new Float32Array(n), full: new Float32Array(n), box: null, nx, nz };
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
    const x = x0 + (i + 0.5) * cell, z = z0 + (j + 0.5) * cell;
    s.ground[k] = groundAt(x, z);
    s.solid[k] = isSolid(x, z) ? 1 : 0;
    if (inside(x, z)) continue;
    s.full[k] = firstSnow(x, z, seed, false);
    s.h[k] = dug(firstSnow(x, z, seed), Math.min(...LANES.map(l => away(x, z, l))));
  }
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
/** New snow covers a pile's lumps at this depth, in metres. */
const HIDES = 0.025;
/** New snow on the open ground of rows j0 to j1. Cleared ground fills back up, and no higher. */
export function fall(s: Snow, metres: number, j0 = 0, j1 = s.nz): void {
  const { h, full, solid, loose, fresh } = s;
  for (let k = j0 * s.nx; k < j1 * s.nx; k++) {
    if (solid[k]) continue;
    const room = full[k] - h[k];
    // The last centimetre comes slowly, so a filled lane leaves no edge.
    if (room > 0) h[k] += Math.min(room, metres * Math.min(1, 0.1 + room / 0.01));
    if (loose[k] && (fresh[k] += metres) >= HIDES) { loose[k] = 0; fresh[k] = 0; }
  }
}
/** How lumpy a cell looks: 1 for snow just dumped, 0 for snow as it fell. */
export const lumpy = (s: Snow, k: number) => s.loose[k] ? 1 - s.fresh[k] / HIDES : 0;

// The blade drops its snow this far ahead, and in a strip on each side.
const AHEAD = 0.42, ASIDE = 0.75, CLEAR = 0.2;
/** The cut's walls lean out at this slope, as far as LEAN. Over SLUMP they slide into steps. */
const CUTS = 0.9, LEAN = 0.55;
/** The wall's foot is round over this many metres. */
const TOE = 0.09;
/** A pile takes no more snow from here on up. */
const FULL = 0.95;
/** Fresh snow rounds off over this many passes. */
const SOFT = 60;
// Cells near the blade: their index, their weight, and 0 for ahead or 1 and 2 for the sides.
const near = { k: new Int32Array(4096), w: new Float32Array(4096), to: new Uint8Array(4096) };
const under = { k: new Int32Array(2048), cut: new Float32Array(2048) };

/** One place of the blade: scrapes what is under it, lays it ahead and aside. Gives the cubic metres. */
function lift(s: Snow, x: number, z: number, ux: number, uz: number, half: number): number {
  const { x0, z0, cell } = SNOW, r = Math.hypot(half + CLEAR + ASIDE, AHEAD) + cell, edge = cell * 0.9;
  const i0 = Math.max(0, Math.floor((x - r - x0) / cell)), i1 = Math.min(s.nx, Math.ceil((x + r - x0) / cell));
  const j0 = Math.max(0, Math.floor((z - r - z0) / cell)), j1 = Math.min(s.nz, Math.ceil((z + r - z0) / cell));
  if (i0 >= i1 || j0 >= j1) return 0;
  let sum = 0, n = 0, m = 0;
  const all = [0, 0, 0];
  for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
    const k = j * s.nx + i, dx = x0 + (i + 0.5) * cell - x, dz = z0 + (j + 0.5) * cell - z, f = dx * ux + dz * uz, l = dz * ux - dx * uz, a = Math.abs(l);
    if (s.solid[k]) continue;
    if (a <= half + LEAN && Math.abs(f) <= edge) {
      const floor = PACKED + CUTS * (Math.hypot(Math.max(0, a - half), TOE) - TOE), cut = s.h[k] - floor;
      if (cut > 0) { under.k[m] = k; under.cut[m++] = cut; sum += cut; }
    }
    let to = -1, w = 0;
    if (a <= half && f > edge && f < AHEAD) { to = 0; w = Math.sin(Math.PI * Math.sqrt(f / AHEAD)) * (1 - 0.6 * (a / half) ** 2); }
    // The weight fades at every side of the patch: a hard end leaves notches.
    else if (a > half + CLEAR && a < half + CLEAR + ASIDE && Math.abs(f) < 0.2) { to = l > 0 ? 1 : 2; w = Math.sin(Math.PI * (a - half - CLEAR) / ASIDE) ** 2 * Math.cos(Math.PI / 2 * f / 0.2) ** 2; }
    if (w <= 0) continue;
    near.k[n] = k; near.w[n] = w; near.to[n++] = to;
    all[to] += w;
  }
  if (!m) return 0;
  for (let q = 0; q < m; q++) { s.h[under.k[q]] -= under.cut[q]; s.loose[under.k[q]] = 0; }
  // A full blade spills more to its sides.
  const share = 0.04 + 0.3 * smooth(0.03, 0.09, sum * cell ** 2), give = [1 - share, share / 2, share / 2];
  for (let q = 0; q < n; q++) near.w[q] *= give[near.to[q]] / all[near.to[q]];
  // A full cell passes its share on to the cells with room.
  let left = sum;
  for (let turn = 0; turn < 6 && left > 1e-6; turn++) {
    let room = 0;
    for (let q = 0; q < n; q++) if (s.h[near.k[q]] < FULL) room += near.w[q] * Math.min(1, (FULL - s.h[near.k[q]]) / 0.25);
    if (room <= 0) break;
    const load = left / room;
    for (let q = 0; q < n; q++) {
      const k = near.k[q], free = FULL - s.h[k];
      if (free <= 0) continue;
      const add = Math.min(free, load * near.w[q] * Math.min(1, free / 0.25));
      s.h[k] += add; left -= add;
      if (add > 1e-4) { s.loose[k] = SOFT; s.fresh[k] = 0; }
    }
  }
  // The snow that finds no room stays under the blade.
  if (left > 0) for (let q = 0; q < m; q++) s.h[under.k[q]] += under.cut[q] * left / sum;
  s.box = joinBox(s.box, { i0, j0, i1, j1 });
  return (sum - left) * cell ** 2;
}

/** Pushes the blade from one place to another. Gives the cubic metres on the blade at the end. */
export function push(s: Snow, x0: number, z0: number, x1: number, z1: number, width: number): number {
  const len = Math.hypot(x1 - x0, z1 - z0);
  if (len < 1e-6) return 0;
  const n = Math.ceil(len / SNOW.cell), ux = (x1 - x0) / len, uz = (z1 - z0) / len;
  let load = 0;
  for (let k = 0; k <= n; k++) load = lift(s, x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n, ux, uz, width / 2);
  return load;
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
  const { h, ground, solid, loose, nx } = s, b = growBox(box, 0), held = wall ? block(s, wall) : [];
  let moved = 0, ci0 = nx, cj0 = s.nz, ci1 = -1, cj1 = -1;
  const pair = (k: number, n: number, i: number, j: number, run: number) => {
    if (solid[k] || solid[n]) return;
    const d = ground[k] + h[k] - ground[n] - h[n], steep = Math.abs(d);
    const from = d > 0 ? k : n, to = d > 0 ? n : k, hold = run * (loose[from] ? SLUMP : REPOSE);
    let take = 0;
    if (steep > hold * 1.02) {
      take = (steep - hold) * 0.3;
      if (loose[to] < 20) loose[to] = 20;
    // Only dumped snow rounds off: in a fresh cut this leaves steps.
    } else if (loose[k] > 1 && loose[n] > 1) take = steep * 0.1;
    take = Math.min(take, h[from] - PACKED);
    if (take <= 1e-5) return;
    h[from] -= take; h[to] += take;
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
