// The wood block: size, load curve, and how it splits.
// It stands on end, grain upright. Under load it splits along the grain
// into pieces that kink outward. Units: scene units (1 is 100 mm).

// Tuning, edited by the Dev sheet.
// w, h, d: block size. staves: slices the grain can split between.
// bow: how far the pieces kink out, as a part of the length-true offset.
export const WOOD = { w: 0.7, h: 0.9, d: 0.6, staves: 6, bow: 0.6 };

// Crack depths: each one splits a piece and drops the load.
export const CRACKS = [0.01, 0.07, 0.15, 0.24];
// The load peak just before each crack, and the floor just after it.
const PEAK = [0.82, 0.55, 0.6, 0.62];
const FLOOR = [0.3, 0.33, 0.36, 0.4];
// The crushed fibres lock solid at this depth.
export const SOLID = 0.42;

// Force against crush depth, as a fraction of the press limit.
export function woodLoad(d: number) {
  if (d <= 0) return 0;
  const c0 = CRACKS[0];
  if (d < c0) return PEAK[0] * d / c0;
  for (let k = 0; k < CRACKS.length; k++) {
    const a = CRACKS[k], b = k + 1 < CRACKS.length ? CRACKS[k + 1] : SOLID;
    if (d >= b) continue;
    const t = (d - a) / (b - a);
    const top = k + 1 < CRACKS.length ? PEAK[k + 1] : 0.9;
    return FLOOR[k] + (top - FLOOR[k]) * t ** 1.5;
  }
  return 0.9 + (d - SOLID) / 0.01;
}

// The cracks open at depth d.
export const cracksAt = (d: number) => CRACKS.filter(c => d >= c).length;

// Stave edges across the width, from -w/2 to w/2, uneven like real grain.
export function staveEdges(n: number, w: number, rnd = Math.random) {
  const cuts = Array.from({ length: n - 1 }, (_, i) => (i + 1) / n + (rnd() - 0.5) * 0.5 / n).sort((a, b) => a - b);
  return [0, ...cuts, 1].map(t => (t - 0.5) * w);
}
// Which boundary each crack opens: the middle first, then out toward the sides.
export function crackOrder(n: number, rnd = Math.random) {
  const mid = Math.floor(n / 2);
  const rest = Array.from({ length: n - 1 }, (_, i) => i + 1).filter(i => i !== mid);
  rest.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid) + (rnd() - 0.5) * 0.5);
  return [mid, ...rest];
}

// The pieces after k cracks: runs of staves with no open boundary between.
// Each piece gets a kink direction and a weight: outer pieces go most.
export interface Piece { from: number; to: number; dir: number; weight: number }
export function pieces(edges: number[], order: number[], k: number, w: number): Piece[] {
  const open = new Set(order.slice(0, k));
  const out: Piece[] = [];
  let from = 0;
  for (let i = 1; i < edges.length; i++) {
    if (i < edges.length - 1 && !open.has(i)) continue;
    const mid = (edges[from] + edges[i]) / 2;
    // A whole block does not kink; a piece kinks away from the middle.
    const dir = k === 0 ? 0 : mid >= 0 ? 1 : -1;
    const weight = k === 0 ? 0 : Math.min(1.2, Math.max(0.45, 1.6 * Math.abs(mid) / (w / 2)));
    out.push({ from, to: i, dir, weight });
    from = i;
  }
  return out;
}

// The kink offset that keeps a piece's length when its height falls by d.
// k: the kink height as a part of the piece, 0 to 1.
export const bowFor = (d: number, k = 0.5, h = WOOD.h) => Math.sqrt(Math.max(0, 2 * k * (1 - k) * h * d)) * WOOD.bow;
// The kink shape: 0 at the ends, 1 at the kink, straight between.
export const kinkAt = (y: number, top: number, k: number) => {
  const t = y / Math.max(1e-6, top);
  return t < k ? t / k : (1 - t) / (1 - k);
};
