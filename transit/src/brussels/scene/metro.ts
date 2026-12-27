// Under the street: the ticket hall, and the two levels where metro and trams share a platform.
import { fine, nearest } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { strips } from '../../shapes.ts';
import { BLOCK, BOXES, DEEP, HALL, holeOver, lowOf, railOf, ROOM, STAIRS, STREET } from '../dims.ts';
import type { Level } from '../dims.ts';
import { METRO, STANDS } from '../map.ts';
import { band, body, cars, column, PARTS } from './grey.ts';

const { x0, x1, north, slab } = ROOM, front = BLOCK.front - 0.02, LEVELS: Level[] = ['upper', 'lower'];
/** A flight along z, from its top to its foot, with a side wall at each edge. */
function flight({ x, w, z0, z1, y0, y1 }: { x: number; w: number; z0: number; z1: number; y0: number; y1: number }) {
  const n = Math.round((y0 - y1) / 0.17), run = (z1 - z0) / n, rise = (y0 - y1) / n;
  for (let i = 0; i < n; i++) PARTS.box('pale', x - w / 2, x + w / 2, y0 - (i + 1) * rise - 0.25, y0 - (i + 1) * rise, z0 + i * run, z0 + (i + 1) * run);
  for (const s of [-1, 1]) PARTS.prism('steel', [[z0, y0], [z0, y0 + 1], [z1, y1 + 1], [z1, y1 - 0.2], [z0, y0 - 0.4]], 'x', x + s * w / 2 - 0.05, x + s * w / 2 + 0.05);
}
/** Builds the station's shell: the hall's floor, the slab between the levels, the walls and the round columns. */
export function shell() {
  PARTS.slab('floor', x0, x1, HALL - slab, HALL, north, front, [holeOver(STAIRS.upper)]);
  const upper = railOf('upper') - 0.4;
  PARTS.slab('bed', x0, x1, upper - slab, upper, north, front, [holeOver(STAIRS.lower)]);
  PARTS.box('bed', x0, x1, railOf('lower') - 0.5, railOf('lower') - 0.35, north, front);
  for (const [a, b] of [[x0, x0 + 0.5], [x1 - 0.5, x1]]) PARTS.box('wall', a, b, railOf('lower') - 0.4, HALL - slab, north, front);
  PARTS.box('wall', x0, x1, railOf('lower') - 0.4, HALL - slab, north, north + 0.6);
  for (let z = -56; z < 78; z += 9) for (const x of [-26.4, -8.2]) if (z > -34 || x < -10) column('pale', x, z, 0.5, HALL, STREET.under);
}
/** Builds the platforms of both levels, high for the metro and low for the trams, with their tracks. */
export function levels() {
  for (const level of LEVELS) {
    const metro = METRO[`${level}Metro`], tram = METRO[`${level}Tram`], foot = railOf(level) - 0.4, next = level === 'upper' ? STAIRS.lower : null;
    for (const line of [metro, tram]) for (const s of [-1, 1]) band('rail', fine(line, 12), s * 0.75 - 0.04, s * 0.75 + 0.04, railOf(level) - 0.17, railOf(level), false);
    for (const { line } of STANDS.filter(s => s.level === level)) {
      const xs = line.map(p => p[0]), wide = Math.max(...xs) - Math.min(...xs) > 8;
      const hole = next && holeOver(next), cut: Point[][] = hole && wide ? [[[hole.a, hole.c], [hole.b, hole.c], [hole.b, hole.d], [hole.a, hole.d]]] : [];
      // The shared island has the metro's floor on one half and the tram's on the other. A stair of its own takes the whole island.
      const high = nearest(metro, line[0]).d < nearest(tram, line[0]).d ? DEEP[level] : lowOf(level);
      if (!wide) { body('floor', line, foot, high, strips(line, foot, high, 2)); continue; }
      const [a, b, c, d] = line.length === 4 ? order(line) : order(line.slice(0, 4)), at = (p: Point, q: Point, t: number): Point => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      // a and d lie on the left, so the parts run from the metro's side or to it.
      const left = nearest(metro, at(a, d, 0.5)).d < nearest(tram, at(a, d, 0.5)).d, share = left ? 0.72 : 0.28;
      const parts: [Point[], boolean][] = [[[a, at(a, b, share), at(d, c, share), d], left], [[at(a, b, share), b, c, at(d, c, share)], !left]];
      for (const [part, up] of parts) { const y = up ? DEEP[level] : lowOf(level); body('floor', part, foot, y, strips(part, foot, y, 2), up ? cut : []); }
      for (let z = -34; z < 54; z += 8) if (!hole || z < hole.c - 1 || z > hole.d + 1) column('red', -17, z, 0.55, foot, level === 'upper' ? HALL - slab : railOf('upper') - 0.4 - slab);
    }
  }
  // The upper island goes on to the foot of the hall's stairs.
  PARTS.box('floor', STAIRS.upper.x - 3.4, STAIRS.upper.x + 3.4, railOf('upper') - 0.4, DEEP.upper, 56.4, 66);
}
/** The corners of a four-sided platform: back left, back right, front right, front left. */
function order(line: readonly Point[]): [Point, Point, Point, Point] {
  const [p, q, r, s] = [...line].sort((a, b) => a[1] - b[1]), by = (a: Point, b: Point): [Point, Point] => a[0] < b[0] ? [a, b] : [b, a];
  const [a, b] = by(p, q), [d, c] = by(r, s);
  return [a, b, c, d];
}
/** Builds the stairs. */
export function stairs() { for (const s of Object.values(STAIRS)) flight(s); }
/** Puts a train on each track as plain boxes. */
export function metros() {
  for (const level of LEVELS) {
    cars('blue', fine(METRO[`${level}Metro`], 4), level === 'upper' ? 30 : 34, 6, BOXES.metro, railOf(level));
    cars('ochre', fine(METRO[`${level}Tram`], 4), level === 'upper' ? 44 : 60, 5, BOXES.tram, railOf(level));
  }
}
