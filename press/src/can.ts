// The drink can: size, load curve, and the fold layout of its wall.
// Units: scene units (1 is 100 mm). The wall folds band by band from the top.

// Tuning, edited by the Dev sheet.
// r, h: radius and wall height. rimTop, rimBot: stiff straight ends.
// band: target fold band. flat: part of a band left when its fold is shut.
// bulge: how far a fold pushes out. lobes: diamond lobes round the can.
export const CAN = { r: 0.33, h: 1.2, rimTop: 0.06, rimBot: 0.1, band: 0.15, flat: 0.16, bulge: 0.85, lobes: 4 };
// The lid lip stands this far above the wall.
export const LIP = 0.02;

export interface Folds { n: number; band: number; take: number }
export function layout(c = CAN): Folds {
  const wall = c.h - c.rimTop - c.rimBot;
  const n = Math.max(1, Math.round(wall / c.band));
  const band = wall / n;
  return { n, band, take: band * (1 - c.flat) };
}

// Crush depth when every fold is shut.
export const solid = (f: Folds) => f.n * f.take;

// The height of fold k (0 at the top) at crush depth d.
export function foldHeight(f: Folds, k: number, d: number) {
  return f.band - Math.min(f.take, Math.max(0, d - k * f.take));
}

// Force against crush depth, as a fraction of the press limit.
// A high first peak, then a saw: each new fold peaks and gives.
export function canLoad(d: number, f = layout()) {
  if (d <= 0) return 0;
  const run = 0.012;
  if (d < run) return 0.5 * d / run;
  const end = solid(f);
  if (d >= end) return 0.32 + (d - end) / 0.004;
  const k = Math.floor(d / f.take), p = d / f.take - k;
  const peak = k === 0 ? 0.5 : 0.34;
  const base = 0.15 + 0.08 * k / f.n;
  return base + (peak - base) * (Math.exp(-p * 40) + 0.75 * p ** 4);
}

// Per-fold variation, fixed for one can.
export interface Kinks { phase: number[]; amp: number[] }
export function kinks(n: number, rnd = Math.random): Kinks {
  return {
    phase: Array.from({ length: n }, () => rnd() * Math.PI * 2),
    amp: Array.from({ length: n }, () => 0.8 + rnd() * 0.4),
  };
}

// Where a wall point goes. s: rest height on the wall; th: angle round.
// Writes [y, radial offset] into out.
export function place(s: number, th: number, d: number, f: Folds, kk: Kinks, out: number[], c = CAN) {
  const lo = c.rimBot, hi = c.h - c.rimTop;
  let y = Math.min(s, lo);
  let dr = 0;
  // Bands from the bottom: band j holds fold n-1-j.
  for (let j = 0; j < f.n; j++) {
    const k = f.n - 1 - j;
    const hk = foldHeight(f, k, d);
    const b0 = lo + j * f.band;
    if (s <= b0) break;
    if (s >= b0 + f.band) { y += hk; continue; }
    const u = (s - b0) / f.band;
    y += u * hk;
    // The crease apex drifts round the can, for the diamond look.
    const w = c.lobes * th + k * Math.PI / c.lobes + kk.phase[k];
    const a = 0.5 + 0.2 * Math.sin(w);
    const tri = u < a ? u / a : (1 - u) / (1 - a);
    const reach = Math.sqrt(Math.max(0, f.band * f.band - hk * hk)) / 2;
    // Most lobes push out; some fold in.
    dr = reach * c.bulge * kk.amp[k] * tri * (0.32 + 0.68 * Math.cos(w));
    break;
  }
  if (s > hi) y += s - hi;
  out[0] = y;
  out[1] = dr;
  return out;
}

// The crushed wall height at depth d.
export function wallHeight(d: number, f = layout(), c = CAN) {
  let y = c.rimBot + c.rimTop;
  for (let k = 0; k < f.n; k++) y += foldHeight(f, k, d);
  return y;
}
