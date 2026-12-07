// @ts-check
// Megacity: the city's street grid.
// The grid comes first: it gives the blocks and the streets between them.
// A building claims one block or a square of blocks; a street runs on every
// block edge that no single building covers. Units are metres.
import { Matrix4 } from 'three';
import { LAMP, ROAD } from './protos.js';

/** The city's axes on the ground: u runs ahead of the block, v to its right. */
export const AHEAD = [0.6, -0.8], RIGHT = [0.8, 0.6];
/** The turn that lines a model's x axis up with v. */
export const GRID_YAW = -Math.atan2(RIGHT[1], RIGHT[0]);

/**
 * Districts, near to far. The blocks double from one to the next, so every
 * second street runs on; the street width grows only a little.
 */
export const DISTRICTS = [
  { id: 'near', u0: 110, u1: 330, cell: 55, road: 9, lamp: 27.5 },
  { id: 'mid', u0: 330, u1: 1980, cell: 110, road: 12, lamp: 55 },
  { id: 'tower', u0: 1980, u1: 3960, cell: 220, road: 16, lamp: 74.5 },
  { id: 'down', u0: 3960, u1: 7480, cell: 440, road: 22, lamp: 110 },
  { id: 'giant', u0: 7480, u1: 13640, cell: 880, road: 30, lamp: 220 },
];

/**
 * Lays the grid out as a fan in front of the block.
 * @param {{ districts?: typeof DISTRICTS, fan?: number, pad?: number, land?: (u: number, v: number) => boolean }} [o] `fan` is the fan's half-width per metre ahead; `pad` widens it at the block. `land` says if a point is on land; all of it is when left out.
 */
export function makeGrid({ districts = DISTRICTS, fan = 1.3, pad = 150, land = () => true } = {}) {
  const half = u => fan * u + pad, key = (j, k) => j * 4096 + k + 2048;
  const D = districts.map(d => ({ ...d, rows: Math.round((d.u1 - d.u0) / d.cell), cols: Math.ceil(half(d.u1) / d.cell), own: new Map() }));
  const by = id => D.find(d => d.id === id);
  // A block exists when it lies whole inside the fan and its centre is on land.
  const inside = (d, j, k) => j >= 0 && j < d.rows && k >= -d.cols && k < d.cols && Math.abs((k + 0.5) * d.cell) + d.cell / 2 <= half(d.u0 + j * d.cell) && land(d.u0 + (j + 0.5) * d.cell, (k + 0.5) * d.cell);
  let groups = 0;
  /**
   * Claims a square of n by n blocks from block (j, k) on.
   * @returns {{ d: string, u: number, v: number, size: number, bearing: number } | null} The lot, or null when a block is taken or outside.
   */
  function claim(id, j, k, n = 1) {
    const d = by(id);
    // A district that this grid leaves out has no blocks to claim.
    if (!d) return null;
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (!inside(d, j + a, k + b) || d.own.has(key(j + a, k + b))) return null;
    groups++;
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) d.own.set(key(j + a, k + b), groups);
    const u = d.u0 + (j + n / 2) * d.cell, v = (k + n / 2) * d.cell;
    return { d: id, u, v, size: n * d.cell - d.road, bearing: Math.atan2(v, u) };
  }
  /** Every block of a district; `free` tells if it is still unclaimed. */
  function blocks(id) {
    const d = by(id), out = [];
    if (!d) return out;
    for (let j = 0; j < d.rows; j++) for (let k = -d.cols; k < d.cols; k++) if (inside(d, j, k)) { const u = d.u0 + (j + 0.5) * d.cell, v = (k + 0.5) * d.cell; out.push({ j, k, u, v, cell: d.cell, road: d.road, bearing: Math.atan2(v, u), get free() { return !d.own.has(key(j, k)); } }); }
    return out;
  }
  /** The streets: runs of block edges, left out where one building spans both sides. */
  function roads() {
    const out = [];
    for (const d of D) {
      const open = (j0, k0, j1, k1) => (inside(d, j0, k0) || inside(d, j1, k1)) && !(d.own.has(key(j0, k0)) && d.own.get(key(j0, k0)) === d.own.get(key(j1, k1)));
      // Cross streets, one row line at a time; edges in a row join into runs.
      // A district's first line is the last line of the one before it.
      for (let j = d === D[0] ? 0 : 1; j <= d.rows; j++) for (let k = -d.cols, from = null; k <= d.cols; k++) {
        const on = k < d.cols && open(j - 1, k, j, k);
        if (on && from === null) from = k;
        if (!on && from !== null) { out.push({ d, along: 'v', u0: d.u0 + j * d.cell, u1: d.u0 + j * d.cell, v0: from * d.cell, v1: k * d.cell, width: d.road }); from = null; }
      }
      // Streets that run ahead.
      for (let k = -d.cols; k <= d.cols; k++) for (let j = 0, from = null; j <= d.rows; j++) {
        const on = j < d.rows && open(j, k - 1, j, k);
        if (on && from === null) from = j;
        if (!on && from !== null) { out.push({ d, along: 'u', u0: d.u0 + from * d.cell, u1: d.u0 + j * d.cell, v0: k * d.cell, v1: k * d.cell, width: d.road }); from = null; }
      }
    }
    return out;
  }
  return { claim, blocks, roads, xz: (u, v) => [u * AHEAD[0] + v * RIGHT[0], u * AHEAD[1] + v * RIGHT[1]] };
}

const SODIUM = [159, 80, 22];

/**
 * Draws a grid's streets and street lamps into a builder.
 * Call it after every building has claimed its blocks.
 * @param {ReturnType<typeof makeGrid>} grid
 * @param {ReturnType<import('./protos.js').builder>} into
 * @returns {number} The count of street runs.
 */
export function drawRoads(grid, into) {
  const M = new Matrix4(), list = grid.roads();
  // A flat box on the ground: w across, len along a unit direction.
  const flat = (cx, cz, dx, dz, len, w, y, h, c, kind, opt) => {
    M.set(-dz * w, 0, dx * len, cx, 0, h, 0, y, dx * w, 0, dz * len, cz, 0, 0, 0, 1);
    into.box(M, c, kind, opt);
  };
  for (const r of list) {
    const [ax, az] = grid.xz(r.u0, r.v0), [bx, bz] = grid.xz(r.u1, r.v1), len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, k = r.d.road / 12;
    // The street's colour holds its lamp spacing, for the light pools.
    const code = Math.round(r.d.lamp / 1000 * 255), gap = code / 255 * 1000;
    flat((ax + bx) / 2, (az + bz) / 2, dx, dz, len, r.width, 0.14, 0.2, [code, 0, 0], ROAD, { road: true });
    // Lamps stand on both kerbs by turns.
    for (let t = gap / 2, i = 0; t < len; t += gap, i++) {
      const s = i % 2 ? 1 : -1;
      flat(ax + dx * t - dz * s * r.width * 0.5, az + dz * t + dx * s * r.width * 0.5, dx, dz, 1.2 * k, 0.6 * k, 9 * k, 0.3 * k, SODIUM, LAMP, { lamp: true });
    }
  }
  return list.length;
}
