// The houses behind the square, each with its own look (houses.ts): walls, roofs, windows, and shops on the streets.
import { BoxGeometry, CircleGeometry, Color, PlaneGeometry } from 'three';
import type { BufferGeometry } from 'three';
import { faces } from '../../shapes.ts';
import { nearest, within } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { BEHIND, BLOCK, MORE } from '../dims.ts';
import { lookOf, townLook } from '../houses.ts';
import type { Look, Tint } from '../houses.ts';
import { HOUSES, PLAZAS, ROADS, TOWN } from '../map.ts';
import type { Tone } from '../../../../shared/diorama/parts.js';
import { body, PARTS } from './grey.ts';

const rgb = (t: Tint) => new Color(...t);
/** Red tiles, brown tiles and dark slates. */
const TILES = [rgb([1.25, 1.15, 0.95]), rgb([0.62, 0.8, 0.85]), rgb([0.5, 0.85, 1.05])];
const DARK = rgb([0.2, 0.24, 0.27]), PALE = rgb([1.3, 1.34, 1.45]), BLACK = rgb([0.1, 0.105, 0.115]), GRAVEL = rgb([1.25, 1.22, 1.18]), LIT = ([[1, 1, 1], [0.95, 1.12, 1.35], [0.75, 0.7, 0.62], [0.4, 0.36, 0.3]] as Tint[]).map(rgb);
/** The coloured fields between the panes: orange, beige, teal and grey. */
const FIELDS = ([[1.1, 0.4, 0.24], [0.95, 0.84, 0.64], [0.5, 0.72, 0.76], [0.8, 0.82, 0.82]] as Tint[]).map(rgb);
/** The same number for the same place, 0 to 1. */
const part = (a: number, b: number) => { const s = Math.sin(a * 12.99 + b * 78.23) * 43758.5; return s - Math.floor(s); };
const SHOP = 3.4, STOREY = 3.3, NEAR = 15;

/** The houses on the block, then those of the town behind it. */
const ALL = [...HOUSES, ...TOWN];
/** The outline with only its true corners. */
const corners = (l: readonly Point[]) => l.filter((p, k) => { const a = l[(k || l.length) - 1], b = l[(k + 1) % l.length], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]]; return Math.abs(u[0] * v[1] - u[1] * v[0]) / (Math.hypot(...u) * Math.hypot(...v)) > 0.3; });
const streetAt = (p: Point) => Math.min(...ROADS.map(l => nearest(l, p).d));
const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const BOXES = ALL.map(({ line }) => { const xs = line.map(p => p[0]), zs = line.map(p => p[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]; });
/** True where another house hides the point at height y. */
const hidden = (own: number, [x, z]: Point, y: number) => ALL.some((h, i) => i !== own && h.high > y && x > BOXES[i][0] && x < BOXES[i][1] && z > BOXES[i][2] && z < BOXES[i][3] && within([x, z], h.line));

/** Turns a face so that it looks up, or away from the middle c. */
function out(q: number[][], [cx, cz]: Point) {
  const [p, r, s] = q, u = r.map((v, i) => v - p[i]), v = s.map((w, i) => w - p[i]), nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0];
  return nx * (p[0] - cx) + ny * 4 + nz * (p[2] - cz) > 0 ? q : [...q].reverse();
}
const middle = (l: readonly Point[]): Point => [l.reduce((s, p) => s + p[0], 0) / l.length, l.reduce((s, p) => s + p[1], 0) / l.length];
/** A roof with two slopes on four corners. The ridge runs along the front, which is the side from corner f. */
function gable(line: readonly Point[], f: number, eaves: number, ridge: number, { wall, tint }: Look, tiles: Color) {
  const [a, b, c, d] = [0, 1, 2, 3].map(k => line[(f + k) % 4]), m = mid(b, c), n = mid(d, a), o = middle(line), low = ([x, z]: Point) => [x, eaves, z], high = ([x, z]: Point) => [x, ridge, z];
  PARTS.add(faces([out([low(a), low(b), high(m), high(n)], o), out([low(c), low(d), high(n), high(m)], o)]), 'brick', undefined, tiles);
  PARTS.add(faces([out([low(b), low(c), high(m)], o), out([low(d), low(a), high(n)], o)]), wall, undefined, rgb(tint));
}
/** A roof that slopes up from every side to a flat top. */
function hip(line: readonly Point[], eaves: number, ridge: number, tiles: Color) {
  const o = middle(line), up = ([x, z]: Point): Point => [o[0] + (x - o[0]) * 0.42, o[1] + (z - o[1]) * 0.42];
  PARTS.add(faces(line.map((a, k) => { const b = line[(k + 1) % line.length], c = up(b), d = up(a); return out([[a[0], eaves, a[1]], [b[0], eaves, b[1]], [c[0], ridge, c[1]], [d[0], ridge, d[1]]], o); })), 'brick', undefined, tiles);
  body('road', line.map(up), ridge - 0.1, ridge + 0.02, [], [], GRAVEL);
}
/** Dresses the side from a to b of house i. off is the way out. */
function side(i: number, a: Point, b: Point, off: Point, eaves: number, l: Look) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Point = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], turn = Math.atan2(off[0], off[1]);
  const at = (s: number, d: number): Point => [a[0] + u[0] * s + off[0] * d, a[1] + u[1] * s + off[1] * d];
  if (long < 2.6 || Math.max(a[0], b[0]) < BLOCK.x0 + 0.4 || Math.max(a[1], b[1]) < BLOCK.back - BEHIND - 4 || Math.min(a[0], b[0]) > BLOCK.x1 + MORE) return;
  // From behind, the town fades away, so its far sides need no windows.
  if (i >= HOUSES.length && off[1] < -0.3) return;
  // A front looks at a street, or over the paving of the square.
  const front = (streetAt(mid(a, b)) < NEAR || PLAZAS.some(p => within(at(long / 2, 5), p))) && !hidden(i, at(long / 2, 2.5), 3), frame = l.dark ? BLACK : PALE;
  const put = (g: BufferGeometry, tone: Tone, s: number, y: number, d: number, tint?: Color) => { const [x, z] = at(s, d); PARTS.add(g.rotateY(turn).translate(x, y, z), tone, undefined, tint); };
  const box = (tone: Tone, s0: number, s1: number, y0: number, y1: number, d: number, tint?: Color) => put(new BoxGeometry(s1 - s0, y1 - y0, d + 0.04), tone, (s0 + s1) / 2, (y0 + y1) / 2, d / 2 - 0.02, tint);
  const flat = (tone: Tone, s0: number, s1: number, y0: number, y1: number, d: number, tint?: Color) => put(new PlaneGeometry(s1 - s0, y1 - y0), tone, (s0 + s1) / 2, (y0 + y1) / 2, d, tint);
  /** A pane. Behind this share of them a light burns in the dusk. */
  const pane = (s0: number, s1: number, y0: number, y1: number, d: number, share = 0.42) => { const h = part(a[0] + s0 * 3.7, a[1] + y0 * 9.3); if (h < share) flat('glow', s0, s1, y0, y1, d, LIT[Math.floor(h / share * LIT.length)]); else flat('glass', s0, s1, y0, y1, d, DARK); };
  /** A window: its frame, its glass, and n bars that part it. */
  const window = (s0: number, s1: number, y0: number, y1: number, n: number) => {
    box('cream', s0 - 0.09, s1 + 0.09, y0 - 0.12, y1 + 0.09, 0.05, frame);
    pane(s0, s1, y0, y1, 0.055);
    for (let k = 1; k <= n; k++) { const s = s0 + (s1 - s0) * k / (n + 1); flat('cream', s - 0.035, s + 0.035, y0, y1, 0.065, frame); }
  };
  if (!front) {
    // A side that nobody comes near has a few plain panes.
    const n = Math.max(1, Math.round(eaves / STOREY)), storey = eaves / n, count = Math.floor(long / 3.4), step = long / Math.max(1, count);
    for (let k = 0; k < n; k++) for (let j = 0; j < count; j++) { const s = (j + 0.5) * step, y = k * storey + 1; if (storey > 2.4 && !hidden(i, at(s, 0.9), y)) { flat('cream', s - 0.57, s + 0.57, y - 0.1, y + 1.47, 0.02, frame); pane(s - 0.5, s + 0.5, y, y + 1.4, 0.04); } }
    return;
  }
  const foot = Math.min(l.storeys ? SHOP : eaves, eaves), storey = l.storeys ? (eaves - foot - 0.25) / l.storeys : 0, bays = Math.max(1, Math.round(l.bays * Math.min(1, long / longest(i)))), step = long / bays;
  // The street floor: round windows, a shop front, or a door between windows.
  if (l.arches) for (let k = 0, n = Math.max(1, Math.round(long / 4)); k < n; k++) {
    const s = long * (k + 0.5) / n, r = Math.min(1.35, long / n * 0.4), y = Math.min(1.75, foot - r - 0.3);
    put(new CircleGeometry(r + 0.1, 20, 0, Math.PI), 'cream', s, y, 0.03, BLACK); put(new CircleGeometry(r, 20, 0, Math.PI), 'glass', s, y, 0.045, DARK); flat('cream', s - r - 0.1, s + r + 0.1, 0.7, y, 0.03, BLACK); pane(s - r, s + r, 0.8, y, 0.045, 0.8);
  } else if (l.foot) {
    const n = Math.max(1, Math.round((long - 0.6) / 3)), w = (long - 0.6) / n;
    box('cream', 0.05, long - 0.05, 0, foot - 0.12, 0.06, rgb(l.foot));
    for (let k = 0; k < n; k++) { const s = 0.3 + k * w, door = k === n >> 1; pane(s + 0.1, s + w - (door ? 1.2 : 0.1), 0.5, 2.6, 0.075, 0.8); if (door) pane(s + w - 1.05, s + w - 0.12, 0.08, 2.6, 0.075, 0.8); }
  } else for (let k = 0; k < bays; k++) { const s = (k + 0.5) * step; if (k === 0) { box('cream', s - 0.6, s + 0.6, 0, 2.75, 0.05, frame); flat('black', s - 0.5, s + 0.5, 0.05, 2.6, 0.06); } else window(s - Math.min(0.55, step * 0.32), s + Math.min(0.55, step * 0.32), 0.95, 2.65, 1); }
  for (let k = 0; k < l.storeys; k++) {
    const y0 = foot + k * storey, h = Math.min(storey - 0.85, 2.05 - 0.22 * k), y = y0 + 0.5;
    if (l.panes === 'panels') {
      // Every second field or so is a colour, and the others are glass.
      box('cream', 0.05, long - 0.05, y0 + 0.02, y0 + storey - 0.02, 0.05, rgb([0.24, 0.27, 0.3]));
      for (let j = 0; j < bays; j++) { const c = part(j * 1.7 + 3, k * 2.3 + 1); if (c < 0.62) flat('cream', j * step + 0.12, (j + 1) * step - 0.12, y0 + 0.12, y0 + storey - 0.12, 0.06, FIELDS[Math.floor(c / 0.62 * FIELDS.length)]); else pane(j * step + 0.12, (j + 1) * step - 0.12, y0 + 0.12, y0 + storey - 0.12, 0.06); }
      continue;
    }
    for (let j = 0; j < bays; j++) {
      const s = (j + 0.5) * step;
      if (hidden(i, at(s, 0.9), y)) continue;
      if (l.panes === 'tall') window(s - Math.min(0.55, step * 0.3), s + Math.min(0.55, step * 0.3), y, y + h, 1);
      else if (l.panes === 'wide') window(s - step * 0.36, s + step * 0.36, y + 0.15, y + 0.15 + Math.min(1.6, h), 2);
      else if (l.panes === 'frame') window(s - step * 0.44, s + step * 0.44, y - 0.2, y + h + 0.1, Math.max(2, Math.round(step / 1.1)));
      else for (const d of [-0.62, 0.62]) window(s + d - 0.36, s + d + 0.36, y, y + h, 0);
    }
    // A thin line marks each floor of a painted house.
    if (l.wall === 'cream' && l.panes === 'tall') box('cream', 0, long, y0 - 0.02, y0 + 0.1, 0.08, frame === PALE ? PALE : rgb(l.tint));
  }
  box('cream', 0, long, eaves - 0.3, eaves + 0.02, l.roof === 'flat' ? 0.14 : 0.32, l.wall === 'brick' ? rgb([0.8, 0.79, 0.76]) : PALE);
}
/** The longest side of house i, for the count of windows on its other sides. */
const longest = (i: number) => { const l = lines[i]; return Math.max(...l.map((p, k) => { const q = l[(k + 1) % l.length]; return streetAt(mid(p, q)) < NEAR || PLAZAS.some(z => nearest(z, mid(p, q)).d < 6) ? Math.hypot(q[0] - p[0], q[1] - p[1]) : 0; }), 5); };
const lines = ALL.map(({ line }) => { const c = corners(line); return c.length === 4 ? c : line; });
/** Builds the houses. They sink when they are in the way, so they stay out of the distance field. */
export function houses() {
  ALL.forEach(({ high }, i) => PARTS.into('back', () => {
    const line = lines[i], l = i < HOUSES.length ? lookOf(i) : townLook(i - HOUSES.length, high, longest(i)), tint = rgb(l.tint), n = line.length, area = line.reduce((s, p, k) => { const q = line[(k + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
    const sides = line.map((p, k) => streetAt(mid(p, line[(k + 1) % n]))), f = sides.indexOf(Math.min(...sides)), deep = n === 4 ? Math.hypot(line[(f + 2) % 4][0] - line[(f + 1) % 4][0], line[(f + 2) % 4][1] - line[(f + 1) % 4][1]) : 0;
    // A ridge needs four corners. Other outlines slope up from every side, and a low house has a flat roof.
    const roof = high < 6 ? 'flat' : l.roof === 'gable' && !(deep > 5 && deep < 26) ? 'hip' : l.roof, eaves = roof === 'gable' ? high - Math.min(l.rise ?? 3.4, deep * 0.3) : roof === 'hip' ? high - (l.rise ?? 2.8) : high, tiles = TILES[l.tiles ?? 1];
    body(l.wall, line, -0.05, eaves, [], [], tint);
    if (roof === 'gable') gable(line, f, eaves, high, l, tiles); else if (roof === 'hip') hip(line, eaves, high, tiles); else body('road', line, high, high + 0.06, [], [], GRAVEL);
    line.forEach((a, k) => {
      const b = line[(k + 1) % n], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = area > 0 ? 1 : -1;
      side(i, a, b, [(b[1] - a[1]) / long * s, (a[0] - b[0]) / long * s], eaves, l);
    });
    // A chimney stands on some of the slopes.
    if (roof === 'gable' && i % 3) { const [x, z] = mid(line[(f + 1) % 4], line[(f + 2) % 4]), [u, v] = mid(line[f], line[(f + 3) % 4]), t = 0.12; PARTS.add(new BoxGeometry(0.9, 1.7, 0.6).translate(x + (u - x) * t, high + 0.35, z + (v - z) * t), 'brick', undefined, rgb([0.8, 0.85, 0.85])); }
  }));
}
