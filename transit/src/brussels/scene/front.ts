// The side of a building: boxes, flat fields and panes on a wall from one point to another.
import { BoxGeometry, Color, PlaneGeometry } from 'three';
import type { BufferGeometry } from 'three';
import type { Tone } from '../../../../shared/diorama/parts.js';
import { within } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { CITY } from '../city.ts';
import { BUILDINGS } from '../map.ts';
import { PARTS } from './grey.ts';

export const rgb = (r: number, g: number, b: number) => new Color(r, g, b);
/** The same number for the same place, 0 to 1. */
export const part = (a: number, b: number) => { const s = Math.sin(a * 12.99 + b * 78.23) * 43758.5; return s - Math.floor(s); };
/** The light in a room: warm, cool, dim and dark. It shows while the lamps are on. */
const LIT = [rgb(1, 1, 1), rgb(0.95, 1.12, 1.35), rgb(0.75, 0.7, 0.62), rgb(0.4, 0.36, 0.3)];
export const DARK = rgb(0.45, 0.5, 0.52);

/** The wall from a to b. off is the way out. s runs from a, y is the height, and d the metres out from the wall. */
export function makeFront(a: Point, b: Point, off: Point) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Point = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], turn = Math.atan2(off[0], off[1]);
  const at = (s: number, d: number): Point => [a[0] + u[0] * s + off[0] * d, a[1] + u[1] * s + off[1] * d];
  const stand = (g: BufferGeometry, s: number, y: number, d: number) => { const [x, z] = at(s, d); return g.rotateY(turn).translate(x, y, z); };
  const put = (g: BufferGeometry, tone: Tone, s: number, y: number, d: number, tint?: Color) => PARTS.add(stand(g, s, y, d), tone, undefined, tint);
  /** A box that stands d out from the wall. */
  const box = (tone: Tone, s0: number, s1: number, y0: number, y1: number, d: number, tint?: Color, from = -0.04) => put(new BoxGeometry(s1 - s0, y1 - y0, d - from), tone, (s0 + s1) / 2, (y0 + y1) / 2, (d + from) / 2, tint);
  const flat = (tone: Tone, s0: number, s1: number, y0: number, y1: number, d: number, tint?: Color) => put(new PlaneGeometry(s1 - s0, y1 - y0), tone, (s0 + s1) / 2, (y0 + y1) / 2, d, tint);
  /** A flat field that belongs to no part yet. */
  const sheet = (s0: number, s1: number, y0: number, y1: number, d: number) => stand(new PlaneGeometry(s1 - s0, y1 - y0), (s0 + s1) / 2, (y0 + y1) / 2, d);
  /** A pane of glass. In this share of them a light burns in the dusk. */
  const pane = (s0: number, s1: number, y0: number, y1: number, d: number, share = 0.35, tint = DARK) => { const h = part(a[0] + s0 * 3.7, a[1] + y0 * 9.3); if (h < share) flat('glow', s0, s1, y0, y1, d, LIT[Math.floor(h / share * LIT.length)]); else flat('glass', s0, s1, y0, y1, d, tint); };
  return { long, at, box, flat, pane, sheet, off, a, b };
}
export type Front = ReturnType<typeof makeFront>;
const ALL = [...BUILDINGS, ...CITY], BOXES = ALL.map(({ line }) => { const xs = line.map(p => p[0]), zs = line.map(p => p[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]; });
/** The sides of building i, each with the height where it comes free of the houses beside it. The houses of the city come after those of the block. */
export function sidesOf(i: number): (Front & { from: number })[] {
  const { line } = ALL[i], n = line.length, s = line.reduce((v, p, k) => { const q = line[(k + 1) % n]; return v + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1;
  return line.map((a, k) => {
    const b = line[(k + 1) % n], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, f = makeFront(a, b, [(b[1] - a[1]) / long * s, (a[0] - b[0]) / long * s]), m = f.at(f.long / 2, 0.6);
    return { ...f, from: Math.max(0, ...ALL.map((o, j) => j !== i && m[0] > BOXES[j][0] && m[0] < BOXES[j][1] && m[1] > BOXES[j][2] && m[1] < BOXES[j][3] && within(m, o.line) ? o.top[0] + o.top[1] * m[0] + o.top[2] * m[1] : 0)) };
  });
}
