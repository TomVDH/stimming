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
  // Spawning gravel: 1 where the keeper painted it, 0.75 where the creek has its own.
  gravel: Float32Array;
  // How far a step log lifts each cell over the ground, in metres.
  log: Float32Array;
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

// Patches of the creek's own spawning gravel.
const NATURAL = 14;

// The two log steps, in metres along the reach.
export const STEPS = [18, 34];
const TAU = Math.PI * 2;

// The channel's centre line and half width at y.
// The channel is 8 to 12 m wide; its bends swing 3 m, so the banks stay inside the grid.
export const centre = (y: number): number => WIDTH / 2 + 2.4 * Math.sin(y * TAU / 34 + 0.6) + 0.6 * Math.sin(y * TAU / 13);
export const halfWidth = (y: number): number => 5.0 + 0.9 * Math.sin(y * TAU / 21 + 2);

// The valley line: the bank-foot height at y, without the channel.
export function valley(y: number): number {
  // A 0.8 % fall, so pools hold slow water between the riffles.
  let z = 1 - 0.008 * y;
  for (const s of STEPS) z -= 0.22 * smooth(s - 0.4, s + 0.4, y);
  return z;
}

// One log across each step, on the sill, its ends buried in the banks.
// ys and xc: its centre in grid metres; yaw: its turn off square; y0: its axis height.
export interface StepLog { ys: number; xc: number; yaw: number; r: number; len: number; y0: number }
export const STEP_LOGS: StepLog[] = STEPS.map((s, n) => {
  const ys = s - 0.45;
  const r = 0.34 + 0.06 * n;
  // The still pool lies 14 cm under the bank foot; the log's top stands 22 cm over it.
  return { ys, xc: centre(ys), yaw: n ? -0.12 : 0.09, r, len: 2 * halfWidth(ys) + 4, y0: valley(ys) - 0.14 - r + 0.22 };
});
// The log's sag at x along it, from its centre.
export const logSag = (x: number, len: number): number => 0.04 * len * (1 - (2 * x / len) ** 2) * 0.3;
// The log's top at a point in grid metres, or -Infinity off the log.
// The creek pours over this crest: the solver sees each log as a weir.
function logTop(l: StepLog, x: number, y: number): number {
  const dy = y - l.ys, dx = x - l.xc;
  const c = Math.cos(l.yaw), s = Math.sin(l.yaw);
  // t runs along the log; d runs across it.
  const t = -dy * s - dx * c, d = dy * c - dx * s;
  if (Math.abs(t) > l.len / 2) return -Infinity;
  // The log tapers 8 % from end to end.
  const R = l.r * (0.96 - 0.08 * t / l.len);
  if (Math.abs(d) >= R) return -Infinity;
  return l.y0 - logSag(t, l.len) + Math.sqrt(R * R - d * d);
}

// The bank and valley side at a point in grid metres, without the channel.
// Past the grid's side edges the valley wall climbs steeply.
export function outerHeight(xs: number, ys: number): number {
  const a = Math.abs(xs - centre(ys)) / halfWidth(ys);
  const out = Math.max(0, Math.abs(xs - WIDTH / 2) - WIDTH / 2);
  return valley(ys) + 0.9 * smooth(1, 1.6, a) + 0.25 * Math.max(0, a - 1) + 0.45 * Math.pow(out, 1.25);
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
  const log = new Float32Array(NX * NY);
  let srcCells = 0;
  for (let j = 0; j < NY; j++) {
    const y = (j + 0.5) * DX;
    const base = valley(y);
    const xc = centre(y), hw = halfWidth(y);
    // The bend's turn moves the deep line to the outer bank.
    const turn = Math.cos(y * TAU / 34 + 0.6);
    // Pools sit at the bends; riffles sit between them.
    const pool = 0.75 + 0.35 * Math.abs(turn);
    // Riffle bars stand 30 cm and back a slow pool up behind each one.
    const riffle = 0.3 * Math.max(0, Math.sin(y * TAU / 17 + 1.1));
    for (let i = 0; i < NX; i++) {
      const x = (i + 0.5) * DX;
      const d = (x - xc) / hw;
      const a = Math.abs(d);
      let b = base;
      if (a < 1) {
        // The deep line shifts by a third of the half width.
        const dd = Math.min(1, Math.abs(d - 0.33 * turn * (1 - a)));
        // A broad U: a flat bed and steep sides, so low water still spans the channel.
        b += (riffle - pool) * (1 - dd * dd * dd * dd) * (1 - a ** 8);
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
      // No water runs under or through a step log.
      const ground = b;
      for (const l of STEP_LOGS) b = Math.max(b, logTop(l, x, y));
      const k = j * NX + i;
      log[k] = b - ground;
      z[k] = b;
      rock[k] = stone;
      // The first water surface lies below the bank foot.
      h0[k] = a < 1.25 ? Math.max(0, base - 0.14 - b) : 0;
      // The pool behind each log starts full to the log's low middle.
      for (const l of STEP_LOGS) {
        const crest = l.y0 + l.r * 0.96 - logSag(0, l.len);
        if (a < 1.25 && y > l.ys - 4 && y < l.ys) h0[k] = Math.max(h0[k], crest - b);
      }
      // The inflow enters the wet cells of the first rows.
      if (j < 6 && h0[k] > 0.05) { src[k] = 1; srcCells++; }
    }
  }
  const w = 1 / (srcCells * DX * DX);
  for (let k = 0; k < src.length; k++) src[k] *= w;
  // The creek's own spawning gravel: patches on the channel margins, clear of the steps.
  // A female spawns here with no keeper work, so the story plays on its own.
  const gravel = new Float32Array(NX * NY);
  for (let p = 0; p < NATURAL; p++) {
    const ys = 4 + (p + 0.5) * (LENGTH - 8) / NATURAL + (rnd() - 0.5) * 1.2;
    if (STEPS.some(s => Math.abs(ys - s) < 1.8)) continue;
    const side = p % 2 ? 1 : -1;
    const xs = centre(ys) + side * halfWidth(ys) * (0.45 + 0.2 * rnd());
    const r = 0.7 + 0.4 * rnd();
    for (let j = Math.floor((ys - r) / DX); j <= Math.floor((ys + r) / DX); j++) {
      for (let i = Math.floor((xs - r) / DX); i <= Math.floor((xs + r) / DX); i++) {
        if (i < 0 || i >= NX || j < 0 || j >= NY) continue;
        const k = j * NX + i;
        if (h0[k] > 0 && Math.hypot((i + 0.5) * DX - xs, (j + 0.5) * DX - ys) <= r) gravel[k] = 0.75;
      }
    }
  }
  return { z, h0, src, rock, gravel, log };
}
