import { createNoise2D } from 'simplex-noise';

// The grid: NX cells across the creek, NY cells along it.
export const NX = 192;
export const NY = 384;
// One cell is DX metres wide.
export const DX = 0.125;
// The reach in metres: across and along.
export const WIDTH = NX * DX;
export const LENGTH = NY * DX;

// The water flows toward +y; the bed falls that way.
export interface Bed {
  // Bed height in metres, one value per cell, row by row.
  z: Float32Array;
  // The first water depth per cell.
  h0: Float32Array;
  // The inflow weight per cell; its sum times DX squared is 1.
  src: Float32Array;
  // How much of each cell is boulder, 0 to 1.
  rock: Float32Array;
  // Spawning gravel: 1 where the keeper painted it.
  gravel: Float32Array;
  // The height a step log adds to z; the ground mesh leaves it out, the log mesh shows it.
  ridge: Float32Array;
}

// A small seeded generator, so each load builds the same creek.
export function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// The two log steps, in metres along the reach.
export const STEPS = [18, 34];
const TAU = Math.PI * 2;

// The channel's centre line and half width at y.
export const centre = (y: number): number => WIDTH / 2 + 3.2 * Math.sin(y * TAU / 34 + 0.6) + 0.8 * Math.sin(y * TAU / 13);
export const halfWidth = (y: number): number => 4.2 + 0.8 * Math.sin(y * TAU / 21 + 2);

// The valley line: the bank-foot height at y, without the channel.
export function valley(y: number): number {
  let z = 1 - 0.012 * y;
  for (const s of STEPS) z -= 0.22 * smooth(s - 0.4, s + 0.4, y);
  return z;
}

// The bank and valley side at a point in grid metres, without the channel.
// Past the grid's side edges the valley wall climbs steeply.
export function outerHeight(xs: number, ys: number): number {
  const a = Math.abs(xs - centre(ys)) / halfWidth(ys);
  const out = Math.max(0, Math.abs(xs - WIDTH / 2) - WIDTH / 2);
  return valley(ys) + 0.9 * smooth(1, 1.6, a) + 0.25 * Math.max(0, a - 1) + 0.45 * Math.pow(out, 1.25);
}

// The log across step n: its line, size and the still pool level above it.
// theta: its skew from straight across, in radians.
export function stepLog(n: number): { ys0: number; xc: number; r: number; len: number; theta: number; pool: number } {
  const ys0 = STEPS[n] - 0.45;
  return { ys0, xc: centre(ys0), r: 0.34 + 0.06 * n, len: 2 * halfWidth(ys0) + 4, theta: n ? -0.12 : 0.09, pool: valley(ys0) - 0.14 };
}
// A log sags in its middle; t runs along it from its centre.
export const logSag = (t: number, len: number): number => 0.04 * len * (1 - (2 * t / len) ** 2) * 0.6;
// The log's top at an across-position xs: where it lies along the creek, and how high.
// Its ends stand 30 cm above the still pool; its sagging middle about level with it.
// So low water pours over the middle only, and a flood covers the whole log.
export function logTop(n: number, xs: number): { ys: number; top: number } | null {
  const L = stepLog(n);
  const dz = xs - L.xc, t = -dz / Math.cos(L.theta);
  if (Math.abs(t) > L.len / 2) return null;
  return { ys: L.ys0 + Math.tan(L.theta) * dz, top: L.pool + 0.3 - logSag(t, L.len) };
}

export function buildBed(seed = 7): Bed {
  const rnd = mulberry(seed);
  const noise = createNoise2D(rnd);
  // Boulders stand in the channel, away from the two steps.
  const rocks: { x: number; y: number; r: number; h: number }[] = [];
  while (rocks.length < 16) {
    const y = 2 + rnd() * (LENGTH - 4);
    if (STEPS.some(s => Math.abs(y - s) < 1.5)) continue;
    const x = centre(y) + (rnd() * 2 - 1) * halfWidth(y) * 0.8;
    rocks.push({ x, y, r: 0.35 + rnd() * 0.55, h: 0.25 + rnd() * 0.4 });
  }
  const z = new Float32Array(NX * NY);
  const h0 = new Float32Array(NX * NY);
  const src = new Float32Array(NX * NY);
  const rock = new Float32Array(NX * NY);
  const ridge = new Float32Array(NX * NY);
  let srcCells = 0;
  for (let j = 0; j < NY; j++) {
    const y = (j + 0.5) * DX;
    const base = valley(y);
    const xc = centre(y), hw = halfWidth(y);
    // The bend's turn moves the deep line to the outer bank.
    const turn = Math.cos(y * TAU / 34 + 0.6);
    // Pools sit at the bends; riffles sit between them.
    const pool = 0.5 + 0.28 * Math.abs(turn);
    const riffle = 0.16 * Math.max(0, Math.sin(y * TAU / 17 + 1.1));
    for (let i = 0; i < NX; i++) {
      const x = (i + 0.5) * DX;
      const d = (x - xc) / hw;
      const a = Math.abs(d);
      let b = base;
      if (a < 1) {
        // The deep line shifts by a third of the half width.
        const dd = Math.min(1, Math.abs(d - 0.33 * turn * (1 - a)));
        b += (riffle - pool) * (1 - dd * dd) * (1 - a * a * a * a);
      } else {
        b += 0.9 * smooth(1, 1.6, a) + 0.25 * (a - 1);
      }
      for (const s of STEPS) {
        // A sill before each step holds the upper pool.
        b += 0.1 * Math.exp(-((y - s + 0.5) ** 2) / 0.12) * Math.max(0, 1 - a * a);
        // A plunge pool lies below each step.
        b -= 0.25 * Math.exp(-((y - s - 1.4) ** 2) / 1.2) * Math.max(0, 1 - a * a);
      }
      let stone = 0;
      for (const r of rocks) {
        const q = ((x - r.x) ** 2 + (y - r.y) ** 2) / (r.r * r.r);
        if (q < 6) { b += r.h * Math.exp(-q * 1.6); stone = Math.max(stone, Math.exp(-q * 0.9)); }
      }
      b += 0.05 * noise(x * 0.8, y * 0.8) + 0.018 * noise(x * 3.1, y * 3.1);
      // Each step log is a weir in the bed: the solve pours the creek over it.
      // The first water stands 9 cm over the old pool, as the weir backs it up.
      let level = base - 0.14;
      const ground = b;
      for (let n = 0; n < STEPS.length; n++) {
        const lt = logTop(n, x);
        if (!lt) continue;
        const L = stepLog(n), d = y - lt.ys;
        if (Math.abs(d) < L.r) b = Math.max(b, lt.top - 0.03 - (L.r - Math.sqrt(L.r * L.r - d * d)));
        if (y < lt.ys && (n === 0 || y > STEPS[n - 1] + 0.5)) level = Math.max(level, L.pool + 0.09);
      }
      const k = j * NX + i;
      z[k] = b;
      ridge[k] = b - ground;
      rock[k] = stone;
      // The first water surface lies below the bank foot.
      h0[k] = a < 1.25 ? Math.max(0, level - b) : 0;
      // The inflow enters the wet cells of the first rows.
      if (j < 6 && h0[k] > 0.05) { src[k] = 1; srcCells++; }
    }
  }
  const w = 1 / (srcCells * DX * DX);
  for (let k = 0; k < src.length; k++) src[k] *= w;
  return { z, h0, src, rock, gravel: new Float32Array(NX * NY), ridge };
}
