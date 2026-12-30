// The city behind the block: its ground, its houses and its trees, from the map. It fades into the dark, and from behind it does not show (cut.ts).
// The outlines and the heights are true. The walls, the windows and the roofs' colours are guesses.
import { BoxGeometry } from 'three';
import { makeTrees } from '../../../../shared/diorama/trees.js';
import { BEHIND, CITY, CITY_STREETS, CITY_TREES } from '../city.ts';
import { BASE, BLOCK, MORE, STREET } from '../dims.ts';
import { BUILDINGS } from '../map.ts';
import { part, rgb, sidesOf } from './front.ts';
import { LOOK } from './ground.ts';
import { body, PARTS } from './grey.ts';

const { x0, x1, back } = BLOCK, FAR = back - BEHIND - 6;
/** The walls: cream, white, ochre and grey plaster, and red, brown and yellow brick. */
const WALLS: [tone: 'cream' | 'brick', tint: ReturnType<typeof rgb>][] = [['cream', rgb(1, 0.95, 0.85)], ['brick', rgb(0.75, 0.46, 0.4)], ['cream', rgb(1.15, 1.14, 1.1)], ['brick', rgb(0.6, 0.45, 0.42)], ['cream', rgb(0.92, 0.82, 0.66)], ['brick', rgb(1, 0.9, 0.7)], ['cream', rgb(0.68, 0.69, 0.72)]];
const STONE = rgb(0.98, 0.96, 0.92), SLATE = rgb(0.24, 0.3, 0.45), TILE = rgb(0.66, 0.4, 0.34), GRAVEL = rgb(1.35, 1.32, 1.26), FRAME = rgb(0.88, 0.9, 0.92), DUST = rgb(1.25, 1.42, 1.45);
type Roof = typeof CITY[number];
const heightOf = ({ top: [a, b, c] }: Roof) => (x: number, z: number) => a + b * x + c * z;
/** The middle of an outline. */
const middle = ({ line }: Roof) => [0, 1].map(k => line.reduce((s, p) => s + p[k], 0) / line.length);
/** True for the long offices along the tracks, on the left. */
const office = (r: Roof) => { const [x, z] = middle(r); return r.part === 'house' && x < -36 && z > -275; };

/** Lays the soil, and the streets on it. */
function ground() {
  PARTS.into('big', () => {
    PARTS.box('soil', x0, x1, BASE, -0.3, FAR, back);
    // Past the sides only a crust lies, as under the streets there.
    PARTS.add(new BoxGeometry(x1 - x0 + 2 * MORE, 0.4, back - FAR).translate((x0 + x1) / 2, -0.28, (FAR + back) / 2), 'soil', undefined, DUST);
    for (const { kind, line, holes = [] } of CITY_STREETS) { const [tone, high, tint] = LOOK[kind]; body(tone, line, -0.2, high, [], holes, tint); }
  });
}
/** One roof with the walls under it, and the windows on the sides that the block can see. */
function house(r: Roof, i: number) {
  const high = heightOf(r), slope = Math.abs(r.top[1]) + Math.abs(r.top[2]) > 0.2, [mx, mz] = middle(r), own = part(Math.round(mx / 9), Math.round(mz / 9)), long = office(r);
  const [tone, tint] = long || r.part !== 'house' ? ['cream' as const, STONE] : WALLS[Math.floor(own * WALLS.length)];
  body(tone, r.line, -0.05, high, [], [], tint);
  if (slope) body('brick', r.line, high, (x, z) => high(x, z) + 0.12, [], [], own < 0.6 ? SLATE : TILE); else body('road', r.line, high, high(mx, mz) + 0.08, [], [], GRAVEL);
  sidesOf(BUILDINGS.length + i).forEach(f => {
    const top = Math.min(high(...f.a), high(...f.b));
    // From behind, the city fades away, so its far sides need no windows.
    if (f.long < 2.6 || f.off[1] < -0.3 || top - f.from < 3 || Math.max(f.a[1], f.b[1]) > back - 0.4 || Math.max(f.a[1], f.b[1]) < FAR + 1) return;
    if (long) {
      // The offices have one strip of glass on each floor, parted by piers.
      const n = Math.max(1, Math.round(top / 3.7)), h = top / n, bays = Math.max(1, Math.round(f.long / 5.4)), w = f.long / bays;
      for (let k = 0; k < n; k++) for (let j = 0; j < bays; j++) if (k * h + 0.9 > f.from) f.pane(j * w + 0.3, (j + 1) * w - 0.3, k * h + 0.9, k * h + h - 0.7, 0.05, 0.3);
      return;
    }
    const foot = 3.6, n = Math.max(1, Math.floor((top - foot - 0.2) / 3.2)), storey = (top - foot - 0.3) / n, bays = Math.max(1, Math.round(f.long / 2.5)), w = f.long / bays;
    if (f.from < 1) for (let j = 0; j < bays; j++) f.pane(j * w + 0.2, (j + 1) * w - 0.2, 0.5, 2.8, 0.05, 0.55);
    for (let k = 0; k < n; k++) for (let j = 0; j < bays; j++) {
      const y = foot + k * storey + 0.6, s = (j + 0.5) * w, half = Math.min(0.55, w * 0.3), h = Math.min(storey - 0.9, 1.9);
      if (h < 0.8 || y < f.from + 0.3) continue;
      f.flat('cream', s - half - 0.12, s + half + 0.12, y - 0.12, y + h + 0.12, 0.04, FRAME);
      f.pane(s - half, s + half, y, y + h, 0.08, 0.38);
    }
  });
}
/** Plants the trees. A wire casts no shadow and meets no ray, so far leaves cost little. */
function trees() {
  const T = makeTrees({ add: (...p) => PARTS.into('wire', () => PARTS.add(...p)) }, { seed: 31 });
  for (const [x, z, high] of CITY_TREES) { const k = 0.86 + 0.26 * T.next(); T.tree({ x, z, foot: STREET.walk, high: Math.max(5, high), shape: 'round', lush: 0.35, tint: rgb(1.02 * k, 1.1 * k, 0.86 * k) }); }
}
/** Builds the city. Its houses sink with the back walls. */
export function city() {
  ground();
  PARTS.into('back', () => CITY.forEach(house));
  trees();
}
