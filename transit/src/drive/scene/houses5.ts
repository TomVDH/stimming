// The houses of segment 5, Kitchener to William Street, each after its own picture in Street View (August 2024 to December 2026; two from October 2020). Looked at only; nothing is copied. No names, numbers or logos.
// West of the Drive the street sees a front from the south end to the north end, and east of it from the north end to the south end.
import { CylinderGeometry, IcosahedronGeometry } from 'three';
import type { Color } from 'three';
import type { Point } from '../../lines.ts';
import { PLACES5 as AT } from '../built.ts';
import { fruit, sides } from './houses1.ts';
import type { House } from './houses1.ts';
import { edge, field } from './houses2.ts';
import { bar, cornice, grille, slab } from './houses3.ts';
import { as, BLACK, onWall, WHITE } from './wall.ts';
import type { Wall } from './wall.ts';

const DARK = as(0x2a2b2e), NIGHT = as(0x1b1c1f), PALE = as(0xb8b5aa), RED = as(0xa62a2c), CLAY = as(0x76503f, 'brick'), WOOD = as(0x6b4530), LEAD = as(0x55565a);
/** The same wall, some metres farther back. */
const behind = ({ left: [a, b], right: [c, d], long, foot }: Wall, by: number) => { const u = by * (d - b) / long, v = -by * (c - a) / long; return onWall([a + u, b + v] as Point, [c + u, d + v] as Point, foot); };
/** A deck with a rail round it, before the wall. */
function porch(w: Wall, s0: number, s1: number, out: number, tint = as(0x5d3b2e), rails = BLACK) {
  const y = w.floor((s0 + s1) / 2, out / 2) + 0.12;
  w.box('cream', s0, s1, y - 0.7, y, 0, out, tint); w.rail(s0, s1, y, out - 0.05, 0.95, 0.15, rails);
  for (const s of [s0, s1]) for (const up of [0.08, 0.95]) w.box('cream', s - 0.03, s + 0.03, y + up - 0.03, y + up + 0.02, 0, out, rails);
  return y;
}

/** The long brick flats: brick fields that come forward, balconies between them, and shops behind white piers under a band of dark shakes. */
function brickFlats(w: Wall) {
  const { box, run, long, pavement, shop, window, barrel, rail, pane } = w, Y = pavement(long / 2), OUT = 0.9, SHAKE = as(0x5b5650, 'ribs'), TRIM = as(0x9b9a94);
  const BRICKS = [[0, 3.3], [10.1, 18.5], [25.3, long]], OPEN = [[3.3, 10.1], [18.5, 25.3]];
  for (const [a, b] of BRICKS) {
    box('brick', a, b, Y + 3.9, Y + 9.7, 0, OUT, CLAY); box('cream', a - 0.12, b + 0.12, Y + 9.7, Y + 10.1, -0.2, OUT + 0.25, TRIM); box('cream', a - 0.05, b + 0.05, Y + 9.45, Y + 9.7, 0, OUT + 0.15, as(0x4a3a34));
    const n = b - a > 6 ? 2 : 1, step = (b - a) / n;
    for (let i = 0; i < n; i++) for (const y of [Y + 5.05, Y + 7.6]) { const m = a + (i + 0.5) * step, half = n > 1 ? 1.8 : Math.min(1.7, step / 2 - 0.35); window(m - half, m + half, y, y + 1.15, { n: n > 1 ? 4 : 3, d: OUT + 0.05, wide: 0.06, frame: PALE }); }
  }
  for (const [a, b] of OPEN) {
    box('cream', a, b, Y + 9.3, Y + 9.7, -0.2, OUT + 0.1, as(0x8a8983)); field(w, a, b, Y + 3.9, Y + 9.3, as(0x4b4541), 0.02);
    for (const y of [Y + 4.1, Y + 6.65]) {
      box('cream', a, b, y - 0.3, y, 0, OUT, as(0x7b4c3e)); rail(a, b, y, OUT - 0.05, 0.95, 0.13, as(0x3b3a38));
      for (const k of [0, 1]) { const m = a + (b - a) * (k + 0.5) / 2; window(m - 1.2, m + 1.2, y + 0.1, y + 2.05, { n: 3, frame: PALE, d: 0.06 }); }
    }
    box('brick', (a + b) / 2 - 0.12, (a + b) / 2 + 0.12, Y + 4.1, Y + 9.3, 0, OUT - 0.1, CLAY);
  }
  run('ribs', [[0, Y + 4.05], [0.95, Y + 4.05], [1.25, Y + 3.25], [1.15, Y + 3.25], [0, Y + 3.3]], 3.3, long, SHAKE);
  // The shops. The street falls, so each has its own step.
  field(w, 0, long, -1, Y + 3.3, as(0x3c3632), 0.03);
  for (const s of [3.1, 6.6, 9.9]) box('white', s, s + 0.45, -1, Y + 3.3, 0, 0.75, WHITE); for (const s of [18.4, 21.8, 25.2, 29.7]) box('brick', s, s + 0.5, -1, Y + 3.3, 0, 0.75, as(0x9c7a5c, 'brick'));
  shop(0.2, 2.9, 2.6, { n: 2, d: 0.1 }); shop(3.7, 6.4, 2.7, { n: 2, sill: 0.3, d: 0.1 }); shop(7.2, 9.7, 2.7, { n: 2, door: 1, d: 0.1 });
  shop(10.5, 13.8, 2.7, { n: 3, sill: 0.55, frame: as(0xa05c90), base: as(0x8b5a94), d: 0.1 }); shop(14, 16.2, 2.7, { n: 2, door: 0, frame: as(0xa05c90), d: 0.1 }); shop(16.4, 18.2, 2.7, { n: 1, sill: 0.4, d: 0.1 });
  shop(19.1, 21.6, 2.6, { n: 2, door: 0, d: 0.1 }); shop(22.5, 25, 2.6, { n: 2, sill: 0.45, d: 0.1 });
  box('cream', 18.5, 21.8, Y + 2.75, Y + 3.6, 1.15, 1.3, NIGHT); box('cream', 22, 25.1, Y + 2.85, Y + 3.55, 1.15, 1.3, as(0xc9d0d6));
  // The way in to the flats.
  const p = pavement(27.5); box('cream', 25.8, 29.6, p, Y + 3.2, 0.04, 0.06, NIGHT); pane(28, 29.2, p + 0.1, p + 2.3, 0.12); box('cream', 25.9, 26.9, p + 0.1, p + 1.7, 0.3, 0.75, as(0x5d6c84)); for (let k = 0; k < 8; k++) box('cream', 25.95 + (k % 4) * 0.24, 26.13 + (k % 4) * 0.24, p + (k < 4 ? 0.3 : 0.95), p + (k < 4 ? 0.75 : 1.45), 0.75, 0.77, as([0xb5b0a4, 0xa85a3c, 0x5f8a94, 0xc7a94c][(k * 3) % 4]));
  for (let k = 0; k < 11; k++) barrel(-1.2 + k * 0.4, -0.8 + k * 0.4, 4, 2.75, 1.7, k % 2 ? WHITE : NIGHT, { face: 0.35, y: Y });
}
/** Their side on Kitchener: brick with a few windows, and the striped awning on the corner. */
function brickSide(w: Wall, high: number) {
  const { box, long, floor, shop, barrel, window, table } = w, y = floor(long - 3, 0);
  box('cream', 0, long, high + 0.15, high + 0.5, 0, 0.35, as(0x9b9a94)); for (const s of [2.6, 7.4, 12.2, 17]) for (const h of [high - 2.1, high - 4.7]) window(s - 0.9, s + 0.9, h, h + 1.2, { n: 2, frame: PALE });
  field(w, 0, long, -0.5, y + 3.2, as(0x6b4a3b), 0.04); shop(long - 5.6, long - 0.4, 2.6, { n: 4, sill: 0.4, d: 0.1 });
  for (let k = 0; k < 18; k++) barrel(long - 6.2 + k * 0.4, long - 5.8 + k * 0.4, 4, 2.75, 1.6, k % 2 ? WHITE : NIGHT, { face: 0.35, y });
  for (const s of [long - 5, long - 2.8]) table(s, 0.9);
}

/** The green row: boards between tiled piers, wide white windows, and an awning of its own over each shop. */
function greenRow(w: Wall) {
  const { box, run, long, pavement, shop, window, hood, barrel, table } = w, Y = pavement(long / 2), STEP = 4.6, BOARD = as(0x6e7360, 'white'), TILE = as(0x55302a, 'brick'), n = 6;
  box('white', 0, long, Y + 2.7, Y + 6.3, 0, 0.05, BOARD);
  run('ribs', [[0, Y + 6.75], [0.25, Y + 6.75], [0.75, Y + 6.3], [0.75, Y + 6.15], [0, Y + 6.15]], -0.05, long + 0.05, as(0x3c463f, 'ribs'));
  field(w, 0, long, -1, Y + 2.7, as(0x34302d), 0.03);
  for (let i = 0; i <= n; i++) { const s = i * STEP; box('brick', s, s + 0.4, Y + 3.3, Y + 6.2, 0, 0.3, TILE); box('cream', s, s + 0.42, -1, Y + 2.95, 0, 0.42, WHITE); }
  box('brick', long - 0.35, long, Y + 0.2, Y + 6.2, 0, 0.3, TILE);
  for (let i = 0; i < n; i++) {
    const a = i * STEP + 0.42, b = a + STEP - 0.42, y = pavement((a + b) / 2);
    window(a + 0.3, b - 0.3, Y + 3.95, Y + 5.2, { n: 3, d: 0.12, wide: 0.09 });
    box('cream', a, b, y + 2.65, Y + 3.3, 0, 0.4, WHITE);
    shop(a + 0.1, b - 0.1, 2.6, { n: 3, door: [2, 0, 2, 0, 1, 0][i], sill: i === 5 ? 0.6 : 0.35, strip: 0.4, d: 0.08, base: i === 5 ? WHITE : BLACK });
  }
  const at = (i: number): [number, number] => [i * STEP + 0.3, (i + 1) * STEP + 0.12];
  box('cream', 0.5, STEP, Y + 3, Y + 3.6, 0.4, 0.5, as(0xc9ccd0)); box('cream', 0.7, 1.5, Y + 3.15, Y + 3.45, 0.5, 0.52, as(0x3b5a96));
  [RED, NIGHT, as(0x4c4247), as(0x2549a8)].forEach((tint, k) => { const [a, b] = at(k + 1); hood(a, b, 3.95, 2.5, 1.15, tint, { face: 0.75, y: Y }); });
  { const [a, b] = at(5); barrel(a, b, 3.9, 2.55, 1.05, as(0x8a4f3e), { face: 0.6, y: Y, board: as(0xc3c8bd) }); }
  box('cream', 27.9, long - 0.4, -1, Y + 3, 0, 0.06, NIGHT); box('cream', 28.1, long - 0.45, Y + 3.05, Y + 3.9, 0, 0.2, as(0x6b756c)); grille(w, 28.1, long - 0.5, pavement(29) + 0.1, pavement(29) + 2.4, 0.1, DARK, 0.3);
  grille(w, 3.3, 4.4, pavement(4) + 0.1, pavement(4) + 2.5, 0.2, NIGHT, 0.25);
  for (const s of [5.9, 7.7, 10.6, 12.6]) table(s, 0.85, as(0xa8282a));
}
/** The low white house: a white board on white piers under a black edge, with dark glass. */
function lowWhite(w: Wall, high: number) {
  const { box, long, pavement, shop } = w, y = pavement(long / 2);
  box('cream', 0, long, y + 3.9, high + 0.52, 0, 0.3, as(0x26232a)); box('cream', long * 0.4, long, high + 0.4, high + 0.7, 0, 0.3, as(0x26232a)); box('cream', 0, long, -0.6, y + 3.9, 0, 0.1, as(0xcfcec8));
  shop(0.7, 4.2, 2.6, { n: 3, sill: 0.35, strip: 0, base: WHITE, d: 0.16 }); shop(4.4, 5.9, 2.6, { n: 2, door: 0, strip: 0, d: 0.14 }); shop(6.1, 9.5, 2.6, { n: 3, sill: 0.35, strip: 0, base: WHITE, d: 0.16 });
  [0x4d7fa8, 0x4f9a86, 0xb0484a, 0x4d7fa8, 0x8a5a9a].forEach((c, i) => { const s = 0.9 + i * 1.95; box('cream', s, s + 0.34, y + 3.3, y + 3.64, 0.1, 0.12, as(c)); box('cream', s + 0.1, s + 0.24, y + 3.4, y + 3.54, 0.12, 0.13, WHITE); });
  box('cream', 0, long, y + 2.65, y + 2.72, 0, 0.2, DARK);
}
const FIR = as(0x24463d);
/** The corner at Charles: white plaster, two boxed windows under green tiles, a green cornice on brackets, and a dark shop floor. */
function cornerBays(w: Wall, high: number) {
  const { box, run, long, pavement, shop, window } = w, y = pavement(long / 2), SHADE = as(0x35353b);
  cornice(w, high - 0.05, high + 0.52, 0.7, FIR, FIR, 0.55);
  for (const [a, b, n] of [[0.95, 3.85, 3], [6.75, 9.55, 3]] as const) {
    box('cream', a, b, y + 3.7, y + 5.75, 0, 0.45, WHITE); run('ribs', [[0, y + 6.05], [0.62, y + 5.72], [0.62, y + 5.62], [0, y + 5.62]], a - 0.12, b + 0.12, as(0x2d5a4c, 'ribs'));
    window(a + 0.35, b - 0.35, y + 4, y + 5.45, { n, frame: FIR, d: 0.5, up: 0.62, wide: 0.1 });
  }
  window(4.5, 6.15, y + 4, y + 5.5, { n: 2, frame: FIR, d: 0.08, up: 0.62, wide: 0.12 }); for (const s of [4.05, 6.35]) box('cream', s, s + 0.26, y + 4.15, y + 4.45, 0, 0.1, FIR);
  field(w, 0, long, -0.6, y + 3.5, SHADE, 0.12); box('cream', 0, long, y + 3.42, y + 3.55, 0, 0.2, NIGHT);
  shop(0.6, 3.6, 2.45, { n: 2, sill: 0.45, strip: 0, frame: PALE, base: SHADE, d: 0.18 }); shop(3.7, 4.75, 2.45, { n: 1, door: 0, strip: 0, frame: DARK, d: 0.16 }); box('cream', 4.75, 5.15, y, y + 2.5, 0, 0.2, as(0x5fa78a)); shop(5.2, 6.4, 2.45, { n: 1, door: 0, strip: 0.4, d: 0.14 }); shop(6.7, 9.75, 2.45, { n: 2, sill: 0.45, strip: 0, frame: PALE, base: SHADE, d: 0.18 });
  box('cream', 7.1, 9.3, y + 0.5, y + 0.75, 0.2, 0.24, as(0x9c3b34));
}
/** Its side on Charles: the cornice goes on, and a dark porch closes a part of the pavement. */
function cornerSide(w: Wall, high: number) {
  const { box, long, floor, shop, window, pane } = w, y = floor(4, 0);
  cornice(w, high - 0.05, high + 0.52, 0.7, FIR, FIR, 0.55); field(w, 0, long, -1, y + 3.5, as(0x35353b), 0.12);
  for (const s of [3, 7.5, 12.5, 18, 23]) window(s - 0.6, s + 0.6, high - 2.6, high - 1.2, { n: 1, frame: FIR, d: 0.08, up: 0.6 });
  shop(0.5, 2.6, 2.45, { n: 1, sill: 0.45, strip: 0, frame: PALE, d: 0.16 });
  box('cream', 3.2, 10, y + 2.35, y + 2.6, 0, 1.3, NIGHT); box('cream', 3.2, 10, floor(6.5, 1.2) - 0.3, y + 1, 1.2, 1.3, as(0x2f3034)); for (let s = 3.2; s < 10; s += 1.36) { box('cream', s, s + 0.08, y + 0.9, y + 2.4, 1.2, 1.3, NIGHT); pane(s + 0.1, s + 1.3, y + 1, y + 2.35, 1.27, 0.7); }
}

const IVY = as(0x2f7a4a), CLOVE = as(0xa8704a);
/** The hut in the park: orange walls, green painted leaves, a row of high windows, and a flat roof that reaches out. */
function hutWall(w: Wall, high: number, doors: number[], leaves: [number, number]) {
  const { box, long, put } = w, [a, b] = leaves;
  box('cream', 0, long, high - 0.85, high - 0.1, 0, 0.03, as(0xb9b6ad)); for (let s = 0.4; s + 1.3 < long; s += 1.5) w.pane(s, s + 1.3, high - 0.78, high - 0.16, 0.07, 0.4);
  field(w, a, b, -0.4, high - 0.9, IVY, 0.05);
  // Leaves are painted on the green part.
  for (let i = 0; i < (b - a) * 9; i++) { const s = a + 0.12 + (i * 0.618 % 1) * (b - a - 0.24), y = 0.1 + (i * 0.383 % 1) * (high - 1.25); box('cream', s - 0.09, s + 0.09, y, y + 0.13, 0.05, 0.06, as([0x4c9a5c, 0x1f5c3a, 0x69ad62][i % 3])); }
  for (const s of doors) { const y = w.floor(s, 0.2); box('cream', s - 0.5, s + 0.5, y, y + 2.05, 0, 0.09, as(0x27452f)); put(new IcosahedronGeometry(0.05, 0).translate(s + 0.36, y + 1, 0.12), 'steel'); }
}
function hutFront(w: Wall, high: number) {
  const { box, long, floor, run } = w;
  hutWall(w, high, [2.6, 7.4], [1.6, 8.6]);
  // The roof rises to the street.
  const deep = 10.4; run('cream', [[0.9, high + 0.75], [0.9, high + 0.5], [-deep, high + 0.42], [-deep, high + 0.62]], -0.8, long + 0.7, as(0xb9bcbc)); field(w, 0, long, high - 0.1, high + 0.5, as(0xb9b6ad), 0.02);
  for (let s = 4.2; s < 5.9; s += 0.24) box('wood', s, s + 0.05, floor(5, 0.3), high - 0.9, 0.3, 0.36); for (let y = 0.3; y < high - 1; y += 0.24) box('wood', 4.2, 5.9, y, y + 0.05, 0.32, 0.38);
  [as(0x3a3f45), as(0x2458a0), as(0x3a3f45)].forEach((tint, i) => { const s = 9 + i * 0.52, y = floor(s, 0.5); box('cream', s, s + 0.46, y, y + 1.02, 0.15, 0.7, tint); });
}

const DOVE = as(0xaeadb0), BLUSH = as(0xc88f9e);
/** The grey corner at William: pale plaster, white windows with small panes over them, and a plain raised board on the corner. */
function greyCorner(w: Wall, high: number) {
  const { box, long, pavement, shop } = w, y = pavement(long / 2);
  field(w, 0, long, -0.6, high + 0.48, DOVE, 0.06); box('cream', -0.05, long + 0.05, high - 0.65, high - 0.5, 0, 0.2, WHITE); box('cream', -0.05, long + 0.05, high + 0.35, high + 0.52, 0, 0.18, PALE);
  box('cream', -0.25, 2.6, high - 0.2, high + 1.2, -1.4, 0.3, WHITE); box('cream', -0.05, 2.4, high - 0.02, high + 1.02, 0.3, 0.32, as(0xd9c3bd));
  shop(0.6, 3.7, 2.9, { n: 3, sill: 0.6, strip: 0.6, frame: WHITE, base: DOVE, d: 0.12 }); shop(4.4, 5.4, 2.6, { n: 1, door: 0, strip: 0.4, frame: PALE, d: 0.1 }); shop(6, 9.1, 2.9, { n: 3, sill: 0.6, strip: 0.6, frame: WHITE, base: DOVE, d: 0.12 });
  box('cream', 0.5, 3.8, y + 3.05, y + 3.35, 0.06, 0.09, as(0x8b8a8f)); box('cream', 5.9, 9.2, y + 3.05, y + 3.35, 0.06, 0.09, as(0x8b8a8f));
}
/** Its side on William: a black awning over a terrace of new wood, with pink parasols. */
function greyCornerSide(w: Wall, high: number) {
  const { box, long, floor, shop, awning, table, parasol } = w, y = floor(long - 5, 0), PLANK = as(0xa8855a);
  field(w, 0, long, -1, high + 0.48, DOVE, 0.05); shop(long - 2.4, long - 0.4, 2.9, { n: 2, sill: 0.6, strip: 0.6, frame: WHITE, base: DOVE, d: 0.1 }); awning(long - 15, long - 2.7, 3.7, 2.9, 1.2, NIGHT, { y }); shop(long - 14, long - 3, 2.7, { n: 6, sill: 0.4, frame: DARK, d: 0.08 });
  for (let s = long - 14.4; s < long - 0.2; s += 0.16) { const f = floor(s, 2.1); box('cream', s, s + 0.1, f, f + 1.05, 2.1, 2.14, PLANK); } box('cream', long - 14.4, long - 0.2, floor(long - 7, 2.1) + 1, floor(long - 7, 2.1) + 1.08, 2.04, 2.2, PLANK);
  for (let i = 0; i < 5; i++) { const s = long - 2 - i * 2.7; table(s, 1.2, as(0x8a6a48)); parasol(s + 0.2, 1.25, BLUSH, 1.15); }
}

const LIME = as(0xc9c5bb, 'brick'), TAUPE = as(0x85766a);
/** A black lamp on a bent arm over a wall. */
function gooseneck({ put, box }: Wall, s: number, y: number) { box('cream', s - 0.015, s + 0.015, y, y + 0.35, 0.05, 0.08, NIGHT); box('cream', s - 0.015, s + 0.015, y + 0.32, y + 0.35, 0.05, 0.6, NIGHT); put(new CylinderGeometry(0.04, 0.15, 0.16, 8).translate(s, y + 0.22, 0.6), 'cream', NIGHT); }
/** The corner at Kitchener: a red shop, then white painted brick with a round awning, a row of lamps, and a terrace. */
function whiteCorner(w: Wall, high: number) {
  const { box, long, pavement, shop, barrel, hood, table, put } = w, y = pavement(long / 2), split = 8.9, a = pavement(split / 2);
  box('cream', 0, split, a + 4.6, high + 0.5, 0, 0.12, as(0xb7a9a4)); box('brick', 0, split, -0.4, a + 3, 0, 0.05, as(0x463a37, 'brick')); box('brick', 0, 0.5, -0.4, high + 0.9, 0, 0.35, as(0x9d6a58, 'brick'));
  hood(0.5, split - 0.05, 4.7, 3, 1.25, as(0xb82a30), { face: 1.05, y: a }); shop(0.8, 3.9, 2.75, { n: 3, door: 1, strip: 0.4, d: 0.08 }); shop(4.4, 8.3, 2.75, { n: 3, sill: 0.5, strip: 0.4, d: 0.08 });
  box('brick', split, long, -0.4, high + 0.7, 0, 0.14, LIME); box('cream', split - 0.05, long + 0.16, high + 0.15, high + 0.7, -0.2, 0.26, TAUPE); box('cream', split - 0.05, long + 0.2, high + 0.7, high + 0.82, -0.3, 0.36, as(0x5c5049)); box('cream', split, long + 0.15, y + 2.75, y + 2.95, 0, 0.22, TAUPE);
  for (let s = split + 0.8; s < long; s += 1.15) gooseneck(w, s, high + 0.5);
  shop(split + 1.2, split + 3.4, 2.7, { n: 2, door: 1, d: 0.2, strip: 0.5 }); box('cream', split + 4.2, long - 1.7, y + 0.3, y + 2.7, 0, 0.18, NIGHT); for (let s = split + 4.4; s < long - 2.6; s += 1.2) w.pane(s, s + 1.1, y + 0.45, y + 2.6, 0.24, 0.8);
  barrel(split + 0.9, split + 3.7, 4, 2.65, 1.3, as(0x6f544d), { face: 0.2, y }); porch(w, split + 4, long + 0.4, 1.9); for (const s of [split + 5.4, split + 7.6, split + 9.6]) { table(s, 0.95); put(new IcosahedronGeometry(0.32, 0).translate(s + 1.05, w.floor(s, 1.5) + 0.75, 1.5), 'leaf'); }
  for (const s of [2.2, 6]) table(s, 0.95, as(0x8d8f92));
}
/** Its side on Kitchener: white brick, then grey boards, and red parasols over the terrace. */
function whiteCornerSide(w: Wall, high: number) {
  const { box, long, window, floor, table, parasol, put } = w;
  box('brick', 0, 5.4, -1, high + 0.7, 0, 0.14, LIME); box('cream', -0.16, 5.4, high + 0.15, high + 0.7, -0.2, 0.26, TAUPE); box('cream', 0, 5.4, floor(2, 0) + 2.75, floor(2, 0) + 2.95, 0, 0.22, TAUPE); for (let s = 0.8; s < 5.2; s += 1.1) gooseneck(w, s, high + 0.5);
  box('white', 5.4, long, -1, high + 0.3, 0, 0.08, as(0x7d8179, 'white')); box('cream', 5.4, long, high - 1.6, high - 1.45, 0, 0.14, as(0x6a6e67)); window(6.6, 8.6, floor(7, 0) + 0.9, floor(7, 0) + 2.7, { n: 1, frame: NIGHT, d: 0.12 }); window(13, 14.4, floor(13, 0) + 1.2, floor(13, 0) + 2.6, { n: 1, frame: NIGHT, d: 0.12 });
  porch(w, 0, 12.5, 1.9); for (let s = 0.9; s < 12; s += 1.6) put(new IcosahedronGeometry(0.3, 0).translate(s, floor(s, 1.95) + 1.05, 1.95), 'leaf');
  for (const s of [2.4, 5.6, 8.8]) { table(s, 0.95); parasol(s, 1, as(0xb4382e), 1.15); }
}

/** The dark grey house with a copper edge: six white windows, and a purple, a black and a cream awning. */
function copperEdge(w: Wall, high: number) {
  const { box, long, pavement, shop, window, hood, barrel, awning, table } = w, y = pavement(long / 2), PLUM = as(0x43306b), WINE = as(0x5a3f94);
  box('cream', -0.05, long + 0.05, high + 0.12, high + 0.56, -0.2, 0.2, as(0x9d6248)); field(w, 0, long, y + 2.6, high + 0.12, as(0x4a4b4f), 0.02);
  for (const [a, b] of [[0.4, 2.1], [2.8, 4.5], [5.7, 6.9], [7.6, 9.3], [10, 11.6], [12.3, 14]]) window(a, b, y + 5.3, y + 6.65, { n: 2, d: 0.08, wide: 0.08 });
  hood(-0.1, 5.15, 5, 2.75, 1.35, WINE, { face: 0.9, y }); box('cream', 0.2, 4.85, y + 2.9, y + 3.5, 1.35, 1.37, as(0x3a2570)); barrel(5.2, 10.5, 5, 2.75, 1.35, as(0x26272a), { face: 0.75, y }); barrel(10.55, long + 0.1, 5, 2.75, 1.35, as(0xbdb39c), { face: 0.95, y, board: NIGHT });
  field(w, 0, 5.2, -0.4, y + 2.75, PLUM, 0.05); for (let v = 0.3; v < 2.7; v += 0.3) box('cream', 0, 5.2, y + v, y + v + 0.03, 0.05, 0.07, as(0x322254)); shop(1.9, 3.9, 2.5, { n: 3, door: 1, frame: as(0xb9a8d6), strip: 0.4, d: 0.1 });
  field(w, 5.2, 10.5, -0.4, y + 2.75, as(0x241f1e), 0.04); shop(5.5, 7.4, 2.5, { n: 2, door: 0, d: 0.08 }); box('cream', 8, 10.2, y, y + 2.3, 0, 0.1, as(0x7a4630)); for (let k = 0; k < 9; k++) box('glow', 8.12 + (k % 3) * 0.7, 8.72 + (k % 3) * 0.7, y + 0.3 + Math.floor(k / 3) * 0.66, y + 0.84 + Math.floor(k / 3) * 0.66, 0.1, 0.12, as(0x8f7a5c, 'glow'));
  awning(7.2, 10.4, 2.75, 2.45, 1.7, as(0x3a3b3f), { y, flap: 0.12 }); for (const s of [6.9, 9.2]) table(s, 0.95); w.rail(6, 10.4, y, 1.75, 0.95, 0.15);
  box('cream', 10.7, 11.5, y, y + 2.2, 0, 0.12, as(0x2c82b8)); box('cream', 11.6, long - 0.4, y - 0.4, y + 2.4, 0, 0.1, as(0xc7a32c)); box('cream', 11.6, long - 0.4, y - 0.4, y + 0.3, 0, 0.16, WHITE); w.pane(11.8, 13.2, y + 1.2, y + 2.3, 0.14, 0.7); w.pane(13.4, 14.8, y + 1.2, y + 2.3, 0.14, 0.7); box('cream', 11.6, long - 0.4, y + 0.55, y + 0.85, 0.1, 0.13, as(0x2f86bd));
}
/** The white market: stucco over a dark canopy, red tiles, and stalls with fruit. */
function whiteMarket(w: Wall, high: number) {
  const { box, long, pavement, shop, window, pane } = w, y = pavement(long / 2), TILE = as(0x8c2a2c);
  edge(w, high + 0.03, as(0x3a3633), 0.2); box('cream', 0, long, high - 0.02, high + 0.34, 0, 0.1, as(0x3a3633)); for (let i = 0; i < 7; i++) window(0.9 + i * 3.15, 2.55 + i * 3.15, y + 5.4, y + 6.6, { n: 2, d: 0.08, frame: PALE });
  // Short strokes of the trowel lie on the stucco.
  for (let i = 0; i < 130; i++) { const s = 0.2 + (i * 0.618 % 1) * (long - 0.8), v = y + 4 + (i * 0.383 % 1) * (high - y - 4.2), k = i % 2 ? 0.12 : -0.12; bar(w, [s, v], [s + 0.3, v + k], 0.012, 0.03, as(0xd6d4cd)); }
  box('cream', 0, long, y + 3.5, y + 3.8, 0, 1.9, as(0x46423e)); for (let s = 1.5; s < long; s += 4) bar(w, [s, y + 3.8], [s + 0.02, y + 5.1], 0.9, 0.03, DARK);
  field(w, 0, long, -0.5, y + 3.5, TILE, 0.04); shop(0.5, 1.5, 2.65, { n: 1, door: 0, d: 0.08 }); shop(1.9, 3.1, 2.75, { n: 1, sill: 0.8, base: TILE, strip: 0, d: 0.08 }); shop(3.3, 4.6, 2.75, { n: 1, sill: 0.8, base: TILE, strip: 0, d: 0.08 }); shop(4.8, 6.6, 2.65, { n: 2, door: 0, frame: PALE, strip: 0.4, d: 0.08 });
  for (let i = 0; i < 4; i++) { const a = 6.9 + i * 3.6, b = a + 3.3, f = pavement(a + 1.6); pane(a, b, f + 0.9, f + 2.8, 0.1, 0.9); box('cream', b, b + 0.3, -0.5, f + 3.2, 0, 0.14, TILE); fruit(w, a + 0.1, b - 0.1, 0.25, 3); }
  shop(21.4, long - 0.2, 2.6, { n: 1, door: 0, d: 0.08 });
  box('cream', 18.6, 18.8, y + 4.3, y + 6.2, 0.2, 1.4, as(0xc79a2e)); box('cream', 18.57, 18.83, y + 5, y + 5.5, 0.3, 1.3, as(0xb03a30));
}
/** The small house between: a pleated white shade over glass that goes back to its door, and red tiles. */
function pleats(w: Wall, high: number) {
  const { box, run, long, pavement, shop } = w, y = pavement(long / 2), TILE = as(0x7d2f2b);
  box('cream', -0.03, long + 0.03, high + 0.3, high + 0.52, 0, 0.16, NIGHT); field(w, 0, long, -0.5, high + 0.3, as(0xa9a8a1), 0.03);
  for (let s = 0.4; s < 6.3; s += 0.2) run('cream', [[0, y + 4.1], [0.75, y + 3.45], [0.75, y + 3.2 + 0.08 * (Math.round(s * 5) % 2)], [0, y + 3.5]], s, s + 0.11, as(0xc6c4ba));
  shop(0.3, 2.5, 2.7, { n: 2, sill: 0.55, frame: PALE, base: TILE, d: 0.12 }); shop(2.55, 3.6, 2.7, { n: 1, door: 0, d: 0.06 }); shop(3.65, 5.8, 2.7, { n: 2, sill: 0.55, frame: PALE, base: TILE, d: 0.12 });
  box('brick', 5.9, 6.4, -0.5, y + 3.2, 0, 0.2, as(0x6d4030, 'brick')); box('cream', 6.5, 7.35, y, y + 2.5, 0, 0.06, NIGHT); box('cream', 0, 0.28, -0.5, y + 2.8, 0, 0.14, TILE);
}
const OXIDE = as(0x7d3436, 'brick');
/** The red brick block of three floors: high windows, a stair for fires over the door, and a grey, a red and a blue awning. */
function fireStair(w: Wall, high: number) {
  const { box, long, pavement, shop, window, awning, barrel, rail } = w, y = pavement(long / 2), SILL = as(0xc0ae90), IRON = as(0x2c2a2b);
  box('cream', -0.05, long + 0.05, y + 10.6, high + 0.52, 0, 0.12, as(0x453a3a)); box('cream', -0.08, long + 0.08, high + 0.4, high + 0.56, -0.1, 0.2, as(0x332d2e));
  for (const [m, half] of [[1.45, 0.56], [4.05, 0.42], [5.5, 0.42], [9.15, 0.4], [10.55, 0.4], [13.25, 0.56]]) for (const [a, b] of [[4.85, 6.8], [7.95, 9.8]]) { window(m - half, m + half, y + a, y + b, { n: 1, up: 0.5, frame: SILL, wide: 0.1, d: 0.04 }); box('cream', m - half - 0.2, m + half + 0.2, y + a - 0.26, y + a - 0.1, 0, 0.16, as(0xcfc6b0)); }
  for (const v of [4.7, 7.85]) {
    window(6.9, 7.75, y + v, y + v + 2.1, { n: 2, up: 0.7, frame: SILL, wide: 0.09 });
    box('cream', 5.7, 8.8, y + v - 0.16, y + v - 0.08, 0.05, 1.15, IRON); rail(5.7, 8.8, y + v - 0.1, 1.12, 0.95, 0.13, IRON); for (const s of [5.7, 8.77]) for (const up of [0.4, 0.85]) box('cream', s, s + 0.03, y + v + up, y + v + up + 0.04, 0.05, 1.15, IRON); for (const s of [5.8, 8.7]) bar(w, [s, y + v - 1], [s + 0.02, y + v - 0.15], 0.5, 0.05, IRON);
  }
  // The flight between the two landings, and the ladder to the roof.
  for (const d of [0.45, 0.95]) bar(w, [6.2, y + 4.65], [8.3, y + 7.75], d, 0.07, IRON); for (let k = 0; k < 12; k++) { const t = (k + 0.5) / 12; box('cream', 6.2 + 2.1 * t - 0.1, 6.2 + 2.1 * t + 0.1, y + 4.65 + 3.1 * t, y + 4.68 + 3.1 * t, 0.45, 0.95, IRON); }
  for (const s of [6.05, 6.5]) box('cream', s, s + 0.04, y + 7.8, high + 1.6, 0.3, 0.34, IRON); for (let v = 8.1; v < high + 1.4 - y; v += 0.33) box('cream', 6.05, 6.54, y + v, y + v + 0.03, 0.3, 0.34, IRON);
  // The shops.
  box('brick', 0, long, -0.6, y + 3.8, 0, 0.12, as(0x7a2f2f, 'brick')); box('cream', 0.7, 4.4, y + 3.1, y + 3.85, 0.12, 0.3, NIGHT); shop(1.1, 3.5, 2.6, { n: 2, sill: 0.5, strip: 0, frame: PALE, d: 0.16 }); shop(3.6, 4.5, 2.6, { n: 1, door: 0, strip: 0, d: 0.16 }); shop(5, 6.6, 2.6, { n: 2, sill: 0.3, strip: 0.5, d: 0.16 }); shop(6.7, 9.4, 2.6, { n: 3, door: 1, strip: 0.5, d: 0.16 }); shop(10.9, 13.4, 2.6, { n: 3, sill: 0.35, strip: 0, d: 0.16 }); shop(13.5, 14.6, 2.6, { n: 1, door: 0, strip: 0, d: 0.16 });
  awning(-0.6, 4.6, 3.1, 2.45, 1.4, as(0x8a8785), { y, flap: 0.25 }); barrel(4.8, 10, 3.95, 2.65, 1.2, as(0xb23a40), { face: 0.65, y }); box('cream', 5.3, 9.5, y + 2.8, y + 3.35, 1.2, 1.22, as(0xd2c4c0)); barrel(10.3, long + 0.1, 4.05, 2.7, 1.25, as(0x2f78b4), { face: 0.3, y }); box('cream', 10.3, long + 0.1, y + 2.7, y + 3, 1.25, 1.27, as(0x2567a6));
}

const SLATE = as(0x54555a), SHADE = as(0x494a4f);
/** The dark flats at Charles: white windows in a long strip, then two floors of bays with balconies between them, over a row of shops. */
function darkFlats(w: Wall) {
  const { box, long, pavement, shop, window, awning, barrel, hood, rail, table } = w, Y = pavement(long / 2), BACK = 1.7, deep = behind(w, BACK), LINE = as(0xb7b6b0), top = Y + 11.9;
  field(w, 0, long, Y + 3.5, Y + 6.55, SLATE, 0.04); for (const v of [3.75, 5.85]) box('cream', 0, long, Y + v, Y + v + 0.1, 0, 0.14, LINE); for (let i = 0; i < 14; i++) { const a = 0.35 + i * 2.87; window(a, a + (i % 3 ? 2.45 : 1.9), Y + 4.05, Y + 5.65, { n: i % 3 ? 3 : 2, d: 0.1, wide: 0.08 }); }
  // The bays come forward to the front. Their sides are cut.
  const BAYS: [number, number][] = [[0.1, 5.6], [8.4, 14.8], [17.2, 23.1], [26.3, 32], [34.6, long]], at = (a: number, b: number, by: number) => [[a, -BACK], [a, -0.95], [a + 0.95 - by, by], [b - 0.95 + by, by], [b, -0.95], [b, -BACK]];
  for (const [a, b] of BAYS) {
    const up = b === long ? 0.55 : 0;
    slab(w, at(a, b, 0), Y + 6.1, top + up, SLATE); for (const v of [8.85, 11.75 + up]) slab(w, at(a - 0.06, b + 0.06, 0.09), Y + v, Y + v + 0.14, LINE);
    const m = (a + b) / 2, half = (b - a) / 2 - 1.05;
    for (const [low, high] of [[6.75, 8.3], [9.4, 10.6]]) for (const k of [-1, 1]) window(k < 0 ? m - half : m + 0.12, k < 0 ? m - 0.12 : m + half, Y + low, Y + high, { n: 2, d: 0.07, wide: 0.07 });
    box('cream', m - 0.17, m + 0.17, Y + 6.05, Y + 6.35, 0, 0.05, SHADE);
  }
  // The balconies: a door on each floor, a solid front below and a clear one above.
  BAYS.slice(1).forEach(([b], i) => {
    const a = BAYS[i][1], m = (a + b) / 2, y3 = Y + 6.1, y4 = Y + 8.75;
    for (const y of [y3, y4]) deep.window(a + 0.15, b - 0.15, y + 0.1, y + 2.1, { n: 2, d: 0.06 });
    box('cream', a - 0.5, b + 0.5, y4 - 0.1, y4 + 0.75, -0.75, -0.6, SLATE); box('cream', a, b, y4 - 0.2, y4 - 0.05, -BACK, -0.6, SLATE); box('cream', a - 0.4, b + 0.4, y4 + 0.98, y4 + 1.04, -0.72, -0.66, WHITE); box('cream', m - 0.08, m + 0.08, y3, top - 0.4, -BACK, -0.95, SLATE);
    box('cream', a, b, Y + 7.45, Y + 7.52, -0.1, -0.04, WHITE); for (let s = a; s < b; s += 0.9) box('cream', s, s + 0.04, Y + 6.5, Y + 7.5, -0.1, -0.06, WHITE); box('cream', a, b, top - 0.45, top - 0.25, -BACK, -0.9, LINE);
  });
  // The shops, from the north: the street rises to Charles.
  field(w, 0, long, -1.5, Y + 3.55, SHADE, 0.05);
  for (const s of [0, 5.2, 10.4, 14.4, 18.6, 23, 27.4, 31.6, 35.6]) { const y = pavement(s); box('cream', s, s + 0.7, y - 0.6, Y + 3.5, 0, 0.16, LEAD); for (let v = 0.5; v < 3; v += 0.5) box('cream', s, s + 0.7, y + v, y + v + 0.03, 0.16, 0.17, SHADE); }
  const p = (s: number) => pavement(s), row = (a: number, b: number, door: number, n = 3) => shop(a, b, 2.65, { n, door, sill: 0.35, strip: 0.4, frame: PALE, base: SHADE, d: 0.1 });
  row(0.9, 5, 2); row(6, 10.2, 0); row(11.3, 14.2, 2, 2); row(15.3, 18.4, 0, 2); row(19.4, 22.8, 1); row(23.9, 27.2, 0); row(28.2, 31.4, -1); row(32.4, 35.4, 1, 2); row(36.6, long - 0.5, -1);
  barrel(-0.2, 5.4, 4.3, 2.95, 1.25, as(0xc3c3bf), { face: 0.4, y: p(2.6) }); barrel(5.5, 10.4, 4.1, 2.85, 1.2, NIGHT, { face: 0.4, y: p(8) }); hood(10.6, 14.5, 3.9, 2.75, 1.1, as(0x6b2631), { face: 0.35, y: p(12.5) }); awning(14.6, 18.7, 3.7, 2.85, 1.2, as(0x37373a), { y: p(16.6), flap: 0.25 });
  // The coffee house has a wooden front and a small terrace.
  field(w, 18.7, 23, p(21) - 0.4, p(21) + 3.35, as(0x7d4d2e), 0.12); shop(19.1, 20.7, 2.7, { n: 1, sill: 0.5, strip: 0, frame: as(0x7d4d2e), d: 0.18 }); shop(20.9, 22.7, 2.7, { n: 2, door: 1, strip: 0, frame: as(0x7d4d2e), d: 0.18 }); awning(18.7, 23, 3.35, 2.8, 1.2, NIGHT, { y: p(21), flap: 0.2 });
  porch(w, 18.8, 22.2, 1.6, as(0x7a6350)); for (const s of [19.8, 21.4]) table(s, 0.85, as(0x7a5a3a));
  box('cream', 23.1, 27.4, p(25) + 2.8, p(25) + 3.35, 0.05, 0.3, NIGHT); awning(27.5, 31.5, 3.4, 2.95, 0.9, as(0x5e8078), { y: p(29.5), flap: 0.1 }); box('cream', 31.8, 35.7, p(33.7) + 2.75, p(33.7) + 3.2, 0.05, 0.3, as(0xb5383a)); box('cream', 32.2, 35.3, p(33.7) + 2.83, p(33.7) + 3.1, 0.3, 0.32, as(0xd2cfc8));
  rail(10.9, 14.2, p(12.5), 1.5, 0.95, 0.15);
}
/** Their side on Charles: four floors of white windows, and black awnings over the shop. */
function darkSide(w: Wall, high: number) {
  const { box, long, window, awning, shop, floor } = w, y = floor(3, 0), LINE = as(0xb7b6b0), top = high + 5.4;
  slab(w, [[0, 0], [0, 0.35], [2.6, 0.35], [3, 0]], y + 3, top + 0.65, SLATE); box('cream', 0, long, high + 5, top + 0.1, 0, 0.04, SLATE);
  for (const v of [high - 1.35, high + 1.75, top + 0.05]) box('cream', 0, long, v, v + 0.1, 0, 0.1, LINE);
  for (const v of [high - 3.05, high - 0.3, high + 2.3]) { window(0.5, 2.4, v, v + 1.45, { n: 2, d: 0.42 }); for (const s of [4.2, 6.4, 9.5, 12, 15.5, 18, 21, 23.6]) if (s + 1 < long) window(s, s + (s % 2 > 1 ? 0.9 : 1.3), v, v + 1.4, { n: 2, d: 0.08 }); }
  field(w, 0, long, -0.5, y + 2.95, SHADE, 0.04); shop(0.4, 3, 2.6, { n: 2, sill: 0.35, strip: 0, frame: PALE, d: 0.1 }); shop(3.4, 9, 2.6, { n: 4, sill: 0.5, strip: 0, frame: PALE, d: 0.1 }); for (const s of [0.2, 3.3, 6.3]) awning(s, s + 2.8, 3.3, 2.6, 0.95, NIGHT, { y, flap: 0.15 });
}
/** The low house of dark ribs: a deep black canopy, slats of warm wood, and glass. */
function darkRibs(w: Wall, high: number) {
  const { box, long, pavement, shop, window } = w, y = pavement(long / 2), SLAT = [0x8a4f2c, 0x74401f, 0x9a5c36];
  box('ribs', 0, long, y + 3.3, high + 0.5, 0, 0.1, as(0x4a4a4e, 'ribs')); box('cream', 0, long, high + 0.4, high + 0.54, 0, 0.16, NIGHT); box('cream', -0.15, 9.4, y + 2.9, y + 3.35, 0, 1.15, NIGHT);
  for (const [a, b] of [[0.45, 3.2], [8.3, 8.9]]) for (let s = a, i = 0; s < b; s += 0.12, i++) box('cream', s, s + 0.09, y - 0.5, y + 2.9, 0, 0.12, as(SLAT[i % 3]));
  window(0.85, 2.9, y + 1.9, y + 2.7, { n: 1, frame: as(0x74401f), d: 0.16, share: 0.9 }); shop(3.4, 7.35, 2.8, { n: 4, sill: 0.45, strip: 0, base: SHADE, d: 0.1 }); shop(7.4, 8.25, 2.8, { n: 1, door: 0, strip: 0, frame: PALE, d: 0.1 }); shop(9.05, long - 0.1, 2.7, { n: 1, sill: 0.4, strip: 0, frame: PALE, base: SHADE, d: 0.1 });
}
/** The orange house: two porches behind dark rails under ribbed roofs, a roof terrace, and an orange floor that stands back. */
function orangePorch(w: Wall, high: number) {
  const { box, run, long, pavement, put } = w, Y = pavement(long / 2), OUT = 1.9, RIB = as(0x6f7173, 'ribs'), TERRA = as(0xa3583a), up = behind(w, 3);
  field(w, 0, long, -0.5, high, as(0x2b2422), 0.03);
  for (const [a, b] of [[0.7, 7.6], [8.3, 18.8]]) {
    const y = pavement((a + b) / 2), n = Math.round((b - a) / 1.75);
    box('cream', a, b, y - 0.7, y + 0.3, 0, OUT, as(0x2a2527)); w.rail(a, b, y + 0.3, OUT - 0.05, 0.95, 0.13);
    run('ribs', [[0, y + 3.75], [OUT + 0.35, y + 2.95], [OUT + 0.35, y + 2.85], [0, y + 3.6]], a - 0.3, b + 0.3, RIB); box('cream', a - 0.3, b + 0.3, y + 2.75, y + 2.9, OUT + 0.2, OUT + 0.3, NIGHT);
    for (let i = 0; i <= n; i++) { const s = a + (b - a) * i / n; box('cream', s - 0.05, s + 0.05, y + 0.3, y + 3, OUT - 0.12, OUT - 0.02, NIGHT); }
    // Baskets with ferns and shades of cane hang under the roof. The room behind is lit.
    for (let i = 0; i < n; i++) { const s = a + (b - a) * (i + 0.5) / n; w.pane(s - 0.75, s + 0.75, y + 0.4, y + 2.6, 0.08, 0.85); if (i % 2) put(new IcosahedronGeometry(0.36, 0).translate(s, y + 2.4, OUT - 0.4), 'leaf'); else put(new CylinderGeometry(0.09, 0.2, 0.32, 8).translate(s, y + 2.45, OUT - 0.5), 'glow', as(0xb98a4e, 'glow')); }
    for (let s = a + 1; s < b - 0.5; s += 1.7) { box('cream', s - 0.35, s + 0.35, y + 1.05, y + 1.1, 0.7, 1.2, WOOD); box('cream', s - 0.03, s + 0.03, y + 0.3, y + 1.05, 0.92, 0.98, NIGHT); for (const k of [-0.55, 0.55]) box('cream', s + k - 0.15, s + k + 0.15, y + 0.95, y + 1, 0.8, 1.1, WOOD); }
  }
  box('cream', 7.65, 8.25, -0.5, Y + 2.6, 0, 0.1, as(0x3a2f2c)); box('cream', 18.9, long, -0.5, high + 0.45, 0, 0.12, as(0xb08a84)); const f = pavement(19.5); box('cream', 19, 19.95, f, f + 2.15, 0.12, 0.16, as(0x7b3a28));
  // The terrace on the roof, and the floor behind it.
  box('cream', 0, 18.8, high + 0.3, high + 0.5, 0, 0.3, as(0xa8a9a6)); for (const v of [0.7, 1]) box('cream', 0.1, 18.7, high + 0.45 + v, high + 0.5 + v, 0.05, 0.1, as(0x46403c)); for (let s = 0.1; s < 18.8; s += 1.6) box('cream', s, s + 0.05, high + 0.4, high + 1.5, 0.05, 0.1, as(0x46403c));
  up.box('cream', 3.8, 18.2, high + 0.4, Y + 6.75, -0.05, 0.05, TERRA); up.box('cream', 3.5, 18.5, Y + 6.75, Y + 7, -0.6, 0.75, as(0x5a3a2e)); up.window(12, 15.6, Y + 4.7, Y + 6.3, { n: 1, d: 0.12, wide: 0.1 }); up.window(6.6, 10.4, Y + 4.7, Y + 6.2, { n: 4, d: 0.12 }); up.window(16.3, 17.6, Y + 4.7, Y + 6.1, { n: 1, d: 0.12 });
}
const LEMON = as(0x9dc62e);
/** The corner twin at William: a lime green shop with a gate, and a black one beside it. */
function limeTwin(w: Wall, high: number) {
  const { box, long, pavement, shop, bars } = w, y = pavement(2.5), mid = 5.2, INK = as(0x23242b);
  field(w, 0, mid, -0.6, high + 0.5, LEMON, 0.08); field(w, mid, long, -0.6, high + 0.42, INK, 0.08);
  box('cream', -0.25, mid + 0.05, high + 0.35, high + 0.62, -0.1, 0.4, LEMON); box('cream', -0.12, mid, high + 0.2, high + 0.35, 0, 0.25, LEMON); box('cream', 0.35, mid - 0.25, high - 0.35, high + 0.08, 0.08, 0.12, as(0x93bb29)); for (const v of [high - 0.5, y + 3.45]) box('cream', 0, mid, v, v + 0.07, 0, 0.16, as(0xaed53e));
  // Panes with a strip over them, and the door behind its bars.
  const S = { frame: LEMON, base: LEMON, sill: 0.65, strip: 0.55, d: 0.1 }; shop(0.45, 1.95, 3.35, { n: 1, ...S }); shop(1.95, 3.35, 3.35, { n: 1, ...S, sill: 0, d: 0.06 }); shop(3.35, 4.85, 3.35, { n: 1, ...S }); bars(2, 3.3, y + 0.1, y + 2.35, 0.14, 0.13, LEMON); for (const v of [0.1, 1.2, 2.3]) box('cream', 2, 3.3, y + v, y + v + 0.04, 0.12, 0.17, LEMON);
  for (const [a, b] of [[0.6, 1.8], [3.5, 4.7]]) box('cream', a, b, y + 0.12, y + 0.48, 0.15, 0.18, as(0xaed53e));
  const v = pavement(7.5); shop(5.5, 7.1, 3.3, { n: 2, door: 1, frame: INK, d: 0.12 }); grille(w, 5.6, 7, v + 0.1, v + 2.5, 0.2, NIGHT, 0.2); shop(7.3, 9.6, 3.3, { n: 2, sill: 0.55, frame: INK, d: 0.12 }); box('cream', 5.5, long - 0.3, high - 0.45, high + 0.1, 0.08, 0.12, as(0x2d2e36));
  for (let i = 0; i < 6; i++) { const s = 7.5 + i * 0.36; box('cream', s - 0.06, s + 0.06, v + 0.6, v + 0.76, 0.16, 0.26, as(0xb4643c)); w.put(new IcosahedronGeometry(0.09, 0).translate(s, v + 0.84, 0.21), 'leaf'); }
}
const PEACH = as(0xb79c84), RIBBON = as(0x64262f);
/** The corner at William: plain plaster over a wine red band, and an awning half red and half green. */
function pinkCorner(w: Wall, high: number) {
  const { box, long, pavement, shop, awning, hood } = w, y = pavement(long / 2), split = 2.5;
  field(w, 0, long, y + 3.1, high + 0.45, PEACH, 0.04); box('cream', 0, long, high + 0.4, high + 0.52, 0, 0.1, as(0x4a3a34)); field(w, 0, long, -0.6, y + 3.2, as(0x3b2f2d), 0.03);
  box('cream', split, long + 0.25, y + 3.12, y + 3.42, 0, 0.45, RIBBON); hood(-0.4, split - 0.1, 4, 2.7, 1.2, as(0xb98a5e), { face: 0.2, y }); shop(0.2, 2.2, 2.6, { n: 2, door: 1, strip: 0, d: 0.08 });
  shop(split + 0.2, 4.9, 2.7, { n: 2, sill: 0.4, strip: 0, frame: PALE, base: RIBBON, d: 0.1 }); shop(5, 7, 2.7, { n: 1, sill: 0.4, strip: 0, frame: PALE, base: RIBBON, d: 0.1 }); shop(7.1, 9.3, 2.7, { n: 2, sill: 0.3, strip: 0, frame: PALE, base: RIBBON, d: 0.1 }); shop(9.4, 10.5, 2.7, { n: 1, door: 0, strip: 0, frame: PALE, d: 0.08 }); shop(10.7, long - 0.2, 2.7, { n: 1, sill: 0.8, strip: 0, frame: PALE, base: RIBBON, d: 0.1 });
  awning(split - 0.1, 8.6, 3.1, 2.65, 1.15, as(0xb5272e), { y, flap: 0.15 }); awning(8.6, long + 0.1, 3.1, 2.65, 1.15, as(0x1f7a42), { y, flap: 0.15 });
  box('cream', 6.4, 9.4, y + 4.25, y + 5.75, 0.04, 0.16, as(0xa8502e)); box('cream', 6.5, 9.3, y + 4.35, y + 5.65, 0.16, 0.18, as(0x9aa09c));
}
/** Its side on William: pink plaster with a painted wall of plain shapes. */
function pinkSide(w: Wall, high: number) {
  const { box, long, floor, plate, shop } = w, y = floor(2, 0), ring = (m: number, v: number, r: number) => Array.from({ length: 16 }, (_, i) => [m + r * Math.cos(i * Math.PI / 8), v + r * Math.sin(i * Math.PI / 8)]);
  field(w, 0, long, -1.2, high + 0.45, as(0xbf9688), 0.04); box('cream', 0, long, high + 0.4, high + 0.52, 0, 0.1, as(0x4a3a34)); box('cream', 0, 4.4, y + 3.12, y + 3.42, 0, 0.35, RIBBON); shop(0.3, 3.6, 2.7, { n: 2, sill: 0.5, strip: 0, frame: PALE, base: RIBBON, d: 0.1 });
  plate('cream', ring(7.2, y + 4.1, 1.35), 0.04, 0.06, as(0xa9acaa)); plate('cream', ring(7.4, y + 3.9, 0.85), 0.06, 0.07, as(0x4f7f86)); plate('cream', [[5.4, y + 0.4], [6.6, y + 2.9], [8.4, y + 2.4], [9.6, y + 0.4]], 0.04, 0.06, as(0x8a6aa0)); plate('cream', [[9.4, y + 0.4], [10.2, y + 3.4], [11.6, y + 2.2], [12.4, y + 0.4]], 0.04, 0.06, as(0xc7a04a)); box('cream', 15, 16, floor(15.5, 0), floor(15.5, 0) + 2.1, 0, 0.1, as(0x3b4a44));
}

/** The houses from Kitchener to William, and the hut in the park. */
export const HOUSES5: House[] = [
  { at: AT.brickFlats, tone: 'brick', tint: CLAY, front: brickFlats, south: brickSide, north: (w, h) => { field(w, 0, w.long, h - 4, h + 0.45, as(0x9a968e), 0.03); } },
  { at: AT.greenRow, tone: 'cream', tint: as(0x6e7360), front: greenRow, north: (w, h) => field(w, 0, w.long, h - 3, h + 0.45, as(0x5c5750), 0.02) },
  { at: AT.lowWhite, tone: 'cream', tint: as(0xb9b8b1), front: lowWhite },
  { at: AT.cornerBays, tone: 'cream', tint: WHITE, front: cornerBays, north: cornerSide },
  { at: AT.hut, tone: 'cream', tint: CLOVE, front: hutFront, south: (w, h) => hutWall(w, h, [1.6], [0.4, w.long - 1.4]), north: (w, h) => hutWall(w, h, [2.4], [1.2, w.long - 0.6]) },
  { at: AT.greyCorner, tone: 'cream', tint: DOVE, front: greyCorner, south: greyCornerSide },
  { at: AT.whiteCorner, tone: 'cream', tint: as(0x8f8a83), front: whiteCorner, south: whiteCornerSide },
  { at: AT.copperEdge, tone: 'cream', tint: as(0x4a4b4f), front: copperEdge, south: (w, h) => field(w, 0, w.long, h - 3.6, h + 0.45, as(0x7d7f80), 0.02) },
  { at: AT.whiteMarket, tone: 'cream', tint: as(0xc4c3bd), front: whiteMarket, north: (w, h) => field(w, 0, w.long, h - 4.4, h + 0.45, as(0xb3b1aa), 0.02) },
  { at: AT.pleats, tone: 'cream', tint: as(0xa9a8a1), front: pleats },
  { at: AT.fireStair, tone: 'brick', tint: OXIDE, front: fireStair, north: (w, h) => { sides(w, h, 9, [h - 3.6, h - 6.8], 1.7, 1, as(0xc0ae90)); w.box('cream', 0, w.long, h - 0.9, h + 0.52, 0, 0.1, as(0x453a3a)); w.shop(w.long - 4, w.long - 0.6, 2.6, { n: 3, sill: 0.5, strip: 0, frame: PALE, d: 0.1 }); w.awning(w.long - 4.4, w.long + 0.6, 3.1, 2.45, 1.2, as(0x8a8785)); }, south: (w, h) => sides(w, h, 4, [h - 3.6], 1.6, 0.9, as(0xc0ae90)) },
  { at: AT.darkFlats, tone: 'cream', tint: SLATE, front: darkFlats, south: darkSide, north: (w, h) => { w.box('cream', 0, w.long, h - 1.4, h - 1.2, 0, 0.05, as(0x8f8f8c)); } },
  { at: AT.darkRibs, tone: 'cream', tint: SHADE, front: darkRibs },
  { at: AT.orangePorch, tone: 'cream', tint: as(0x5b4a44), front: orangePorch, upper: { tone: 'cream', tint: as(0xa3583a) } },
  { at: AT.limeTwin, tone: 'cream', tint: as(0x7f7d77), front: limeTwin, north: (w, h) => { field(w, w.long - 3, w.long, -1, h + 0.5, LEMON, 0.05); field(w, 0, w.long - 3, -1, h + 0.45, as(0x9a978f), 0.03); } },
  { at: AT.pinkCorner, tone: 'cream', tint: PEACH, front: pinkCorner, south: pinkSide },
];
