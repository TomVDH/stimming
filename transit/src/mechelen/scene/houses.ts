// The houses behind the square: brick and painted walls, tiled roofs, windows, and shops on the streets.
// The outlines and the heights come from the map (map.ts). The looks are guesses after photographs of the row. No names.
import { BoxGeometry, Color, PlaneGeometry } from 'three';
import { faces } from '../../shapes.ts';
import { nearest, within } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { BLOCK } from '../dims.ts';
import { HOUSES, ROADS } from '../map.ts';
import type { Tone } from '../../../../shared/diorama/parts.js';
import { body, PARTS } from './grey.ts';

const rgb = (r: number, g: number, b: number) => new Color(r, g, b);
/** A wall: its tone and its tint. Every second or third house in a row is painted. */
const WALLS: [Tone, Color][] = [
  ['cream', rgb(1.02, 1.02, 1.05)], ['brick', rgb(1, 1, 1)], ['brick', rgb(1.05, 1.5, 1.6)], ['cream', rgb(0.98, 0.9, 0.72)], ['brick', rgb(0.72, 0.78, 0.85)],
  ['cream', rgb(0.72, 0.75, 0.8)], ['brick', rgb(1.25, 1.75, 1.75)], ['cream', rgb(0.95, 0.68, 0.66)], ['brick', rgb(0.9, 1.15, 1.2)], ['cream', rgb(0.86, 0.87, 0.84)],
];
/** Red tiles, brown tiles and dark slates. */
const TILES = [rgb(1.25, 1.15, 0.95), rgb(0.62, 0.8, 0.85), rgb(0.5, 0.85, 1.05)];
const SHOPS: [Tone, Color][] = [['black', rgb(1, 1, 1)], ['blue', rgb(0.6, 0.7, 0.6)], ['green', rgb(0.5, 0.55, 0.5)], ['red', rgb(0.55, 0.5, 0.5)], ['white', rgb(0.9, 0.9, 0.9)], ['steel', rgb(0.8, 0.8, 0.8)]];
const DARK = rgb(0.2, 0.24, 0.27), LIT = [rgb(1, 1, 1), rgb(0.95, 1.12, 1.35), rgb(0.75, 0.7, 0.62), rgb(0.4, 0.36, 0.3)];
/** The same number for the same place, 0 to 1. */
const part = (a: number, b: number) => { const s = Math.sin(a * 12.99 + b * 78.23) * 43758.5; return s - Math.floor(s); };
const STOREY = 3.3, SHOP = 3.4, PANE = { wide: 1.05, high: 1.75, every: 2.5, sill: 0.8 };
/** A street this near to a front gives it shops. */
const NEAR = 15;

/** The outline with only its true corners. */
const corners = (l: readonly Point[]) => l.filter((p, k) => { const a = l[(k || l.length) - 1], b = l[(k + 1) % l.length], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]]; return Math.abs(u[0] * v[1] - u[1] * v[0]) / (Math.hypot(...u) * Math.hypot(...v)) > 0.3; });
const streetAt = (p: Point) => Math.min(...ROADS.map(l => nearest(l, p).d));
const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const BOXES = HOUSES.map(({ line }) => { const xs = line.map(p => p[0]), zs = line.map(p => p[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]; });
/** True where another house hides the point at height y. */
const hidden = (own: number, [x, z]: Point, y: number) => HOUSES.some((h, i) => i !== own && h.high > y && x > BOXES[i][0] && x < BOXES[i][1] && z > BOXES[i][2] && z < BOXES[i][3] && within([x, z], h.line));

/** A roof with two slopes on four corners. The ridge runs along the front, which is the side from corner f. */
function gable(line: readonly Point[], f: number, eaves: number, ridge: number, wall: [Tone, Color], tiles: Color) {
  const [a, b, c, d] = [0, 1, 2, 3].map(k => line[(f + k) % 4]), m = mid(b, c), n = mid(d, a), low = ([x, z]: Point) => [x, eaves, z], high = ([x, z]: Point) => [x, ridge, z];
  const cx = (a[0] + b[0] + c[0] + d[0]) / 4, cz = (a[1] + b[1] + c[1] + d[1]) / 4;
  /** Turns a face so that it looks out and up. */
  const out = (q: number[][]) => {
    const [p, r, s] = q, u = r.map((v, i) => v - p[i]), v = s.map((w, i) => w - p[i]), nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0];
    return nx * (p[0] - cx) + ny * 4 + nz * (p[2] - cz) > 0 ? q : [...q].reverse();
  };
  PARTS.add(faces([out([low(a), low(b), high(m), high(n)]), out([low(c), low(d), high(n), high(m)])]), 'brick', undefined, tiles);
  PARTS.add(faces([out([low(b), low(c), high(m)]), out([low(d), low(a), high(n)])]), wall[0], undefined, wall[1]);
}
/** Dresses the side from a to b: windows on each storey, and a shop at the foot where a street is near. */
function side(i: number, a: Point, b: Point, out: Point, eaves: number, painted: boolean) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Point = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], turn = Math.atan2(out[0], out[1]);
  const at = (s: number, d: number): Point => [a[0] + u[0] * s + out[0] * d, a[1] + u[1] * s + out[1] * d];
  if (long < 2.6 || Math.max(a[0], b[0]) < BLOCK.x0 + 0.4 || Math.max(a[1], b[1]) < BLOCK.back + 0.4) return;
  const street = streetAt(mid(a, b)) < NEAR && !hidden(i, at(long / 2, 2.5), 3), frame: Tone = 'cream', white = painted && part(i, 3) < 0.4 ? rgb(0.35, 0.36, 0.38) : rgb(1.05, 1.05, 1.08);
  const box = (tone: Tone, s0: number, s1: number, y0: number, y1: number, d: number, tint?: Color) => { const [x, z] = at((s0 + s1) / 2, d / 2 - 0.02); PARTS.add(new BoxGeometry(s1 - s0, y1 - y0, d + 0.04).rotateY(turn).translate(x, (y0 + y1) / 2, z), tone, undefined, tint); };
  const flat = (tone: Tone, s0: number, s1: number, y0: number, y1: number, d: number, tint?: Color) => { const [x, z] = at((s0 + s1) / 2, d); PARTS.add(new PlaneGeometry(s1 - s0, y1 - y0).rotateY(turn).translate(x, (y0 + y1) / 2, z), tone, undefined, tint); };
  /** A pane. Behind this share of them a light burns in the dusk. */
  const pane = (s0: number, s1: number, y0: number, y1: number, d: number, share: number) => { const h = part(a[0] + s0 * 3.7, a[1] + y0 * 9.3); if (h < share) flat('glow', s0, s1, y0, y1, d, LIT[Math.floor(h / share * LIT.length)]); else flat('glass', s0, s1, y0, y1, d, DARK); };
  const sells = street && long > 3.6 && eaves > 5.5, foot = sells ? SHOP : 0.2, n = Math.max(1, Math.round((eaves - foot) / STOREY)), storey = (eaves - foot) / n;
  if (sells) {
    const [tone, tint] = SHOPS[Math.floor(part(i, 7) * SHOPS.length)], count = Math.max(1, Math.round((long - 0.8) / 3.2)), wide = (long - 0.8) / count;
    box('black', 0.35, long - 0.35, 0, 2.75, 0.06);
    for (let k = 0; k < count; k++) { const s = 0.4 + k * wide, door = k === count >> 1; pane(s + 0.08, s + wide - (door ? 1.15 : 0.08), 0.45, 2.65, 0.07, 0.8); if (door) pane(s + wide - 1.05, s + wide - 0.1, 0.1, 2.65, 0.07, 0.8); }
    box(tone, 0.3, long - 0.3, 2.75, 3.25, 0.16, tint);
  }
  const count = Math.floor((long - 0.7) / PANE.every), step = long / Math.max(1, count);
  for (let k = 0; k < n; k++) for (let j = 0; j < count; j++) {
    const s = (j + 0.5) * step, y = foot + k * storey + PANE.sill, top = Math.min(y + PANE.high, foot + (k + 1) * storey - 0.35), w = PANE.wide / 2;
    if (top - y < 0.7 || hidden(i, at(s, 0.9), y)) continue;
    // A side that nobody comes near has plain panes.
    if (street) { box(frame, s - w - 0.1, s + w + 0.1, y - 0.14, top + 0.1, 0.05, white); pane(s - w, s + w, y, top, 0.055, 0.42); flat(frame, s - 0.035, s + 0.035, y, top, 0.065, white); }
    else { flat(frame, s - w - 0.07, s + w + 0.07, y - 0.1, top + 0.07, 0.02, white); pane(s - w, s + w, y, top, 0.04, 0.42); }
  }
  if (street) box(frame, 0, long, eaves - 0.3, eaves + 0.02, 0.3, white);
}
/** Builds the houses. They sink when they are in the way, so they stay out of the distance field. */
export function houses() {
  HOUSES.forEach(({ high, line }, i) => PARTS.into('back', () => {
    const wall = WALLS[(i * 7 + Math.floor(part(i, 1) * 3)) % WALLS.length], four = corners(line), area = line.reduce((s, p, k) => { const q = line[(k + 1) % line.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
    const sides = four.map((p, k) => streetAt(mid(p, four[(k + 1) % four.length]))), f = sides.indexOf(Math.min(...sides)), deep = four.length === 4 ? Math.hypot(four[(f + 2) % 4][0] - four[(f + 1) % 4][0], four[(f + 2) % 4][1] - four[(f + 1) % 4][1]) : 0;
    // Only a small house with four corners has slopes. The others have a flat roof with a low edge.
    const slopes = deep > 5 && deep < 17 && high > 6, eaves = slopes ? high - Math.min(3.6, deep * 0.32) : high;
    if (slopes) { body(wall[0], four, -0.05, eaves, [], [], wall[1]); gable(four, f, eaves, high, wall, TILES[Math.floor(part(i, 5) * TILES.length)]); } else {
      body(wall[0], line, -0.05, high, [], [], wall[1]);
      body('road', line, high, high + 0.06, [], [], rgb(1.25, 1.22, 1.18));
    }
    const l = slopes ? four : line;
    l.forEach((a, k) => {
      const b = l[(k + 1) % l.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = area > 0 ? 1 : -1;
      side(i, a, b, [(b[1] - a[1]) / long * s, (a[0] - b[0]) / long * s], eaves, wall[0] === 'cream');
    });
    // A chimney stands on each second roof.
    if (slopes && i % 2) { const [x, z] = mid(four[(f + 1) % 4], four[(f + 2) % 4]), [u, v] = mid(four[f], four[(f + 3) % 4]), t = 0.12; PARTS.add(new BoxGeometry(0.9, 1.7, 0.6).translate(x + (u - x) * t, high + 0.35, z + (v - z) * t), 'brick', undefined, rgb(0.8, 0.85, 0.85)); }
  }));
}
