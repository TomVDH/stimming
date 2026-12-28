// The roofs over the tracks: the old arched hall, the flat roofs beside it, and the glass peaks between it and the curve.
import { BoxGeometry } from 'three';
import { within } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { faces } from '../../shapes.ts';
import { DECK, HALL, inHall, PEAKS, RAIL, toTrack } from '../dims.ts';
import { PLATFORMS, ROOFS, SIDE_ROOF } from '../map.ts';
import { band, bar, body, column, PARTS, post, shut } from './grey.ts';
import type { Tone } from './grey.ts';

// The arch in steps, and how far along the hall its south end runs on the block.
const N = 20, FAR = HALL.every * 9 + 0.6, TURN = Math.atan2(HALL.along[1], HALL.along[0]);
/** A point of the arch: k steps from the cathedral's side, r metres out from its inside. */
const arch = (k: number, r = 0): [w: number, y: number] => { const t = Math.PI * k / N; return [-Math.cos(t) * (HALL.half + r), HALL.foot + Math.sin(t) * (HALL.rise + r)]; };
const at = (s: number, [w, y]: [number, number]) => { const [x, z] = inHall(s, w); return [x, y, z]; };
/** Both sides of each face, for glass that shows from within too. */
const both = (quads: number[][][]) => quads.flatMap(q => [q, [...q].reverse()]);
/** A bar along the hall. */
function along(tone: Tone, w: number, y: number, thick: number) {
  const [x, z] = inHall(FAR / 2, w);
  PARTS.add(new BoxGeometry(FAR, thick, thick).rotateY(-TURN).translate(x, y, z), tone);
}
/** Builds the old hall: steel ribs, glass along its top, sheet on its shoulders, and a glazed wall at its south end. */
export function hall() {
  const { every, half, foot } = HALL, steps = Array.from({ length: N }, (_, k) => k), GLASS = [5, 14];
  for (let s = 0.3; s < FAR; s += every) {
    // A rib has an outer and an inner bar, and a zigzag between them.
    for (const [r0, r1, wide] of [[-0.35, 0, 0.5], [-1.9, -1.6, 0.4]]) PARTS.add(faces(steps.flatMap(k => {
      const [a, b, c, d] = [arch(k, r0), arch(k + 1, r0), arch(k + 1, r1), arch(k, r1)], p = s - wide / 2, q = s + wide / 2;
      return [[at(p, a), at(p, b), at(p, c), at(p, d)], [at(q, a), at(q, d), at(q, c), at(q, b)], [at(p, a), at(q, a), at(q, b), at(p, b)], [at(p, d), at(p, c), at(q, c), at(q, d)]];
    })), 'steel');
    for (const k of steps) { const [a, b] = k % 2 ? [arch(k, -0.2), arch(k + 1, -1.7)] : [arch(k, -1.7), arch(k + 1, -0.2)]; bar('steel', inHall(s, a[0]), inHall(s, b[0]), a[1], b[1], 0.2, 0.2); }
    for (const w of [-half, half]) post('steel', ...inHall(s, w), TURN, 1.2, 0.8, DECK.top, foot + 0.4);
  }
  for (const k of steps.slice(1)) { const [w, y] = arch(k, -0.2); along('steel', w, y, 0.24); }
  const skin = (k: number) => [at(0, arch(k, 0.05)), at(0, arch(k + 1, 0.05)), at(FAR, arch(k + 1, 0.05)), at(FAR, arch(k, 0.05))];
  const clear = steps.filter(k => k >= GLASS[0] && k <= GLASS[1]);
  PARTS.into('pane', () => PARTS.add(faces(both(clear.map(skin))), 'glass'));
  PARTS.add(faces(both(steps.filter(k => !clear.includes(k)).map(skin))), 'zinc');
  // The end wall: glass over the trains, with upright bars.
  const sill = foot + 7.5, top = (w: number) => foot + HALL.rise * Math.sqrt(Math.max(0, 1 - (w / half) ** 2)), edge = half * Math.sqrt(1 - ((sill - foot) / HALL.rise) ** 2), line = Array.from({ length: 25 }, (_, i) => -edge + 2 * edge * i / 24);
  PARTS.into('pane', () => PARTS.add(faces(both(line.slice(1).map((b, i) => { const a = line[i]; return [at(0, [a, sill]), at(0, [b, sill]), at(0, [b, top(b)]), at(0, [a, top(a)])]; }))), 'glass'));
  line.slice(1, -1).forEach((w, i) => post('steel', ...inHall(0, w), TURN, 0.25, i % 4 === 3 ? 0.4 : 0.18, sill, top(w)));
  bar('steel', inHall(0, -edge), inHall(0, edge), sill, sill, 0.7, 0.8);
  bar('steel', inHall(0, -edge * 0.8), inHall(0, edge * 0.8), sill + 7, sill + 7, 0.3, 0.3);
}
/** A flat glass roof on steel bars, from w0 at the hall to w1 at the viaduct's edge. */
function wing(w0: number, w1: number) {
  const [y0, y1] = [RAIL + 8.6, RAIL + 6.8];
  PARTS.into('pane', () => PARTS.add(faces(both([[at(-2, [w0, y0]), at(-2, [w1, y1]), at(FAR, [w1, y1]), at(FAR, [w0, y0])]])), 'glass'));
  for (let s = 0.3; s < FAR; s += HALL.every / 2) bar('steel', inHall(s, w0), inHall(s, w1), y0, y1, 0.2, 0.3);
  for (let s = 0.3; s < FAR; s += HALL.every) post('steel', ...inHall(s, w1 - Math.sign(w1) * 0.6), TURN, 0.3, 0.3, DECK.top, y1);
  along('steel', w1, y1 - 0.1, 0.35);
}
/** Builds the roofs beside the hall, and the one over the S-Bahn. */
export function sideRoofs() {
  wing(-HALL.half - 0.5, -HALL.half - 11);
  wing(HALL.half + 0.5, HALL.half + 14.5);
  const y = RAIL + 4.9;
  body('zinc', SIDE_ROOF, y, y + 0.35);
  band('steel', shut(SIDE_ROOF), -0.1, 0.1, y - 0.3, y + 0.1, false);
  const s = PLATFORMS.find(p => p.tracks.startsWith('10'))!;
  for (let x = -136; x < -54; x += 9) {
    const zs = Array.from({ length: 260 }, (_, i) => -45 + i * 0.4).filter(z => within([x, z], s.line) && within([x, z], SIDE_ROOF));
    if (zs.length > 3) column('steel', x, (zs[0] + zs[zs.length - 1]) / 2, 0.18, RAIL + s.high, y);
  }
}
/** Builds the glass peaks: fields that rise from their corners to one point, on columns that branch. */
export function peaks() {
  const { long, wide, start, first, rows, columns, low, side, peak } = PEAKS, h = long / 2, g = wide / 2, fields: [number, number][] = [], feet = new Map<string, [number, number]>(), panes: number[][][] = [];
  for (let i = 0; i < rows; i++) for (let k = 0; k < columns; k++) {
    const s = start - long * (i + 0.5), w = first + wide * (k + 0.5);
    if (!within(inHall(s, w), ROOFS)) continue;
    fields.push([s, w]);
    const ring: [number, number, number][] = [[-h, -g, low], [0, -g, side], [h, -g, low], [h, 0, side], [h, g, low], [0, g, side], [-h, g, low], [-h, 0, side]];
    ring.forEach(([a, b, y], n) => {
      const [c, d, e] = ring[(n + 1) % 8], p: Point = inHall(s + a, w + b), q: Point = inHall(s + c, w + d);
      panes.push([at(s, [w, peak]), at(s + a, [w + b, y]), at(s + c, [w + d, e])]);
      bar('steel', p, q, y, e, 0.22, 0.26);
      bar('steel', p, inHall(s, w), y, peak, n % 2 ? 0.14 : 0.2, 0.2);
      if (!(n % 2)) feet.set(`${s + a},${w + b}`, [s + a, w + b]);
    });
  }
  PARTS.into('pane', () => PARTS.add(faces(both(panes)), 'glass'));
  // Each column stands on the nearest platform, clear of the trains, and leans on to its corner.
  for (const [s, w] of feet.values()) {
    const spots = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5].map(d => inHall(s, w + d)).filter(p => toTrack(p) > 1.9 && PLATFORMS.some(l => within(p, l.line)));
    if (!spots.length) continue;
    const [x, z] = spots[0], top = inHall(s, w);
    column('pale', x, z, 0.3, RAIL + 0.76, low - 2.4);
    PARTS.add(faces(limb([x, low - 2.5, z], [top[0], low, top[1]], 0.22)), 'pale');
    // It branches to the sides of the fields that it carries.
    for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) if (fields.some(([m, n]) => Math.abs(s + a - m) < h + 0.1 && Math.abs(w + b - n) < g + 0.1)) { const q = inHall(s + a, w + b); PARTS.add(faces(limb([x, low - 2.5, z], [q[0], low + (side - low) * 0.4, q[1]], 0.12)), 'pale'); }
  }
}
/** A square bar between any two points. */
function limb(a: number[], b: number[], r: number): number[][][] {
  const d = b.map((v, i) => v - a[i]), flat = Math.hypot(d[0], d[2]), long = Math.hypot(...d), u = flat > 0.01 ? [-d[2] / flat, 0, d[0] / flat] : [1, 0, 0];
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]].map(k => k / long);
  const ring = (p: number[]) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([m, n]) => p.map((k, i) => k + (u[i] * m + v[i] * n) * r)), [p, q] = [ring(a), ring(b)];
  return [0, 1, 2, 3].flatMap(i => both([[p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i]]]));
}
