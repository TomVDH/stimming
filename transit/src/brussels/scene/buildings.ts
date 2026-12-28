// The buildings with their materials, after photographs: the station's brick house, the hotel, the blue tower, and the houses on the right.
// No name and no sign stands on them.
import type { BufferGeometry } from 'three';
import { strips } from '../../shapes.ts';
import type { Point } from '../../lines.ts';
import { BLOCK } from '../dims.ts';
import { BUILDINGS } from '../map.ts';
import { DARK, part, rgb, sidesOf } from './front.ts';
import type { Front } from './front.ts';
import { body, PARTS } from './grey.ts';

type Building = typeof BUILDINGS[number];
const heightOf = ({ top: [a, b, c] }: Building) => (x: number, z: number) => a + b * x + c * z;
/** True for a side on the cut face of the block. */
const cut = ({ a, b }: Front) => Math.max(a[0], b[0]) < BLOCK.x0 + 0.4 || Math.min(a[0], b[0]) > BLOCK.x1 - 0.4 || Math.max(a[1], b[1]) < BLOCK.back + 0.4;
/** An outline that lies this much further out from its middle. */
function grown(line: readonly Point[], by: number): Point[] {
  const [x, z] = [0, 1].map(k => (Math.min(...line.map(p => p[k])) + Math.max(...line.map(p => p[k]))) / 2);
  return line.map(p => [p[0] + Math.sign(p[0] - x) * by, p[1] + Math.sign(p[1] - z) * by]);
}
const GRAVEL = rgb(1.5, 1.45, 1.38), FRAME = rgb(0.9, 0.92, 0.95);

/** The station's house: buff brick, a wide concrete roof over the pavement, and a grid of small windows over that. */
function station(b: Building, i: number) {
  const high = heightOf(b), low = Math.min(...b.line.map(p => high(...p))), [a] = b.top;
  const boxes = strips(b.line, 0, low - 0.3, 4);
  if (i === LOW) {
    // The low part is the open front with its roof.
    body('wall', b.line, -0.05, 3.7, strips(b.line, 0, 3.7, 4), [], rgb(0.55, 0.55, 0.56));
    body('pale', grown(b.line, 1.4), 3.7, 4.25, [], []);
    body('pale', b.line, 4.2, high);
    PARTS.into('wire', () => sidesOf(i).forEach(f => {
      if (f.long < 15 || f.from || cut(f)) return;
      const n = Math.round(f.long / 3.3), w = f.long / n;
      for (let k = 0; k < n; k++) { f.box('pale', k * w - 0.2, k * w + 0.2, 0.1, 3.7, 0.3); f.pane(k * w + 0.3, (k + 1) * w - 0.3, 0.5, 3.2, 0.03, 0.8); }
    }));
    return;
  }
  body('brick', b.line, -0.05, high, boxes);
  body('road', b.line, high, (x, z) => high(x, z) + 0.05, [], [], GRAVEL);
  if (a < 0 || b.line.length < 6) return;
  PARTS.into('wire', () => sidesOf(i).forEach(f => {
    if (f.long < 6 || cut(f) || f.from > a - 2) return;
    // A thin concrete edge closes the brick.
    f.box('pale', -0.12, f.long + 0.12, a - 0.18, a + 0.12, 0.14);
    if (i === HIGH && f.long > 15) {
      const y0 = 5.1, y1 = 7.3, n = Math.round((f.long - 3) / 1.15), w = (f.long - 3) / n;
      f.box('pale', 1.3, f.long - 1.3, y0 - 0.2, y1 + 0.2, 0.12);
      for (let k = 0; k < n; k++) for (const [p, q] of [[y0, 6.13], [6.27, y1]]) f.pane(1.5 + k * w + 0.09, 1.5 + (k + 1) * w - 0.09, p, q, 0.14, 0.3);
      f.box('pale', -0.2, f.long + 0.2, 8, 8.35, 0.35);
    }
    if (i === UPPER) { f.box('pale', 0.4, f.long - 0.4, a - 1.75, a - 0.45, 0.05); f.pane(0.6, f.long - 0.6, a - 1.6, a - 0.6, 0.07); }
  }));
  // The upper room has a thin flat roof that stands far out.
  if (i === UPPER) body('pale', grown(b.line, 1.3), a, a + 0.3);
}
const LOW = BUILDINGS.findIndex(b => b.part === 'station' && b.top[2] < -0.05), HIGH = BUILDINGS.findIndex(b => b.part === 'station' && b.top[0] === 12.34), UPPER = BUILDINGS.findIndex(b => b.part === 'station' && b.top[0] === 19.21);

const SLATE = rgb(0.5, 0.59, 0.74), STONE = rgb(1.05, 0.96, 0.8), SEA = rgb(0.6, 0.85, 1.15);
/** The hotel: blue-grey stone with square windows, a strip of glass, and a round corner of beige stone with windows all round. */
function hotel(b: Building, i: number) {
  const high = b.top[0], first = i === 0;
  body('zinc', b.line, -0.05, high, [], [], SLATE);
  body('road', b.line, high, high + 0.06, [], [], GRAVEL);
  if (!first) return;
  const mid: Point = [-33.2, -152], round = b.line.filter(p => p[0] > -31.9 && p[1] < -143.5 && p[1] > -160.3), n = 9, storey = (high - 9) / n;
  body('cream', round.map(([x, z]): Point => { const d = Math.hypot(x - mid[0], z - mid[1]); return [x + (x - mid[0]) / d * 0.25, z + (z - mid[1]) / d * 0.25]; }), 0, high + 1, [], [], STONE);
  sidesOf(i).forEach(f => {
    if (cut(f) || f.from > 30) return;
    if (f.a[0] > -31.9 && f.long < 3.2 && f.a[1] < -143.5) {
      if (f.a[1] < -160.3) return;
      // The round corner: high openings at its foot, and a ring of windows on each floor.
      f.pane(0.25, f.long - 0.25, 1, 7, 0.32, 0.5);
      for (let k = 0; k < n; k++) f.flat('glass', 0, f.long, 9 + k * storey + 0.9, 9 + k * storey + 2.3, 0.32, DARK);
      return;
    }
    if (f.long < 7) return;
    // Beside the round corner stands a strip of glass from the ground to the roof.
    const side = f.off[0] > 0.9, strip = side ? 10 : 0, count = Math.floor((f.long - strip - 1) / 3.6), step = (f.long - strip) / count;
    f.box('cream', strip, f.long, 0, 7.4, 0.06, rgb(1.15, 1.15, 1.15));
    if (side) for (let k = 0; k <= n; k++) { const y = k ? 9 + (k - 1) * storey : 0.4, h = k ? storey : 8.6; for (let j = 0; j < 7; j++) f.pane(j * 1.43 + 0.05, j * 1.43 + 1.36, y + 0.55, y + h - 0.1, 0.06, 0.3, SEA); }
    for (let j = 0; j < count; j++) {
      const s = strip + (j + 0.5) * step;
      for (let k = 0; k < n; k++) f.pane(s - 0.7, s + 0.7, 9 + k * storey + 0.8, 9 + k * storey + 2.3, 0.05);
      f.pane(s - 1.2, s + 1.2, 1.2, 3.1, 0.08, 0.6);
    }
  });
}
/** The glass of the tower at a height from 0 to 1. It mirrors the city low down and more of the sky higher up. own makes each pane a little different. */
const blue = (up: number, own: number) => { const k = (0.55 + 1.15 * up) * (0.93 + 0.14 * own); return rgb(0.85 * k, 1.75 * k, 2.75 * k); };
const BAND = rgb(1.05, 1.06, 1.05), LINE = rgb(0.35, 0.6, 0.85);
/** The panes of the tower with a light behind them after dusk. lamps.ts lights them. */
export const OFFICES: BufferGeometry[] = [];
/** The tower: blue glass from the ground up, with pale bands that part it. The bands are read from photographs. */
function tower(b: Building) {
  const [a, , slope] = b.top, high = heightOf(b);
  if (a < 100) {
    // The low hall beside it: pale stone, windows on each floor, and a roof of metal.
    const long = slope !== 0 || b.top[1] !== 0;
    body(long ? 'zinc' : 'cream', b.line, -0.05, high, [], [], long ? rgb(0.8, 0.84, 0.88) : rgb(0.95, 0.95, 0.93));
    if (!long) sidesOf(BUILDINGS.indexOf(b)).forEach(f => {
      if (f.long < 12 || cut(f) || f.from > 10) return;
      const n = Math.round(f.long / 3.6), w = f.long / n;
      for (let k = 0; k < n; k++) for (let y = 0.6; y + 3 < a; y += 3.6) f.pane(k * w + 0.2, (k + 1) * w - 0.2, y, y + 2.2, 0.05, 0.4);
    });
    return;
  }
  body(a > 145 ? 'zinc' : 'glass', b.line, -0.05, high, [], [], a > 145 ? undefined : LINE);
  if (a > 145) return;
  body('road', b.line, a, a + 0.1, [], [], GRAVEL);
  const storeys = 42, h = a / storeys;
  sidesOf(BUILDINGS.indexOf(b)).forEach(f => {
    const n = 13, w = f.long / n, from = f.from > 100 ? a : 0;
    for (let k = 0; k < storeys; k++) {
      const y = k * h;
      if (y < from) continue;
      for (let j = 0; j < n; j++) f.flat('glass', j * w + 0.08, (j + 1) * w - 0.08, y + 0.3, y + h, 0.06, blue(k / storeys, part(j + f.a[0], k + f.a[1])));
      // Where the bands stand: rows at both sides near the top, three short pairs, and single ones in the middle.
      const across: [number, number][] = k === storeys - 1 ? [[0, n]] : k > 34 ? [[0, 3], [n - 3, n]] : k === 34 ? [[3, n - 3]] : k === 31 || k === 30 || k === 18 || k === 17 ? [[0.4, 3], [5.5, 7.5], [n - 3, n - 0.4]] : k === 25 || k === 11 ? [[4, 9]] : [];
      // On some floors people still work: a few panes side by side are lit.
      if (!across.length && part(k, 7) < 0.45) for (let j = 0; j < n; j++) if (part((j >> 1) + f.a[0], k + f.a[1] + 5) < 0.3) OFFICES.push(f.sheet(j * w + 0.08, (j + 1) * w - 0.08, y + 0.3, y + h - 0.5, 0.09));
      for (const [p, q] of across) f.box('cream', p * w + 0.1, q * w - 0.1, y + 0.7, y + h - 0.7, 0.12, BAND);
    }
  });
}
/** The walls of the houses on the right, from south to north: cream, white, brown brick, ochre and grey plaster. */
const WALLS: [tone: 'cream' | 'brick', tint: ReturnType<typeof rgb>][] = [['cream', rgb(1, 0.95, 0.85)], ['cream', rgb(1.2, 1.2, 1.16)], ['brick', rgb(0.55, 0.42, 0.42)], ['cream', rgb(0.95, 0.8, 0.6)], ['cream', rgb(0.62, 0.64, 0.68)], ['brick', rgb(0.75, 0.45, 0.4)]];
/** A town house: a shop at its foot, high windows with a frame, a line under the roof, and dark slates. */
function house(b: Building, i: number) {
  const high = heightOf(b), slope = Math.abs(b.top[1]) + Math.abs(b.top[2]) > 0.3, low = b.top[0] < 6 && !slope, [tone, tint] = WALLS[(i * 7) % WALLS.length];
  if (b.line[0][0] < 100) {
    // The low hall by the tower has a dark flat roof over glass.
    body('wall', b.line, -0.05, (x, z) => high(x, z) - 0.6, [], [], rgb(0.5, 0.52, 0.55));
    body('steel', b.line, (x, z) => high(x, z) - 0.6, high, [], [], rgb(0.55, 0.57, 0.6));
    if (low) sidesOf(i).forEach(f => { if (f.long > 6 && f.from < 1) for (let s = 0.3; s + 2 < f.long; s += 2.2) f.pane(s, s + 2, 0.3, 4.2, 0.05, 0.7); });
    return;
  }
  body(tone, b.line, -0.05, high, [], [], tint);
  if (slope) body('brick', b.line, high, (x, z) => high(x, z) + 0.12, [], [], part(i, 3) < 0.5 ? rgb(0.24, 0.32, 0.55) : rgb(0.7, 0.42, 0.36)); else body('road', b.line, high, high(0, 0) + 0.06, [], [], GRAVEL);
  sidesOf(i).forEach(f => {
    if (f.long < 2.4 || cut(f)) return;
    const top = Math.min(high(...f.a), high(...f.b)), street = f.off[0] < -0.8 && f.from < 1, foot = 3.7, n = Math.max(1, Math.floor((top - foot - 0.3) / 3.3)), storey = (top - foot - 0.4) / n;
    if (top - f.from < 3) return;
    const bays = Math.max(1, Math.round(f.long / (street ? 2.1 : 3.2))), w = f.long / bays;
    if (street) {
      f.box('cream', 0.05, f.long - 0.05, 0, foot - 0.25, 0.08, rgb(0.42, 0.42, 0.44));
      for (let j = 0; j < bays; j++) f.pane(j * w + 0.15, (j + 1) * w - 0.15, 0.6, 2.9, 0.1, 0.8);
      f.box('cream', 0, f.long, foot - 0.25, foot, 0.2, FRAME);
      f.box('cream', 0, f.long, top - 0.35, top, 0.35, FRAME);
    }
    for (let k = 0; k < n; k++) for (let j = 0; j < bays; j++) {
      const y = foot + k * storey + 0.6, s = (j + 0.5) * w, half = Math.min(0.55, w * 0.3), h = Math.min(storey - 1, 2);
      if (h < 0.8 || y < f.from + 0.3 || !street && part(j, k + i) < 0.4) continue;
      f.box('cream', s - half - 0.1, s + half + 0.1, y - 0.12, y + h + 0.1, 0.05, FRAME);
      f.pane(s - half, s + half, y, y + h, 0.06);
    }
  });
}
/** Builds the buildings. All but the station sink when they are in the way, so they stay out of the distance field. */
export function buildings() {
  BUILDINGS.forEach((b, i) => {
    if (b.part === 'station') return station(b, i);
    PARTS.into(b.part === 'house' && b.line[0][0] > 150 ? 'right' : 'back', () => b.part === 'hotel' ? hotel(b, i) : b.part === 'tower' ? tower(b) : house(b, i));
  });
}
