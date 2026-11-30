// Tarp wrap: the city's street grid.
// The grid comes first: it gives the lots and the roads between them.
// A building takes a lot; a road never crosses one. Units are metres.
import { Matrix4 } from 'three';
import { LAMP, ROAD } from './protos.js';

/** The city's axes on the ground: u runs ahead of the block, v to its right. */
export const AHEAD = [0.6, -0.8], RIGHT = [0.8, 0.6];
/** The turn that lines a model's x axis up with v. */
export const GRID_YAW = -Math.atan2(RIGHT[1], RIGHT[0]);

/**
 * Districts, near to far. Each has its own block size and road width.
 * Every block size is a multiple of 55 m, so the streets of one district
 * run on into the next.
 */
export const DISTRICTS = [
  { id: 'near', u0: 110, u1: 330, cell: 55, road: 9, lamp: 27.5 },
  { id: 'mid', u0: 330, u1: 1980, cell: 110, road: 14, lamp: 55 },
  { id: 'tower', u0: 1980, u1: 3960, cell: 330, road: 26, lamp: 110 },
  { id: 'down', u0: 3960, u1: 7260, cell: 660, road: 40, lamp: 220 },
  { id: 'giant', u0: 7260, u1: 13200, cell: 2970, road: 70, lamp: 495 },
];

/**
 * Lays the grid out as a fan in front of the block.
 * @param {{ districts?: typeof DISTRICTS, fan?: number, pad?: number }} [o] `fan` is the fan's half-width per metre ahead; `pad` widens it at the block.
 * @returns {{ lots: { d: string, u: number, v: number, size: number, bearing: number }[], roads: { d: typeof DISTRICTS[0], along: string, u0: number, u1: number, v0: number, v1: number, width: number }[], xz: (u: number, v: number) => number[] }}
 */
export function makeGrid({ districts = DISTRICTS, fan = 1.3, pad = 150 } = {}) {
  const half = u => fan * u + pad, lots = [], roads = [];
  for (const d of districts) {
    const rows = Math.round((d.u1 - d.u0) / d.cell), cols = Math.ceil(half(d.u1) / d.cell);
    // Cross streets: one at each row line, as wide as the fan there.
    for (let j = 0; j <= rows; j++) { const u = d.u0 + j * d.cell; roads.push({ d, along: 'v', u0: u, u1: u, v0: -half(u), v1: half(u), width: d.road * (j ? 1 : 1.5) }); }
    // Streets that run ahead: each starts where the fan reaches it.
    for (let k = -cols; k <= cols; k++) {
      const v = k * d.cell, from = Math.max(d.u0, (Math.abs(v) - pad) / fan);
      if (from < d.u1) roads.push({ d, along: 'u', u0: from, u1: d.u1, v0: v, v1: v, width: d.road * (k ? 1 : 1.5) });
    }
    // Lots: the cells between the lines that lie whole inside the fan.
    for (let j = 0; j < rows; j++) for (let k = -cols; k < cols; k++) {
      const u = d.u0 + (j + 0.5) * d.cell, v = (k + 0.5) * d.cell;
      if (Math.abs(v) + d.cell / 2 <= half(u - d.cell / 2)) lots.push({ d: d.id, u, v, size: d.cell - d.road, bearing: Math.atan2(v, u) });
    }
  }
  return { lots, roads, xz: (u, v) => [u * AHEAD[0] + v * RIGHT[0], u * AHEAD[1] + v * RIGHT[1]] };
}

const SODIUM = [159, 80, 22];

/**
 * Draws a grid's roads and street lamps into a builder.
 * @param {ReturnType<typeof makeGrid>} grid
 * @param {ReturnType<import('./protos.js').builder>} into
 */
export function drawRoads(grid, into) {
  const M = new Matrix4();
  // A flat box on the ground: w across, len along a unit direction.
  const flat = (cx, cz, dx, dz, len, w, y, h, c, kind, opt) => {
    M.set(-dz * w, 0, dx * len, cx, 0, h, 0, y, dx * w, 0, dz * len, cz, 0, 0, 0, 1);
    into.box(M, c, kind, opt);
  };
  for (const r of grid.roads) {
    const onU = r.along === 'u', [ax, az] = grid.xz(r.u0, r.v0), [bx, bz] = grid.xz(r.u1, r.v1), len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, k = r.d.road / 14;
    flat((ax + bx) / 2, (az + bz) / 2, dx, dz, len, r.width, 0.14, 0.2, [18, 18, 18], ROAD, { road: true });
    // Lamps stand on both kerbs by turns; a wider road has bigger, higher lamps.
    for (let t = r.d.lamp / 2, i = 0; t < len; t += r.d.lamp, i++) {
      const s = i % 2 ? 1 : -1, x = ax + dx * t - dz * s * r.width * 0.5, z = az + dz * t + dx * s * r.width * 0.5;
      flat(x, z, onU ? dx : dz, onU ? dz : -dx, 1.3 * k, 0.7 * k, 9 * k, 0.3 * k, SODIUM, LAMP, { lamp: true });
    }
  }
}
