// Shapes that lie at an angle: lines of a street or a track, outlines, bars and glass walls.
import { BoxGeometry, BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Shape, Vector2 } from 'three';
import { boxesIn } from '../../../../shared/diorama/field.js';
import { path, street } from '../dims.ts';
import type { Point } from '../map.ts';
import { PARTS } from './grey.ts';
import type { Tone } from './grey.ts';

export type Height = (x: number, z: number) => number;
const flat = (y: number | Height): Height => typeof y === 'number' ? () => y : y;
/** Makes a geometry from four-sided faces. Each face runs so that its front shows to the left of its way up. */
export function faces(quads: number[][][]): BufferGeometry {
  const at: number[] = [];
  for (const q of quads) for (let i = 1; i + 1 < q.length; i++) for (const p of [q[0], q[i], q[i + 1]]) at.push(...p);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(at, 3));
  g.computeVertexNormals();
  return g;
}
/** The points beside a line, off metres to its right. */
export function beside(line: readonly Point[], off: number): Point[] {
  return line.map((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], u: Point = [p[0] - a[0], p[1] - a[1]], v: Point = [b[0] - p[0], b[1] - p[1]];
    const n = [u, v].filter(q => Math.hypot(...q) > 1e-6).map(q => { const d = Math.hypot(...q); return [-q[1] / d, q[0] / d]; });
    const x = n.reduce((s, q) => s + q[0], 0) / n.length, z = n.reduce((s, q) => s + q[1], 0) / n.length, k = off / Math.max(0.3, x * x + z * z);
    return [p[0] + x * k, p[1] + z * k];
  });
}
/** Cuts a line into pieces no longer than step. */
export function fine(line: readonly Point[], step: number): Point[] {
  return line.flatMap((p, i) => {
    if (!i) return [p];
    const a = line[i - 1], n = Math.max(1, Math.ceil(Math.hypot(p[0] - a[0], p[1] - a[1]) / step));
    return Array.from({ length: n }, (_, k): Point => [a[0] + (p[0] - a[0]) * (k + 1) / n, a[1] + (p[1] - a[1]) * (k + 1) / n]);
  });
}
/** A band along a line, from left to right metres beside it, and from low to high. field puts it in the distance field. */
export function band(tone: Tone, line: readonly Point[], left: number, right: number, low: number | Height, high: number | Height, field = true) {
  const a = beside(line, left), b = beside(line, right), lo = flat(low), hi = flat(high), quads: number[][][] = [], boxes = [];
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
/** An outline as a body, from low to high. An outline that boxes cannot fill casts through the shadow map alone. */
export function body(tone: Tone, line: readonly Point[], low: number | Height, high: number | Height, field = true) {
  const g = new ExtrudeGeometry(new Shape(line.map(([x, z]) => new Vector2(x, -z))), { depth: 1, bevelEnabled: false }).rotateX(-Math.PI / 2), p = g.attributes.position, lo = flat(low), hi = flat(high);
  for (let i = 0; i < p.count; i++) p.setY(i, (p.getY(i) > 0.5 ? hi : lo)(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const x = line.reduce((s, q) => s + q[0], 0) / line.length, z = line.reduce((s, q) => s + q[1], 0) / line.length, { blocks, fill } = boxesIn(line, lo(x, z), hi(x, z));
  PARTS.known(tone, g, field && Math.abs(fill - 1) < 0.06 ? blocks : []);
}
/** A bar from a to b with a height at each end. wide lies across it, and thick under it. */
export function bar(tone: Tone, a: Point, b: Point, ya: number, yb: number, wide: number, thick: number) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), g = new BoxGeometry(long, thick, wide), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - thick / 2 + ya + (yb - ya) * (p.getX(i) / long + 0.5));
  g.computeVertexNormals();
  PARTS.known(tone, g.rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0])).translate((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2), []);
}
/** A box round x and z, turned from x to z. */
export function post(tone: Tone, x: number, z: number, turn: number, long: number, wide: number, low: number, high: number) {
  const lo: [number, number, number] = [x - long / 2, low, z - wide / 2], hi: [number, number, number] = [x + long / 2, high, z + wide / 2];
  PARTS.known(tone, new BoxGeometry(long, high - low, wide).rotateY(-turn).translate(x, (low + high) / 2, z), Math.min(long, wide, high - low) >= 0.5 ? [{ lo, hi, turn }] : []);
}
/** Glass round an outline, with a post at each corner and about every 4 m. open leaves out the sides with these numbers. */
export function glass(line: readonly Point[], low: number | Height, high: number, open: number[] = []) {
  const lo = flat(low);
  line.forEach((a, i) => {
    const b = line[(i + 1) % line.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(long / 4)), turn = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const foot = Math.min(lo(...a), lo(...b));
    if (!open.includes(i)) PARTS.into('pane', () => PARTS.add(new BoxGeometry(long, high - foot, 0.06).rotateY(-turn).translate((a[0] + b[0]) / 2, (high + foot) / 2, (a[1] + b[1]) / 2), 'glass'));
    for (let k = 0; k < (open.includes(i) ? 1 : n); k++) post('steel', a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, turn, 0.2, 0.2, foot, high);
  });
}
/** A round roof along the line from a to b: half its width, its height over y, a skin and a rib about every 6 m. */
export function vault(a: Point, b: Point, half: number, rise: number, y: number, { skin = 'pane', ribs = true }: { skin?: 'pane' | Tone; ribs?: boolean } = {}) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], N = 14;
  const at = (s: number, k: number, r: number) => { const t = Math.PI * k / N, off = -Math.cos(t) * (half + r); return [a[0] + u[0] * s - u[1] * off, y + Math.sin(t) * (rise + r), a[1] + u[1] * s + u[0] * off]; };
  const shell = (s0: number, s1: number, r0: number, r1: number) => faces(Array.from({ length: N }, (_, k) => [
    [at(s0, k, r1), at(s0, k + 1, r1), at(s1, k + 1, r1), at(s1, k, r1)], [at(s0, k, r0), at(s1, k, r0), at(s1, k + 1, r0), at(s0, k + 1, r0)],
    [at(s0, k, r0), at(s0, k + 1, r0), at(s0, k + 1, r1), at(s0, k, r1)], [at(s1, k, r0), at(s1, k, r1), at(s1, k + 1, r1), at(s1, k + 1, r0)],
  ]).flat());
  if (skin === 'pane') PARTS.into('pane', () => PARTS.add(shell(0, long, 0, 0.06), 'glass')); else PARTS.add(shell(0, long, 0, 0.2), skin);
  const n = Math.round(long / 6);
  if (ribs) for (let i = 0; i <= n; i++) { const s = (long - 0.3) * i / n; PARTS.add(shell(s, s + 0.3, -0.25, 0.05), 'white'); }
}
/** Boxes on a line, one behind the other, from start on: the cars of a train. rail is the rail's height. */
export function cars(line: readonly Point[], start: number, count: number, size: { long: number; wide: number; high: number; gap: number }, rail: number | Height, tone: Tone) {
  const way = path(line), y = flat(rail);
  for (let i = 0; i < count; i++) {
    const s = start + i * (size.long + size.gap), a = way.at(s), b = way.at(s + size.long), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
    post(tone, x, z, Math.atan2(b.z - a.z, b.x - a.x), size.long, size.wide, y(x, z) + 0.35, y(x, z) + size.high);
  }
}
export { street };
