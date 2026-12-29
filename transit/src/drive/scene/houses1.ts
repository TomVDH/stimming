// The houses of segment 1, each after its own picture in Street View (July 2024; two from August 2018). Looked at only; nothing is copied. No names, numbers or logos.
// West of the Drive the street sees a front from the south end to the north end, and east of it from the north end to the south end.
import { BoxGeometry, CircleGeometry, Color, CylinderGeometry, PlaneGeometry } from 'three';
import type { Tone } from '../../../../shared/diorama/parts.js';
import type { Point } from '../../lines.ts';
import { PLACES } from '../built.ts';
import { as, BLACK, GREY, onWall, WHITE } from './wall.ts';
import type { Wall } from './wall.ts';

/** One house: a point in it, its walls, and what its sides show. front is the side on the Drive, south and north are the sides that look along it. upper is the part that stands back over it. */
export interface House { at: Point; tone: Tone; tint: Color; front: (w: Wall, high: number) => void; south?: (w: Wall, high: number) => void; north?: (w: Wall, high: number) => void; upper?: { tone: Tone; tint: Color } }

const ORANGE = as(0xc77b32), TAN = as(0xb08e64, 'brick'), RUST = as(0x8a4a3a), REDWOOD = as(0x7e3a30, 'white'), CEDAR = as(0x9a6234), DARK = as(0x2b2c2f), CREAM = as(0xcfc6ab), SALMON = as(0xc79c84);
/** Windows in n columns on a side wall, at these heights. */
export const sides = (w: Wall, high: number, n: number, rows: number[], tall = 1.3, wide = 1.1, frame = WHITE) => { for (let i = 0; i < n; i++) for (const y of rows) if (y + tall < high) { const s = w.long * (i + 0.5) / n; w.window(s - wide / 2, s + wide / 2, y, y + tall, { n: 2, frame }); } };
/** Crates of fruit on stands before a shop. */
export function fruit({ box, pavement }: Wall, s0: number, s1: number, d: number, rows = 3) {
  const COLOURS = [as(0xb5552a), as(0x6f8a3a), as(0xb89234), as(0x8f2f28), as(0x9a9f52)], n = Math.max(1, Math.round((s1 - s0) / 0.62)), w = (s1 - s0) / n;
  for (let i = 0; i < n; i++) for (let k = 0; k < rows; k++) {
    const s = s0 + i * w, y = pavement(s) + 0.25 + k * 0.28, o = d + (rows - 1 - k) * 0.34;
    box('wood', s + 0.02, s + w - 0.02, y - 0.25 - k * 0.28, y, o, o + 0.34);
    box('cream', s + 0.05, s + w - 0.05, y, y + 0.08, o + 0.03, o + 0.31, COLOURS[(i * 3 + k * 2) % COLOURS.length]);
  }
}

/** The long market: two small shops at its south end, then open stalls between white piers under one long awning. */
function market(w: Wall, high: number) {
  const { box, run, long, pavement, shop, pane } = w, split = 11.2;
  // The small shops: white tiles under a brown ribbed band.
  box('ribs', 0, split, 2.95 + pavement(5), high + 0.35, 0, 0.3, as(0x4a342b, 'ribs'));
  for (const [a, b, c] of [[1.4, 4.6, 0x6e2a26], [5.2, 9.4, 0xd8d5cc]] as const) box('cream', a, b, 3.2 + pavement(5), high + 0.1, 0.3, 0.36, as(c));
  box('cream', 0, split, -0.4, 2.95 + pavement(5), 0, 0.05, WHITE);
  shop(1.2, 4.6, 2.6, { n: 3, door: 1, frame: as(0x27406e), strip: 0 });
  w.window(5.3, 8.4, pavement(6) + 0.8, pavement(6) + 2.5, { n: 2, frame: DARK, share: 0.9 });
  shop(9, 10.6, 2.6, { n: 1, door: 0 });
  // The stalls. The awning follows the pavement.
  const n = 7, step = (long - split) / n;
  for (let i = 0; i < n; i++) {
    const a = split + i * step, b = a + step, y = pavement((a + b) / 2);
    box('cream', a, b, -0.4, high, -0.02, 0.03, DARK);
    pane(a + 0.9, b - 0.15, y + 0.1, y + 2.7, 0.05, 0.9);
    box('white', a - 0.05, a + 0.75, -0.4, y + 3.4, 0, 0.2, WHITE);
    if (i % 3 !== 1) fruit(w, a + 0.95, b - 0.3, 0.35, 3); else fruit(w, a + 0.95, a + 2.6, 0.35, 2);
    run('zinc', [[0, y + 4.1], [3.3, y + 2.95], [3.3, y + 2.5], [3.25, y + 2.5], [3.25, y + 2.88], [0, y + 4.02]], a, b, as(0x3a3d42, 'zinc'));
    if (i % 2) box('steel', a - 0.04, a + 0.04, y - 0.1, y + 2.9, 3.1, 3.18, DARK);
  }
}
/** The black house with a balcony over two shops. */
function black(w: Wall, high: number) {
  const { box, long, pavement, shop, window } = w, y = pavement(long / 2), deck = y + 3.45;
  shop(0.25, long / 2 - 0.15, 2.6, { n: 3, door: 2 });
  shop(long / 2 + 0.15, long - 0.25, 2.6, { n: 3, door: 0 });
  box('cream', 0.2, long / 2 - 0.4, y + 2.7, y + 3.2, 0, 0.2, as(0x7c2a24));
  box('cream', long / 2 - 0.2, long - 0.2, y + 2.7, y + 3.2, 0, 0.2, as(0x1f3a2a));
  for (const k of [1, 3, 5]) window(long * k / 6 - 0.95, long * k / 6 + 0.95, deck + 0.35, deck + 2, { n: 2 });
  // The balcony and its rail.
  box('black', 0, long, deck - 0.14, deck, 0, 1.1);
  for (const up of [0.12, 0.95]) box('black', 0, long, deck + up, deck + up + 0.05, 1.05, 1.1);
  for (let s = 0.03; s < long; s += 0.24) box('black', s, s + 0.025, deck + 0.1, deck + 0.97, 1.06, 1.09);
  box('cream', 0, long, high + 0.2, high + 0.5, 0, 0.12, DARK);
}
/** The green house: white bands, two rows of windows, and red brick at the street. */
function green(w: Wall, high: number) {
  const { box, long, pavement, shop, window } = w, y = pavement(long / 2), band = as(0xb9beb0);
  box('brick', 0, long * 0.72, -0.4, y + 3.2, 0, 0.08, as(0x6e3d33, 'brick'));
  shop(0.6, 2.5, 2.4, { n: 1, sill: 0.7, strip: 0, d: 0.1 });
  shop(3.2, 4.4, 2.5, { n: 1, door: 0, strip: 0 }); shop(4.9, 6.3, 2.5, { n: 1, door: 0, strip: 0 });
  box('cream', long * 0.72, long, y + 2.5, y + 3.2, 0, 0.22, as(0x2f5a3c));
  shop(long * 0.73, long - 0.2, 2.45, { n: 2, door: 0, strip: 0 });
  for (const up of [y + 3.2, high - 1.05]) box('cream', 0, long, up, up + 0.22, 0, 0.06, band);
  for (const up of [y + 4.2, y + 7]) for (const s of [1.1, 4, 6.9]) window(s, s + 1.7, up, up + 1.35, { n: 2 });
}
/** The low pale house: a grey-brown front with two wide dark windows and a door, and white sides. */
function pale(w: Wall, high: number) {
  const { box, long, pavement, shop } = w, TAUPE = as(0x857c70);
  box('cream', 0, long, -0.4, high + 0.5, 0, 0.03, TAUPE);
  shop(0.8, 5.2, 2.5, { n: 2, sill: 0.8, strip: 0, base: TAUPE, frame: WHITE });
  shop(5.5, 6.9, 2.5, { n: 1, door: 0, strip: 0, frame: as(0xb9b2a4) });
  shop(7.2, 10.2, 2.5, { n: 2, sill: 0.8, strip: 0, base: TAUPE, frame: WHITE });
  box('ribs', 0, long, pavement(5) + 2.7, high + 0.15, 0, 0.5, as(0x6f675d, 'ribs'));
}
/** The yellow house: three windows with white bars, and a deep door. */
function yellow(w: Wall, high: number) {
  const { box, long, pavement, window, pane } = w, y = pavement(long / 2);
  for (const [a, b] of [[0.5, 2.4], [3.6, 5.3], [7.2, 8.9]]) {
    window(a, b, y + 1.05, y + 2.35, { n: 2 });
    for (let s = a + 0.12; s < b; s += 0.16) box('white', s, s + 0.02, y + 1.05, y + 2.35, 0.1, 0.12);
  }
  box('cream', 5.75, 6.85, y - 0.4, y + 2.5, 0, 0.06, DARK); pane(5.95, 6.65, y + 0.15, y + 2.2, 0.09);
  box('cream', 2.6, 5.6, y + 2.75, y + 3.4, 0, 0.12, as(0x27406e));
  box('cream', 0, long, high - 0.05, high + 0.5, 0, 0.1, as(0xb8962c));
}
/** The blue hall: orange edges, two groups of windows in orange frames, a wall picture, and doors of three kinds. */
function hall(w: Wall, high: number) {
  const { box, long, pavement, pane, put, plate } = w, y = pavement(long / 2), BLUE = as(0x1c3f86), step = 6.6;
  // The south part stands a little higher and farther out.
  box('cream', 0, step, -0.4, high + 0.75, 0, 0.18, BLUE);
  const trim = (s0: number, s1: number, y0: number, y1: number, d = 0.26) => box('cream', s0, s1, y0, y1, 0, d, ORANGE);
  trim(0, 0.24, y, high + 0.95, 0.3); trim(long - 0.4, long, y, high + 0.6); trim(0, step, high + 0.72, high + 0.95, 0.3); trim(step, long, high + 0.4, high + 0.62); trim(0, long, y + 2.62, y + 2.82, 0.3);
  /** A group: two rows of panes with a blue field between them, in one frame. */
  const group = (s0: number, s1: number, y0: number, y1: number, n: number, d: number) => {
    trim(s0 - 0.12, s1 + 0.12, y0 - 0.12, y1 + 0.12, d + 0.05);
    box('cream', s0, s1, y0, y1, 0, d + 0.07, BLUE);
    const pw = (s1 - s0) / n;
    for (const [a, b] of [[y0, y0 + 1.25], [y1 - 1.35, y1]]) {
      box('cream', s0, s1, a, b, 0, d + 0.09, as(0x3d5a94));
      for (let i = 0; i < n; i++) pane(s0 + i * pw + 0.05, s0 + (i + 1) * pw - 0.05, a + 0.07, b - 0.07, d + 0.12);
    }
    for (let i = 2; i < n; i += 2) box('cream', s0 + i * pw - 0.03, s0 + i * pw + 0.03, y0, y1, 0, d + 0.1, as(0x3d5a94));
  };
  group(1.75, 4.35, y + 3.2, y + 8, 3, 0.18);
  group(8.4, 15.6, y + 3.55, y + 8, 8, 0);
  // The street floor.
  box('brick', 0, long, y - 0.4, y + 1.2, 0, 0.22, as(0x1b3a78, 'brick'));
  const door = (s0: number, s1: number, tint: Color, glass = false) => { box('cream', s0 - 0.08, s1 + 0.08, y - 0.4, y + 2.3, 0, 0.25, DARK); if (glass) for (const [a, b] of [[s0, (s0 + s1) / 2 - 0.04], [(s0 + s1) / 2 + 0.04, s1]]) pane(a, b, y + 0.1, y + 2.2, 0.28); else for (const [a, b] of [[s0, (s0 + s1) / 2 - 0.02], [(s0 + s1) / 2 + 0.02, s1]]) box('cream', a, b, y + 0.03, y + 2.2, 0, 0.29, tint); };
  door(2.1, 2.95, ORANGE); door(6.7, 8.1, as(0x9a9c98)); door(11.3, 12.8, ORANGE); door(16.8, 18.3, GREY, true);
  for (const [a, b] of [[8.5, 10.7], [13.4, 15.8]]) { box('cream', a - 0.06, b + 0.06, y + 1.25, y + 2.35, 0, 0.24, WHITE); for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) box('glass', a + (b - a) * i / 9 + 0.02, a + (b - a) * (i + 1) / 9 - 0.02, y + 1.3 + k * 0.255, y + 1.3 + (k + 1) * 0.255 - 0.03, 0, 0.26, as(0x9fb0b0, 'glass')); }
  // The picture: one who stands with a stick, the shadow of a soldier, and red flowers. Plain shapes.
  const man = (s: number, foot: number, k: number, tint: Color, d: number) => {
    const p = (l: number[][]) => plate('cream', l.map(([a, b]) => [s + a * k, foot + b * k]), d, d + 0.012, tint);
    p([[-0.28, 0], [-0.05, 0], [0, 1.1], [0.1, 0], [0.32, 0], [0.36, 1.2], [0.42, 2.1], [0.2, 2.45], [-0.22, 2.45], [-0.45, 2.05], [-0.36, 1.1]]);
    put(new CircleGeometry(0.24 * k, 18).translate(s, foot + 2.72 * k, d + 0.013), 'cream', tint);
    p([[-0.34, 2.78], [0.34, 2.78], [0.26, 3.02], [-0.26, 3.04]]);
  };
  man(5.4, y + 4.4, 1.35, as(0x0f1114), 0.185); man(7.45, y + 4.1, 1, as(0x23252b), 0.012);
  for (const [s, up, r] of [[16.6, 1.75, 0.24], [17.2, 1.3, 0.28], [16.9, 0.75, 0.2], [17.7, 0.95, 0.24], [17.55, 1.75, 0.16]]) { put(new PlaneGeometry(0.03, up + 0.1).translate(s, y + 3.1 + up / 2, 0.012), 'cream', as(0x3f6a3a)); put(new CircleGeometry(r, 14).translate(s, y + 3.1 + up, 0.02), 'cream', as(0xb03322)); put(new CircleGeometry(r * 0.3, 10).translate(s, y + 3.1 + up, 0.03), 'cream', DARK); }
  // The pole on the roof, with three flags.
  const pole = (a: Point, b: Point) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); put(new CylinderGeometry(0.035, 0.05, l, 8).rotateZ(-Math.atan2(b[0] - a[0], b[1] - a[1])).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -0.4), 'white'); }, top = high + 0.7;
  pole([4.4, top], [4.4, top + 4.2]); pole([4.4, top + 1.1], [3.1, top + 2.5]); pole([4.4, top + 1.1], [5.7, top + 2.5]);
  for (const [s, up, c] of [[4.45, 3.6, 0xb03328], [3.15, 1.95, 0x2b4a8c], [5.75, 1.95, 0xb03328]]) { box('cream', s, s + 0.3, top + up, top + up + 0.55, -0.42, -0.4, as(c)); box('cream', s + 0.3, s + 0.62, top + up, top + up + 0.55, -0.42, -0.4, WHITE); box('cream', s + 0.62, s + 0.92, top + up, top + up + 0.55, -0.42, -0.4, as(c)); }
}
/** The long house after East 6th: dark blue, dark red and white, one over the other, with a strip of low windows. */
function longWall(w: Wall, high: number) {
  const { box, long, pavement, pane, shop, window } = w, SLATE = as(0x343c4c), WINE = as(0x6c2b2b);
  // The colours lie level, and the pavement climbs.
  const y = pavement(0);
  box('cream', 0, long, -0.4, y + 3.05, 0, 0.04, SLATE); box('cream', 0, long, y + 3.75, y + 5.35, 0, 0.05, WINE);
  box('cream', 0, long, y + 3.05, y + 3.75, 0, 0.04, SLATE);
  for (let s = 6.4; s + 5 < long; s += 5.7) { box('cream', s - 0.08, s + 5.08, y + 3.0, y + 3.72, 0, 0.12, WHITE); for (let i = 0; i < 4; i++) pane(s + i * 1.25 + 0.04, s + (i + 1) * 1.25 - 0.04, y + 3.12, y + 3.64, 0.14, 0.3); }
  for (const s of [2.2, 5, 34.8, 37.8]) window(s, s + 1.6, y + 5.75, y + 7.3, { n: 2 });
  // The way in at the corner: a stone pier, glass, and a white canopy.
  box('brick', 4.4, 5.3, -0.4, y + 2.9, 0, 0.3, as(0x8d7d68, 'brick'));
  shop(0.4, 4.2, 2.8, { n: 4, door: 3, frame: GREY });
  box('cream', 0.1, 5.8, y + 2.95, y + 3.2, 0, 1.3, WHITE);
  box('cream', 0, long, high + 0.25, high + 0.55, 0, 0.1, as(0xa8a59c));
}
const longSide = (w: Wall) => { const { box, long, pavement, pane } = w, y = pavement(long); box('cream', 0, long, -0.4, y + 3.9, 0, 0.03, as(0x343c4c)); box('cream', 0, long, y + 3.9, y + 5.35, 0, 0.035, as(0x6c2b2b)); for (let i = 0; i < 4; i++) { const s = long * (i + 0.5) / 4; w.window(s - 1.7, s + 1.7, y + 5.8, y + 7.1, { n: 3 }); box('cream', s - 1.1, s + 1.1, y + 2.9, y + 3.55, 0, 0.08, WHITE); pane(s - 1, s + 1, y + 3, y + 3.45, 0.1, 0.3); } };
/** A white house with a big blue awning. */
function blueAwning(w: Wall, high: number) {
  const { box, long, pavement, shop, window, awning } = w;
  shop(0.4, long - 0.4, 2.6, { n: 5, door: 2 });
  awning(0.2, long - 0.2, 4, 2.75, 1.4, as(0x2a4fa0), { flap: 0.5 });
  window(2.4, 4.6, pavement(3) + 4.15, high - 0.15, { n: 2 }); window(6, 8.2, pavement(6) + 4.15, high - 0.15, { n: 2 });
  box('cream', 0, long, high + 0.25, high + 0.5, 0, 0.1, WHITE);
}
/** The black house under a sloped roof of shingles, with windows in orange wood. */
function shingles(w: Wall, high: number) {
  const { box, run, long, pavement, shop } = w, y = pavement(long / 2);
  shop(0.7, 4.5, 2.55, { n: 4, frame: CEDAR, sill: 0.6, base: BLACK, strip: 0.55 });
  shop(5.3, 7.9, 2.55, { n: 3, frame: CEDAR, sill: 0.6, base: BLACK, strip: 0.55 });
  shop(8.4, 9.5, 2.5, { n: 1, door: 0 });
  run('ribs', [[0, y + 4.9], [1.25, y + 3.05], [1.25, y + 2.72], [1.18, y + 2.72], [0, y + 2.9]], 0, long, as(0x232326, 'ribs'));
  box('cream', 0, long, high + 0.2, high + 0.48, 0, 0.1, DARK);
}
/** The white brick shop with two wide windows. */
function whiteBrick(w: Wall, high: number) {
  const { box, long, pavement, shop } = w, y = pavement(long / 2);
  box('brick', 0, long, -0.4, high + 0.45, 0, 0.05, as(0xd0cec6, 'brick'));
  shop(0.6, 4.6, 2.65, { n: 3, sill: 0.45, strip: 0, base: WHITE });
  shop(5.2, 9.1, 2.65, { n: 3, door: 2, sill: 0.45, strip: 0, base: WHITE });
  box('cream', 1.6, 8, y + 2.95, y + 3.7, 0.05, 0.2, as(0x23262e));
  box('cream', 0, long, high + 0.38, high + 0.5, 0, 0.12, DARK);
}
/** Two small shops: one with a white frame, one of brown brick with a grey band and a blue board. */
function twoShops(w: Wall, high: number) {
  const { box, long, pavement, shop, awning } = w, half = long * 0.56, y = pavement(long / 2);
  shop(0.3, half - 0.3, 2.6, { n: 4, door: 2, frame: WHITE, strip: 0 });
  box('cream', 0.3, half - 0.4, y + 2.8, y + 3.6, 0, 0.14, as(0xc9c3b4));
  box('brick', half, long, -0.4, y + 3.1, 0, 0.1, as(0x5e4238, 'brick'));
  box('cream', half, long, y + 3.1, high + 0.35, 0, 0.12, as(0x8a857b));
  shop(half + 0.3, half + 1.4, 2.5, { n: 1, door: 0, d: 0.11 });
  box('cream', half + 1.7, long - 0.25, y + 0.75, y + 2.7, 0, 0.16, as(0x2f78a8));
  awning(half - 0.2, half + 1.9, 3.5, 2.7, 1, as(0x2c4e86));
}

/** The low closed shop at the highway: a rusty roof edge of metal over tall windows with blinds, and a round stair to the cars on its roof. */
function closed(w: Wall, high: number) {
  const { box, run, long, pavement, pane, put } = w, n = Math.round(long / 5), step = long / n, RUSTS = [0x8a5142, 0x7f4738, 0x945c4a].map(c => as(c, 'ribs'));
  for (let i = 0; i < n; i++) {
    const a = i * step, y = pavement(a + step / 2);
    box('cream', a, a + step, -0.6, y + 0.45, 0, 0.12, as(0x4d5566)); box('cream', a, a + step, y + 0.45, y + 3, 0, 0.05, DARK);
    for (let k = 0; k < 3; k++) {
      const s = a + 0.12 + k * (step - 0.24) / 3, e = s + (step - 0.24) / 3 - 0.05;
      // The door has no blind.
      if (i === 1 && k === 0) pane(s + 0.05, e, y + 0.5, y + 2.45, 0.08, 0); else box('cream', s + 0.05, e, y + 0.5, y + 2.45, 0, 0.08, as([0xa9ada6, 0x9ba19d, 0xb2b3a8][(i + k) % 3]));
      pane(s + 0.05, e, y + 2.52, y + 2.95, 0.08, 0.1);
    }
    run('ribs', [[0, high + 0.15], [1.3, y + 3.15], [1.3, y + 2.85], [0, y + 2.95]], a, a + step, RUSTS[i % 3]);
  }
  // The stair turns round a post in the free corner at the north end, and lands on the roof.
  const s = -2.55, d = -2.9, foot = pavement(0) - 0.15, count = 26, rise = (high - foot) / count, at = (g: BoxGeometry | CylinderGeometry, r: number, y: number, a: number) => g.translate(r, y, 0).rotateY(a).translate(s, 0, d);
  put(new CylinderGeometry(0.2, 0.2, high + 1 - foot, 10).translate(s, (high + 1 + foot) / 2, d), 'white', WHITE);
  put(new CylinderGeometry(2.2, 2.2, 0.5, 24).translate(s, foot + 0.05, d), 'cream', as(0x4d5566));
  for (let i = 0; i < count; i++) {
    const a = -(count - 1 - i) * 0.3, y = foot + (i + 1) * rise;
    put(at(new BoxGeometry(1.9, 0.16, 0.62), 1.15, y - 0.08, a), 'pale', as(0x8f9299, 'pale'));
    put(at(new BoxGeometry(0.04, 1, 0.04), 2.05, y + 0.5, a), 'white', WHITE);
    put(at(new BoxGeometry(0.06, 0.06, 0.68).rotateX(Math.atan2(rise, 0.61)), 2.05, y + 1, a), 'white', WHITE);
  }
}
/** The brick flats: shops under two rows of wide openings, half glass and half balcony, and a part in red wood in the middle. */
function flats(w: Wall, high: number, middle: [number, number] | null = [22.3, 31.2]) {
  const { box, long, pavement, pane, shop, awning, run } = w, GREYBLUE = as(0x4a525c), shops: [Color, Color][] = [[as(0x31486e), as(0x8a8f95)], [BLACK, as(0x54655c)], [CEDAR, as(0x9c4c50)], [as(0xb9bdbb), as(0x7fa39a)], [as(0x9b3f38), as(0x7d7f82)], [BLACK, as(0x7a7c7e)]];
  /** One opening from s0 to s1: a frame with a red beam, a balcony at one side, and glass at the other. */
  const opening = (s0: number, s1: number, y0: number, y1: number, left: boolean) => {
    const m = left ? s0 + (s1 - s0) * 0.48 : s1 - (s1 - s0) * 0.48, [a, b, c, d] = left ? [s0, m, m + 0.32, s1] : [m, s1, s0, m - 0.32];
    box('cream', s0, s1, y0, y1, 0, 0.03, DARK);
    box('cream', a, b, y0, y0 + 0.62, 0, 0.07, as(0x9aa3a8));
    pane(a + 0.15, b - 0.1, y0 + 0.62, y1 - 0.5, 0.04, 0.3);
    box('cream', b < c ? b : d, b < c ? c : a, y0, y1, 0, 0.12, GREYBLUE);
    const half = (c + d) / 2;
    box('cream', c, d, y0, y1, 0, 0.06, GREYBLUE);
    for (const [p, q] of [[c + 0.05, half - 0.04], [half + 0.04, d - 0.05]]) { pane(p, q, y0 + 0.08, y0 + 0.6, 0.08); pane(p, q, y0 + 0.72, y1 - 0.42, 0.08); }
    box('cream', c, d, y0 + 0.6, y0 + 0.72, 0, 0.1, RUST);
    box('cream', s0, s1, y1 - 0.34, y1 - 0.2, 0, 0.12, RUST);
  };
  const parts: [number, number][] = middle ? [[0.6, middle[0]], [middle[1], long - 0.6]] : [[0.6, long - 0.6]], floor = pavement(long / 2) + 3.75;
  let k = 0;
  for (const [p, q] of parts) {
    const n = Math.max(1, Math.round((q - p) / 3.95)), step = (q - p) / n;
    for (let i = 0; i < n; i++) {
      const s = p + i * step;
      for (const y of [floor + 0.35, floor + 3.15]) opening(s + 0.3, s + step - 0.3, y, y + 2, (i + k) % 2 > 0);
      if (i % 3 === 2 && n > 3) continue;
    }
    // The shops are wider than the openings.
    const m = Math.max(1, Math.round((q - p) / 5)), wide = (q - p) / m;
    for (let i = 0; i < m; i++, k++) {
      const s = p + i * wide, [frame, cloth] = shops[k % shops.length];
      shop(s + 0.35, s + wide - 0.35, 2.85, { n: 4, door: k % 2 ? 1 : 2, frame, sill: 0.45 });
      awning(s + 0.25, s + wide - 0.25, 3.65, 2.95, 1.15, cloth, { flap: 0.22 });
    }
  }
  if (middle) {
    const [a, b] = middle, y = pavement((a + b) / 2);
    box('white', a, b, floor - 0.2, high - 0.1, 0, 0.35, REDWOOD);
    for (const up of [floor + 0.5, floor + 3.2]) for (let i = 0; i < 3; i++) { const s = a + 0.3 + i * (b - a - 0.6) / 3, e = s + (b - a - 0.6) / 3 - 0.15; box('cream', s, e, up, up + 1.75, 0, 0.38, GREYBLUE); pane(s + 0.06, e - 0.06, up + 0.06, up + 0.75, 0.41); pane(s + 0.06, e - 0.06, up + 0.85, up + 1.7, 0.41); }
    // Slats of metal over the top floor, and a canopy of beams over the way in.
    for (let i = 0; i < 9; i++) box('steel', a, b, high + 0.12, high + 0.17, 0.35 + i * 0.13, 0.42 + i * 0.13, as(0x9a9c9c, 'steel'));
    for (let i = 0; i < 8; i++) { const s = a + 0.5 + i * (b - a - 1) / 7; run('wood', [[0, y + 3.5], [2.2, y + 3.15], [2.2, y + 3], [0, y + 3.3]], s - 0.06, s + 0.06, as(0x5a4433, 'wood')); }
    for (const s of [a + 0.5, b - 0.5]) box('wood', s - 0.12, s + 0.12, y - 0.2, y + 3.05, 1.8, 2.05, as(0x5a4433, 'wood'));
    shop(a + 0.8, b - 0.8, 2.9, { n: 6, door: 3, frame: as(0x5a4433) });
  }
  // A terrace with a low striped wall stands before one of the shops, and two planters before the way in.
  if (middle) {
    const a = middle[1] + 6.4, b = a + 7, y = pavement((a + b) / 2);
    for (let i = 0; i < 4; i++) box('ribs', a, b, y - 0.1 + i * 0.24, y + 0.14 + i * 0.24, 0.95, 1.02, as(i % 2 ? 0xa8392f : 0xcfd0cc, 'ribs'));
    for (const s of [a, b]) box('ribs', s - 0.04, s + 0.04, y - 0.1, y + 0.86, 0, 1.02, as(0xcfd0cc, 'ribs'));
    for (const s of [middle[0] + 2.1, middle[1] - 3.6]) box('cream', s, s + 1.5, y - 0.2, y + 0.75, 0.7, 1.4, as(0x5b6670));
  }
  // The rail round the top floor's garden.
  box('steel', 0, long, high + 1, high + 1.05, -0.2, -0.15); for (let s = 0.1; s < long; s += 2) box('steel', s, s + 0.04, high + 0.4, high + 1, -0.2, -0.15);
  box('zinc', 0, long, high + 0.36, high + 0.48, 0, 0.12, as(0x6d6f70, 'zinc'));
}
/** The fruit shop: white boards with black windows upstairs, a long blank sign, and two awnings. */
function fruitShop(w: Wall, high: number) {
  const { box, long, pavement, shop, window, awning } = w, y = pavement(long / 2);
  box('white', 2.6, long, y + 3.7, high, 0, 0.06, as(0xd2d1cb, 'white')); box('brick', 0, 2.6, y + 3.7, high, 0, 0.1, as(0xa8956a, 'brick'));
  window(2.9, 3.5, y + 4.1, y + 5.4, { n: 1, frame: BLACK }); for (const s of [5, 9.2, 12.6]) window(s, s + 1.6, y + 4.1, y + 5.4, { n: 2, frame: BLACK });
  box('cream', 0, long, high + 0.15, high + 0.5, 0, 0.7, BLACK);
  shop(0.3, long - 0.3, 2.6, { n: 10, door: 6, frame: as(0xbab9b2), strip: 0 });
  // The sign's top slopes back to the wall.
  awning(0, long * 0.8, 4.05, 3.65, 1.3, as(0x5f87b8), { flap: 0.75 }); box('cream', 0.05, long * 0.8 - 0.05, y + 2.95, y + 3.62, 1.3, 1.33, WHITE);
  box('cream', 1.2, long * 0.75, y + 3.1, y + 3.45, 1.33, 1.34, as(0x3d7a52));
  awning(0.1, 5, 2.9, 2.2, 2.3, as(0x4f9472), { flap: 0.15 }); awning(long * 0.81, long - 0.1, 3.5, 2.7, 1.4, as(0x4f9472));
  fruit(w, 0.6, 3, 0.4); fruit(w, 5, 8.6, 0.5); fruit(w, 10.4, 14.6, 0.5);
}
/** The coffee house on the corner: red plaster over a wooden shop front, and a white ribbed awning. */
function coffee(w: Wall, high: number) {
  const { box, long, pavement, shop, awning } = w;
  shop(0.25, 3.3, 2.85, { n: 2, frame: CREAM, sill: 0.6, base: as(0x7e3328), strip: 0.55 });
  shop(3.5, 4.7, 2.85, { n: 1, door: 0, frame: CREAM, strip: 0.55 });
  shop(4.9, long - 0.2, 2.85, { n: 2, frame: CREAM, sill: 0.6, base: as(0x7e3328), strip: 0.55 });
  awning(2.9, long, 4.1, 3, 1.35, as(0xcfd0cc, 'ribs'), { tone: 'ribs', flap: 0.05 }); box('cream', 2.9, long, pavement(5) + 2.68, pavement(5) + 2.96, 1.3, 1.36, DARK);
  box('cream', 0, long, high + 0.36, high + 0.5, 0, 0.12, as(0x5a2a24));
}
/** The low glass office: brown brick at one end, glass between thin dark posts, and a flat roof that stands out. */
function office(w: Wall, high: number) {
  const { box, long, pavement, shop } = w;
  box('brick', 0, 2.6, -0.4, high, 0, 0.12, as(0x5c342c, 'brick'));
  shop(2.8, 5.2, 3, { n: 2, door: 1, frame: as(0x8b8f90) });
  for (let s = 5.4; s + 3.9 < long; s += 4.05) shop(s, s + 4, 3, { n: 3, frame: DARK, sill: 0.35 });
  box('zinc', -0.3, long + 0.3, high + 0.02, high + 0.5, -0.4, 1.15, as(0x3b3d40, 'zinc'));
  box('cream', 0, long, pavement(long / 2) + 3, high, 0, 0.06, DARK);
}
/** The pink house: a shop with its door in the middle, and a deep balcony under a ribbed top. */
function pink(w: Wall, high: number) {
  const { box, long, pavement, shop, window } = w, y = pavement(long / 2), FRONT = as(0xb06a80), LOW = as(0x9a5868), out = 0.55, sill = y + 4.5, top = high - 0.85;
  // The front stands before the balcony, so the balcony lies in shade.
  box('cream', 0, long, sill, top, 0, 0.012, as(0xa1586c));
  box('cream', 0, long, y + 2.85, sill, 0, out, FRONT); box('cream', 0, long, sill, sill + 0.12, 0, out + 0.05, WHITE);
  for (const [a, b] of [[0, 0.35], [long - 0.35, long]]) box('cream', a, b, y - 0.4, high + 0.5, 0, out, FRONT);
  box('ribs', 0.35, long - 0.35, top, high + 0.42, 0, out - 0.04, as(0xb97488, 'ribs'));
  window(2.5, 4, sill + 0.3, top - 0.35, { n: 2, frame: DARK }); window(4.6, 6, sill + 0.3, top - 0.35, { n: 2, frame: DARK });
  box('cream', 1.2, long - 1.2, y + 3.05, y + 3.85, out, out + 0.12, as(0xb9b7ae)); box('cream', 1.28, long - 1.28, y + 3.12, y + 3.78, out, out + 0.13, WHITE);
  shop(0.35, 3, 2.8, { n: 2, strip: 0, base: LOW, d: 0.4 });
  shop(3, 4.4, 2.8, { n: 1, door: 0, strip: 0 });
  shop(4.4, long - 0.35, 2.8, { n: 2, strip: 0, base: LOW, d: 0.4 });
}
/** The blue house: a wide window over a yellow base, two barred doors, and an open porch upstairs under a white roof. */
function blue(w: Wall, high: number) {
  const { box, long, pavement, shop, pane } = w, y = pavement(long / 2), SKY = as(0x3c80c4), out = 0.75;
  box('cream', 0, long, y + 4.4, high - 0.3, 0, 0.03, as(0x4b4744));
  for (const [a, b] of [[0.8, 2.4], [3, 4], [4.8, 6.6]]) { box('cream', a - 0.08, b + 0.08, y + 4.5, y + 6.2, 0, 0.05, WHITE); pane(a, b, y + 4.6, y + 6.1, 0.08); }
  for (const s of [0.05, 2.5, 5, long - 0.2]) box('white', s, s + 0.14, y + 4.2, high - 0.2, out - 0.16, out - 0.02, WHITE);
  // The roof of the porch is ribbed metal, and its rail a blue wall with white edges.
  box('ribs', 0, long, high - 0.32, high - 0.12, 0, out + 0.1, WHITE); box('white', 0, long, high - 0.14, high + 0.12, 0, out + 0.14, WHITE);
  box('cream', 0, long, y + 3.3, y + 4.75, 0, out, SKY); for (const up of [y + 3.22, y + 4.72]) box('cream', 0, long, up, up + 0.14, 0, out + 0.05, WHITE);
  box('cream', 0, long, y + 2.9, y + 3.22, 0, 0.3, ORANGE);
  shop(0.2, 4.9, 2.9, { n: 2, sill: 0.85, strip: 0, base: as(0xc9a640), frame: as(0x8b8f90), d: 0.25 });
  shop(5.1, long - 0.45, 2.85, { n: 2, door: 0, sill: 0.1, frame: as(0x9a9c98) });
  for (let s = 5.2; s < long - 0.5; s += 0.17) box('white', s, s + 0.02, y + 0.15, y + 2.3, 0.16, 0.18);
  box('cream', long - 0.42, long, y - 0.4, y + 3.2, 0, 0.5, as(0x94283f));
}
/** Its side: blue over a painted wall. The picture is plain hills here. */
function painted(w: Wall, high: number) {
  const { box, plate, long, pavement, window } = w, y = pavement(long / 2);
  const hill = (up: number, wave: number, at: number, tint: Color, d: number) => plate('cream', [[0, y - 0.4], ...Array.from({ length: 25 }, (_, i) => [long * i / 24, y + up + wave * Math.sin(i * 0.8 + at)]), [long, y - 0.4]], 0, d, tint);
  hill(3.7, 0.35, 0, as(0x6f9448), 0.02); hill(2.6, 0.5, 2, as(0xb98a3e), 0.03); hill(1.4, 0.4, 4, as(0x9c5a34), 0.04);
  for (let s = 3; s + 1.4 < long; s += 4.4) window(s, s + 1.2, y + 4.8, y + 5.7, { n: 2, frame: DARK });
  box('white', long - 3.2, long, high - 0.3, high + 0.1, 0, 0.2, WHITE);
}
/** The corner garage: a yellow band over white walls and blue shutters. */
function garage(w: Wall, high: number) {
  const { box, long, pavement } = w, y = pavement(long / 2), n = Math.max(1, Math.round(long / 4.4)), step = long / n;
  if (long > 3) for (let i = 0; i < n; i++) box('ribs', i * step + 0.4, (i + 1) * step - 0.4, y - 0.3, y + 2.9, 0, 0.08, as(0x2a57a0, 'ribs'));
  box('cream', -0.1, long + 0.1, y + 3.2, high + 0.3, 0, 0.3, as(0xc79a3c));
}

/** The houses on the Drive. */
export const HOUSES1: House[] = [
  { at: PLACES.market, tone: 'cream', tint: as(0x8f8c84), front: market },
  { at: PLACES.black, tone: 'white', tint: as(0x2a2a2c, 'white'), front: black, south: (w, h) => sides(w, h, 3, [4.4]) },
  { at: PLACES.green, tone: 'cream', tint: as(0x688379), front: green, south: (w, h) => { sides(w, h, 5, [7.4], 1.2, 1.4); w.box('cream', 0, w.long, h - 1.05, h - 0.83, 0, 0.05, as(0xb9beb0)); }, north: (w, h) => { sides(w, h, 5, [4.2, 7.2], 1.2, 1.4); w.box('cream', 0, w.long, h - 1.05, h - 0.83, 0, 0.05, as(0xb9beb0)); } },
  { at: PLACES.pale, tone: 'cream', tint: as(0xcbc9c2), front: pale },
  { at: PLACES.yellow, tone: 'cream', tint: as(0xc9a22e), front: yellow },
  { at: PLACES.hall, tone: 'cream', tint: as(0x1c3f86), front: hall, upper: { tone: 'cream', tint: SALMON }, north: (w, h) => { w.box('cream', 0, w.long, 2.62, 2.82, 0, 0.1, ORANGE); sides(w, h, 6, [1.1, 5, 8], 1.2, 1.6, as(0x3d5a94)); }, south: w => w.box('cream', 0, w.long, 0, 10, 0, 0.03, SALMON) },
  { at: PLACES.long, tone: 'cream', tint: as(0xc4c1b8), front: longWall, south: longSide },
  { at: PLACES.blueAwning, tone: 'cream', tint: as(0xc4c1b8), front: blueAwning },
  { at: PLACES.shingles, tone: 'cream', tint: as(0x2a2a2c), front: shingles },
  { at: PLACES.whiteBrick, tone: 'brick', tint: as(0xbdbab2, 'brick'), front: whiteBrick },
  { at: PLACES.twoShops, tone: 'cream', tint: as(0xb3aea2), front: twoShops, north: (w, h) => sides(w, h, 3, [1.4], 1.2, 1.6) },
  { at: PLACES.closed, tone: 'cream', tint: as(0x76746e), front: closed },
  { at: PLACES.flats, tone: 'brick', tint: TAN, front: flats, south: (w, h) => flats(w, h, null), north: (w, h) => flats(w, h, null), upper: { tone: 'cream', tint: as(0x8b9094) } },
  { at: PLACES.fruitShop, tone: 'cream', tint: as(0x9b978c), front: fruitShop },
  { at: PLACES.coffee, tone: 'cream', tint: as(0x8e4034), front: coffee, north: (w, h) => { w.shop(w.long - 5, w.long - 0.4, 2.85, { n: 3, frame: CREAM, sill: 0.6, base: as(0x7e3328), strip: 0.55 }); sides(w, h, 4, [1.3], 1.1, 0.9, CREAM); } },
  { at: PLACES.office, tone: 'cream', tint: as(0x8a8780), front: office },
  { at: PLACES.pink, tone: 'cream', tint: as(0xb5808a), front: pink, south: w => w.box('cream', 3.2, 4.4, w.pavement(3), w.pavement(3) + 2.4, 0, 0.05, as(0x9a5868)) },
  { at: PLACES.blue, tone: 'cream', tint: as(0x2f68a4), front: blue, north: painted },
  { at: PLACES.garage, tone: 'cream', tint: as(0xc3bfb4), front: garage, south: garage },
];
/** The houses behind have no picture: painted boards or plaster in turn, with a few windows. */
const BEHIND = [0xb9b2a0, 0x6f7f86, 0x8a5a48, 0xa7a893, 0x77705f, 0x9aa7a6];
export const plainHouse = (i: number): House => ({ at: [0, 0], tone: 'white', tint: as(BEHIND[i % BEHIND.length], 'white'), front: (w, h) => sides(w, h, Math.max(1, Math.round(w.long / 3.4)), [1.1, 3.9]), south: (w, h) => sides(w, h, Math.max(1, Math.round(w.long / 4)), [1.1, 3.9]), north: (w, h) => sides(w, h, Math.max(1, Math.round(w.long / 4)), [1.1, 3.9]) });
export { onWall };
