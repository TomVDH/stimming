// The houses of segment 2, East 5th to East 2nd, each after its own picture in Street View (July 2024; two from October 2020). Looked at only; nothing is copied. No names, numbers or logos.
// West of the Drive the street sees a front from the south end to the north end, and east of it from the north end to the south end.
import { BoxGeometry, CylinderGeometry, IcosahedronGeometry } from 'three';
import type { Color } from 'three';
import { PLACES2 as AT } from '../built.ts';
import { sides } from './houses1.ts';
import type { House } from './houses1.ts';
import { as, BLACK, GREY, onWall, WHITE } from './wall.ts';
import type { Wall } from './wall.ts';

const NAVY = as(0x2b3350), PURPLE = as(0x4c4480), DARK = as(0x2a2b2e), OCHRE = as(0xa27c55), TERRA = as(0x875f53), OLIVE = as(0x7d8268), STRAW = as(0xb9a57a), CREAM = as(0xd8d0b0), TILE = as(0x35603f), PALE = as(0xb3b2ab), COPPER = as(0x96593a), SAGE = as(0x64705f), LILAC = as(0xa5909f), SLATE = as(0x3a4250), WINE = as(0x7a2a2a), LIME = as(0x658f36), NIGHT = as(0x17181b), GOLD = as(0xc9a640), PLUM = as(0x3d3347);
/** A strip of wall colour from the ground, or from low, up to high. */
export const field = ({ box }: Wall, s0: number, s1: number, low: number, high: number, tint: Color, d = 0.05) => box('cream', s0, s1, low, high, 0, d, tint);
/** The edge of a roof. */
export const edge = ({ box, long }: Wall, high: number, tint: Color, d = 0.12) => box('cream', 0, long, high + 0.3, high + 0.5, 0, d, tint);
/** Baskets of flowers on a line. */
function baskets({ put }: Wall, s0: number, s1: number, y: number, d: number) {
  const HUES = [as(0xb03a52), as(0xc9a13a), as(0xd9d6cc), as(0x8d4a90)];
  for (let s = s0, i = 0; s < s1; s += 0.95, i++) {
    put(new IcosahedronGeometry(0.24, 0).translate(s, y, d), 'leaf');
    for (let k = 0; k < 4; k++) put(new IcosahedronGeometry(0.075, 0).translate(s - 0.17 + k * 0.11, y + 0.12 + 0.07 * (k % 2), d + 0.13), 'cream', HUES[(i + k) % 4]);
  }
}

/** The white corner at East 5th: a purple foot, a blue awning round the corner with flowers, then three low shops. */
function terrace(w: Wall, high: number) {
  const { box, long, pavement, shop, awning, hood, bars } = w, y = pavement(5), BRICK = as(0xbdb8aa, 'brick');
  field(w, 0, 10.2, -0.4, y + 3.1, WHITE);
  shop(1, 4.3, 2.75, { n: 2, frame: WHITE, sill: 0.75, base: PURPLE });
  shop(4.8, 7, 2.75, { n: 2, door: 1 });
  shop(7.4, 9.9, 2.75, { n: 2, frame: WHITE, sill: 0.75, base: PURPLE });
  awning(0, 10.2, 4.3, 3.05, 1.4, NAVY, { y, flap: 0.3 }); baskets(w, 0.4, 10, y + 2.62, 1.25);
  // The flower shop has bars before its windows.
  const f = pavement(12.8);
  box('brick', 10.4, 15.3, -0.4, f + 2.95, 0, 0.05, BRICK);
  shop(10.8, 12.2, 2.8, { n: 1, sill: 0.4, strip: 0, base: WHITE, d: 0.1 }); shop(12.4, 13.8, 2.8, { n: 2, door: 0, d: 0.1 }); shop(14, 15.1, 2.8, { n: 1, sill: 0.4, strip: 0, base: WHITE, d: 0.1 });
  for (const [a, b] of [[10.85, 12.15], [14.05, 15.05]]) bars(a, b, f + 0.45, f + 2.7, 0.17);
  hood(10.3, 15.4, 4.2, 2.95, 0.9, as(0x2e5a52), { face: 0.85, board: as(0xb8962c) });
  const p = pavement(17.5);
  shop(15.6, 19.4, 2.9, { n: 4, door: 3, sill: 0.6, base: WHITE, strip: 0 });
  box('cream', 15.5, 19.5, p + 2.95, high + 0.35, 0, 0.12, as(0x9c927f));
  shop(19.9, 25.7, 2.85, { n: 5, door: 2 }); field(w, 19.7, long, pavement(23) + 2.9, pavement(23) + 3.6, as(0x2c4a86), 0.2);
  edge(w, high, as(0x55463c));
}
/** Its side on East 5th: dark shutters on white, and a terrace behind boards and clear screens. */
function terraceSide(w: Wall) {
  const { box, long, floor, awning, parasol, table } = w, a = long - 13, y = floor(a + 6, 1), WOOD = as(0x3b342f), POST = as(0x8f5a36);
  field(w, a - 1, long, -0.4, y + 3.1, WHITE);
  for (const s of [a + 1, a + 3.2, a + 6.4, a + 8.4, a + 10]) box('cream', s, s + 0.55, y + 0.5, y + 2.6, 0, 0.09, DARK);
  awning(a - 1, long, 4.3, 3.05, 1.4, NAVY, { y, flap: 0.3 }); baskets(w, a, long - 0.4, y + 2.62, 1.25);
  box('cream', a, long, y - 0.8, y + 0.62, 1.9, 1.98, WOOD); box('cream', long - 0.08, long, y - 0.8, y + 0.62, 0.1, 1.98, WOOD);
  for (let s = a; s <= long; s += 1.62) box('cream', s - 0.05, s + 0.05, y - 0.2, y + 1.35, 1.88, 2, POST);
  box('pale', a, long, y + 0.66, y + 1.2, 1.93, 1.95, as(0x8f9698, 'pale')); box('cream', a, long, y + 1.3, y + 1.38, 1.86, 2.02, WOOD);
  for (const s of [a + 2.2, a + 5.6, a + 9]) { table(s, 1); parasol(s + 0.2, 1.05, as(0x26418c), 0.85); }
}
/** Two shops under round awnings, one blue and one black. */
function twoAwnings(w: Wall, high: number) {
  const { box, long, pavement, shop, barrel } = w, y = pavement(long / 2), TILES = as(0xc2b6a0);
  shop(0.2, 4.2, 2.6, { n: 2, base: TILES, strip: 0 }); shop(4.4, 6.9, 2.6, { n: 2, door: 0, frame: WHITE, strip: 0 }); shop(7.1, long - 0.7, 2.6, { n: 3, base: TILES, frame: PALE, strip: 0.55 });
  box('cream', long - 0.6, long, -0.4, y + 2.7, 0, 0.12, as(0x3a2624));
  barrel(0, 5.3, 4.25, 2.75, 0.85, as(0x283a78), { face: 0.7, y }); barrel(5.3, long, 4.25, 3, 0.85, NIGHT, { face: 0.5, y });
  field(w, 5.4, long, y + 2.55, y + 3, as(0x4da0b4), 0.72);
  box('ribs', 0, long, high + 0.05, high + 0.52, 0, 0.14, as(0x6a5648, 'ribs'));
}

/** The long flats: bays in ochre, green and straw under a red-brown top floor, wide and narrow windows in turn, and shops under steel canopies. */
function longFlats(w: Wall, high: number) {
  const { box, run, long, pavement, window, shop } = w, f = high - 9.6, FLOORS = [f + 0.9, f + 3.75, f + 6.6], STEEL = as(0x59646e), BASE = as(0x72756a);
  const wide = (a: number, b: number, up: number) => { window(a + 0.45, b - 1.4, up, up + 1.65, { n: 1 }); window(b - 1.3, b - 0.4, up, up + 1.65, { n: 1, up: 0.42 }); };
  const slim = (a: number, b: number, up: number, n = 3) => window(a + 0.12, b - 0.12, up, up + 1.7, { n, up: 0.42 });
  const bay = (a: number, b: number, low: Color, top: Color, d: number, kind: 'wide' | 'slim' | 'blank', n = 3) => {
    field(w, a, b, f, f + 6.15, low, d); field(w, a, b, f + 6.15, high + (kind === 'slim' ? 0.2 : 0.55), top, d);
    const on = kind === 'wide' ? wide : (p: number, q: number, up: number) => slim(p, q, up, n);
    if (kind === 'blank') for (const up of FLOORS) { const m = (a + b) / 2; box('cream', m - 0.55, m + 0.55, up + 0.55, up + 1.2, 0, d + 0.1, WHITE); box('glass', m - 0.45, m + 0.45, up + 0.63, up + 1.12, 0, d + 0.12); }
    else for (const up of FLOORS) on(a, b, up);
  };
  const FAIR = as(0xb9ac8c), LEAF = as(0x8b9273), list: [number, number, Color, Color, 'wide' | 'slim' | 'blank', number?][] = [
    [0, 2.7, TERRA, TERRA, 'blank'], [2.7, 6.6, OCHRE, TERRA, 'wide'], [6.6, 8.5, LEAF, TERRA, 'slim'], [8.5, 12.4, OLIVE, TERRA, 'wide'], [12.4, 14.3, FAIR, TERRA, 'slim'], [14.3, 18.2, STRAW, TERRA, 'wide'], [18.2, 20.1, LEAF, TERRA, 'slim'],
    [20.1, 24, OLIVE, TERRA, 'wide'], [24, 25.9, FAIR, TERRA, 'slim'], [25.9, 29.9, STRAW, TERRA, 'wide'], [29.9, 32.5, TERRA, TERRA, 'slim', 4], [32.5, 36.4, OCHRE, OCHRE, 'blank'], [36.4, long, OLIVE, OLIVE, 'slim', 2]];
  for (const [a, b, low, top, kind, n] of list) {
    bay(a, b, low, top, 0.03, kind, n);
    // White lines run between the floors, and blue strips over the top windows.
    for (const up of [f + 3.2, f + 6.12]) box('cream', a, b, up, up + 0.1, 0, 0.09, WHITE);
    if (kind !== 'blank') box('cream', a, b, high - 0.62, high - 0.42, 0, 0.3, as(0x2f4a70));
  }
  for (const s of [8.45, 14.25, 20.05, 25.85, 32.45]) box('cream', s - 0.04, s + 0.06, f, high - 0.3, 0, 0.14, WHITE);
  // The street floor follows the hill in steps.
  for (const [a, b, door] of [[0.6, 6.4, 2], [7, 12.2, 0], [12.8, 18, 0], [18.6, 24, 3], [24.6, 29.7, 1], [30.2, 32.4, 0], [33, long - 0.3, -1]] as const) {
    const y = pavement((a + b) / 2);
    field(w, a - 0.6, b + 0.6, -0.4, f, BASE, 0.06);
    shop(a, b, 3, { n: Math.max(1, Math.round((b - a) / 1.3)), door, frame: as(0x38465a), sill: 0.45, base: BASE, strip: 0.55, d: 0.1 });
    if (b - a < 3) continue;
    box('cream', a + 0.1, b - 0.1, y + 3.02, y + 3.42, 0, 0.16, [PALE, CREAM, WHITE][Math.round(a) % 3]);
    run('zinc', [[0, y + 3.72], [1.35, y + 3.95], [1.35, y + 3.72], [0, y + 3.5]], a - 0.4, b + 0.4, as(0x59646e, 'zinc'));
    for (const s of [a + 1, b - 1]) run('steel', [[0, y + 5.1], [1.2, y + 3.95], [1.2, y + 3.9], [0, y + 5.02]], s - 0.02, s + 0.02, STEEL);
  }
}
/** Their sides: small windows, and a grey street floor. */
const flatsSide = (w: Wall, high: number, tints: Color[], glass: boolean) => {
  const { box, long, shop, window } = w, f = high - 9.6, part = long / tints.length;
  tints.forEach((tint, i) => {
    field(w, i * part, (i + 1) * part, f, high + 0.45, tint, 0.03);
    for (const up of [f + 0.9, f + 3.75, f + 6.6]) for (const s of [i * part + part * 0.3, i * part + part * 0.72]) window(s - 0.45, s + 0.45, up + 0.1, up + 1.5, { n: 1, up: 0.5 });
  });
  for (const up of [f + 3.2, f + 6.12]) box('cream', 0, long, up, up + 0.1, 0, 0.08, WHITE);
  field(w, 0, long, -1, f, as(0x5f6560), 0.05);
  if (glass) { shop(0.4, 2, 2.9, { n: 1, frame: SLATE, d: 0.1 }); shop(2.6, 6, 2.9, { n: 2, frame: SLATE, d: 0.1 }); shop(6.6, 8.4, 2.9, { n: 1, frame: SLATE, d: 0.1 }); }
};

/** The grey house at East 4th: a cut corner with the door, a ribbed top edge, and a bookshop under a bare awning frame. */
function greyCorner(w: Wall, high: number) {
  const { box, long, left, foot, pavement, shop, window, bars } = w, y = pavement(long / 2), LOW = as(0x3f4757), RIB = as(0x8b9699, 'ribs'), RIM = as(0xb9c0c0, 'ribs');
  field(w, 0, long, -0.4, y + 3.15, LOW); box('ribs', 3, long, high - 1.55, high + 0.5, 0, 0.12, RIB); box('ribs', 0, 3, high - 1.55, high + 0.5, 0, 0.14, RIM);
  shop(0.6, 2.7, 2.7, { n: 1, sill: 0.6, strip: 0, frame: WHITE, base: LOW, d: 0.09 }); shop(3, 4.4, 2.6, { n: 1, door: 0, strip: 0, d: 0.09 }); shop(4.7, 6.7, 2.7, { n: 2, sill: 0.6, strip: 0, frame: PALE, base: LOW, d: 0.09 });
  shop(7.4, 8.4, 2.4, { n: 1, door: 0, strip: 0, d: 0.08 });
  shop(9.2, 11.4, 2.55, { n: 1, sill: 0.7, strip: 0, frame: WHITE, base: LOW, d: 0.09 }); shop(11.8, 13.6, 2.7, { n: 2, door: 1, strip: 0, d: 0.08 }); shop(14, 16.3, 2.55, { n: 1, sill: 0.7, strip: 0, frame: WHITE, base: LOW, d: 0.09 });
  bars(9.25, 11.35, y + 0.75, y + 2.45, 0.14, 0.2); bars(14.05, 16.25, y + 0.75, y + 2.45, 0.14, 0.2);
  // Only the bare board and the hoops of the awning are left.
  box('cream', 8.6, long - 0.4, y + 3.15, y + 4.1, 0, 0.1, as(0xb4afa0));
  for (let s = 8.6; s < long - 0.3; s += 0.72) { box('steel', s, s + 0.03, y + 3.1, y + 3.14, 0.1, 0.9, WHITE); box('steel', s, s + 0.03, y + 3.1, y + 3.7, 0.87, 0.9, WHITE); w.run('steel', [[0.1, y + 4.12], [0.9, y + 3.7], [0.9, y + 3.66], [0.1, y + 4.08]], s, s + 0.03, WHITE); }
  box('steel', 8.6, long - 0.3, y + 3.68, y + 3.72, 0.87, 0.91, WHITE); box('steel', 8.6, long - 0.3, y + 3.08, y + 3.12, 0.87, 0.91, WHITE);
  for (const s of [0.6, 3.4, 8.8, 12, 14.8]) window(s, s + 1.6, high - 3.1, high - 1.75, { n: 2 });
  // The cut corner: its own short wall, from the end of the south side.
  const cut = onWall([370.8, -14.2], left, foot), c = cut.long, t = cut.pavement(c / 2);
  field(cut, 0, c, -0.4, t + 3.15, LOW); cut.box('ribs', 0, c, high - 1.55, high + 0.5, 0, 0.14, RIM);
  cut.shop(c / 2 - 0.65, c / 2 + 0.65, 2.7, { n: 1, door: 0, d: 0.09 }); cut.awning(c / 2 - 0.95, c / 2 + 0.95, 4.6, 2.85, 0.95, as(0x3a3b3d), { flap: 0.4 }); cut.window(c / 2 - 0.85, c / 2 + 0.85, high - 3.1, high - 1.75, { n: 2 });
}
/** Its side on East 4th. */
function greySide(w: Wall, high: number) {
  const { box, long, floor, shop, window } = w, LOW = as(0x3f4757), y = floor(long - 3, 0);
  field(w, 0, long, -0.4, y + 3.15, LOW, 0.04); edge(w, high, as(0x6d7478), 0.1);
  shop(long - 3.4, long - 0.5, 2.7, { n: 2, sill: 0.7, strip: 0, frame: WHITE, base: LOW, d: 0.09 });
  for (const s of [long - 7, long - 9, long - 11]) window(s, s + 0.9, y + 1.1, y + 2.4, { n: 2 });
  for (const s of [long - 1.9, long - 7.2, long - 10.4, long - 13.4, long - 17, long - 21]) window(s, s + 1.2, high - 3.1, high - 1.6, { n: 2 });
  // The rack of hired bicycles.
  for (let i = 0; i < 8; i++) { const s = long - 6.6 - i * 0.55, g = floor(s, 1); box('cream', s, s + 0.07, g, g + 0.75, 0.7, 1.4, as(0xb8362c)); }
  const g = floor(long - 5.8, 1); box('cream', long - 5.9, long - 5.6, g, g + 2.4, 0.9, 1.3, as(0xb8362c));
}
/** Two small shops of brick under one wall of pale ribs. */
function ribbed(w: Wall, high: number) {
  const { box, long, pavement, shop, window, awning } = w, y = pavement(long / 2), BRICK = as(0x86473a, 'brick');
  box('brick', 0, long, -0.4, y + 3, 0, 0.05, BRICK); box('ribs', 0, long, y + 3, high + 0.5, 0, 0.12, as(0xa79f8b, 'ribs'));
  shop(0.35, 3.6, 2.75, { n: 3, sill: 0.55, base: as(0x86473a), strip: 0.8, d: 0.09 }); shop(3.75, 4.65, 2.75, { n: 1, door: 0, d: 0.09 }); shop(4.95, 5.85, 2.6, { n: 1, door: 0, strip: 0, d: 0.09 }); shop(6.1, long - 0.35, 2.8, { n: 3, door: 0, sill: 0.45, base: as(0x86473a), strip: 0, d: 0.09 });
  // The boards over the doors are plain fields of colour.
  for (const [a, b, c] of [[2.98, 3.3, 0x27418e], [3.3, 3.58, 0xc9a23a], [3.58, 4.25, 0xd8d5cc]]) box('cream', 1, 4.7, y + a, y + b, 0.1, 0.3, as(c));
  awning(5.7, long, 4.4, 3.1, 0.5, NIGHT, { flap: 0.15 });
  for (const s of [0.9, 3.9, 7]) window(s, s + 1.65, high - 3, high - 1.7, { n: 2, frame: as(0x6d6a62) });
}
/** The tall grey house in rough plaster: narrow windows in pairs, a white edge over the shop, and brown tiles. */
function rough(w: Wall, high: number) {
  const { box, long, pavement, shop, window, awning } = w, y = pavement(long / 2);
  box('brick', 0, long, -0.4, y + 3.1, 0, 0.05, as(0x7a5136, 'brick'));
  box('ribs', 0.1, 2.9, y + 2.4, y + 3.5, 0, 0.14, as(0xc4c2ba, 'ribs')); shop(0.5, 2.7, 2.35, { n: 2, door: 1, strip: 0, d: 0.09 });
  shop(3.4, long - 0.4, 2.7, { n: 4, door: 3, sill: 0.5, strip: 0, d: 0.09 }); awning(2.9, long - 0.2, 3.7, 2.8, 0.9, NIGHT, { flap: 0.5 });
  box('white', -0.05, long + 0.05, y + 3.75, y + 4.05, 0, 0.55, WHITE);
  for (const up of [y + 4.6, y + 7.6]) for (const s of [0.9, 2.5, 6.2, 7.8]) window(s, s + 0.95, up, up + 1.95, { n: 1, up: 0.5 });
  box('cream', -0.05, long + 0.05, high + 0.15, high + 0.5, 0, 0.25, as(0x6f5148));
}
/** Brown ribs over a tan brick pier, and a yellow boxed awning. */
function brownBrick(w: Wall, high: number) {
  const { box, long, pavement, shop, window, hood, rail, floor } = w, y = pavement(long / 2), BRICK = as(0xa87650, 'brick');
  box('brick', 0, long, -0.4, y + 3.1, 0, 0.05, BRICK); box('brick', 0, 1.7, -0.4, high + 0.5, 0, 0.13, BRICK);
  box('ribs', 1.8, long, y + 3.1, high - 1, 0, 0.1, as(0x6d6156, 'ribs')); box('ribs', 1.8, long, high - 1, high + 0.5, 0, 0.13, as(0x5a4e45, 'ribs'));
  window(2.1, 3.5, y + 1.05, y + 2.85, { n: 1, frame: DARK }); shop(4.2, 7.4, 2.8, { n: 3, door: 0, d: 0.09 });
  for (const s of [2, 4.5, 7.3]) window(s, s + 1.5, high - 2.3, high - 1.1, { n: 2 });
  hood(4.7, long - 0.1, 4.75, 3.05, 1.05, as(0x5d5648), { face: 1.05, board: as(0xc9b45c) }); box('cream', 4.7, long - 0.1, y + 2.85, y + 3.07, 0.95, 1.08, as(0x2f7a4a));
  box('cream', 0.45, 1.35, y + 1, y + 2.7, 0.13, 0.17, as(0xc9a13a)); rail(1.7, 3.4, floor(2, 1.3), 1.3, 0.9);
}
/** Its neighbour: the same ribs over two small shops with black boards. */
function brownTwin(w: Wall, high: number) {
  const { box, long, pavement, shop, window } = w, y = pavement(long / 2), BRICK = as(0x9a6040, 'brick');
  box('brick', 0, long, -0.4, y + 3.6, 0, 0.05, BRICK); box('ribs', 0, long, y + 3.6, high + 0.5, 0, 0.1, as(0x5c5049, 'ribs'));
  shop(0.7, 3.5, 2.75, { n: 2, sill: 0.4, strip: 0, base: as(0x86503c), d: 0.09 }); shop(3.6, 4.6, 2.75, { n: 1, door: 0, d: 0.09 }); shop(5, 5.9, 2.7, { n: 1, door: 0, d: 0.09 }); shop(6.1, long - 0.35, 2.75, { n: 3, door: 0, sill: 0.45, strip: 0, base: as(0x86503c), d: 0.09 });
  for (const [a, b] of [[0.2, 4.7], [6, long - 0.2]]) box('cream', a, b, y + 2.85, y + 3.5, 0, 0.2, NIGHT);
  for (const s of [1.9, 6.2]) window(s, s + 2, high - 2.6, high - 0.95, { n: 2, up: 0.5 });
}
/** The car repair: a yard under a blue canopy on fat round posts, and the shed behind it. */
function repair(w: Wall) {
  const { box, put, run, long, floor, window, bars } = w, BLUE = as(0x2c4fa8), SKY = as(0x6f9dcb, 'ribs'), out = 9.6, y = floor(long / 2, out), under = y + 3.95, g = floor(long / 2, 0.5);
  // The canopy: a flat slab, a blue beam under its edge, and a ribbed edge that steps up in the middle.
  box('pale', 0, long, under, under + 0.25, 0, out, as(0xc3c4c0, 'pale'));
  const skirt = (s0: number, s1: number, y0: number, y1: number, tint: Color, d: number, tone: 'cream' | 'ribs') => box(tone, s0, s1, y0, y1, out - 0.12, out + d, tint);
  skirt(0, long, under - 0.32, under + 0.3, as(0x5b86c0), 0, 'cream'); skirt(0, long, under + 0.3, under + 0.68, as(0xb7bdc0), 0.03, 'cream');
  skirt(0, 4.8, under + 0.68, under + 1.35, SKY, 0, 'ribs'); skirt(4.8, 8, under + 0.68, under + 1.6, SKY, 0, 'ribs'); skirt(8, 14.4, under + 0.68, under + 1.95, SKY, 0, 'ribs'); skirt(14.4, long, under + 0.68, under + 1.45, SKY, 0, 'ribs');
  box('cream', 8.1, 14.3, under + 0.72, under + 1.88, out, out + 0.05, WHITE);
  for (const [a, b] of [[0, 0.12], [long - 0.12, long]]) { box('cream', a, b, under - 0.32, under + 0.3, 0, out, as(0x5b86c0)); box('cream', a - 0.02, b + 0.02, under + 0.3, under + 0.68, 0, out, as(0xb7bdc0)); box('ribs', a, b, under + 0.68, under + 1.35, 0, out, SKY); }
  // The roof of the shed slopes back in blue boards.
  run('white', [[0, under + 0.9], [0, under + 1.1], [-2.6, under + 2.6], [-2.6, under + 0.9]], 0.1, long - 0.1, as(0x4f86c4, 'white'));
  // Two posts stand at each corner on the street, and one at each end of the wall.
  for (const [s, d] of [[0.75, out - 0.6], [1.65, out - 0.6], [long - 0.6, out - 0.6], [long - 0.6, out - 1.55], [0.5, 0.45], [long - 0.5, 0.45]]) { const f = floor(s, d) - 0.3; put(new CylinderGeometry(0.31, 0.31, under - f, 16).translate(s, (under + f) / 2, d), 'cream', BLUE); }
  for (const [s, d, a, b] of [[1.2, out - 0.6, 1.1, 0.55], [long - 0.6, out - 1.08, 0.55, 1.1]]) { const f = floor(s, d); box('pale', s - a, s + a, f - 0.2, f + 0.14, d - b, d + b); }
  // The wall of the shed: white over blue, a wide open gate, a desk window with bars, and a dark board.
  field(w, 0, long, -1, under, WHITE); field(w, 0, long, -1, g + 0.95, BLUE, 0.07);
  box('cream', 5.6, 9.4, g - 0.1, g + 3.3, 0, 0.12, GREY); box('cream', 5.8, 9.2, g - 0.1, g + 3.1, 0, 0.14, NIGHT);
  window(10.3, 13, g + 1.05, g + 2.05, { n: 3, frame: BLUE, d: 0.09, share: 0.9 }); bars(10.3, 13, g + 1.05, g + 2.05, 0.13, 0.2); box('cream', 10.2, 12.8, g + 2.35, g + 3.5, 0, 0.1, SLATE);
  box('cream', 13.3, 14.2, g - 0.1, g + 2.1, 0, 0.1, DARK); for (const s of [15.4, 16.9]) window(s, s + 0.85, g + 0.95, g + 2.5, { n: 1, d: 0.09 });
}
/** Its side on East 3rd. */
function repairSide(w: Wall, high: number) {
  const { long, floor, window } = w, y = floor(long / 2, 0);
  field(w, 0, long, -1, high, WHITE, 0.03); field(w, 0, long * 0.45, -1, y + 1.1, as(0x2c4fa8), 0.05); field(w, long * 0.45, long, -1, y + 1.3, as(0x8f8a70), 0.05);
  for (const s of [1.2, 4.4, 7.4, 10, 12.6]) if (s + 1.4 < long) window(s, s + 1.3, y + 1.35, y + 2.8, { n: 2, up: 0.5, frame: as(0x9aa0a0) });
}

/** The row from East 3rd: six low shops, each under its own awning, on a foot of black tiles, and a blue one at the lane. */
function awningRow(w: Wall, high: number) {
  const { box, long, pavement, shop, barrel, hood, table, awning } = w, TILES = as(0x1f2023, 'brick'), CORAL = as(0xb38b69);
  const shops = (s0: number, s1: number, frame: Color, door: [number, number], pier = DARK) => {
    const y = pavement((s0 + s1) / 2);
    field(w, s0, s1, -0.4, y + 2.9, pier); shop(s0 + 0.35, door[0], 2.75, { n: Math.max(1, Math.round((door[0] - s0) / 1.2)), sill: 0.75, strip: 0, frame, base: NIGHT, d: 0.09 });
    shop(...door, 2.7, { n: Math.max(1, Math.round((door[1] - door[0]) / 1.1)), door: 0, strip: 0.5, d: 0.07 });
    if (s1 - door[1] > 1) shop(door[1], s1 - 0.35, 2.75, { n: Math.max(1, Math.round((s1 - door[1]) / 1.2)), sill: 0.75, strip: 0, frame, base: NIGHT, d: 0.09 });
    // White lines run through the tiles.
    for (const [a, b] of [[s0, door[0]], [door[1], s1]]) { box('brick', a, b, y - 0.4, y + 0.62, 0, 0.16, TILES); for (const up of [0.28, 0.5]) box('cream', a, b, y + up, y + up + 0.05, 0, 0.17, PALE); }
  };
  shops(0, 9.7, DARK, [4, 6.1], CORAL); shops(9.7, 13, DARK, [11.9, 12.9], SLATE); shops(13, 18.4, WINE, [16.6, 18]); shops(18.4, 23, WHITE, [21.2, 22.6]); shops(23, 27.5, DARK, [23.3, 24.4]); shops(27.5, 32.3, WINE, [29.8, 31]);
  barrel(-0.1, 9.7, 4.05, 2.85, 1, DARK, { face: 0.6 }); field(w, 9.7, 13, pavement(11) + 2.9, high + 0.3, SLATE, 0.14);
  barrel(13.1, 18.35, 4.1, 2.75, 0.95, as(0x2d4c9e), { face: 0.75, flap: as(0x9fb0d6) }); barrel(18.4, 23, 4.3, 2.75, 1, as(0xc9bd86), { face: 0.75, flap: as(0xc9a640) });
  hood(23.05, 27.45, 4.1, 2.85, 0.95, NIGHT, { face: 0.95, board: WHITE }); barrel(27.5, 32.25, 4.15, 2.95, 0.95, as(0xbdb39a), { face: 0.75, board: CREAM, flap: as(0xa8322a) });
  for (const s of [13.9, 15.7]) table(s, 0.85);
  // The blue one: rough plaster, white tiles below, and a round-topped way in between striped posts.
  const y = pavement(34.7), BLUE = as(0x2c4488);
  field(w, 32.4, long, -0.4, high + 0.45, BLUE, 0.12); box('brick', 32.4, long, y - 0.4, y + 0.55, 0, 0.17, as(0xd0cfca, 'brick'));
  for (const [a, b] of [[33, 34.3], [35.9, 36.9]]) { box('cream', a - 0.1, b + 0.1, y + 0.7, y + 2.75, 0, 0.16, as(0x4a2f22)); w.pane(a, (a + b) / 2 - 0.04, y + 0.8, y + 2.65, 0.19, 0.9); w.pane((a + b) / 2 + 0.04, b, y + 0.8, y + 2.65, 0.19, 0.9); }
  box('cream', 34.4, 35.8, y - 0.3, y + 2.75, 0, 0.17, as(0x8a5a50)); box('cream', 34.55, 35.65, y - 0.3, y + 2.6, 0, 0.18, NIGHT);
  awning(32.8, long - 0.35, 3.6, 2.85, 0.45, as(0x232c5c), { flap: 0.1 });
  box('ribs', 0, 32.4, high - 0.15, high + 0.48, 0, 0.16, as(0x4b4d50, 'ribs')); box('cream', 0, 9.5, high - 0.5, high + 0.42, 0, 0.18, CORAL);
}
/** Its side on East 3rd: a dark awning over a terrace behind a rail. */
function awningSide(w: Wall, high: number) {
  const { long, floor, shop, barrel, rail, parasol, table, box } = w, a = long - 11, y = floor(a + 6, 1);
  field(w, 0, long, -1, high + 0.42, as(0xb38b69), 0.04); shop(long - 4.6, long - 1.6, 2.7, { n: 2, d: 0.09 }); shop(long - 8.4, long - 5.6, 2.7, { n: 2, sill: 0.7, strip: 0, d: 0.09 });
  barrel(long - 5, long, 4.05, 2.85, 0.9, DARK, { face: 0.6 });
  box('pale', a, long - 1.4, y - 0.7, y + 0.1, 0, 1.9); rail(a, long - 1.4, y + 0.1, 1.85, 1);
  for (const [s, c] of [[a + 2, 0x2b52a8], [a + 4.6, 0x2b52a8], [a + 7.6, 0xb04a34]]) { parasol(s, 1.1, as(c), 0.7); table(s + 0.9, 1); }
}
/** The side of the blue shop at the lane: pale blue boards with tall black windows. */
const laneSide = (w: Wall, high: number) => { const { box, long, floor, window } = w, y = floor(3, 0); box('white', 1.2, long, -1, high + 0.4, 0, 0.05, as(0x93a2b8, 'white')); field(w, 0, 1.2, -1, high + 0.4, as(0x2c4488), 0.06); for (const s of [2.6, 4.7, 6.6]) window(s, s + 1.1, y + 0.8, y + 2.9, { n: 1, frame: DARK, d: 0.1 }); window(10, 10.7, y + 1.7, y + 2.4, { n: 1, frame: DARK, d: 0.1 }); };
/** The low house behind a yard: orange wood round its windows, a pale fence, and tables. */
function orangeHut(w: Wall, high: number) {
  const { box, long, pavement, shop, floor, table } = w, y = pavement(long / 2), WOOD = as(0xb06c32), out = 12.6;
  field(w, 0, long, y + 2.85, high + 0.4, DARK, 0.12); box('cream', 0.9, 6.4, y + 3, y + 3.35, 0.12, 0.18, as(0x8f3a34));
  shop(0.5, 1.7, 2.5, { n: 1, door: 0, strip: 0, frame: WINE }); shop(2.3, 5.2, 2.6, { n: 2, frame: WOOD, base: WOOD, strip: 0.6 }); shop(6.4, 7.6, 2.5, { n: 1, sill: 0.9, frame: WOOD, base: WOOD, strip: 0 });
  // The fence stands at the pavement.
  for (let s = 0.2; s < long - 0.1; s += 0.33) { const g = floor(s, out); box('cream', s, s + 0.2, g, g + 1.25, out - 0.03, out, as(0x8b8d8a)); }
  const g = floor(long / 2, out); for (const up of [0.25, 0.95]) box('cream', 0.1, long, g + up, g + up + 0.12, out - 0.1, out - 0.03, as(0x6f716e));
  for (const [s, d] of [[2, 10.6], [5, 10.4], [7.4, 8.6], [3.2, 7.6]]) table(s, d, WOOD);
}
/** The tall house of dark grey boards: four windows under small ribbed awnings, over a black bar. */
function greyBoards(w: Wall, high: number) {
  const { box, long, pavement, shop, window, awning, bars } = w, y = pavement(long / 2), CLOTH = as(0x605f57, 'ribs');
  for (const up of [y + 5.7, y + 8.6]) for (const s of [1.5, 6.3]) { window(s, s + 1.9, up, up + 1.05, { n: 3 }); awning(s - 0.45, s + 2.35, up + 1.4 - y, up + 1.05 - y, 0.65, CLOTH, { tone: 'ribs', flap: 0.22, y }); }
  box('cream', 1.9, 4.6, y + 4.5, y + 5.3, 0, 0.22, DARK);
  field(w, 0, long, -0.4, y + 3.1, NIGHT); shop(0.5, 1.6, 2.6, { n: 1, door: 0, frame: DARK, d: 0.09 });
  for (const [a, b] of [[2.2, 4.8], [6.8, 8.9]]) { box('cream', a, b, y - 0.4, y + 0.95, 0, 0.16, as(0x2f3033)); shop(a, b, 2.75, { n: 1, sill: 0.95, strip: 0, base: DARK, d: 0.09 }); for (const up of [1.5, 2.1]) box('cream', a, b, y + up, y + up + 0.06, 0, 0.16, DARK); }
  shop(5.1, 6.5, 2.7, { n: 2, door: 0, d: 0.09 }); bars(5.1, 6.5, y + 0.1, y + 2.2, 0.17, 0.2, DARK);
  awning(-0.1, long + 0.2, 4.3, 3.15, 1.35, as(0x27282b), { flap: 0.55 });
  box('cream', 0, long, high + 0.36, high + 0.5, 0, 0.1, DARK);
}
/** The music shop on the corner: green and yellow tiles between barred windows, a zigzag awning, and tan brick with a dark row of teeth. */
function greenTiles(w: Wall, high: number) {
  const { box, plate, long, pavement, shop, awning, bars } = w, y = pavement(long / 2), YELLOW = as(0x87874c), n = 6, step = long / n;
  box('brick', 0, long, y + 3, high + 0.5, 0, 0.05, as(0xa89368, 'brick'));
  for (let i = 0; i < n; i++) {
    const a = i * step, b = a + step, p = pavement(a + step / 2);
    field(w, a, b, -0.4, y + 3, TILE); shop(a + 0.45, b - 0.45, 2.75, { n: i === 3 ? 2 : 1, door: i === 3 ? 0 : -1, sill: i === 3 ? 0 : 0.75, strip: 0, base: TILE, d: 0.09 });
    for (const s of [a + 0.13, b - 0.33]) box('cream', s, s + 0.2, p + 0.75, p + 2.8, 0, 0.08, YELLOW);
    if (i !== 3) { box('cream', a + 0.5, b - 0.5, p + 0.12, p + 0.58, 0, 0.17, YELLOW); bars(a + 0.5, b - 0.5, p + 0.8, p + 2.65, 0.14, 0.24, DARK); }
  }
  awning(-0.1, long + 0.1, 3.75, 3.15, 1, as(0x3a3b3c), { y, flap: 0.12 });
  // Its edge hangs down in points.
  const m = 40; plate('cream', [[0, y + 3.1], ...Array.from({ length: m + 1 }, (_, i) => [long * i / m, y + (i % 2 ? 2.72 : 2.9)]), [long, y + 3.1]], 0.95, 0.985, as(0x5c5d5c));
  box('cream', 0.6, long - 2.6, y + 3.85, high - 0.12, 0, 0.16, NIGHT);
  for (let s = 0.2; s < long; s += 0.62) box('cream', s, s + 0.3, high - 0.02, high + 0.26, 0, 0.12, DARK);
  edge(w, high, DARK, 0.18);
}
const greenSide = (w: Wall, high: number) => {
  const { box, long, floor, shop, window } = w, y = floor(2, 0);
  box('brick', 0, long, -1, high + 0.5, 0, 0.04, as(0x8d7a5a, 'brick')); field(w, 0, 4.4, -1, y + 3, TILE, 0.08); shop(0.5, 3.7, 2.75, { n: 2, sill: 0.75, strip: 0, base: WHITE, d: 0.11 });
  box('cream', 0.7, 3.5, y + 3.35, y + 4.9, 0, 0.14, NIGHT); for (const s of [5.6, 6.9]) window(s, s + 0.6, y + 1.2, y + 2.5, { n: 1, frame: DARK });
  for (let s = 0.2; s < long; s += 0.62) box('cream', s, s + 0.3, high - 0.02, high + 0.26, 0, 0.1, DARK); edge(w, high, DARK, 0.16);
};

/** The low pink house: one wide window, two doors with white grilles, a window that rolls up, and a wooden rail. */
function pinkCorner(w: Wall, high: number) {
  const { box, long, pavement, shop, window, bars, floor } = w, y = pavement(long / 2), WOOD = as(0x9a6b3a);
  window(0.5, 3.8, pavement(2) + 0.5, pavement(2) + 2.65, { n: 2, frame: DARK, share: 0.9 });
  for (const s of [4.9, 6.4]) { shop(s, s + 1, 2.55, { n: 1, door: 0, strip: 0, frame: DARK }); bars(s, s + 1, pavement(s) + 0.1, pavement(s) + 2.4, 0.18, 0.13); }
  box('cream', 7.9, 11.5, y + 0.6, y + 2.9, 0, 0.06, as(0x6b2f2a)); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) w.pane(8 + i * 0.87, 8.8 + i * 0.87, y + 0.72 + k * 0.54, y + 1.2 + k * 0.54, 0.09, 0.9);
  const g = floor(10, 1.4); for (const up of [0.15, 0.5, 0.85]) box('wood', 7.4, long - 0.2, g + up, g + up + 0.12, 1.36, 1.42, WOOD); box('wood', 7.3, long - 0.1, g + 1, g + 1.07, 1.25, 1.55, WOOD); for (let s = 7.4; s < long; s += 1.6) box('wood', s, s + 0.1, g, g + 1.02, 1.3, 1.36, WOOD);
  for (const s of [2.2, 5.6, 9.6]) { box('cream', s, s + 0.04, y + 3.45, y + 3.5, 0, 0.45, DARK); box('cream', s - 0.1, s + 0.14, y + 3.3, y + 3.46, 0.35, 0.55, DARK); }
  edge(w, high, as(0x8a4a50), 0.08);
}
/** The pale concrete house: four bays between piers, high glass over grey awnings, and a terrace with white parasols. */
function concrete(w: Wall, high: number) {
  const { box, long, pavement, pane, shop, awning, parasol, table, rail, floor } = w, step = long / 4, PIER = as(0xb0b1ad), CLOTH = as(0x474c5a);
  for (let i = 0; i < 4; i++) {
    const a = i * step + 0.35, b = (i + 1) * step - 0.35, y = pavement((a + b) / 2), t = high - 1.75;
    box('cream', i * step - (i ? 0.35 : 0), i * step + 0.35, -0.4, high + 0.35, 0, 0.22, PIER);
    box('cream', a, b, -0.4, t, 0, 0.03, DARK);
    for (let k = 0; k < 3; k++) { const p = a + k * (b - a) / 3 + 0.05, q = a + (k + 1) * (b - a) / 3 - 0.05; pane(p, q, t - 0.85, t - 0.1, 0.08, 0.3); pane(p, q, y + 3.05, y + 3.85, 0.08); }
    box('cream', a, b, y + 2.75, y + 3, 0, 0.12, PIER);
    awning(a, b, t - 0.95 - y, 3.95, 1.05, CLOTH, { flap: 0.12, y });
    shop(a, a + 1.9, 2.7, { n: 2, door: i % 2, strip: 0, frame: as(0x8f9496), d: 0.09 }); shop(a + 2, b, 2.7, { n: 3, sill: 0.4, strip: 0, frame: i === 1 ? WHITE : DARK, base: PIER, d: 0.09 });
  }
  box('cream', long - 0.35, long, -0.4, high + 0.35, 0, 0.22, PIER); field(w, 0, long, high - 1.75, high + 0.35, as(0xa5a6a2), 0.1); edge(w, high, as(0x55575a), 0.26);
  for (const s of [11.6, 13.8, 17, 19.3]) { parasol(s, 1.15, WHITE, 1.05); table(s, 1.15); }
  for (const [a, b] of [[10.7, 14.8], [16, long - 0.3]]) rail(a, b, floor((a + b) / 2, 1.8), 1.8, 0.9);
}
/** The black house at the short street: two windows upstairs, ribbed fields, a white board with dark shapes, and dark parasols. */
function blackHouse(w: Wall, high: number) {
  const { box, put, long, pavement, shop, window, parasol, rail, floor, table } = w, y = pavement(long / 2);
  window(1.1, 3.4, high - 2.3, high - 1, { n: 3, frame: NIGHT, up: 0.7 }); window(6.1, 8.4, high - 2.3, high - 1, { n: 4, frame: NIGHT, up: 0.7 });
  for (const [a, b] of [[1.5, 2.9], [5.1, 6.4]]) box('ribs', a, b, -0.4, y + 4.4, 0, 0.1, as(0x222326, 'ribs'));
  shop(0.25, 1.4, 2.7, { n: 1, door: 0 }); shop(3, 5, 2.9, { n: 2, sill: 0.3, strip: 0.6 }); shop(6.5, long - 0.2, 2.9, { n: 2, sill: 0.3, strip: 0.6 });
  box('cream', 0.15, 3.3, y + 2.95, y + 3.75, 0, 0.18, WHITE);
  for (let i = 0; i < 9; i++) put(new IcosahedronGeometry(0.09, 0).scale(1.7, 0.8, 0.12).rotateZ((i * 1.7) % 3).translate(0.5 + (i * 0.83) % 2.6, y + 3.12 + (i * 0.37) % 0.5, 0.18), 'cream', NIGHT);
  for (const s of [4, 7.4]) { parasol(s, 1.4, NIGHT, 0.95); table(s, 1.3); }
  rail(3, long - 0.1, floor(6, 1.9), 1.9, 0.95, 0.9); box('cream', 0, long, y + 4.4, y + 4.55, 0, 0.08, NIGHT); edge(w, high, NIGHT);
}
/** Five small shops with their own awnings and frames. */
function fiveShops(w: Wall, high: number) {
  const { box, long, pavement, shop, hood } = w, STONE = as(0x57504a, 'brick');
  box('brick', 0, 6.5, -0.4, pavement(3) + 3, 0, 0.05, STONE); shop(0.9, 3.9, 2.55, { n: 3, sill: 0.35, strip: 0, frame: WHITE, base: DARK, d: 0.09 }); shop(4.4, 5.6, 2.55, { n: 1, door: 0, strip: 0.4, frame: WHITE, d: 0.09 });
  hood(0, 6.4, 3.75, 2.65, 0.85, as(0x26272a), { face: 0.75 });
  field(w, 6.5, 13, -0.4, pavement(9.7) + 3, LIME); shop(6.8, 7.8, 2.55, { n: 1, door: 0, strip: 0, frame: WHITE, d: 0.09 }); shop(8, 12.6, 2.6, { n: 3, sill: 0.45, strip: 0, frame: WHITE, base: LIME, d: 0.09 });
  hood(6.5, 13, 3.8, 2.65, 0.9, WHITE, { face: 0.85, board: LIME });
  shop(13.2, 16.3, 2.55, { n: 4, sill: 0.4, strip: 0 }); shop(16.5, 17.5, 2.55, { n: 1, door: 0, strip: 0.5, frame: WHITE });
  hood(13.05, 17.7, 3.85, 2.65, 0.9, WHITE, { face: 0.8 }); { const y = pavement(15.4); box('cream', 13.4, 15.5, y + 2.75, y + 3.35, 0.9, 0.93, as(0x3b8f63)); }
  // Bright stripes on the piers.
  const y = pavement(20.8), RAINBOW = [0x9b2f2a, 0xc9a13a, 0x3f7f3f, NaN, 0xc9a13a];
  field(w, 17.7, 23.9, -0.4, y + 3, NIGHT); for (const at of [17.85, 23.2]) RAINBOW.forEach((c, i) => box('cream', at + i * 0.1, at + i * 0.1 + 0.08, y - 0.3, y + 2.6, 0, 0.07, Number.isNaN(c) ? NIGHT : as(c)));
  shop(18.4, 22.1, 2.6, { n: 2, sill: 0.35, strip: 0, frame: CREAM, d: 0.09 }); shop(22.3, 23.1, 2.55, { n: 1, door: 0, strip: 0.5, d: 0.09 }); box('cream', 18.55, 22, y + 0.42, y + 1.3, 0, 0.14, LIME);
  hood(17.75, 23.95, 3.95, 2.7, 0.9, WHITE, { face: 0.95, board: NIGHT });
  // The dark green corner with red frames.
  const e = pavement(26.6), GREEN = as(0x274a34), RED = as(0x8f3228);
  field(w, 24, long, -0.4, e + 3, GREEN); shop(24.2, 25.1, 2.65, { n: 1, door: 0, strip: 0.6, frame: RED, d: 0.09 }); shop(25.4, 28.8, 2.65, { n: 2, sill: 0.55, strip: 0, frame: RED, base: GREEN, d: 0.09 });
  hood(24, long + 0.2, 4.05, 2.75, 0.95, WHITE, { face: 0.95, board: as(0xb9c4bd) });
  box('cream', 0, long, high + 0.1, high + 0.48, 0, 0.1, PALE); box('cream', 24, long, high + 0.4, high + 0.52, 0, 0.14, RED);
}
const greenBrick = (w: Wall, high: number) => { const { box, long, floor } = w, y = floor(4, 0); box('brick', 0, long, -1, high + 0.4, 0, 0.05, as(0x37754f, 'brick')); for (const s of [6, 11.4]) box('ribs', s, s + 0.7, y + 2.3, y + 2.8, 0, 0.09, as(0x9b3a30, 'ribs')); };
/** The dark green house with copper round its shop, a row of small panes, and a brown edge. */
function copper(w: Wall, high: number) {
  const { box, long, pavement, pane, shop, window } = w, y = pavement(long / 2);
  field(w, 0, long, -0.4, y + 3.65, COPPER, 0.06);
  for (let i = 0; i < 12; i++) { const s = 0.25 + i * (long - 0.5) / 12; pane(s + 0.03, s + (long - 0.5) / 12 - 0.03, y + 2.75, y + 3.5, 0.09, 0.5, as(0x8b9290, 'glass')); }
  shop(0.3, 2.8, 2.55, { n: 2, sill: 0.45, strip: 0, base: COPPER, d: 0.1 }); box('brick', 3.4, 3.75, y - 0.3, y + 2.6, 0, 0.16, as(0xc9c5ba, 'brick')); shop(3.85, 4.9, 2.55, { n: 1, door: 0, strip: 0.3, frame: as(0x5e3a2a), d: 0.1 }); shop(5.1, long - 0.25, 2.55, { n: 1, sill: 0.45, strip: 0, base: COPPER, d: 0.1 });
  for (const s of [0.9, 4.6]) window(s, s + 2, high - 2.55, high - 1.15, { n: 3 });
  box('cream', 2.3, 4.9, y + 4, y + 4.85, 0, 0.2, as(0x33251e)); box('cream', 2.4, 4.8, y + 4.02, y + 4.3, 0, 0.23, PALE);
  box('cream', 0, long, high - 0.5, high + 0.35, 0, 0.22, as(0x7e4a34)); box('cream', -0.05, long + 0.05, high + 0.3, high + 0.52, 0, 0.36, as(0x6a3d2c)); for (const s of [0, 3.5, long - 0.35]) box('cream', s, s + 0.35, high - 0.6, high + 0.6, 0, 0.32, as(0x7e4a34));
}
/** The low grey shops under two navy awnings. */
function navyAwnings(w: Wall, high: number) {
  const { box, long, pavement, shop, hood, bars } = w, BLOCKS = as(0x787b80), CLOTH = as(0x262d48);
  for (const [a, b, turn] of [[0, 10.6, true], [10.6, long, false]] as const) {
    const m = pavement((a + b) / 2), at = (p: number, q: number): [number, number] => turn ? [b - q, b - p] : [a + p, a + q];
    box('brick', a, b, -0.4, m + 0.7, 0, 0.07, as(0x787b80, 'brick')); field(w, a, b, m + 0.7, m + 2.9, WHITE, 0.03);
    shop(...at(0.4, 4), 2.6, { n: 3, sill: 0.65, strip: 0, frame: WHITE, base: BLOCKS, d: 0.09 }); shop(...at(4.5, 6), 2.6, { n: 2, door: 0, strip: 0.35, frame: WHITE, d: 0.09 }); shop(...at(6.2, 7.1), 2.6, { n: 1, door: 0, strip: 0.35, frame: WHITE, d: 0.09 }); shop(...at(7.6, 10.2), 2.6, { n: 2, sill: 0.65, strip: 0, frame: WHITE, base: BLOCKS, d: 0.09 });
    if (turn) { bars(...at(4.5, 7.1), m + 0.1, m + 2.5, 0.2, 0.2, PALE); bars(...at(0.4, 4), m + 0.7, m + 2.5, 0.16, 0.24, PALE); }
    hood(a + 0.02, b - 0.02, 3.65, 2.75, 0.8, CLOTH, { face: 0.7 });
  }
  box('cream', 0, long, high - 0.55, high + 0.45, 0, 0.1, as(0x9b9d9b)); for (let s = 0; s < long; s += 1.2) box('cream', s, s + 0.03, high - 0.55, high + 0.45, 0, 0.115, as(0x85878a));
}
/** A heavy roof edge on brackets. */
function cornice({ box, long }: Wall, high: number) {
  const CLAY = as(0x9a7c5c);
  box('cream', 0, long, high - 0.75, high - 0.05, 0, 0.14, CLAY); box('cream', -0.8, long + 0.8, high + 0.15, high + 0.55, 0, 0.85, as(0x80604a)); box('cream', -0.5, long + 0.5, high - 0.05, high + 0.15, 0, 0.6, CLAY);
  for (let s = 0.2; s < long; s += 0.8) box('cream', s, s + 0.28, high - 0.35, high - 0.02, 0, 0.52, as(0xb39a78));
}
const FRAME = as(0xb0896a);
/** The dark brick corner at East 4th: three floors, a red line over the shop, and a heavy roof edge. */
function darkBrick(w: Wall, high: number) {
  const { box, long, pavement, shop, window, bars, floor } = w, y = pavement(long / 2), RED = as(0x7a382c), f = y + 4.2;
  for (const up of [f + 0.75, f + 4]) {
    for (const s of [0.6, 9.2]) { window(s, s + 2, up, up + 1.75, { n: 2, up: 0.6, frame: FRAME, wide: 0.1 }); box('cream', s - 0.2, s + 2.2, up - 0.24, up - 0.1, 0, 0.16, RED); }
    for (const s of [4.1, 6.8]) { window(s, s + 0.9, up + 0.1, up + 1.75, { n: 1, up: 0.5, frame: FRAME }); box('cream', s - 0.15, s + 1.05, up - 0.14, up, 0, 0.14, RED); }
  }
  for (const s of [1.6, 10.2]) box('cream', s - 0.16, s + 0.16, f + 2.62, f + 3.05, 0, 0.12, PALE);
  box('cream', -0.25, long + 0.25, f - 0.1, f + 0.25, 0, 0.35, RED);
  // North of the shop the wall is brown plaster, with a barred cellar.
  field(w, 0, 5.3, -0.4, f - 0.1, as(0x5e4a42), 0.07);
  for (const [a, b] of [[0.6, 2.2], [3, 4.9]]) { window(a, b, y + 1.75, y + 3.05, { n: 2, frame: FRAME, d: 0.1 }); box('cream', a, b, y + 0.15, y + 0.85, 0, 0.09, NIGHT); bars(a, b, y + 0.15, y + 0.85, 0.1, 0.1); }
  shop(5.6, 8, 3.6, { n: 2, sill: 0.55, strip: 0.75, frame: SLATE, base: DARK, d: 0.1 }); shop(8.1, 9.4, 3.6, { n: 1, door: 0, strip: 0.75, frame: SLATE, d: 0.06 }); shop(9.5, 11.8, 3.6, { n: 2, sill: 0.55, strip: 0.75, frame: SLATE, base: DARK, d: 0.1 });
  for (const s of [6, 9.7]) { const g = floor(s, 0.6); box('cream', s, s + 1.9, g + 0.42, g + 0.5, 0.35, 0.75, PALE); box('cream', s, s + 1.9, g + 0.62, g + 0.9, 0.32, 0.36, PALE); for (const k of [0.1, 1.7]) box('cream', s + k, s + k + 0.08, g, g + 0.42, 0.35, 0.72, PALE); }
  cornice(w, high);
}
/** Its side on East 4th, with the iron stairs. */
function brickSide(w: Wall, high: number) {
  const { box, run, long, floor, shop, window, rail } = w, y = floor(2, 0), f = y + 4.2, RED = as(0x7a382c);
  for (const up of [f + 0.75, f + 4]) for (let i = 0; i < 7; i++) { const s = 1 + i * 3.6, wide = i % 2 ? 0.95 : 1.7; if (s + wide < long) { window(s, s + wide, up, up + 1.7, { n: i % 2 ? 1 : 2, up: 0.55, frame: FRAME }); box('cream', s - 0.15, s + wide + 0.15, up - 0.2, up - 0.08, 0, 0.12, RED); } }
  box('cream', 0, long, f - 0.1, f + 0.25, 0, 0.35, RED); field(w, 0, long, -1, y + 0.4, RED, 0.06);
  shop(0.5, 3.6, 3.6, { n: 2, sill: 0.55, strip: 0.75, frame: SLATE, base: DARK, d: 0.1 }); for (const s of [6, 9.4, 13, 17]) window(s, s + 1.3, y + 1.4, y + 2.9, { n: 2, frame: FRAME });
  // Two landings, and a flight between them.
  for (const up of [f + 0.5, f + 3.75]) { box('cream', 5.4, 9.6, up, up + 0.06, 0, 1, NIGHT); rail(5.4, 9.6, up, 1, 0.95, 0.2, NIGHT); }
  const steps = 14; for (let i = 0; i < steps; i++) { const s = 5.8 + i * 0.24, up = f + 0.56 + (i + 0.5) * 3.2 / steps; box('cream', s, s + 0.24, up, up + 0.04, 0.35, 0.95, NIGHT); box('cream', s, s + 0.03, up, up + 0.85, 0.93, 0.96, NIGHT); }
  run('cream', [[0.9, f - 1.5], [0.96, f - 1.5], [0.96, f + 0.5], [0.9, f + 0.5]], 9.2, 9.26, NIGHT);
  cornice(w, high);
}
/** The lilac house: two bay windows under a thin dark roof, and a stepped top. */
function lilac(w: Wall, high: number) {
  const { box, plate, long, pavement, shop, window, pane } = w, y = pavement(long / 2), LIGHT = as(0xb7a3b0), out = 0.7, b0 = y + 4.1, b1 = high - 1.35;
  for (const m of [2.8, 7.1]) {
    // A bay has a wide middle and two slanted sides.
    const put = (y0: number, y1: number, tint: Color, more = 0) => w.put(new BoxGeometry(2.1 + 2 * more, y1 - y0, out + more).translate(m, (y0 + y1) / 2, (out + more) / 2), 'cream', tint);
    put(b0, b1, LILAC);
    for (const k of [-1, 1]) w.put(new BoxGeometry(0.95, b1 - b0, 0.12).rotateY(k * 0.86).translate(m + k * 1.34, (b0 + b1) / 2, out / 2 - 0.03), 'cream', LILAC);
    box('cream', m - 0.75, m + 0.75, b0 + 0.85, b1 - 0.25, 0, out + 0.04, WHITE); pane(m - 0.66, m - 0.05, b0 + 0.95, b1 - 0.35, out + 0.07); pane(m + 0.05, m + 0.66, b0 + 0.95, b1 - 0.35, out + 0.07);
    for (const k of [-1, 1]) w.put(new BoxGeometry(0.5, b1 - b0 - 1.25, 0.04).rotateY(k * 0.86).translate(m + k * 1.38, (b0 + b1) / 2 + 0.28, out / 2 + 0.04), 'glass');
    box('cream', m - 0.7, m + 0.7, b0 + 0.2, b0 + 0.62, 0, out + 0.03, LIGHT); put(b0 - 0.16, b0, LIGHT, 0.08);
  }
  box('cream', 0, long, b1, b1 + 0.16, 0, out + 0.32, as(0x5c2f32)); box('cream', 0, long, b0 - 0.3, b0 - 0.16, 0, 0.12, LIGHT);
  plate('cream', [[0, high + 0.3], [0, high + 0.85], [1.6, high + 0.85], [1.9, high + 0.6], [long - 1.9, high + 0.6], [long - 1.6, high + 0.85], [long, high + 0.85], [long, high + 0.3]], -0.05, 0.1, LILAC);
  for (const s of [1.6, 5, 8.2]) box('cream', s - 0.35, s + 0.35, high - 0.25, high - 0.12, 0, 0.05, as(0x5a4a55));
  window(4.6, 5.3, b0 + 0.95, b1 - 0.35, { n: 1 });
  box('brick', 0, long, -0.4, y + 0.65, 0, 0.1, as(0x9c7a86, 'brick')); shop(0.4, 1.5, 2.75, { n: 1, door: 0, strip: 0.5, frame: LILAC, d: 0.12 }); shop(2, 5.2, 3, { n: 2, sill: 0.65, strip: 0, frame: as(0x4a3730), base: LILAC, d: 0.11 }); shop(5.3, 6.5, 2.9, { n: 1, door: 0, strip: 0.4, frame: as(0x4a3730), d: 0.05 }); shop(6.6, long - 0.4, 3, { n: 2, sill: 0.65, strip: 0, frame: as(0x4a3730), base: LILAC, d: 0.11 });
  box('cream', 4.75, 5.15, y + 3.2, y + 4.3, 0, 0.5, NIGHT);
}
/** Two shops under big round awnings, one yellow and one red. */
function yellowRed(w: Wall, high: number) {
  const { box, long, pavement, shop, barrel, table } = w;
  shop(0.2, 1.4, 2.6, { n: 1, door: 0, strip: 0.35, frame: CREAM }); shop(1.7, 5.2, 2.6, { n: 2, sill: 0.45, strip: 0, frame: CREAM, base: CREAM }); shop(5.6, 6.7, 2.6, { n: 1, door: 0, strip: 0.35, frame: PALE }); shop(7, long - 0.3, 2.6, { n: 2, sill: 0.5, strip: 0, frame: WHITE, base: WINE });
  barrel(0.05, 5.45, 4.5, 2.7, 0.95, as(0xb8ab5e), { face: 1, board: GOLD, y: pavement(2.7) }); barrel(5.55, long, 4.3, 2.75, 0.95, as(0x9c2530), { face: 1, y: pavement(8) });
  for (const s of [2.4, 4.2]) table(s, 0.9, as(0x3a3f44));
  box('cream', 0, long, high - 0.3, high + 0.46, 0, 0.1, PLUM);
}
/** A plain black shop. */
function blackShop(w: Wall, high: number) {
  const { long, shop } = w;
  shop(0.2, 3.2, 2.65, { n: 2, sill: 0.35, strip: 0, frame: as(0x4a3f38) }); shop(3.4, long - 0.2, 2.5, { n: 1, door: 0, strip: 0, frame: WHITE }); edge(w, high, NIGHT, 0.1);
}
/** The laundry: green plaster, a blue ledge, a white board, and lists in the window as plain sheets. */
function laundry(w: Wall, high: number) {
  const { box, long, pavement, shop } = w, y = pavement(long / 2), GREEN = as(0x3b7a61);
  shop(0.35, 1.9, 2.6, { n: 1, sill: 0.5, strip: 0.5, frame: WHITE, base: GREEN }); shop(2.1, 3.1, 2.6, { n: 1, door: 0, strip: 0.4, frame: GREEN }); shop(3.3, long - 0.35, 2.6, { n: 3, sill: 0.35, strip: 0, frame: WHITE, base: GREEN });
  box('cream', long - 1.7, long - 0.45, y + 0.4, y + 2.75, 0, 0.12, WHITE);
  box('cream', 0.2, long - 0.3, y + 2.8, y + 3.4, 0, 0.18, WHITE); box('cream', 0, long, y + 3.42, y + 3.7, 0, 0.42, as(0x28427e));
  for (const [a, b] of [[1.2, 2.8], [3.6, 5]]) field(w, a, b, y + 3.95, high + 0.1, as(0x7d8c80), 0.03);
  edge(w, high, as(0x357a5c), 0.1);
}
/** The corner at East 3rd: a teal round awning and a plum one, over red-brown brick. */
function tealCorner(w: Wall, high: number) {
  const { box, long, left, foot, pavement, shop, barrel, bars } = w, y = pavement(4), BRICK = as(0x6e3d33, 'brick'), TEAL = as(0x2f8f94), BLUE = as(0x27406e);
  box('brick', 0, long, -0.4, pavement(6) + 2.9, 0, 0.05, BRICK);
  shop(0.3, 1.9, 2.6, { n: 2, door: 0, strip: 0, frame: WHITE, d: 0.1 }); shop(2.2, 4.8, 2.6, { n: 1, sill: 0.6, strip: 0, frame: WHITE, base: as(0x6e3d33), d: 0.1 }); box('cream', 2.3, 4.7, y + 0.75, y + 1.05, 0, 0.15, as(0xa8322a));
  const e = pavement(8.8);
  shop(5.1, 7.4, 2.6, { n: 2, sill: 0.45, strip: 0, frame: WHITE, base: as(0x6e3d33), d: 0.1 }); bars(5.1, 7.4, e + 0.45, e + 2.5, 0.17, 0.16); shop(7.7, 8.9, 2.6, { n: 1, door: 0, strip: 0.4, frame: WHITE, d: 0.1 }); shop(9.2, long - 0.3, 2.6, { n: 2, sill: 0.45, strip: 0, frame: WHITE, base: as(0x6e3d33), d: 0.1 }); bars(9.2, long - 0.3, e + 0.45, e + 2.5, 0.17, 0.16);
  barrel(-0.3, 4.95, 4.05, 2.8, 0.9, TEAL, { face: 0.6, flap: BLUE, y }); barrel(5, long, 4, 2.7, 0.9, as(0x4a4056), { face: 0.65, y: e });
  // The cut corner toward East 3rd.
  const cut = onWall([450.7, 13.8], left, foot), c = cut.long; cut.box('brick', 0, c, -0.4, y + 2.9, 0, 0.05, BRICK); cut.shop(0.5, c - 0.4, 2.6, { n: 3, door: 1, sill: 0.5, strip: 0, frame: WHITE, base: as(0x6e3d33), d: 0.1 }); cut.barrel(-0.3, c + 0.3, 4.05, 2.8, 0.9, TEAL, { face: 0.6, flap: BLUE, y });
  box('cream', 0, long, high - 0.3, high + 0.46, 0, 0.08, as(0x8f8878));
}
/** Tan boards over two shops: one brown on stone, one white with a corner porch and benches. */
function tanBoards(w: Wall, high: number) {
  const { box, long, pavement, shop, window, bars, floor, parasol, table } = w, y = pavement(long / 2), split = 11.6, BROWN = as(0x3a2624), MATT = as(0xb7bac0), STONE = as(0x6b625a, 'brick');
  for (const s of [1.4, 5.6, 10.8, 15.4]) window(s, s + 2.7, high - 3.5, high - 2.1, { n: 3, wide: 0.15 });
  field(w, 0, split, -0.4, y + 4.05, BROWN, 0.06); box('brick', 0, split, -0.4, y + 0.6, 0, 0.12, STONE); field(w, split, long, -0.4, y + 4.05, MATT, 0.06);
  for (let s = split; s < long - 0.5; s += 1.05) box('cream', s, s + 0.05, y + 2.85, y + 4, 0, 0.09, WHITE);
  box('cream', 0, long, y + 4, y + 4.18, 0, 0.16, as(0x4a3a34)); box('ribs', 0.4, 2.6, y + 0.65, y + 2.7, 0, 0.12, as(0x8d9698, 'ribs')); shop(2.8, 5.5, 2.65, { n: 3, door: 1, d: 0.09 }); bars(2.8, 5.5, y + 0.1, y + 2.4, 0.19, 0.16, GREY); box('cream', 1.6, 5.5, y + 2.9, y + 3.75, 0, 0.2, NIGHT);
  shop(5.8, 7.9, 2.7, { n: 2, sill: 0.65, strip: 0, frame: BROWN, d: 0.09 }); shop(8.1, 9.6, 2.7, { n: 2, door: 0, strip: 0.4, frame: BROWN, d: 0.09 }); shop(9.8, split - 0.1, 2.7, { n: 1, sill: 0.65, strip: 0, frame: BROWN, d: 0.09 });
  shop(split + 0.3, 16.9, 2.75, { n: 4, sill: 0.6, strip: 0, base: MATT, d: 0.09 }); shop(17.2, 19.3, 2.75, { n: 2, door: 0, strip: 0.5, d: 0.07 }); box('brick', long - 0.45, long, -0.4, y + 2.9, 0, 0.16, as(0xb9bab8, 'brick'));
  for (const s of [12.6, 14.9]) { const g = floor(s, 0.5); box('wood', s, s + 1.8, g + 0.42, g + 0.5, 0.25, 0.65); for (const k of [0.15, 1.5]) box('wood', s + k, s + k + 0.12, g, g + 0.42, 0.3, 0.6); }
  for (const s of [15.8, 18.4]) { parasol(s, 1.2, as(0x2c4f9c), 1); table(s, 1.2); }
  box('cream', 0, long, high + 0.36, high + 0.5, 0, 0.1, DARK);
}
/** A black round awning over white windows. */
function blackBarrel(w: Wall, high: number) {
  const { box, long, pavement, shop, barrel } = w, y = pavement(long / 2);
  shop(0.4, 5.1, 2.65, { n: 4, sill: 0.4, strip: 0.45, frame: WHITE, base: STONE_GREY }); shop(5.3, 7.2, 2.65, { n: 2, door: 0, strip: 0.45, frame: WHITE }); shop(7.4, long - 0.3, 2.65, { n: 2, sill: 0.4, strip: 0.45, frame: WHITE, base: STONE_GREY });
  barrel(0, long, 4.35, 2.75, 1, as(0x2a2a2d), { face: 0.95, y }); box('cream', 0, long, high + 0.2, high + 0.48, 0, 0.08, DARK);
}
const STONE_GREY = as(0x5a5c5c);
/** The tall white house: narrow boards, five plain windows, and two shops in black. */
function whiteBoards(w: Wall, high: number) {
  const { box, long, pavement, shop, window, hood, bars } = w, y = pavement(long / 2), CLOTH = as(0x232a44);
  for (const s of [0.9, 4.1, 7.4]) window(s, s + 1.45, high - 2.9, high - 1.8, { n: 2, frame: as(0x55504a) }); for (const s of [0.9, 4.1, 7.4]) window(s, s + 1.45, high - 5.8, high - 4.7, { n: 2, frame: as(0x55504a) });
  field(w, 0, long, -0.4, y + 3, NIGHT);
  shop(0.3, 1, 2.6, { n: 1, door: 0, strip: 0, d: 0.09 }); shop(1.3, 3.4, 2.6, { n: 1, sill: 0.5, strip: 0, frame: WHITE, base: NIGHT, d: 0.09 }); box('cream', 1.45, 3.25, y + 0.7, y + 2.3, 0, 0.13, as(0x8f5a6a)); for (const [s, c] of [[1.7, 0x3f7f6a], [2.2, 0xc9a13a], [2.7, 0xb03a52]]) box('cream', s, s + 0.35, y + 1.1, y + 1.9, 0, 0.14, as(c));
  shop(3.7, 5.9, 2.7, { n: 2, door: 0, strip: 0, d: 0.07 }); bars(3.7, 5.9, y + 0.1, y + 2.6, 0.17, 0.12, GREY); shop(6.2, long - 0.4, 2.7, { n: 2, sill: 0.65, strip: 0, d: 0.09 });
  hood(0.4, 4.7, 4.25, 2.95, 0.6, CLOTH, { face: 0.65, board: DARK }); hood(4.7, long, 4.25, 2.95, 0.6, CLOTH, { face: 0.65, board: WHITE });
  box('cream', 0, long, high + 0.22, high + 0.5, 0, 0.12, SLATE);
}
/** The food shop with a long white board, under a deep porch with a black rail. */
function porch(w: Wall, high: number) {
  const { box, long, pavement, shop, window, awning, rail } = w, y = pavement(long / 2), out = 0.85, deck = y + 4.7, BLUE = as(0x2c4a94);
  field(w, 0, long, y + 4.2, high - 0.6, as(0x57524d), 0.03); window(1.2, 2.6, deck + 0.3, deck + 2, { n: 2 }); window(3.2, 4.3, deck, deck + 2.1, { n: 1 }); window(6.2, 9, deck + 0.3, deck + 2, { n: 3 });
  box('white', 0, long, y + 4.15, deck, 0, out, as(0xb9bab4, 'white')); rail(0, long, deck, out - 0.05, 1, 0.13); for (const s of [0.05, 5.2, long - 0.2]) box('cream', s, s + 0.14, deck, high - 0.5, out - 0.18, out - 0.04, WHITE);
  box('cream', 0, long, high - 0.55, high - 0.4, 0, out + 0.05, WHITE); box('white', 0, long, high - 0.4, high + 0.5, 0, 0.35, as(0x6f6a62, 'white')); box('cream', 0, long, high + 0.36, high + 0.5, 0, 0.5, DARK);
  for (let i = 0; i < 2; i++) box('cream', 5.4 + i * 1.1, 6.2 + i * 1.1, deck - 0.1, deck + 0.95, out + 0.01, out + 0.03, i ? as(0xa8322a) : as(0x4a5f9a));
  field(w, 0, long, -0.4, y + 3, as(0x8f9292)); shop(0.4, 1.4, 2.65, { n: 1, door: 0, strip: 0, d: 0.09 }); shop(1.7, 4.4, 2.6, { n: 2, sill: 0.85, strip: 0, frame: WHITE, base: as(0x8f9292), d: 0.09 }); shop(4.6, 5.6, 2.6, { n: 1, door: 0, strip: 0.3, frame: WHITE, d: 0.09 }); shop(5.8, 6.8, 2.6, { n: 1, door: 0, strip: 0.3, frame: WHITE, d: 0.09 }); shop(7, long - 0.3, 2.6, { n: 3, sill: 0.85, strip: 0, frame: WHITE, base: as(0x8f9292), d: 0.09 });
  awning(0, long, 4.4, 4, 0.95, BLUE, { flap: 0.05, y }); box('cream', 0, long, y + 3.05, y + 4.02, 0, 0.93, WHITE); box('cream', 0, long, y + 2.78, y + 3.06, 0, 0.95, BLUE);
}
/** The low black shop with white windows under a thin metal roof. */
function blackLow(w: Wall, high: number) {
  const { long, shop, awning } = w;
  shop(0.4, 3.6, 2.6, { n: 3, sill: 0.35, strip: 0, d: 0.09 }); shop(3.9, 5.1, 2.6, { n: 1, door: 0, strip: 0.4, d: 0.09 }); shop(5.5, long - 0.3, 2.6, { n: 2, sill: 0.6, strip: 0.5, frame: WHITE, base: NIGHT, d: 0.09 });
  awning(0, long, 3.7, 3.1, 1.1, as(0x565a5c), { flap: 0.18 }); edge(w, high, NIGHT, 0.1);
}
/** The sage green house with a glass room in black steel on its roof, and a terrace behind boards. */
function glassTop(w: Wall, high: number) {
  const { box, long, pavement, pane, shop, parasol, table, floor } = w, y = pavement(long / 2), f = y + 5.3, STEEL = as(0x27292b);
  box('cream', 0, long, f, high + 0.5, 0, 0.12, STEEL); box('cream', 0, long, f, f + 0.7, 0, 0.45, STEEL); box('cream', 0, long, high + 0.05, high + 0.5, 0, 0.4, STEEL);
  // Tall panes, with the low ones clear and the high ones dark.
  for (const [a, b] of [[0.4, 5], [5.4, long - 0.35]]) for (let i = 0; i < 2; i++) { const p = a + i * (b - a) / 2 + 0.05, q = a + (i + 1) * (b - a) / 2 - 0.05; pane(p, q, f + 0.8, f + 1.75, 0.16, 0.8); pane(p, q, f + 1.82, high, 0.16, 0.35, as(0x4c5a62, 'glass')); }
  for (const s of [0, 5.05, long - 0.3]) box('cream', s, s + 0.3, f, high + 0.5, 0, 0.4, STEEL);
  shop(0.6, 4.1, 2.75, { n: 2, sill: 0.75, strip: 0, base: SAGE }); shop(4.5, 6.3, 2.75, { n: 2, door: 1, strip: 0, d: 0.07 }); shop(6.6, long - 0.5, 2.75, { n: 2, sill: 0.75, strip: 0, base: SAGE });
  for (const s of [4, 6.6]) { box('cream', s, s + 0.04, y + 4.1, y + 4.15, 0, 0.4, DARK); box('cream', s - 0.13, s + 0.17, y + 3.95, y + 4.1, 0.3, 0.6, DARK); }
  box('cream', 0, long, y + 5.1, y + 5.3, 0, 0.1, as(0x7a8674));
  for (const s of [1.8, 5.2, 8.6]) { parasol(s, 1.05, as(0x3a3d4a), 1.2); table(s, 1.05); }
  const g = floor(5, 1.8); for (let k = 0; k < 4; k++) box('wood', 0.2, long - 0.2, g + 0.1 + k * 0.21, g + 0.28 + k * 0.21, 1.82, 1.87, as(0x5c4230, 'wood'));
}
/** The corner at East 2nd: a balcony on a black rail, a wide roof, a ribbed metal band and two small navy awnings. */
function balcony(w: Wall, high: number) {
  const { box, long, pavement, shop, window, awning, rail, table } = w, y = pavement(long / 2), deck = y + 4, out = 1.1;
  window(1.4, 3.4, deck + 0.7, deck + 2, { n: 2 }); window(4.7, 6.8, deck, deck + 2.05, { n: 2 }); window(8, 9.6, deck + 0.7, deck + 2, { n: 2 });
  box('cream', 0, long, deck - 0.22, deck, 0, out, as(0x4a3b35)); rail(0, long, deck, out - 0.05, 0.95, 0.16, as(0x2e2623));
  box('cream', -0.3, long + 0.1, high + 0.05, high + 0.52, 0, out + 0.2, as(0x4f4038));
  box('ribs', 0, long, y + 2.75, deck - 0.22, 0, 0.35, as(0xc4c6c4, 'ribs')); awning(0.1, 3.9, 3.75, 3.2, 1, NAVY, { flap: 0.12, y }); awning(7, long, 3.75, 3.2, 1, NAVY, { flap: 0.12, y });
  for (const s of [4.6, 5.4, 6.2]) { box('cream', s, s + 0.04, y + 3.3, y + 3.55, 0.35, 0.6, DARK); box('cream', s - 0.09, s + 0.13, y + 3.05, y + 3.3, 0.5, 0.72, DARK); }
  shop(0.2, 4.4, 2.7, { n: 4, sill: 0.35, strip: 0, base: STONE_GREY }); shop(4.6, 6.6, 2.7, { n: 2, door: 1, strip: 0.4 }); shop(6.8, long - 0.2, 2.7, { n: 3, sill: 0.35, strip: 0, base: STONE_GREY });
  for (const s of [1.4, 3.4]) table(s, 1.1);
}
const balconySide = (w: Wall, high: number) => { const { box, long, floor, shop } = w, y = floor(long - 3, 0); field(w, 0, long, -1, y + 2.9, as(0x6f6a64), 0.04); shop(long - 5, long - 0.3, 2.7, { n: 4, sill: 0.35, strip: 0, base: STONE_GREY, d: 0.09 }); sides(w, high, 5, [y + 4.7], 1.3, 1.4); box('cream', 0, long, high + 0.05, high + 0.52, 0, 0.5, as(0x4f4038)); };

/** The houses on the Drive. */
export const HOUSES2: House[] = [
  { at: AT.terrace, tone: 'cream', tint: as(0x9b9384), front: terrace, south: terraceSide },
  { at: AT.twoAwnings, tone: 'cream', tint: as(0x4a3a34), front: twoAwnings },
  { at: AT.longFlats, tone: 'cream', tint: OCHRE, front: longFlats, south: (w, h) => flatsSide(w, h, [OCHRE, OCHRE, TERRA], false), north: (w, h) => flatsSide(w, h, [OCHRE, TERRA, OLIVE], true) },
  { at: AT.greyCorner, tone: 'cream', tint: as(0x7c848c), front: greyCorner, south: greySide },
  { at: AT.ribbed, tone: 'cream', tint: as(0x9a937f), front: ribbed },
  { at: AT.rough, tone: 'cream', tint: as(0x99978f), front: rough, north: (w, h) => sides(w, h, 4, [h - 6.2, h - 3], 1.3, 0.9, as(0xb0aea6)), south: (w, h) => sides(w, h, 3, [h - 3], 1.3, 0.9, as(0xb0aea6)) },
  { at: AT.brownBrick, tone: 'brick', tint: as(0xa87650, 'brick'), front: brownBrick, south: (w, h) => sides(w, h, 3, [h - 2.6], 1.2, 1) },
  { at: AT.brownTwin, tone: 'cream', tint: as(0x5c5049), front: brownTwin },
  { at: AT.repair, tone: 'cream', tint: WHITE, front: repair, north: repairSide },
  { at: AT.awningRow, tone: 'cream', tint: as(0x55575a), front: awningRow, south: awningSide, north: laneSide },
  { at: AT.orangeHut, tone: 'cream', tint: as(0x3a332e), front: orangeHut },
  { at: AT.greyBoards, tone: 'white', tint: as(0x77756f, 'white'), front: greyBoards, south: (w, h) => sides(w, h, 5, [h - 6, h - 2.9], 1.2, 1), north: () => {} },
  { at: AT.greenTiles, tone: 'brick', tint: as(0xa89368, 'brick'), front: greenTiles, north: greenSide },
  { at: AT.pinkCorner, tone: 'cream', tint: as(0xb87a7c), front: pinkCorner },
  { at: AT.concrete, tone: 'cream', tint: as(0xa5a6a2), front: concrete, south: w => w.box('white', 0, w.long, 0, 9, 0, 0.02, as(0xb7b096, 'white')) },
  { at: AT.blackHouse, tone: 'white', tint: as(0x26272b, 'white'), front: blackHouse, north: (w, h) => sides(w, h, 3, [h - 2.6], 1.2, 1, DARK) },
  { at: AT.fiveShops, tone: 'cream', tint: as(0x9a9a94), front: fiveShops, south: greenBrick },
  { at: AT.copper, tone: 'cream', tint: as(0x2f3d33), front: copper, south: (w, h) => field(w, 0, w.long, 0, h + 0.4, as(0x7d7a66), 0.02), north: (w, h) => field(w, 0, w.long, 0, h + 0.4, as(0x4a4c44), 0.02) },
  { at: AT.navyAwnings, tone: 'cream', tint: as(0x9b9d9b), front: navyAwnings, north: (w, h) => sides(w, h, 3, [1.4], 1.2, 1.6) },
  { at: AT.darkBrick, tone: 'brick', tint: as(0x422b28, 'brick'), front: darkBrick, south: brickSide },
  { at: AT.lilac, tone: 'cream', tint: LILAC, front: lilac, north: (w, h) => sides(w, h, 3, [h - 2.8], 1.2, 1) },
  { at: AT.yellowRed, tone: 'cream', tint: PLUM, front: yellowRed },
  { at: AT.blackShop, tone: 'cream', tint: NIGHT, front: blackShop },
  { at: AT.laundry, tone: 'cream', tint: as(0x3b7a61), front: laundry },
  { at: AT.tealCorner, tone: 'cream', tint: as(0x8f8878), front: tealCorner, north: (w, h) => { w.box('brick', 0, w.long, 0, 2.9, 0, 0.04, as(0x6e3d33, 'brick')); sides(w, h, 3, [1.4], 1.2, 1.6); } },
  { at: AT.tanBoards, tone: 'white', tint: as(0x7f7665, 'white'), front: tanBoards, south: (w, h) => { sides(w, h, 4, [h - 3.4], 1.4, 1.8); w.shop(0.4, 4.2, 2.75, { n: 3, sill: 0.6, strip: 0, base: WHITE, d: 0.09 }); }, north: (w, h) => sides(w, h, 3, [h - 3.4], 1.2, 1.2) },
  { at: AT.blackBarrel, tone: 'cream', tint: as(0x4a4a4c), front: blackBarrel },
  { at: AT.whiteBoards, tone: 'white', tint: as(0xc2c0b9, 'white'), front: whiteBoards, south: (w, h) => sides(w, h, 3, [h - 2.9], 1.1, 1, as(0x55504a)), north: () => {} },
  { at: AT.porch, tone: 'white', tint: as(0x8f8c84, 'white'), front: porch, north: () => {} },
  { at: AT.blackLow, tone: 'cream', tint: as(0x222326), front: blackLow },
  { at: AT.glassTop, tone: 'cream', tint: SAGE, front: glassTop, south: (w, h) => { w.box('cream', 0.3, w.long * 0.6, h - 3.4, h + 0.4, 0, 0.06, as(0x27292b)); for (let i = 0; i < 4; i++) w.pane(0.5 + i * w.long * 0.145, 0.4 + (i + 1) * w.long * 0.145, h - 2.6, h, 0.1, 0.4); } },
  { at: AT.balcony, tone: 'cream', tint: as(0x8d7a74), front: balcony, north: balconySide },
];
