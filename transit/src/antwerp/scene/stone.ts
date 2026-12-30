// Pieces of stonework on a wall that faces any way: windows, arches, bands, balustrades, and walls with openings.
// A face is a point at the wall's foot and the way that it looks: 0 to the west (z), and a quarter turn to the south (x).
import { BoxGeometry, type BufferGeometry, ExtrudeGeometry, Path, Shape, ShapeGeometry } from 'three';
import type { Tone } from './grey.ts';
import { PARTS } from './grey.ts';

export interface Face { x: number; z: number; turn: number }
/** The four ways that a wall can look. */
export const WEST = 0, SOUTH = Math.PI / 2, EAST = Math.PI, NORTH = -Math.PI / 2;
/** Puts a shape that is drawn on a wall into the block: u runs along the wall, y up, and n out of it. */
export const put = ({ x, z, turn }: Face, tone: Tone, g: BufferGeometry) => PARTS.add(g.rotateY(turn).translate(x, 0, z), tone);
/** The point at u along a face and n out of it. */
export const at = ({ x, z, turn }: Face, u: number, n = 0): Face => ({ x: x + Math.cos(turn) * u + Math.sin(turn) * n, z: z - Math.sin(turn) * u + Math.cos(turn) * n, turn });
/** A block on a wall, from u0 to u1, y0 to y1 and n0 to n1. */
export function block(f: Face, tone: Tone, u0: number, u1: number, y0: number, y1: number, n0: number, n1: number) {
  put(f, tone, new BoxGeometry(u1 - u0, y1 - y0, n1 - n0).translate((u0 + u1) / 2, (y0 + y1) / 2, (n0 + n1) / 2));
}
/** The outline of an opening: straight sides, and a half-round top when round is true. top is the crown's height. */
export function hole(u: number, w: number, foot: number, top: number, round: boolean, p: Shape | Path = new Path()) {
  const r = w / 2, spring = round ? top - r : top;
  p.moveTo(u - r, foot);
  p.lineTo(u + r, foot);
  p.lineTo(u + r, spring);
  if (round) p.absarc(u, spring, r, 0, Math.PI, false); else p.lineTo(u - r, top);
  p.closePath();
  return p;
}
/** A wall with openings, from n0 to n1. */
export function wall(f: Face, tone: Tone, outline: [number, number][], holes: Path[], n0: number, n1: number, curve = 10) {
  const s = new Shape();
  outline.forEach(([u, y], i) => i ? s.lineTo(u, y) : s.moveTo(u, y));
  s.holes = holes;
  put(f, tone, new ExtrudeGeometry(s, { depth: n1 - n0, bevelEnabled: false, curveSegments: curve }).translate(0, 0, n0));
}
/** A half ring over a wall, from the radius r to R. */
export function ring(f: Face, tone: Tone, u: number, y: number, r: number, R: number, n0: number, n1: number, curve = 14) {
  const s = new Shape();
  s.absarc(u, y, R, 0, Math.PI, false);
  s.absarc(u, y, r, Math.PI, 0, true);
  put(f, tone, new ExtrudeGeometry(s, { depth: n1 - n0, bevelEnabled: false, curveSegments: curve }).translate(0, 0, n0));
}
/** Dark glass in an opening, flat on the wall. */
export const glass = (f: Face, u: number, w: number, foot: number, top: number, round: boolean, n = 0.05, tone: Tone = 'black') => put(f, tone, new ShapeGeometry(hole(u, w, foot, top, round, new Shape()) as Shape, 8).translate(0, 0, n));
/** A window with a straight top: dark glass, a frame, a cross, a sill, and a small roof when hood is true. */
export function sash(f: Face, u: number, w: number, foot: number, top: number, hood = false) {
  glass(f, u, w, foot, top, false);
  PARTS.into('wire', () => {
    for (const s of [-1, 1]) block(f, 'pale', u + s * (w / 2 + 0.14) - 0.16, u + s * (w / 2 + 0.14) + 0.16, foot, top, 0, 0.26);
    block(f, 'white', u - 0.06, u + 0.06, foot, top, 0.05, 0.14);
    block(f, 'white', u - w / 2, u + w / 2, foot + (top - foot) * 0.66 - 0.06, foot + (top - foot) * 0.66 + 0.06, 0.05, 0.14);
  });
  block(f, 'pale', u - w / 2 - 0.4, u + w / 2 + 0.4, top, top + 0.42, 0, hood ? 0.62 : 0.4);
  block(f, 'pale', u - w / 2 - 0.35, u + w / 2 + 0.35, foot - 0.75, foot, 0, 0.48);
}
/** An arched opening at the street: dark glass, a ring of stones, and two bars. */
export function arch(f: Face, u: number, w: number, foot: number, top: number, bars = true) {
  glass(f, u, w, foot, top, true);
  ring(f, 'pale', u, top - w / 2, w / 2, w / 2 + 0.7, 0, 0.32, 8);
  if (bars) PARTS.into('wire', () => { for (const s of [-1, 1]) block(f, 'white', u + s * w / 6 - 0.06, u + s * w / 6 + 0.06, foot, top - w / 5, 0.05, 0.16); block(f, 'white', u - w / 2, u + w / 2, top - w / 2 - 0.2, top - w / 2, 0.05, 0.2); });
}
/** A balustrade along a wall: a rail on short posts, with a dark gap that reads as its balusters. */
export function rail(f: Face, u0: number, u1: number, y: number, n: number, step = 2.2) {
  block(f, 'pale', u0, u1, y + 0.85, y + 1.02, n - 0.2, n + 0.2);
  block(f, 'pale', u0, u1, y, y + 0.16, n - 0.2, n + 0.2);
  const k = Math.max(1, Math.round((u1 - u0) / step));
  PARTS.into('wire', () => {
    for (let i = 0; i <= k; i++) block(f, 'pale', u0 + (u1 - u0) * i / k - 0.18, u0 + (u1 - u0) * i / k + 0.18, y, y + 1.1, n - 0.22, n + 0.22);
    const m = Math.round((u1 - u0) / 0.42);
    for (let i = 1; i < m; i++) block(f, 'pale', u0 + (u1 - u0) * i / m - 0.07, u0 + (u1 - u0) * i / m + 0.07, y + 0.16, y + 0.85, n - 0.07, n + 0.07);
  });
}
