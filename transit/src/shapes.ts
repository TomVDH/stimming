// Shapes that lie at an angle, for a place from a map: bands along a line, outlines, bars, posts, round columns and roofs.
// A place makes its own set with its parts.
import { BoxGeometry, BufferGeometry, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, Path, Shape, Vector2 } from 'three';
import { boxesIn } from '../../shared/diorama/field.js';
import type { Color } from 'three';
import type { Kind, Parts, Tone } from '../../shared/diorama/parts.js';
import { beside, path, spans } from './lines.ts';
import type { Point } from './lines.ts';

export type Height = (x: number, z: number) => number;
type Box = Parameters<Parts['known']>[2][number];
const flat = (y: number | Height): Height => typeof y === 'number' ? () => y : y;
/** Makes a geometry from flat faces. Each face runs so that its front shows to the left of its way up. */
export function faces(quads: number[][][]): BufferGeometry {
  const at: number[] = [];
  for (const q of quads) for (let i = 1; i + 1 < q.length; i++) for (const p of [q[0], q[i], q[i + 1]]) at.push(...p);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(at, 3));
  g.computeVertexNormals();
  return g;
}
/** Boxes that fill any outline, for the distance field: one for each step along x. */
export function strips(line: readonly Point[], low: number, high: number, step = 5): Box[] {
  const xs = line.map(p => p[0]), x0 = Math.min(...xs), n = Math.max(1, Math.round((Math.max(...xs) - x0) / step)), d = (Math.max(...xs) - x0) / n;
  return Array.from({ length: n }, (_, i) => spans(line, x0 + (i + 0.5) * d).filter(([a, b]) => b - a > 0.5).map(([a, b]): Box => ({ lo: [x0 + i * d, low, a], hi: [x0 + (i + 1) * d, high, b] }))).flat();
}
/** Makes the shapes for one place. */
export function makeShapes(PARTS: Parts) {
  /** A band along a line, from left to right metres beside it, and from low to high. field puts it in the distance field. */
  function band(tone: Tone, line: readonly Point[], left: number, right: number, low: number | Height, high: number | Height, field = true) {
    const a = beside(line, left), b = beside(line, right), lo = flat(low), hi = flat(high), quads: number[][][] = [], boxes: Box[] = [];
    const v = (p: Point, y: Height) => [p[0], y(...p), p[1]];
    for (let i = 0; i + 1 < line.length; i++) {
      const [p, q, r, s] = [a[i], a[i + 1], b[i + 1], b[i]];
      quads.push([v(p, hi), v(s, hi), v(r, hi), v(q, hi)], [v(p, lo), v(q, lo), v(r, lo), v(s, lo)], [v(p, lo), v(p, hi), v(q, hi), v(q, lo)], [v(s, lo), v(r, lo), v(r, hi), v(s, hi)]);
      if (field) { const m: Point = [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2]; boxes.push(...boxesIn([p, q, r, s], lo(...m), hi(...m)).blocks); }
    }
    const n = line.length - 1;
    quads.push([v(a[0], lo), v(b[0], lo), v(b[0], hi), v(a[0], hi)], [v(a[n], lo), v(a[n], hi), v(b[n], hi), v(b[n], lo)]);
    PARTS.known(tone, faces(quads), boxes);
  }
  /** An outline as a body, from low to high. boxes go to the distance field; without them it casts through the shadow map alone. tint colours all of it. */
  function body(tone: Tone, line: readonly Point[], low: number | Height, high: number | Height, boxes: readonly Box[] = [], holes: readonly (readonly Point[])[] = [], tint?: Color) {
    const flatten = (l: readonly Point[]) => l.map(([x, z]) => new Vector2(x, -z)), shape = new Shape(flatten(line)), lo = flat(low), hi = flat(high);
    shape.holes = holes.map(h => new Path(flatten(h)));
    const g = new ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }).rotateX(-Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, (p.getY(i) > 0.5 ? hi : lo)(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    if (!tint) return PARTS.known(tone, g, boxes);
    // The field knows the boxes, and the tinted shape goes with the big parts.
    PARTS.known(tone, null, boxes);
    if (boxes.length) PARTS.into('big', () => PARTS.add(g, tone, undefined, tint)); else PARTS.add(g, tone, undefined, tint);
  }
  /** A bar from a to b with a height at each end. wide lies across it, and thick under it. */
  function bar(tone: Tone, a: Point, b: Point, ya: number, yb: number, wide: number, thick: number) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), g = new BoxGeometry(long, thick, wide), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - thick / 2 + ya + (yb - ya) * (p.getX(i) / long + 0.5));
    g.computeVertexNormals();
    PARTS.known(tone, g.rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0])).translate((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2), []);
  }
  /** A box round x and z, turned from x to z. */
  function post(tone: Tone, x: number, z: number, turn: number, long: number, wide: number, low: number, high: number) {
    const lo: [number, number, number] = [x - long / 2, low, z - wide / 2], hi: [number, number, number] = [x + long / 2, high, z + wide / 2];
    PARTS.known(tone, new BoxGeometry(long, high - low, wide).rotateY(-turn).translate(x, (low + high) / 2, z), Math.min(long, wide, high - low) >= 0.5 ? [{ lo, hi, turn }] : []);
  }
  /** A round column. */
  function column(tone: Tone, x: number, z: number, r: number, low: number, high: number) {
    PARTS.known(tone, new CylinderGeometry(r, r, high - low, 16).translate(x, (low + high) / 2, z), r >= 0.35 ? [{ lo: [x - r * 0.88, low, z - r * 0.88], hi: [x + r * 0.88, high, z + r * 0.88] }] : []);
  }
  /** A round roof along the line from a to b: half its width and its height over y. */
  function vault(tone: Tone, a: Point, b: Point, half: number, rise: number, y: number, kind: Kind = 'solid') {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], N = 10;
    const at = (s: number, k: number, r: number) => { const t = Math.PI * k / N, off = -Math.cos(t) * (half + r); return [a[0] + u[0] * s - u[1] * off, y + Math.sin(t) * (rise + r), a[1] + u[1] * s + u[0] * off]; };
    const shell = faces(Array.from({ length: N }, (_, k) => [
      [at(0, k, 0.15), at(0, k + 1, 0.15), at(long, k + 1, 0.15), at(long, k, 0.15)], [at(0, k, 0), at(long, k, 0), at(long, k + 1, 0), at(0, k + 1, 0)],
      [at(0, k, 0), at(0, k + 1, 0), at(0, k + 1, 0.15), at(0, k, 0.15)], [at(long, k, 0), at(long, k, 0.15), at(long, k + 1, 0.15), at(long, k + 1, 0)],
    ]).flat());
    PARTS.into(kind, () => PARTS.add(shell, tone));
  }
  /** Boxes on a line, one behind the other, from start on: a train that only shows its size. rail is the height of its rails. */
  function cars(tone: Tone, line: readonly Point[], start: number, count: number, size: { long: number; wide: number; high: number; gap: number }, rail: number) {
    const way = path(line);
    for (let i = 0; i < count; i++) {
      const s = start + i * (size.long + size.gap);
      if (s < 0 || s + size.long > way.long) continue;
      const a = way.at(s), b = way.at(s + size.long);
      post(tone, (a.x + b.x) / 2, (a.z + b.z) / 2, Math.atan2(b.z - a.z, b.x - a.x), size.long, size.wide, rail + 0.35, rail + size.high);
    }
  }
  return { band, body, bar, post, column, vault, cars };
}
