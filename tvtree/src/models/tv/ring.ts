import { Path, Shape, ShapeGeometry } from 'three';
import { rrPath } from './parts.ts';

/* ---------- the keyboard ring: it hugs the picked set ---------- */
export function ringGeometry(w: number, h: number) {
  const shape = rrPath(w + 0.1, h + 0.1, 0.07, new Shape());
  shape.holes.push(rrPath(w + 0.064, h + 0.064, 0.054, new Path()));
  return new ShapeGeometry(shape, 8);
}
