// Who stands in the place, to show its size. No three.js here.
import type { Person } from '../../../shared/diorama/crowd.js';
import { within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { DECK, DEEP, HALL, lineAt, lowOf, STREET } from './dims.ts';
import type { Level } from './dims.ts';
import { BLOCK, PLATFORMS, STANDS, STREETS } from './map.ts';

const part = (i: number, k: number) => { const s = Math.sin(i * 12.99 + k * 78.23) * 43758.5; return s - Math.floor(s); };
/** A place inside an outline, a little off its edge. */
function inside(line: readonly Point[], i: number, x0: number = BLOCK.x0 + 1, x1: number = BLOCK.x1 - 1): Point | null {
  const [xs, zs] = [0, 1].map(k => line.map(p => p[k])), lo = Math.max(x0, Math.min(...xs)), hi = Math.min(x1, Math.max(...xs)), a = Math.min(...zs), b = Math.max(...zs);
  for (let t = 0; t < 40; t++) {
    const p: Point = [lo + (hi - lo) * part(i, 11 + t), a + (b - a) * part(i, 61 + t)];
    if ([[0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]].every(([u, v]) => within([p[0] + u, p[1] + v], line))) return p;
  }
  return null;
}
const SQUARES = STREETS.filter(s => s.kind === 'square'), OUT = PLATFORMS.filter(p => +p.tracks.split(', ')[1] > 2);
/** The height of the floor on a platform under the street: the metro's side is high, and the tram's side low. */
export const standY = (level: Level, p: Point) => lineAt(level, p) === 'metro' ? DEEP[level] : lowOf(level);
/** Puts count people on the platforms, in the covered street, on the squares and under the street. */
export function standers(count: number): Person[] {
  return Array.from({ length: count }, (_, i) => {
    const way = part(i, 3) * Math.PI * 2, where = i % 6;
    let at: Point | null, y: number = STREET.walk;
    if (where < 2) { at = inside(OUT[Math.floor(part(i, 1) * OUT.length)].line, i, BLOCK.x0 + 1, 20); y = DECK.platform; } else if (where === 2) at = inside(SQUARES[Math.floor(part(i, 1) * SQUARES.length)].line, i);
    else if (where === 3) at = [part(i, 1) < 0.5 ? -15.6 + 1.6 * part(i, 2) : -7.4 + 1.8 * part(i, 2), -38 + 53 * part(i, 5)];
    else if (where === 4) { const s = STANDS[Math.floor(part(i, 1) * STANDS.length)]; at = inside(s.line, i); if (at) y = standY(s.level, at); } else { at = [-28 + 22 * part(i, 1), 40 + 38 * part(i, 2)]; y = HALL; }
    if (!at) { at = [40 + 80 * part(i, 7), 32 + 10 * part(i, 8)]; y = STREET.walk; }
    return { x: at[0], y, z: at[1], dx: Math.cos(way), dz: Math.sin(way), size: 0.92 + 0.12 * part(i, 4), build: i % 3, pose: [0, 0, 1, 2, 0][Math.floor(part(i, 5) * 5)], seed: part(i, 6), ph: 0, gait: 0, state: 'wait', seen: 1 } as unknown as Person;
  });
}
