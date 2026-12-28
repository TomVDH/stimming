// Flat layers with any outline and any holes, for soil, slabs and platforms with rooms at an angle. No three.js here.
import type { Point } from '../lines.ts';

/** A piece of a layer between x a and b. lo and hi are its two sides: the z at a and the z at b. */
export interface Piece { a: number; b: number; lo: [number, number]; hi: [number, number] }
type Edge = [p: Point, q: Point];
const zAt = ([p, q]: Edge, x: number) => p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]);
const edgesOf = (l: readonly Point[]): Edge[] => l.map((q, i): Edge => { const p = l[(i || l.length) - 1]; return p[0] < q[0] ? [p, q] : [q, p]; }).filter(([p, q]) => q[0] - p[0] > 1e-6);

/** Cuts the holes out of the shapes. Shapes may touch and overlap, and so may holes. A hole may run out over the edge. */
export function layer(shapes: readonly (readonly Point[])[], holes: readonly (readonly Point[])[] = []): Piece[] {
  const rings = [...shapes, ...holes].map(edgesOf), all = rings.flat(), xs = new Set<number>(), x0 = Math.min(...shapes.flat().map(p => p[0])), x1 = Math.max(...shapes.flat().map(p => p[0]));
  for (const [p, q] of all) { xs.add(p[0]); xs.add(q[0]); }
  // Two sides that cross need a cut there.
  all.forEach((e, i) => { for (const f of all.slice(i + 1)) {
    const a = Math.max(e[0][0], f[0][0]), b = Math.min(e[1][0], f[1][0]);
    if (b - a < 1e-6) continue;
    const u = zAt(e, a) - zAt(f, a), v = zAt(e, b) - zAt(f, b);
    if (u * v < 0) xs.add(a + (b - a) * u / (u - v));
  } });
  const cuts = [...xs].filter(x => x >= x0 - 1e-9 && x <= x1 + 1e-9).sort((a, b) => a - b).filter((x, i, l) => !i || x - l[i - 1] > 1e-4), out: Piece[] = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i], b = cuts[i + 1], m = (a + b) / 2;
    const hits = rings.flatMap((r, k) => r.filter(e => e[0][0] < m && e[1][0] > m).map(e => ({ e, k, z: zAt(e, m) }))).sort((p, q) => p.z - q.z), on = rings.map(() => false);
    let from: Edge | null = null;
    for (const { e, k } of hits) {
      on[k] = !on[k];
      const solid = on.some((v, j) => v && j < shapes.length) && !on.some((v, j) => v && j >= shapes.length);
      if (solid && !from) from = e;
      if (!solid && from) {
        const p: Piece = { a, b, lo: [zAt(from, a), zAt(from, b)], hi: [zAt(e, a), zAt(e, b)] };
        if (zAt(e, m) - zAt(from, m) > 1e-4) out.push(p);
        from = null;
      }
    }
  }
  return out;
}
/** What lies in the spans p and not in the spans q. Both are in order. */
function rest(p: readonly [number, number][], q: readonly [number, number][]): [number, number][] {
  return p.flatMap(([a, b]) => {
    const out: [number, number][] = [];
    let from = a;
    for (const [c, d] of q) { if (d <= from || c >= b) continue; if (c > from) out.push([from, c]); from = Math.max(from, d); }
    if (from < b) out.push([from, b]);
    return out.filter(([c, d]) => d - c > 1e-3);
  });
}
const spansOf = (l: readonly Piece[], k: 0 | 1): [number, number][] => l.map((p): [number, number] => [p.lo[k], p.hi[k]]).sort((p, q) => p[0] - q[0]);
/** The faces of a layer from height low to high. Each face runs so that its front shows to the left of its way up. */
export function quads(pieces: readonly Piece[], low: number, high: number): number[][][] {
  const out: number[][][] = [], at = new Map<string, { left: Piece[]; right: Piece[]; x: number }>(), key = (x: number) => x.toFixed(4);
  const side = (x: number) => { const k = key(x); if (!at.has(k)) at.set(k, { left: [], right: [], x }); return at.get(k)!; };
  for (const p of pieces) {
    const { a, b, lo, hi } = p;
    out.push([[a, high, lo[0]], [a, high, hi[0]], [b, high, hi[1]], [b, high, lo[1]]], [[a, low, lo[0]], [b, low, lo[1]], [b, low, hi[1]], [a, low, hi[0]]]);
    out.push([[a, low, hi[0]], [b, low, hi[1]], [b, high, hi[1]], [a, high, hi[0]]], [[b, low, lo[1]], [a, low, lo[0]], [a, high, lo[0]], [b, high, lo[1]]]);
    side(b).left.push(p);
    side(a).right.push(p);
  }
  for (const { left, right, x } of at.values()) {
    const l = spansOf(left, 1), r = spansOf(right, 0);
    for (const [c, d] of rest(l, r)) out.push([[x, low, d], [x, low, c], [x, high, c], [x, high, d]]);
    for (const [c, d] of rest(r, l)) out.push([[x, low, c], [x, low, d], [x, high, d], [x, high, c]]);
  }
  return out;
}
/** Boxes that fill a layer, for the distance field: one for each step along x. */
export function boxes(pieces: readonly Piece[], low: number, high: number, step = 5) {
  return pieces.flatMap(({ a, b, lo, hi }) => {
    // A piece with square sides needs one box only.
    const square = Math.abs(lo[0] - lo[1]) + Math.abs(hi[0] - hi[1]) < 0.05, n = square ? 1 : Math.max(1, Math.ceil((b - a) / step)), d = (b - a) / n;
    return Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n; return { lo: [a + i * d, low, lo[0] + (lo[1] - lo[0]) * t] as [number, number, number], hi: [a + (i + 1) * d, high, hi[0] + (hi[1] - hi[0]) * t] as [number, number, number] }; })
      .filter(q => q.hi[2] - q.lo[2] > 0.05 && d > 0.02);
  });
}
/** True where a layer is solid at a point. */
export const solidAt = (pieces: readonly Piece[], [x, z]: Point) => pieces.some(({ a, b, lo, hi }) => { const t = (x - a) / (b - a); return t >= 0 && t <= 1 && z >= lo[0] + (lo[1] - lo[0]) * t && z <= hi[0] + (hi[1] - hi[0]) * t; });
