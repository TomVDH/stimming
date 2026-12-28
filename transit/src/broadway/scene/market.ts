// The big market beside the upper station, after Street View: olive walls over terracotta panels, pale piers with round lamps, trellises on Broadway, and a gabled porch at the car park. No name.
import { BoxGeometry, Color, CylinderGeometry } from 'three';
import { grid, MARKET } from '../south.ts';
import { body, onWall } from './shapes.ts';
import { PARTS } from './grey.ts';

const OLIVE = new Color(0.66, 0.68, 0.7), TRIM = new Color(0.92, 0.97, 1.05), CLAY = new Color(1.25, 0.55, 0.4), STONE = new Color(0.95, 3.4, 5), DISC = new Color(0.75, 0.5, 0.5), LAMP = new Color(2.2, 2.4, 2.6), ROOM = new Color(1.1, 1.1, 1.05);
const { top, foot } = MARKET, HIGH = top - foot, BAND = 3.7, DOWN = -1.8;
type Wall = ReturnType<typeof onWall>;
/** What fills a bay: a bare panel, a panel with a trellis, windows, or glass doors. */
type Bay = 'panel' | 'trellis' | 'window' | 'door';
const wall = (e0: number, n0: number, e1: number, n1: number) => onWall(grid(e0, n0), grid(e1, n1), foot);
/** A round lamp on a pier. */
function lamp({ put }: Wall, s: number, d: number, y = BAND - 0.15) {
  put(new CylinderGeometry(0.24, 0.24, 0.1, 18).rotateX(Math.PI / 2).translate(s, y, d + 0.04), 'black');
  put(new CylinderGeometry(0.21, 0.21, 0.12, 18).rotateX(Math.PI / 2).translate(s, y, d + 0.05), 'glow', LAMP);
  put(new CylinderGeometry(0.17, 0.17, 0.12, 18).rotateX(Math.PI / 2).translate(s, y, d + 0.06), 'white');
}
/** Panes side by side in a dark frame. */
function panes({ box }: Wall, s0: number, s1: number, y0: number, y1: number, d: number) {
  box('black', s0, s1, y0, y1, d - 0.1, d);
  const n = Math.max(1, Math.round((s1 - s0) / 1.4)), w = (s1 - s0) / n;
  for (let i = 0; i < n; i++) box('glow', s0 + i * w + 0.05, s0 + (i + 1) * w - 0.05, y0 + 0.06, y1 - 0.06, d - 0.06, d + 0.03, ROOM);
}
/** One side: bays between piers, a double band over them, and a dark edge on the roof. */
function side(w: Wall, bays: Bay[], lit = true) {
  const { long, box } = w, wide = 0.9, step = (long - wide) / bays.length;
  box('cream', 0, long, BAND, HIGH - 0.2, -0.05, 0.008, OLIVE);
  box('cream', 0, long, BAND, BAND + 0.28, 0, 0.3, TRIM);
  box('cream', 0, long, BAND + 0.55, BAND + 0.72, 0, 0.2, TRIM);
  box('steel', -0.1, long + 0.1, HIGH - 0.2, HIGH + 0.12, -0.3, 0.16);
  for (let i = 0; i <= bays.length; i++) {
    const s = i * step;
    box('cream', s, s + wide, DOWN, BAND + 0.02, 0, 0.26, TRIM);
    box('black', s - 0.03, s + wide + 0.03, DOWN, 1, 0, 0.29);
    if (lit) lamp(w, s + wide / 2, 0.28);
    // A joint in the wall over each pier.
    box('black', s + 0.1, s + 0.13, BAND + 0.72, HIGH - 0.2, 0, 0.012);
    box('black', s + wide - 0.13, s + wide - 0.1, BAND + 0.72, HIGH - 0.2, 0, 0.012);
  }
  bays.forEach((b, i) => {
    const a = i * step + wide, z = (i + 1) * step;
    if (b === 'window' || b === 'door') { box('pale', a, z, DOWN, b === 'door' ? 0.02 : 0.75, 0, 0.07, CLAY); panes(w, a, z, b === 'door' ? -0.7 : 0.75, BAND - 0.35, 0.09); box('cream', a, z, BAND - 0.35, BAND, 0, 0.12, TRIM); return; }
    box('pale', a, z, DOWN, BAND, 0, 0.07, CLAY);
    if (b !== 'trellis') return;
    PARTS.into('wire', () => {
      const m = (a + z) / 2, half = Math.min(2.7, (z - a) / 2 - 0.5);
      for (let s = -half; s <= half + 0.01; s += half / 6) box('cream', m + s - 0.025, m + s + 0.025, 0.55, 3.1, 0.12, 0.16);
      for (let y = 0.6; y < 3.15; y += 0.41) box('cream', m - half, m + half, y - 0.025, y + 0.025, 0.12, 0.16);
    });
  });
}
/** A low porch: piers with dark glass behind them, a band, and a sloped metal roof that leans on the wall behind. deep is how far it stands out. */
function porch(w: Wall, deep: number, bays: Bay[]) {
  const { long, box, run } = w, wide = 0.9, step = (long - wide) / bays.length;
  for (let i = 0; i <= bays.length; i++) { const s = i * step; box('cream', s, s + wide, DOWN, BAND, -wide, 0, TRIM); lamp(w, s + wide / 2, 0); }
  box('cream', 0, long, BAND, BAND + 0.7, -deep, 0.12, TRIM);
  run('zinc', [[-deep, BAND + 0.7], [0.3, BAND + 0.7], [0.3, BAND + 0.8], [-deep, BAND + 2.7]], -0.15, long + 0.15);
  // Seams on the metal.
  PARTS.into('wire', () => { for (let s = 0.4; s < long; s += 0.6) run('steel', [[-deep, BAND + 2.7], [0.3, BAND + 0.8], [0.3, BAND + 0.86], [-deep, BAND + 2.76]], s, s + 0.04); });
  bays.forEach((b, i) => { const a = i * step + wide, z = (i + 1) * step; if (b === 'panel') box('pale', a, z, DOWN, BAND, -0.5, -0.3, CLAY); else panes(w, a, z, b === 'door' ? -0.4 : 0.7, BAND, -deep + 0.2); });
}
/** The gabled porch: stone columns, a flat arch, a plain red disc and a metal roof behind the gable. */
function portal() {
  const w = wall(49.2, 30, 49.2, 14.3), { long, box, plate, put } = w, mid = long / 2, high = 6.1, peak = 10, half = 5.4, deep = 3;
  const arch = Array.from({ length: 17 }, (_, i) => { const t = -1 + i / 8; return [mid + t * 4.6, 2.9 + 1.5 * Math.sqrt(Math.max(0, 1 - t * t * 0.96))]; });
  plate('cream', [[0, 2.9], ...arch, [long, 2.9], [long, high], [mid + half, high], [mid, peak], [mid - half, high], [0, high]], -0.6, 0, OLIVE);
  // A pale moulding follows the arch, and a dark cap the gable.
  plate('cream', [...arch, ...arch.map(([s, y]) => [mid + (s - mid) * 1.05, y + 0.42]).reverse()], 0, 0.16, TRIM);
  for (const [a, b] of [[0, mid - 4.7], [mid + 4.7, long]]) box('cream', a - 0.1, b + 0.1, 2.75, 3.15, -1, 0.16, TRIM);
  for (const k of [-1, 1]) plate('steel', [[mid, peak], [mid + k * half, high], [mid + k * half, high + 0.22], [mid, peak + 0.24]], -0.7, 0.14);
  for (const [a, b] of [[0, mid - half], [mid + half, long]]) box('steel', a - 0.1, b + 0.1, high, high + 0.2, -0.7, 0.14);
  // The columns at the arch are clad in stone. The outer ones are plain.
  for (const k of [-1, 1]) {
    const s = mid + k * 5.2;
    box('pale', s - 0.65, s + 0.65, DOWN, 0.35, -1.25, 0.1, TRIM);
    box('brick', s - 0.52, s + 0.52, 0.35, 2.75, -1.1, 0, STONE);
    const o = k < 0 ? 0.5 : long - 0.5;
    box('cream', o - 0.5, o + 0.5, DOWN, 2.75, -1, 0, TRIM);
    lamp(w, o, 0, 2.35);
  }
  // Its sides, its ceiling, and the lit doors behind it.
  for (const s of [0, long - 0.4]) box('cream', s, s + 0.4, 2.9, high, -deep, -0.6, OLIVE);
  box('pale', 0, long, 4.45, 4.6, -deep, -0.6);
  panes(w, 0.6, long - 0.6, -0.5, 2.85, -deep + 0.12);
  box('cream', 0, long, 2.85, 4.5, -deep, -deep + 0.1, TRIM);
  put(new CylinderGeometry(1.15, 1.15, 0.16, 32).rotateX(Math.PI / 2).translate(mid, 7.2, 0.08), 'red', DISC);
  // The roof runs back over the market.
  for (const k of [-1, 1]) plate('zinc', [[mid, peak], [mid + k * half, high], [mid + k * half, high - 0.15], [mid, peak - 0.17]], -13, -0.6);
  plate('cream', [[mid - half, high], [mid + half, high], [mid, peak - 0.1]], -13, -12.8, OLIVE);
  box('road', 0, long, high - 0.1, high, -deep, -0.6);
}
/** Builds the market. */
export function market() {
  body('cream', [grid(0, 0), grid(43.7, 0), grid(43.7, 69.7), grid(21.7, 69.7), grid(21.7, 77.7), grid(0, 77.7)], -1, top);
  body('road', [grid(0.2, 0.2), grid(43.5, 0.2), grid(43.5, 69.5), grid(21.5, 69.5), grid(21.5, 77.5), grid(0.2, 77.5)], top - 0.05, top + 0.05, false);
  // Broadway, the car park in three pieces, and the back.
  side(wall(43.7, 0, 0, 0), ['panel', 'trellis', 'trellis', 'trellis', 'trellis', 'panel']);
  side(wall(43.7, 69.7, 43.7, 42), ['panel', 'panel', 'door', 'window']);
  side(wall(21.7, 69.7, 43.7, 69.7), ['panel', 'panel', 'panel'], false);
  side(wall(21.7, 77.7, 21.7, 69.7), ['panel'], false);
  side(wall(0, 77.7, 21.7, 77.7), ['panel', 'panel', 'panel'], false);
  porch(wall(46.3, 42, 46.3, 30), 2.6, ['panel', 'panel']);
  porch(wall(46.3, 14.3, 46.3, 0), 2.6, ['window', 'window']);
  portal();
  // Long skylights and machines on the roof, as from the air.
  const w = onWall(grid(0, 0), grid(43.7, 0), top);
  for (const e of [8, 20, 32]) for (const n of [10, 25, 40, 55]) {
    if (e === 32 && n === 25) continue;
    w.put(new BoxGeometry(1.5, 0.7, 9).translate(e, 0.4, n), 'zinc');
    for (let k = -4; k <= 4; k += 2) w.put(new BoxGeometry(1.7, 0.75, 0.12).translate(e, 0.42, n + k), 'steel');
  }
  for (const [e, n, a, b, h] of [[14, 33, 3.5, 2.5, 1.7], [27, 48, 2.6, 4, 1.5], [38, 58, 3, 2.4, 1.8], [5, 66, 2.6, 2.6, 1.4], [15, 72, 4, 3, 2.2]]) w.put(new BoxGeometry(a, h, b).translate(e, h / 2, n), 'pale');
}
