// Sheets that lie on the sloping street. Each piece is cut along the street's own faces, so nothing sinks into it.
import { beside, fine } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { faces } from '../../shapes.ts';
import { BLOCK, street } from '../dims.ts';
import { SHELF } from '../map.ts';
import { PARTS } from './grey.ts';
import type { Tone } from './grey.ts';

const { xs, zs } = SHELF;
/** The part of a shape without dents that lies in another one. Both have any turn. */
export function meet(shape: readonly Point[], cell: readonly Point[]): Point[] {
  const area = cell.reduce((s, b, i) => { const a = cell[(i || cell.length) - 1]; return s + a[0] * b[1] - b[0] * a[1]; }, 0), side = Math.sign(area);
  let out = [...shape];
  cell.forEach((b, i) => {
    const a = cell[(i || cell.length) - 1], inside = (p: Point) => side * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
    out = out.flatMap((q, k) => {
      const p = out[(k || out.length) - 1], u = inside(p), v = inside(q), cut = (): Point => [p[0] + (q[0] - p[0]) * u / (u - v), p[1] + (q[1] - p[1]) * u / (u - v)];
      return [...(u >= 0 !== v >= 0 ? [cut()] : []), ...(v >= 0 ? [q] : [])];
    });
  });
  return out;
}
/** A flat face that shows its front to the sky. */
const up = (line: readonly Point[], y: (x: number, z: number) => number) => {
  const area = line.reduce((s, b, i) => { const a = line[(i || line.length) - 1]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
  return (area > 0 ? [...line].reverse() : line).map(([x, z]) => [x, y(x, z), z]);
};
/** Lays shapes without dents on the street, lift over it. */
export function drape(tone: Tone, shapes: readonly (readonly Point[])[], lift: number) {
  const out: number[][][] = [];
  for (const s of shapes) {
    const x = s.map(p => p[0]), z = s.map(p => p[1]), lo = [Math.min(...x), Math.min(...z)], hi = [Math.max(...x), Math.max(...z)];
    for (let i = 0; i + 1 < xs.length; i++) for (let k = 0; k + 1 < zs.length; k++) {
      // The last row reaches on to the wall.
      const a = xs[i], b = xs[i + 1], c = zs[k], d = zs[k + 1] - (k + 2 === zs.length ? 6 : 0);
      if (a > hi[0] || b < lo[0] || d > hi[1] || c < lo[1]) continue;
      const cells: Point[][] = k + 2 === zs.length ? [[[a, c], [b, c], [b, zs[k + 1]]], [[a, c], [b, zs[k + 1]], [a, zs[k + 1]]], [[a, zs[k + 1]], [b, zs[k + 1]], [b, d], [a, d]]] : [[[a, c], [b, c], [b, d]], [[a, c], [b, d], [a, d]]];
      for (const cell of cells) { const m = meet(s, cell); if (m.length > 2) out.push(up(m, (u, v) => street(u, v) + lift)); }
    }
  }
  if (out.length) PARTS.add(faces(out), tone);
}
/** A line as a row of four-sided shapes, from left to right metres beside it, cut at the block's edge. */
export function pieces(line: readonly Point[], left: number, right: number): Point[][] {
  const l = fine(line, 6), a = beside(l, left), b = beside(l, right), { x0, x1, back, front } = BLOCK;
  return l.slice(1).map((_, i) => meet([a[i], a[i + 1], b[i + 1], b[i]], [[x0, back], [x1, back], [x1, front], [x0, front]])).filter(q => q.length > 2);
}
/** Lays shapes on level ground at height y. */
export const level = (tone: Tone, shapes: readonly (readonly Point[])[], y: number) => PARTS.add(faces(shapes.map(s => up(s, () => y))), tone);
