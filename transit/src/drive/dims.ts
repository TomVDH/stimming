// The strip's heights and sizes, in metres. No three.js here. map.ts holds what comes from the map.
import { fine, within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, CROSS, HOUSES, LAND } from './map.ts';

export { BLOCK, LAND };
/** Nothing lies under this height, and nothing stands over the other one. */
export const BASE = -4, TOP = 36;
/** The top of a road over the ground, and how deep the soil goes. */
export const ROAD = 0.06, SOIL = 4;
/** The height of the ground. Over the Drive and its pavements it changes along x alone. */
export function ground(x: number, z: number): number {
  const { x0, step, z: rows, high } = LAND, n = high[0].length, u = Math.min(n - 1.001, Math.max(0, (x - x0) / step)), i = Math.floor(u), s = u - i;
  let k = rows.findIndex(v => v >= z);
  if (k < 1) k = k ? rows.length - 1 : 1;
  const t = Math.min(1, Math.max(0, (z - rows[k - 1]) / (rows[k] - rows[k - 1]))), at = (r: number) => high[r][i] * (1 - s) + high[r][i + 1] * s;
  return at(k - 1) * (1 - t) + at(k) * t;
}
/** The Drive's own height at x. */
export const street = (x: number) => ground(x, 0);
/** The lowest and the highest ground under an outline. */
export function stands(line: readonly Point[]): [number, number] {
  const spots = fine([...line, line[0]], 3), xs = line.map(p => p[0]), zs = line.map(p => p[1]);
  for (let x = Math.min(...xs); x < Math.max(...xs); x += 3) for (let z = Math.min(...zs); z < Math.max(...zs); z += 3) if (within([x, z], line)) spots.push([x, z]);
  const all = spots.map(p => ground(...p));
  return [Math.min(...all), Math.max(...all)];
}
/** The street: half its roadway, the far side of its pavement, and the pavement's height. */
export const STREET = { half: 7.6, pave: 11.6, kerb: 0.15 };
/** The lanes of the street, by their middle. Cars keep right: east of the middle they drive north. */
export const LANES = { inner: 1.8, outer: 5.2 };
/** The roads run on past the block by this much, and fade there. */
export const MORE = 45;
/** Where the pavement is cut by a cross street, on one side of the Drive: from x to x. */
export const gaps = (side: 'west' | 'east'): [number, number][] => CROSS.flatMap(({ [side]: at, wide, open }): [number, number][] => open ? [open[side]] : at === null ? [] : [[at - wide / 2, at + wide / 2]]).sort((a, b) => a[0] - b[0]);
/** How far from the middle of the Drive the nearest house stands, on one side between two places. */
export function clear(side: 'west' | 'east', a: number, b: number): number {
  const s = side === 'east' ? 1 : -1;
  return Math.min(...HOUSES.filter(({ line }) => line[0][1] * s > 0 && line.some(p => p[0] > a) && line.some(p => p[0] < b)).flatMap(({ line }) => line.map(p => p[1] * s)));
}
/** The pieces between the gaps. */
export function kerbs(side: 'west' | 'east'): [number, number][] {
  const out: [number, number][] = [];
  let from = BLOCK.x0;
  for (const [a, b] of gaps(side)) { if (a > from) out.push([from, a]); from = Math.max(from, b); }
  if (from < BLOCK.x1) out.push([from, BLOCK.x1]);
  return out;
}
/** An outline drawn in by some metres on every side. */
export function inset(line: readonly Point[], by: number): Point[] {
  const turn = Math.sign(line.reduce((s, [x, z], i) => { const [u, w] = line[(i + 1) % line.length]; return s + x * w - u * z; }, 0));
  return line.map((p, i) => {
    const a = line[(i || line.length) - 1], b = line[(i + 1) % line.length], n = ([u, w]: Point, [x, z]: Point) => { const d = Math.hypot(x - u, z - w); return [-(z - w) / d * turn, (x - u) / d * turn]; };
    const m = n(a, p), q = n(p, b), k = by / Math.max(0.3, 1 + m[0] * q[0] + m[1] * q[1]);
    return [p[0] + (m[0] + q[0]) * k, p[1] + (m[1] + q[1]) * k];
  });
}
/** The part of an outline on one side of a line across x or z: over a limit, or under it. */
export function part(line: readonly Point[], k: 0 | 1, limit: number, side: 1 | -1): Point[] {
  const inside = (p: Point) => (p[k] - limit) * side >= 0;
  return line.flatMap((p, i) => {
    const a = line[(i || line.length) - 1], t = (limit - a[k]) / (p[k] - a[k]), cut: Point[] = inside(a) !== inside(p) ? [[a[0] + (p[0] - a[0]) * t, a[1] + (p[1] - a[1]) * t]] : [];
    return inside(p) ? [...cut, p] : cut;
  });
}
const steps = (a: number, b: number, step: number) => { const n = Math.max(1, Math.round((b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
/** The land goes by tiles: their edges along x, and along z on the two sides of the Drive. */
export const TILES = { x: steps(BLOCK.x0, BLOCK.x1, 4), z: [steps(BLOCK.back, -STREET.half, 6), steps(STREET.half, BLOCK.front, 6)] };
/** An outline cut into the pieces that lie on one tile each, so that a flat sheet follows the hill. */
export function tiled(line: readonly Point[]): Point[][] {
  const xs = line.map(p => p[0]), out: Point[][] = [], rows = [...TILES.z[0], ...TILES.z[1]];
  for (let i = 0; i + 1 < TILES.x.length; i++) {
    const [a, b] = [TILES.x[i], TILES.x[i + 1]];
    if (b <= Math.min(...xs) || a >= Math.max(...xs)) continue;
    const strip = part(part(line, 0, a, 1), 0, b, -1);
    for (let k = 0; k + 1 < rows.length; k++) { const piece = part(part(strip, 1, rows[k], 1), 1, rows[k + 1], -1); if (piece.length > 2) out.push(piece); }
  }
  return out;
}
/** The turn in degrees that takes a bearing to the other side of the street, the short way. It keeps the same way along the street. */
export const across = (az: number) => ((180 - 2 * az) % 360 + 540) % 360 - 180;
