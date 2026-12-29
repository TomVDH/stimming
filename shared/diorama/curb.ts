// The curbs: pale concrete in 1 m pieces along each pavement's edge, with a gutter band beside them on the road.
import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { Parts } from './parts.js';

type Point = [x: number, z: number];
/** wide is a curb's top. out is the gutter band. proud keeps both clear of the slabs. */
const SIZE = { wide: 0.18, out: 0.4, proud: 0.012, piece: 1 };
/** gutter false leaves the band out. high gives the pavement's height at a point. */
export interface Edge { gutter?: boolean; high?: (x: number, z: number) => number }

/** The line in pieces of about 1 m, with the way into the pavement at each joint. */
function pieces(line: Point[], inside: Point) {
  const at: Point[] = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / SIZE.piece));
    for (let k = 0; k < n; k++) at.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  at.push(line[line.length - 1]);
  const loop = Math.hypot(at[0][0] - at[at.length - 1][0], at[0][1] - at[at.length - 1][1]) < 1e-3, last = at.length - 1;
  const [p, q] = at, side = (p[1] - q[1]) * (inside[0] - p[0]) + (q[0] - p[0]) * (inside[1] - p[1]) > 0 ? 1 : -1;
  const normal = (a: Point, b: Point): Point => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [side * (a[1] - b[1]) / d, side * (b[0] - a[0]) / d]; };
  return at.map(([x, z], i) => {
    const before = i ? normal(at[i - 1], at[i]) : loop ? normal(at[last - 1], at[last]) : normal(at[0], at[1]);
    const after = i < last ? normal(at[i], at[i + 1]) : loop ? normal(at[0], at[1]) : before;
    // A corner's edge runs further out, so that each side keeps its width.
    const u = before[0] + after[0], v = before[1] + after[1], k = 2 / Math.max(0.5, u * u + v * v);
    return { x, z, u: u * k, v: v * k };
  });
}
/** Gives the block its curbs. level is the height of a pavement. */
export function makeCurbs({ add, into }: Pick<Parts, 'add' | 'into'>, level: number) {
  /** Lays a curb along a pavement's edge. inside is a point on the pavement, beside the start of the line. */
  function curb(line: Point[], inside: Point, { gutter = true, high = () => level }: Edge = {}) {
    const at = pieces(line, inside), spots: number[] = [], ways: number[] = [], shades: number[] = [], { wide, out, proud } = SIZE;
    // One four-sided face that shows its front to way.
    const face = (c: number[][], way: number[], shade: number) => {
      const [p, q, r] = c, u = q.map((v, i) => v - p[i]), v = r.map((w, i) => w - p[i]);
      const front = (u[1] * v[2] - u[2] * v[1]) * way[0] + (u[2] * v[0] - u[0] * v[2]) * way[1] + (u[0] * v[1] - u[1] * v[0]) * way[2] > 0;
      const order = front ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      for (const i of order) { spots.push(...c[i]); ways.push(...way); shades.push(shade); }
    };
    for (let i = 0; i + 1 < at.length; i++) {
      const a = at[i], b = at[i + 1], ya = high(a.x, a.z) + proud, yb = high(b.x, b.z) + proud;
      const spot = (p: typeof a, off: number, y: number) => [p.x + p.u * off, y, p.z + p.v * off];
      const chance = (k: number) => { const s = Math.sin(a.x * 12.99 + a.z * 78.23 + k) * 43758.5; return s - Math.floor(s); };
      face([spot(a, -0.006, ya), spot(b, -0.006, yb), spot(b, wide, yb), spot(a, wide, ya)], [0, 1, 0], 0.9 + 0.16 * chance(0));
      face([spot(a, -0.006, 0), spot(b, -0.006, 0), spot(b, -0.006, yb), spot(a, -0.006, ya)], [-(a.u + b.u) / 2, 0, -(a.v + b.v) / 2], 0.9 + 0.16 * chance(0));
      if (gutter) face([spot(a, -out, proud), spot(b, -out, proud), spot(b, 0, proud), spot(a, 0, proud)], [0, 1, 0], 0.76 + 0.14 * chance(5));
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(spots, 3));
    g.setAttribute('normal', new Float32BufferAttribute(ways, 3));
    // It is too low for a clean shadow, and no ray needs it.
    into('wire', () => add(g, 'curb', shades));
  }
  return curb;
}
