// What a plain house gets on its walls: rows of windows, and ribs. The walls come from the house's outline.
import type { Point } from '../../lines.ts';
import { faces } from '../../shapes.ts';
import { BLOCK, FRONTS } from '../dims.ts';
import type { Rows } from '../dims.ts';
import { PARTS } from './grey.ts';
import type { Tone } from './grey.ts';

type Edge = { a: Point; along: Point; out: Point; long: number };
/** The walls of an outline with their way out. A wall on the block's front is a cut through the house, so it is left out. */
export function edges(line: readonly Point[], least = 3): Edge[] {
  const area = line.reduce((s, [x, z], i) => { const [u, w] = line[(i + 1) % line.length]; return s + x * w - u * z; }, 0), turn = Math.sign(area);
  return line.flatMap((a, i) => {
    const b = line[(i + 1) % line.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (long < least || a[1] > BLOCK.front - 0.2 && b[1] > BLOCK.front - 0.2) return [];
    const along: Point = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
    return [{ a, along, out: [along[1] * turn, -along[0] * turn] as Point, long }];
  });
}
/** A flat upright face from s to t metres along a wall, off metres before it. It shows to the outside. */
function panel({ a, along, out }: Edge, s: number, t: number, off: number, y0: number, y1: number): number[][] {
  const p = (d: number) => [a[0] + along[0] * d + out[0] * off, a[1] + along[1] * d + out[1] * off], [x, z] = p(s), [u, w] = p(t), q = [[x, y0, z], [u, y0, w], [u, y1, w], [x, y1, z]];
  // The order of the corners sets the side that shows.
  return -along[1] * out[0] + along[0] * out[1] > 0 ? q : q.reverse();
}
/** Puts rows of windows on the walls of an outline. */
export function windows(line: readonly Point[], { from, to, storey, high, every, share }: Rows, tone: Tone = 'glass', least = 3) {
  const quads: number[][][] = [];
  for (const e of edges(line, least)) {
    const n = Math.max(1, Math.round(e.long / every)), wide = e.long / n;
    for (let y = from; y + high <= to + 0.01; y += storey) for (let i = 0; i < n; i++) quads.push(panel(e, (i + (1 - share) / 2) * wide, (i + (1 + share) / 2) * wide, FRONTS.out, y, y + high));
  }
  if (quads.length) PARTS.add(faces(quads), tone);
}
/** Puts upright ribs on the walls of an outline, one at each end and the others between them. */
export function ribs(line: readonly Point[], tone: Tone, every: number, wide: number, deep: number, low: number, high: number, least = 6) {
  const quads: number[][][] = [];
  for (const e of edges(line, least)) {
    const n = Math.max(1, Math.round((e.long - wide) / every));
    for (let i = 0; i <= n; i++) {
      const s = (e.long - wide) * i / n, t = s + wide, at = (d: number, off: number) => [e.a[0] + e.along[0] * d + e.out[0] * off, e.a[1] + e.along[1] * d + e.out[1] * off];
      quads.push(panel(e, s, t, deep, low, high));
      // The two sides and the top of the rib.
      for (const [d, k] of [[s, -1], [t, 1]] as const) {
        const [x, z] = at(d, 0), [u, w] = at(d, deep), q = [[x, low, z], [u, low, w], [u, high, w], [x, high, z]], way = -(w - z) * e.along[0] * k + (u - x) * e.along[1] * k;
        quads.push(way > 0 ? q : q.reverse());
      }
      const c = [at(s, 0), at(t, 0), at(t, deep), at(s, deep)].map(([x, z]) => [x, high, z]), up = (c[1][2] - c[0][2]) * (c[2][0] - c[0][0]) - (c[1][0] - c[0][0]) * (c[2][2] - c[0][2]);
      quads.push(up > 0 ? c : c.reverse());
    }
  }
  if (quads.length) PARTS.add(faces(quads), tone);
}
