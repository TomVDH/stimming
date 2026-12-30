// The houses of segment 4, Graveley to Kitchener Street, each after its own picture in Street View (July and August 2024; four from other years). Looked at only; nothing is copied. No names, numbers or logos.
// West of the Drive the street sees a front from the south end to the north end, and east of it from the north end to the south end.
import { BoxGeometry, IcosahedronGeometry, TorusGeometry } from 'three';
import type { Color } from 'three';
import { PLACES4 as AT } from '../built.ts';
import { sides } from './houses1.ts';
import type { House } from './houses1.ts';
import { edge, field } from './houses2.ts';
import { bar, bay, cornice, grille, round, slab } from './houses3.ts';
import { as, BLACK, onWall, WHITE } from './wall.ts';
import type { Wall } from './wall.ts';

const DARK = as(0x2a2b2e), NIGHT = as(0x1b1c1f), PALE = as(0xb8b5aa), GREEN = as(0x2f7352), RED = as(0xb0282c), WOOD = as(0x5a3d2c);
/** The points of a half circle over y: m is its middle, and r its radius. */
const arc = (m: number, y: number, r: number, n = 12) => Array.from({ length: n + 1 }, (_, i) => [m - r * Math.cos(Math.PI * i / n), y + r * Math.sin(Math.PI * i / n)]);
/** A flat field with a round top, from y0 up to a half circle that starts at y1. */
const vault = (w: Wall, m: number, r: number, y0: number, y1: number, d0: number, d1: number, tint?: Color, tone: 'cream' | 'glass' | 'brick' = 'cream') => w.plate(tone, [[m - r, y0], ...arc(m, y1, r), [m + r, y0]], d0, d1, tint);
/** Leaves with flowers, in a heap. */
function flowers(w: Wall, s: number, y: number, d: number, r: number, i: number) {
  const HUES = [as(0xb03a52), as(0xc9a13a), as(0xd9d6cc), as(0x8d4a90)];
  w.put(new IcosahedronGeometry(r, 0).translate(s, y, d), 'leaf');
  for (let k = 0; k < 3; k++) w.put(new IcosahedronGeometry(r * 0.36, 0).translate(s + (k - 1) * r * 0.8, y + r * 0.7, d + r * 0.5), 'cream', HUES[(i + k) % 4]);
}
/** A rail of upright bars on a low wall, d metres before the house. */
const fence = (w: Wall, s0: number, s1: number, d: number, foot = 0.45, tint = as(0x3a3a3e)) => { const y = w.floor((s0 + s1) / 2, d); w.box('cream', s0, s1, y - 0.4, y + foot, d - 0.08, d + 0.08, tint); w.rail(s0, s1, y + foot, d, 0.95, 0.15); };

/** The plant shop at Graveley: a low white roof over coloured panels behind wire, then a brick house with a red board. */
function plantShop(w: Wall) {
  const { box, long, pavement, shop, window, hood } = w, y = pavement(4), n = pavement(12), BRICK = as(0x70402f, 'brick'), split = 5.5;
  box('cream', -0.25, split + 0.1, y + 2.5, y + 3.02, -0.1, 0.7, as(0xc6c4bb));
  const HUES = [[0xb5b5b0, 0xb5b5b0], [0xd2c391, 0xb93034], [0xb93034, 0xcfa12c], [0x6e6f70, 0x5a5b5d], [0x5a5b5d, 0x4e4f52]];
  HUES.forEach(([low, up], i) => { const a = 0.12 + i * 1.08; box('cream', a, a + 0.98, y + 0.12, y + 1.24, 0, 0.05, as(low)); box('cream', a, a + 0.98, y + 1.34, y + 2.45, 0, 0.05, as(up)); });
  for (let s = 0; s <= split; s += 1.08) box('steel', s - 0.03, s + 0.03, y, y + 2.5, 0.3, 0.36); for (const v of [0.1, 1.27, 2.4]) box('steel', 0, split, y + v, y + v + 0.04, 0.3, 0.35);
  for (let s = -0.9; s < split; s += 0.55) for (const k of [1]) bar(w, [Math.max(0, s), y + 0.1 + Math.max(0, -s) * 1.9], [Math.min(split, s + 1.2), y + 0.1 + (Math.min(split, s + 1.2) - s) * 1.9], 0.33, 0.012 * k, PALE);
  // The brick house, with its upper wall over the board.
  box('brick', split, long, -0.4, n + 5.85, 0, 0.06, BRICK); box('cream', split, long, n + 5.75, n + 5.95, 0, 0.14, as(0x4a3a34)); box('cream', split, long, -0.4, n + 0.5, 0, 0.1, as(0x9aa2a8));
  for (const [a, b] of [[6.3, 9.3], [12.4, 16.5]]) { shop(a, b, 2.65, { n: 3, sill: 0.6, strip: 0, frame: as(0xaeb2b0), d: 0.12 }); grille(w, a + 0.1, b - 0.1, n + 0.65, n + 2.55, 0.17, as(0x8d9294), 0.4); }
  box('ribs', 9.8, 10.5, -0.3, n + 2.7, 0, 0.16, as(0x7e8c9c, 'ribs')); shop(10.6, 11.9, 2.6, { n: 1, door: 0, strip: 0.5, frame: PALE, d: 0.1 });
  hood(split + 0.1, long, 4.3, 2.8, 0.75, RED, { face: 1.05, y: n }); box('cream', split + 1.6, split + 2.5, n + 3, n + 3.7, 0.75, 0.77, as(0xd2b33a)); box('cream', split + 3.2, long - 0.6, n + 3.05, n + 3.65, 0.75, 0.77, as(0xc9a69e));
  window(long - 4, long - 2.6, n + 4.8, n + 5.5, { n: 2 });
}
/** Its side on Graveley: wire over grey panels, and racks of plants on the pavement. */
function plantSide(w: Wall) {
  const { box, long, floor } = w, y = floor(long - 3, 0);
  box('cream', -0.2, long + 0.25, y + 2.5, y + 3.02, -0.1, 0.7, as(0xc6c4bb)); field(w, 0.1, long - 0.1, -0.6, y + 2.5, as(0x6e6f70), 0.03);
  for (let s = 0; s <= long; s += 1.36) box('steel', s - 0.03, s + 0.03, y - 0.3, y + 2.5, 0.3, 0.36);
  for (let r = 0; r < 4; r++) {
    const a = long - 1.9 - r * 1.75, b = a + 1.5, f = floor(a, 1.2);
    for (const s of [a, b]) for (const d of [1, 1.55]) box('steel', s - 0.02, s + 0.02, f, f + 1.9, d - 0.02, d + 0.02);
    for (let k = 0; k < 4; k++) { const v = f + 0.25 + k * 0.45; box('steel', a, b, v, v + 0.03, 1, 1.55); for (let i = 0; i < 4; i++) flowers(w, a + 0.2 + i * 0.37, v + 0.16, 1.28, 0.16, r + i + k); }
  }
}
/** The house of dark ribs: three white windows, a strip of slate, and two black awnings over railed windows. */
function darkRibs(w: Wall, high: number) {
  const { box, long, pavement, shop, window, awning, rail } = w, y = pavement(long / 2), SLATE = [0x7d7468, 0x6a6258, 0x8c6f55, 0x6e7371];
  box('ribs', 0, long, y + 3.5, high + 0.5, 0, 0.12, as(0x4c4845, 'ribs')); for (const [a, b] of [[0.6, 2.8], [3.9, 5.5], [6.4, 8.7]]) window(a, b, y + 4.8, y + 6.25, { n: 3, frame: as(0x6d6965), d: 0.16, share: 0.3 });
  for (let i = 0; i < 24; i++) box('cream', i * long / 24, (i + 0.95) * long / 24, y + 3.1, y + 3.5, 0, 0.14, as(SLATE[(i * 7) % 4])); field(w, 0, long, -0.4, y + 3.1, as(0x3a3330), 0.03);
  for (const s of [0.05, 2.35, 5.15, 8.8]) box('cream', s, s + 0.45, -0.4, y + 2.7, 0, 0.14, as(0x87796b));
  shop(0.55, 2.3, 2.6, { n: 1, sill: 0.35, strip: 0, d: 0.06 }); shop(2.85, 4.1, 2.6, { n: 2, door: 1, strip: 0, d: 0.06 }); box('cream', 4.25, 5.1, y, y + 2.25, 0, 0.09, as(0x69432f)); shop(5.65, 8.75, 2.6, { n: 2, sill: 0.35, strip: 0, d: 0.06 });
  rail(0.55, 2.3, y, 0.35, 0.95, 0.24); rail(5.6, 8.8, y, 0.35, 0.95, 0.24);
  awning(-0.05, 4.75, 3.3, 2.72, 1.05, as(0x292a2d), { y, flap: 0.2 }); awning(4.85, long + 0.05, 3.3, 2.72, 1.05, as(0x292a2d), { y, flap: 0.2 }); box('cream', 4.05, 4.25, y + 3.4, y + 4.75, 0.2, 1, as(0x3d4a50));
}
const HONEY = as(0xb9923f, 'brick');
/** The yellow brick restaurant: arches with black frames, green and red round awnings, a tower with flat banners, and a flag. */
function yellowArch(w: Wall, high: number) {
  const { box, run, long, pavement, shop, barrel } = w, y = pavement(long / 2), TILE = as(0x5a3a30), t = long - 2.6;
  box('brick', 0, long, -0.4, y + 4.4, 0, 0.08, HONEY); run('ribs', [[0, high + 0.5], [0.15, high + 0.5], [0.7, y + 4.5], [0.7, y + 4.35], [0, y + 4.35]], 0, long, as(0x6b463a, 'ribs')); box('cream', 0, long, y + 4.2, y + 4.4, 0, 0.75, TILE);
  // Two wide arches, with a white shade in each half circle.
  for (const m of [1.75]) { vault(w, m, 1.35, y + 0.95, y + 2.1, 0.05, 0.14, NIGHT); vault(w, m, 1.18, y + 1.1, y + 2.1, 0.1, 0.17, undefined, 'glass'); w.plate('cream', arc(m, y + 2.1, 1.18), 0.16, 0.19, as(0xc9c6bb)); }
  shop(3.6, 4.7, 2.6, { n: 1, door: 0, strip: 0.5, d: 0.14 }); shop(4.9, 6.5, 2.6, { n: 2, sill: 0.8, strip: 0, d: 0.14 });
  for (let k = 0; k < 6; k++) barrel(3.2 + k * 0.3, 3.5 + k * 0.3, 3.95, 2.65, 1.5, [GREEN, WHITE][k % 2], { face: 0.25, y }); barrel(5.05, 6.6, 3.6, 2.65, 0.8, as(0x9c3a34), { face: 0.2, y });
  // The tower, with a niche on each face.
  box('brick', t, long + 0.35, -0.6, y + 7.1, 0, 0.95, HONEY); box('cream', t - 0.12, long + 0.47, y + 7.1, y + 7.3, -0.1, 1.07, as(0xb0a894)); const m = t + 1.5;
  vault(w, m, 0.62, y + 0.6, y + 5.6, 0.93, 0.99, NIGHT); [as(0x2f8a4e), WHITE, as(0xc0343a)].forEach((tint, i) => box('cream', m - 0.5 + i * 0.335, m - 0.165 + i * 0.335, y + 3.2, y + 5.4, 0.99, 1.04, tint));
  box('steel', m - 0.03, m + 0.03, y + 7.2, y + 11.4, 0.4, 0.46, WHITE); [as(0x2f8a4e), WHITE, as(0xc0343a)].forEach((tint, i) => box('cream', m - 0.55 * (i + 1), m - 0.55 * i, y + 10.2, y + 11.3, 0.41, 0.44, tint));
  fence(w, 0.1, t - 0.1, 1.05); fence(w, t, long + 0.3, 1.35);
}
/** Its side along the lane: yellow plaster under the edge of the tiled roof. */
const yellowSide = (w: Wall, high: number) => { const { box, run, long } = w; field(w, 0, long, -1, high + 0.4, as(0xb58a35), 0.03); run('ribs', [[0, high + 0.5], [0.1, high + 0.5], [0.45, high - 0.45], [0, high - 0.45]], 1, long, as(0x5f4238, 'ribs')); for (let s = 7; s < long - 1; s += 4.2) box('glass', s, s + 1.3, 0.9, 1.35, 0, 0.06); box('steel', 3.4, 3.5, 0, high - 0.5, 0.05, 0.15); };
/** The worn grey house: two plain bays under a brown roof edge, one shop in sky blue and one in white. */
function greyBays(w: Wall, high: number) {
  const { box, long, pavement, shop } = w, y = pavement(long / 2), WORN = as(0x9b968c), SKY = as(0x7ea1bf);
  box('cream', -0.5, long + 0.1, high + 0.12, high + 0.52, 0, 0.9, as(0x6b5a46)); for (const s of [0.3, 3.8, 5, 8.6]) box('cream', s, s + 0.22, high - 0.25, high + 0.12, 0, 0.6, as(0x6b5a46)); box('cream', 0, long, high - 0.75, high - 0.6, 0, 0.1, WORN);
  for (const m of [1.95, 6.6]) bay(w, m, y + 3.5, high + 0.1, [[y + 4.45, y + 6.1]], { wide: 1.4, mid: 0.72, out: 0.65, tint: WORN, frame: as(0xaaa69c), n: 1 });
  field(w, 0, 5.1, -0.4, y + 3.35, SKY, 0.06); field(w, 5.1, long, -0.4, y + 3.35, as(0xbfbcb3), 0.06);
  box('cream', 0.1, 4.2, y + 2.62, y + 3.32, 0, 0.18, as(0xc9ccd0)); box('cream', 5.2, long - 0.3, y + 2.62, y + 3.3, 0, 0.2, as(0xcfcbbd));
  shop(0.3, 2.8, 2.45, { n: 2, sill: 0.55, strip: 0, base: SKY, d: 0.1 }); shop(2.95, 3.9, 2.45, { n: 1, door: 0, strip: 0, d: 0.08 }); box('cream', 4.2, 5, y, y + 2.2, 0, 0.1, as(0xcfcdc6)); shop(5.3, 6.4, 2.45, { n: 1, door: 0, strip: 0, d: 0.08 }); shop(6.6, 8.8, 2.45, { n: 2, sill: 0.6, strip: 0, base: as(0xbfbcb3), d: 0.1 }); grille(w, 6.7, 8.7, y + 0.7, y + 2.35, 0.16, DARK, 0.22);
}
/** The tall cream house: bays with brown frames under a high plain wall, over a white shop with a red line. */
function creamBays(w: Wall, high: number) {
  const { box, long, pavement, shop } = w, y = pavement(long / 2), BOARDS = as(0xa69f83, 'white'), LINE = as(0x6d5a45), CLEAN = as(0xc4c2ba);
  box('white', 0, long, y + 3.9, high + 0.35, 0, 0.05, BOARDS); box('cream', -0.05, long + 0.05, high + 0.35, high + 0.52, 0, 0.16, LINE); box('cream', 0, long, y + 7.25, y + 7.45, 0, 0.3, LINE);
  for (const m of [2.2, 6.5]) { bay(w, m, y + 4.05, y + 7.35, [[y + 4.75, y + 6.7]], { wide: 1.45, mid: 0.8, out: 0.7, tint: as(0xa69f83), frame: as(0x8b8068), trim: LINE }); slab(w, [[m - 1.7, 0], [m - 0.95, 0.95], [m + 0.95, 0.95], [m + 1.7, 0]], y + 7.3, y + 7.5, LINE); }
  box('cream', 0, long, y + 3.55, y + 3.95, 0, 0.35, LINE); field(w, 0, long, -0.4, y + 3.55, CLEAN, 0.08); box('cream', 0, long, y + 3.3, y + 3.52, 0, 0.26, RED); box('cream', 0.2, long - 0.2, y + 2.6, y + 3.28, 0, 0.2, as(0xd0cec8));
  shop(0.35, 3.1, 2.5, { n: 2, sill: 0.9, strip: 0, base: CLEAN, d: 0.12 }); shop(3.5, 4.5, 2.5, { n: 1, door: 0, strip: 0, d: 0.1 }); shop(4.8, 7.4, 2.5, { n: 2, sill: 0.9, strip: 0, base: CLEAN, d: 0.12 });
}
/** The peach house: two dark framed windows under a heavy black edge, and black awnings over stone. */
function peach(w: Wall, high: number) {
  const { box, long, pavement, shop, window, awning } = w, y = pavement(long / 2), STONE = as(0x55544f);
  box('cream', -0.05, long + 0.05, high + 0.05, high + 0.52, 0, 0.6, DARK); box('cream', 0, long, high - 0.4, high + 0.05, 0, 0.3, DARK); for (let s = 0.3; s < long; s += 0.7) box('cream', s, s + 0.16, high - 0.25, high + 0.05, 0, 0.5, DARK);
  for (const m of [2.3, 6.7]) { window(m - 1.05, m + 1.05, y + 4, y + 5.35, { n: 3, wide: 0.05 }); for (const [a, b, c, e] of [[-1.3, 1.3, 5.4, 5.6], [-1.3, 1.3, 3.8, 3.95], [-1.3, -1.1, 3.9, 5.5], [1.1, 1.3, 3.9, 5.5]]) box('cream', m + a, m + b, y + c, y + e, 0, 0.1, DARK); }
  field(w, 0, long, -0.4, y + 3.6, STONE, 0.05); for (let i = 0; i < 26; i++) { const s = (i * 0.77) % (long - 0.5), v = (i * 0.41) % 0.6; box('cream', s, s + 0.4, y + 0.05 + v, y + 0.3 + v, 0, 0.11, as([0x66645e, 0x4a4946, 0x5b5852][i % 3])); }
  shop(0.4, 3, 2.75, { n: 3, sill: 0.75, strip: 0.65, base: STONE, d: 0.09 }); shop(3.1, 4, 2.75, { n: 1, door: 0, strip: 0.5, d: 0.07 }); box('cream', 4.4, 5.2, y, y + 2.3, 0, 0.1, as(0x4a322a)); shop(5.5, long - 0.3, 2.75, { n: 3, sill: 0.75, strip: 0.65, base: STONE, d: 0.09 });
  awning(0, 4.3, 3.85, 2.8, 1.05, as(0x2d2e32), { y, flap: 0.25 }); awning(4.4, long, 3.85, 2.8, 1.05, as(0x2d2e32), { y, flap: 0.25 });
}
const CLINKER = as(0x7b4433, 'brick'), PEBBLE = as(0x74736c);
/** Fields of pebbles with a round top in a brick wall. */
const pebbles = (w: Wall, m: number, half: number, low: number, up: number) => { const { plate } = w, top = up - 0.65; plate('cream', [[m - half, low], ...Array.from({ length: 11 }, (_, i) => [m - half + 2 * half * i / 10, top + 0.6 * Math.sin(Math.PI * i / 10)]), [m + half, low]], 0.02, 0.08, PEBBLE); for (let i = 0; i < 34; i++) { const s = m - half + 0.1 + (i * 0.618 % 1) * (2 * half - 0.2), v = low + 0.1 + (i * 0.383 % 1) * (top - low - 0.15); w.box('cream', s, s + 0.09, v, v + 0.07, 0.07, 0.095, as(i % 2 ? 0x9c9a90 : 0x54534e)); } };
/** The brick corner at Grant: two fields of pebbles under flat arches, wide white windows, and a black and a cream awning. */
function brickArches(w: Wall, high: number) {
  const { box, long, pavement, shop, window, awning } = w, y = pavement(long / 2);
  box('cream', 0, long, high + 0.4, high + 0.52, 0, 0.1, as(0x4d3a34));
  for (const m of [2.5, 7.7]) { pebbles(w, m, 2, y + 3.7, high + 0.2); window(m - 1.95, m + 1.95, y + 6, y + 7.1, { n: 4, d: 0.12 }); }
  awning(-0.7, 4.3, 3.9, 2.65, 1.05, as(0x2b2c30), { y, flap: 0.3 }); awning(4.9, long + 0.1, 3.75, 2.75, 1.1, as(0xcdc7b2), { y, flap: 0.35 });
  shop(0.5, 3.1, 2.55, { n: 2, sill: 0.55, strip: 0, frame: PALE, d: 0.1 }); shop(4.1, 5.05, 2.55, { n: 1, door: 0, strip: 0, frame: PALE, d: 0.08 }); shop(5.35, 6.2, 2.55, { n: 1, door: 0, strip: 0, frame: PALE, d: 0.08 });
  for (const [a, b] of [[6.8, 8.1], [8.4, 9.7]]) shop(a, b, 2.45, { n: 1, sill: 0.65, strip: 0, frame: WHITE, base: CLINKER, d: 0.1 });
}
/** Its side on Grant: brick for the first metres, then worn white ribs. */
function brickArchesSide(w: Wall, high: number) {
  const { box, long, floor, shop, window, awning } = w, y = floor(2, 0);
  pebbles(w, 2, 1.15, y + 3.8, high + 0.1); awning(0.6, 3.5, 3.75, 2.75, 1, as(0xcdc7b2), { y, flap: 0.35 }); shop(0.8, 1.9, 2.45, { n: 1, sill: 0.65, strip: 0, frame: WHITE, base: CLINKER, d: 0.1 }); shop(2.15, 3.3, 2.45, { n: 1, sill: 0.65, strip: 0, frame: WHITE, base: CLINKER, d: 0.1 });
  box('white', 4, long, -1.5, high + 0.45, 0, 0.09, as(0xb4b3ac, 'white')); window(7.4, 9, y + 5.4, y + 6.7, { n: 2, d: 0.13 }); window(11, 12, y + 5.9, y + 6.4, { n: 1, d: 0.13 }); window(15, 16.2, y + 5.4, y + 6.6, { n: 2, d: 0.13 }); window(11.4, 12.7, y + 1.7, y + 2.8, { n: 2, d: 0.13 }); box('cream', long - 2.6, long - 1.7, floor(long - 2, 0), floor(long - 2, 0) + 2.1, 0, 0.12, as(0x4b3b34));
}
const BARK = as(0x3d2a24);
/** The bar at Grant: old tan brick with pebble fields round its windows, and a long grey awning over dark glass. */
function starAwning(w: Wall, high: number) {
  const { box, long, pavement, shop, window, awning } = w, y = pavement(long / 2);
  box('cream', 0, long, high + 0.38, high + 0.52, 0, 0.1, as(0x59524a));
  for (const [a, b] of [[1.8, 3.8], [5.8, 7.9], [10, long]]) box('cream', a, b, y + 3.7, high + 0.36, 0, 0.05, as(0x6b665b));
  for (const [a, b] of [[1.8, 3.8], [5.85, 7.85]]) { box('cream', a - 0.12, b + 0.12, y + 4.25, y + 5.85, 0, 0.1, as(0x6e3a36)); window(a, b, y + 4.36, y + 5.74, { n: 2, frame: PALE, wide: 0.04, d: 0.12 }); } window(10.1, 10.7, y + 4.9, y + 5.8, { n: 1, frame: as(0x6e3a36) });
  field(w, 0, 9.8, -0.4, y + 3.6, BARK, 0.04); shop(0.15, 3.7, 2.65, { n: 3, sill: 0.3, strip: 0.5, frame: BARK, d: 0.1 }); shop(4, 6, 2.65, { n: 2, door: 1, strip: 0.4, frame: BARK, d: 0.06 }); shop(6.3, 9.6, 2.65, { n: 3, sill: 0.3, strip: 0.5, frame: BARK, d: 0.1 }); box('cream', 9.95, 10.9, y, y + 2.35, 0, 0.1, NIGHT);
  awning(-1.1, 9.9, 3.75, 2.75, 1.2, as(0x48494e), { y, flap: 0.12 }); box('cream', 4.4, 4.52, y + 5.3, y + 5.9, 0.05, 0.5, DARK);
}
/** Its side on Grant: a terrace of wooden boxes under a row of black tents. */
function starSide(w: Wall, high: number) {
  const { box, run, long, floor, shop, awning, table } = w, y = floor(long - 3, 0), PLANK = as(0x9a7550);
  awning(long - 6, long + 1.1, 3.75, 2.75, 1.2, as(0x48494e), { y, flap: 0.12 }); field(w, long - 6, long, -1, y + 3.4, BARK, 0.04); shop(long - 5.6, long - 0.4, 2.65, { n: 4, sill: 0.3, strip: 0.5, frame: BARK, d: 0.1 }); sides(w, high, 4, [y + 4.4], 1.3, 1.4, as(0x6e3a36));
  for (let i = 0; i < 5; i++) {
    const b = long - 1 - i * 2.9, a = b - 2.8, f = floor((a + b) / 2, 1.8);
    run('cream', [[0.7, f + 2.2], [1.75, f + 2.75], [2.8, f + 2.2], [2.8, f + 2.1], [1.75, f + 2.64], [0.7, f + 2.1]], a, b, NIGHT);
    for (const s of [a + 0.05, b - 0.05]) for (const d of [0.75, 2.75]) box('cream', s - 0.03, s + 0.03, f, f + 2.2, d - 0.03, d + 0.03, DARK);
    for (let k = 0; k < 4; k++) box('cream', a, b, f + 0.08 + k * 0.23, f + 0.26 + k * 0.23, 2.76, 2.82, PLANK); table((a + b) / 2, 1.75, as(0x6b5238));
  }
}
/** Two low restaurants: an orange wall with a blue line, black awnings, a bare sign frame, and tables. */
function orangeLow(w: Wall, high: number) {
  const { box, long, pavement, shop, awning, hood, table } = w, y = pavement(long / 2), BRICK = as(0x7c4434, 'brick');
  field(w, 0, long, y + 3.6, high + 0.4, as(0xa06b4c)); box('cream', -0.05, long + 0.05, high + 0.38, high + 0.52, 0, 0.16, as(0x6a4a3a)); box('cream', 0, long, y + 4.25, y + 4.37, 0, 0.14, as(0x2b3466));
  field(w, 0, long, -0.4, y + 3.6, as(0x3a3633), 0.03); for (const [a, b] of [[0.1, 0.9], [2, 4.2], [4.9, 7.9]]) box('brick', a, b, -0.4, y + 0.55, 0, 0.12, BRICK);
  shop(0.95, 1.9, 2.6, { n: 1, door: 0, strip: 0, frame: WHITE, d: 0.09 }); shop(2.05, 4.3, 2.6, { n: 2, sill: 0.55, strip: 0, frame: as(0x9a9a96), d: 0.09 }); shop(4.95, 7.9, 2.6, { n: 2, sill: 0.55, strip: 0, frame: WHITE, d: 0.09 }); box('cream', 8.1, 9, y, y + 2.4, 0, 0.12, as(0xa8322e));
  awning(-0.05, 4.4, 3.7, 2.85, 1.1, as(0x26272a), { y, flap: 0.3 }); hood(4.45, long, 3.75, 2.75, 1.05, as(0x232427), { y, face: 0.6 }); box('cream', 2.5, 2.62, y + 4.3, y + 6.4, 0.15, 0.6, as(0x8c8a84));
  for (const s of [2.4, 3.8, 6]) table(s, 0.95);
}
/** The white brick house: a stepped grey top on teeth, two grey bays, an arched balcony, and a small porch with a red door. */
function whiteBrick(w: Wall, high: number) {
  const { box, plate, run, long, pavement, shop, window, barrel, table } = w, y = pavement(long / 2), GREY = as(0x9b9794), DUST = as(0x85827f), b = y + 4.2;
  field(w, 0, long, y + 7.55, high + 0.1, GREY, 0.08); plate('cream', [[0, high], [0, high + 0.55], [4.6, high + 0.55], [5.6, high + 1], [long, high + 1], [long, high]], -0.1, 0.12, GREY);
  cornice(w, y + 7.05, y + 7.6, 0.55, DUST, as(0xb8b4ae), 0.42);
  for (const m of [1.7, 7.6]) bay(w, m, b, y + 7.2, [[y + 4.95, y + 6.6]], { wide: 1.45, mid: 0.75, out: 0.7, tint: GREY, frame: as(0xbab7b0), trim: DUST });
  // The balcony stands behind an arch, with thin posts.
  plate('cream', [[3.55, b + 0.5], [3.55, b + 2], [4, b + 2.3], [5.3, b + 2.3], [5.75, b + 2], [5.75, b + 0.5]], 0.01, 0.07, NIGHT); window(4, 5.3, b + 0.8, b + 1.9, { n: 3, d: 0.09, frame: as(0x5f4a3c) }); box('cream', 3.4, 5.9, b + 0.36, b + 0.5, 0, 0.2, DUST);
  box('cream', 0, long, y + 3.75, y + 3.95, 0, 0.35, as(0x6b6864)); box('brick', 0, long, -0.4, y + 3.75, 0, 0.05, as(0xb5b2aa, 'brick'));
  shop(0.3, 1.9, 2.6, { n: 2, sill: 0.5, strip: 0, d: 0.1 }); shop(1.95, 2.8, 2.6, { n: 1, door: 0, strip: 0, d: 0.08 }); barrel(-0.05, 2.95, 3.7, 2.7, 1, as(0x25262a), { y, face: 0.45 });
  box('cream', 3.2, 5, -0.2, y + 2.7, 0, 0.1, as(0x8d8a84)); box('cream', 3.75, 4.55, y, y + 2.2, 0, 0.14, as(0xa3282c)); run('cream', [[0, y + 2.7], [0.5, y + 2.7], [0.5, y + 2.86], [0, y + 2.86]], 3.05, 5.15, WHITE); plate('cream', [[3.05, y + 2.86], [4.1, y + 3.35], [5.15, y + 2.86]], 0, 0.45, as(0xb5b2aa));
  field(w, 5.35, long - 0.2, -0.4, y + 0.55, as(0x28407f), 0.1); shop(5.4, 6.4, 2.6, { n: 1, door: 0, strip: 0, frame: WHITE, d: 0.1 }); shop(6.5, long - 0.25, 2.6, { n: 2, sill: 0.6, strip: 0, frame: WHITE, base: as(0x28407f), d: 0.12 }); grille(w, 6.6, long - 0.35, y + 0.7, y + 2.5, 0.18, WHITE, 0.3);
  box('cream', 5.35, 7.2, y + 2.65, y + 3.65, 0, 0.42, as(0xb5383c)); box('cream', 7.25, long - 0.15, y + 2.65, y + 3.65, 0, 0.42, as(0x4d86b0)); box('cream', 7.5, long - 0.4, y + 2.75, y + 3.1, 0.42, 0.435, WHITE);
  table(1.1, 0.95, as(0xaaa8a2));
}
/** The house of cream boards: two bays under a wide dark roof, a black awning and a dark red board. */
function creamBoards(w: Wall, high: number) {
  const { box, long, pavement, shop, awning, barrel } = w, y = pavement(long / 2), BOARDS = as(0xbab49e);
  box('cream', -0.1, long + 0.1, high + 0.2, high + 0.52, 0, 0.95, as(0x4b443e)); box('cream', 0, long, high - 0.1, high + 0.2, 0, 0.5, BOARDS);
  for (const m of [2.1, 7.9]) bay(w, m, y + 3.65, high, [[y + 4.65, y + 6.65]], { wide: 1.55, mid: 0.85, out: 0.75, tint: BOARDS, frame: as(0xd0cdc2) });
  field(w, 0, 9, -0.4, y + 3.6, as(0x2b2624), 0.05); shop(0.3, 3.2, 2.65, { n: 3, sill: 0.55, strip: 0, base: WOOD, d: 0.1 }); shop(3.4, 4.8, 2.65, { n: 2, door: 1, strip: 0, d: 0.08 }); shop(5.2, 8.8, 2.65, { n: 3, sill: 0.55, strip: 0, base: WOOD, d: 0.1 });
  barrel(0, 4.95, 3.75, 2.65, 1.05, as(0x26272b), { y, face: 0.4 }); box('cream', 5, 8.95, y + 2.65, y + 3.55, 0, 0.75, as(0x4d2424)); box('cream', 9.2, 10, y, y + 2.3, 0, 0.1, NIGHT); awning(9, long, 3.1, 2.7, 0.7, as(0x33403d), { y, flap: 0.1 });
  // A low painted wall closes the gap to the next house.
  box('cream', long, long + 1.9, -0.6, y + 2.5, -0.35, -0.15, as(0x8593a0));
}
const SOOT = as(0x3a3b40), PLANKS = [0x7a5334, 0x6b4a30, 0x85603d, 0x5f422d];
/** The tall grey house at Kitchener: dark frames round its windows, a band of brown planks, and small shops. */
function greyWood(w: Wall, high: number) {
  const { box, long, pavement, shop, window, table } = w, y = pavement(long / 2);
  box('cream', -0.3, long + 0.3, high + 0.15, high + 0.52, 0, 0.6, as(0x2f2b2c));
  for (const v of [y + 5.05, y + 8.5]) for (let i = 0; i < 5; i++) { const s = 2 + i * 3.72; box('cream', s - 0.95, s + 0.95, v - 0.25, v + 2.35, 0, 0.08, SOOT); window(s - 0.62, s + 0.62, v + 0.05, v + 2.05, { n: 2, up: 0.6, d: 0.1, wide: 0.05 }); }
  for (let k = 0; k < 9; k++) box('cream', 0, long, y + 2.75 + k * 0.2, y + 2.94 + k * 0.2, 0, 0.22 + 0.012 * (k % 3), as(PLANKS[(k * 3) % 4])); for (const v of [2.6, 4.56]) box('cream', 0, long, y + v, y + v + 0.15, 0, 0.3, SOOT); box('cream', long - 0.2, long, -0.4, y + 4.6, 0, 0.3, SOOT);
  field(w, 0, long, -0.4, y + 2.6, as(0x2c2a2b), 0.04); shop(0.6, 1.6, 2.5, { n: 1, door: 0, strip: 0.3, d: 0.07 }); shop(2, 4.3, 2.5, { n: 2, sill: 0.5, strip: 0, d: 0.1 }); shop(4.4, 5.5, 2.5, { n: 1, door: 0, strip: 0.3, d: 0.07 }); shop(5.6, 7, 2.5, { n: 1, sill: 0.5, strip: 0, d: 0.1 });
  box('ribs', 7.2, 7.9, y, y + 2.55, 0, 0.16, as(0x9aa0a4, 'ribs')); shop(8, 9.2, 2.5, { n: 2, door: 1, strip: 0, frame: PALE, d: 0.09 }); shop(9.4, 12.4, 2.5, { n: 3, sill: 0.5, strip: 0, d: 0.1 }); for (const [a, b, tint] of [[2.15, 3.05, 0xc9a13a], [5.75, 6.85, 0xc9a13a], [9.5, 10.3, 0x2f57a0], [10.5, 12.3, 0x2f57a0]] as const) box('cream', a, b, y + 0.6, y + 1.15, 0.12, 0.15, as(tint));
  shop(13, 15.2, 2.5, { n: 2, sill: 0.45, strip: 0, d: 0.1 }); shop(15.3, 16.2, 2.5, { n: 1, door: 0, strip: 0.3, frame: PALE, d: 0.07 }); shop(16.4, long - 0.3, 2.5, { n: 2, sill: 0.45, strip: 0, d: 0.1 });
  for (const s of [14, 17.4]) table(s, 0.95, as(0xc24a2e));
}
/** Its side on the square: the same planks round the corner, tables, and white blocks that keep the cars out. */
function greySide(w: Wall, high: number) {
  const { box, long, floor, shop, window, table, parasol } = w, y = floor(3, 0);
  box('cream', 0, long, high + 0.15, high + 0.52, 0, 0.6, as(0x2f2b2c)); for (const v of [y + 5.05, y + 8.5]) for (let i = 0; i < 6; i++) { const s = 2 + i * 3.8; box('cream', s - 0.8, s + 0.8, v - 0.2, v + 2.2, 0, 0.08, SOOT); window(s - 0.52, s + 0.52, v + 0.05, v + 2, { n: 1, up: 0.5, d: 0.1, wide: 0.05 }); }
  for (let k = 0; k < 9; k++) box('cream', 0, 5.2, y + 2.75 + k * 0.2, y + 2.94 + k * 0.2, 0, 0.22 + 0.012 * (k % 3), as(PLANKS[(k * 3) % 4])); field(w, 0, 5.2, -1, y + 2.75, as(0x2c2a2b), 0.05); shop(0.3, 4.8, 2.5, { n: 4, sill: 0.45, strip: 0, d: 0.1 });
  for (const [s, d] of [[3, 3.4], [7, 5], [11, 3.6], [15, 5.4]]) { table(s, d, as(0xb9862f)); parasol(s + 0.1, d + 0.1, as([0xb0343a, 0x2f7352, 0xcfcabb, 0xc9a13a][Math.round(s) % 4]), 1.15); }
  for (let d = 1.4; d < 15.6; d += 2.4) box('cream', -0.2, 0.25, floor(0, d) - 0.1, floor(0, d) + 0.75, d, d + 2.2, as(0xc4c2ba));
}

const STRAW = as(0xa88c5c, 'brick'), FERN = as(0x5f7d69);
/** The yellow brick corner at Graveley: a green roof edge on brackets, white windows, and two shops, one dark and one white. */
function yellowBrick(w: Wall, high: number) {
  const { box, long, pavement, shop, window } = w, y = pavement(long / 2);
  cornice(w, high - 0.75, high + 0.5, 1, FERN, FERN, 0.55); box('cream', 0, long, high - 1.1, high - 0.95, 0, 0.12, FERN);
  for (const v of [y + 5.05, y + 8.2]) for (const m of [3.1, 8.3]) { window(m - 1, m + 1, v, v + 1.6, { n: 3 }); box('cream', m - 1.15, m + 1.15, v - 0.24, v - 0.08, 0, 0.15, as(0x4c4a48)); }
  box('cream', 0, long, y + 3.4, y + 4.3, 0, 0.22, as(0x34343c)); box('cream', 0, long, y + 4.2, y + 4.32, 0, 0.4, FERN); field(w, 0, 5.4, -0.4, y + 3.4, as(0x2a2934), 0.06); field(w, 5.4, long, -0.4, y + 3.4, as(0xc6c2b8), 0.08);
  shop(0.35, 3.6, 2.7, { n: 3, sill: 0.3, strip: 0, frame: WHITE, base: PALE, d: 0.12 }); shop(3.8, 5, 2.7, { n: 1, door: 0, strip: 0, d: 0.1 }); shop(5.6, 6.6, 2.7, { n: 1, door: 0, strip: 0, d: 0.1 }); shop(6.8, long - 0.3, 2.7, { n: 2, sill: 0.3, strip: 0, base: PALE, d: 0.12 });
}
/** Its side on Graveley: rows of windows, and a glazed terrace with green posts under a long dark awning. */
function yellowBrickSide(w: Wall, high: number) {
  const { box, long, floor, shop, window, awning } = w, y = floor(3, 0);
  cornice(w, high - 0.75, high + 0.5, 1, FERN, FERN, 0.55); box('cream', 0, long, high - 1.1, high - 0.95, 0, 0.12, FERN); box('cream', 0, long, y + 3.9, y + 4.3, 0, 0.3, FERN);
  for (const v of [y + 5.05, y + 8.2]) [2.4, 6.4, 10.2, 13.2, 16.6, 21, 25].forEach((m, i) => { const h = i === 3 ? 0.35 : i % 2 ? 0.95 : 0.7; window(m - h, m + h, v, v + 1.6, { n: i === 3 ? 1 : 2 }); });
  field(w, 0, 5, -1, y + 3.7, as(0xc6c2b8), 0.06); shop(0.6, 3.6, 2.7, { n: 2, sill: 0.6, strip: 0, frame: WHITE, base: as(0xc6c2b8), d: 0.1 }); field(w, 5, long, -1, y + 3.7, as(0x46524a), 0.03);
  awning(4.6, 23, 3.75, 2.7, 2.1, as(0x3b3e3c), { y, flap: 0.15 });
  for (let s = 1; s < 22.6; s += 1.8) { const f = floor(s, 2); box('ribs', s, s + 1.8, f - 0.3, f + 0.95, 1.95, 2.02, as(0x5c8070, 'ribs')); if (s > 4) { box('glass', s + 0.05, s + 1.75, f + 1, y + 2.6, 1.97, 1.99); box('cream', s - 0.05, s + 0.05, f, y + 2.7, 1.92, 2.04, GREEN); } }
}
/** The low house of dark boards: a plain sign field over two shops between brick piers. */
function darkBoards(w: Wall, high: number) {
  const { box, long, pavement, shop } = w, y = pavement(long / 2), PIER = as(0x4d3a34, 'brick');
  box('cream', 0, long, high - 0.75, high + 0.5, 0, 0.12, as(0x2f2b2c)); box('cream', 0, long, y + 3, y + 3.95, 0, 0.3, as(0x2e2933)); box('cream', long / 2 - 2.4, long / 2 - 0.9, y + 4.5, y + 5.1, 0, 0.1, as(0x8c8272));
  field(w, 0, long, -0.4, y + 3, as(0x352c2b), 0.04); for (const s of [0, 3.6, 5.4, long - 0.5]) box('brick', s, s + 0.45, -0.4, y + 3, 0, 0.14, PIER);
  shop(0.5, 3.5, 2.75, { n: 2, sill: 0.6, strip: 0, frame: WOOD, d: 0.09 }); shop(4.1, 5.3, 2.75, { n: 2, door: 0, strip: 0.35, d: 0.07 }); shop(5.9, long - 0.6, 2.75, { n: 2, sill: 0.45, strip: 0, d: 0.09 });
  for (const s of [0.8, 3.9, 5.7]) flowers(w, s, y + 0.75, 0.5, 0.3, Math.round(s));
}
/** The house of brown boards: three windows under small dark awnings, and a round white board over the door. */
function brownBoards(w: Wall, high: number) {
  const { box, long, pavement, shop, window, awning } = w, y = pavement(long / 2), INK = as(0x232632);
  box('cream', -0.05, long + 0.05, high + 0.1, high + 0.52, 0, 0.35, as(0x2c2826)); box('cream', 0, long, high - 0.45, high - 0.3, 0, 0.1, as(0x4a3f34));
  for (const m of [1.8, 5.1, 8.5]) { window(m - 0.95, m + 0.95, y + 4.75, y + 6, { n: 2, frame: as(0x2f2a28) }); awning(m - 1.1, m + 1.1, 7, 6.1, 0.65, INK, { y, flap: 0.08 }); }
  field(w, 0, long, -0.4, y + 2.9, as(0x4e4136), 0.05); shop(0.35, 3.3, 2.7, { n: 1, sill: 0.65, strip: 0, frame: as(0xa39a8c), base: as(0x4e4136), d: 0.1 }); shop(3.6, 6.7, 2.7, { n: 3, door: 1, strip: 0, frame: BARK, d: 0.06 }); shop(7.1, long - 0.3, 2.7, { n: 1, sill: 0.65, strip: 0, frame: as(0xa39a8c), base: as(0x4e4136), d: 0.1 });
  awning(0, 3.4, 4.05, 2.95, 1, INK, { y, flap: 0.2 }); awning(6.9, long, 4.05, 2.95, 1, INK, { y, flap: 0.2 }); w.plate('cream', [[3.55, y + 2.8], [3.55, y + 3.5], ...Array.from({ length: 9 }, (_, i) => [3.55 + 3.2 * i / 8, y + 3.5 + 0.85 * Math.sin(Math.PI * i / 8)]), [6.75, y + 3.5], [6.75, y + 2.8]], 0.1, 0.55, as(0xcac7bc));
  box('cream', -0.15, 0.05, y + 3.7, y + 5.2, 0.2, 1.2, as(0x3a3c36)); for (const s of [7.3, 8.5, 9.7]) flowers(w, s, y + 0.7, 0.55, 0.32, Math.round(s)); w.table(8.9, 1.1, DARK);
}
const LIME = as(0xcbcac5), GLAZE = { frame: NIGHT, wide: 0.05, d: 0.09, share: 0.35 };
/** The long white house at Grant: two towers, floors that stand back between them, a striped awning over a glazed terrace, and black boxes with plants. */
function whiteLong(w: Wall, high: number) {
  const { box, long, foot, pavement, shop, window, awning } = w, y = pavement(long / 2), F1 = y + 5.1, F2 = y + 8.4;
  box('cream', 0, long, high + 0.2, high + 0.5, 0, 0.07, as(0x3c3e42)); box('cream', 0, long, y + 3.55, y + 3.6, 0, 0.06, as(0x9b9a96));
  // The towers, and the floors behind.
  const north = onWall([840.9, 11.6], [834.6, 11.6], foot), south = onWall([810.3, 11.7], [804.4, 11.7], foot), back = onWall([834.6, 17], [810.3, 17], foot);
  for (const t of [north, south]) { for (const v of [F1, F2]) t.window(0.55, t.long - 0.55, v, v + 1.9, { n: 6, ...GLAZE }); t.box('cream', -0.05, t.long + 0.05, y + 11.9, y + 12.15, -0.3, 0.12, as(0x55575a)); }
  for (let i = 0; i < 4; i++) for (const v of [F1, F2]) { const a = i * back.long / 4 + 0.5; back.window(a, a + back.long / 4 - 1, v, v + 1.8, { n: 5, ...GLAZE }); } for (let i = 1; i < 4; i++) back.box('cream', i * back.long / 4 - 0.25, i * back.long / 4 + 0.25, y + 4.8, y + 11.9, 0, 0.3, LIME);
  // The striped awning, and the terrace under it.
  for (let s = -0.9, k = 0; s < 14.4; s += 0.36, k++) awning(s, Math.min(14.5, s + 0.36), 4.6, 2.95, 2.55, k % 2 ? as(0x33584b) : WHITE, { y, flap: 0.32 });
  shop(0.8, 5.6, 2.8, { n: 4, sill: 0.2, strip: 0.5, d: 0.1 }); shop(6, 14, 2.8, { n: 6, door: 2, sill: 0.2, strip: 0.5, d: 0.1 });
  for (const s of [0.9, 4.6, 5.2, 9.6, 14.1]) box('cream', s, s + 0.14, y - 0.2, y + 2.8, 1.72, 1.86, NIGHT); box('cream', 0.9, 14.2, y + 2.5, y + 2.8, 1.74, 1.84, NIGHT);
  for (const [a, b] of [[0.9, 4.6], [5.2, 14.2]]) { box('cream', a, b, y - 0.2, y + 0.75, 1.66, 1.92, as(0x2a2b2d)); for (let s = a + 0.1; s < b - 0.4; s += 0.85) box('leaf', s, s + 0.72, y + 0.72, y + 1.2, 1.6, 1.9); }
  for (const [s, d] of [[2.6, 0.9], [6.6, 0.9], [8.6, 0.9], [12.2, 0.9]]) w.table(s, d);
  // The wine shop: a wide window, a dark way in, and plain boards.
  shop(19.2, 24.4, 3.1, { n: 3, sill: 0.7, strip: 0.55, base: LIME, d: 0.1 }); field(w, 24.9, 29.2, -0.3, y + 3.2, NIGHT, 0.05); shop(25, 29.1, 3.1, { n: 4, door: 1, strip: 0.6, d: 0.1 }); box('cream', 24.8, 29.3, y + 3.4, y + 4.45, 0, 0.3, NIGHT); box('cream', 15.1, 17.5, y + 2.35, y + 3, 0, 0.12, NIGHT);
  shop(31.4, 33.2, 2.9, { n: 2, door: 0, strip: 0.4, d: 0.1 }); shop(33.6, 36.3, 2.9, { n: 2, sill: 0.4, strip: 0.5, d: 0.1 });
  for (let s = 14.9; s < 31; s += 1.95) { if (s > 26 && s < 28) continue; box('cream', s, s + 1.3, y - 0.2, y + 0.85, 0.35, 1.2, as(0x26272a)); for (let k = 0; k < 3; k++) w.put(new IcosahedronGeometry(0.22, 0).translate(s + 0.28 + k * 0.38, y + 0.92, 0.78), 'leaf'); }
}
/** Its side on Grant: bands of dark windows between white piers, tall glass in the street, and a rail. */
function whiteSide(w: Wall, high: number) {
  const { box, long, floor, shop, window } = w, y = floor(long - 4, 0), n = 5, step = long / n;
  box('cream', 0, long, y + 4.4, y + 11.9, 0, 0.05, LIME); box('cream', 0, long, y + 11.7, y + 12.15, 0, 0.1, as(0x55575a)); box('cream', 0, long, high, high + 0.6, 0, 0.05, LIME);
  for (let i = 0; i < n; i++) { const a = i * step + 0.6, b = (i + 1) * step - 0.4, f = floor((a + b) / 2, 0); for (const v of [y + 5.1, y + 8.4]) window(a, b, v, v + 1.9, { n: i ? 7 : 3, ...GLAZE }); if (i > 1) shop(a, b, 3.4, { n: 4, sill: 0.15, strip: 1.1, d: 0.1 }); else window(a + 1, b - 1, f + 0.4, f + 2.8, { n: 2, ...GLAZE }); }
  for (let s = 13; s < long - 1; s += 3) { const f = floor(s + 1.5, 1.5); w.rail(s, Math.min(long - 0.6, s + 3), f, 1.5, 1, 0.16); } for (const s of [15, 19, 23, 27]) w.table(s, 0.8);
}
const TAUPE = as(0x86766a), SLATED = as(0x2f3a46), GRANITE = as(0x4a3a35);
/** Windows with slate-blue posts and caps. */
const capped = (w: Wall, m: number, half: number, y: number) => { w.window(m - half, m + half, y + 3.95, y + 5.35, { n: 3, frame: as(0xb5ad9c), up: 0.5 }); for (const k of [-1, 1]) w.box('cream', m + k * (half + 0.17) - 0.1, m + k * (half + 0.17) + 0.1, y + 3.8, y + 5.75, 0, 0.12, SLATED); w.box('cream', m - half - 0.42, m + half + 0.42, y + 5.75, y + 5.95, 0, 0.28, SLATED); w.box('cream', m - half - 0.3, m + half + 0.3, y + 5.62, y + 5.76, 0, 0.18, SLATED); };
/** The taupe corner at Grant: slate-blue caps and brackets, and round black awnings over brown tiles. */
function slateTrim(w: Wall, high: number) {
  const { box, long, pavement, shop, barrel } = w, y = pavement(long / 2);
  cornice(w, high - 0.55, high + 0.52, 0.8, SLATED, SLATED, 0.82); for (const m of [2.2, 5.5, 8.8, 11.6]) capped(w, m, m > 11 ? 0.8 : 0.98, y);
  field(w, 0, long, -0.4, y + 2.9, GRANITE, 0.06); shop(0.45, 2.5, 2.7, { n: 1, sill: 0.8, strip: 0, frame: PALE, base: GRANITE, d: 0.1 }); shop(2.8, 4.4, 2.7, { n: 2, door: 0, strip: 0, d: 0.08 }); shop(4.7, 6.8, 2.7, { n: 1, sill: 0.8, strip: 0, frame: PALE, base: GRANITE, d: 0.1 }); shop(7.6, 11, 2.7, { n: 2, sill: 0.8, strip: 0, frame: PALE, base: GRANITE, d: 0.1 }); grille(w, 7.7, 10.9, y + 0.9, y + 2.6, 0.16, PALE, 0.3); shop(11.3, 12.6, 2.7, { n: 1, door: 0, strip: 0.3, d: 0.08 });
  barrel(0.02, 7.3, 4, 2.7, 1.05, as(0x26272a), { y, face: 0.4 }); barrel(7.34, long + 0.05, 4, 2.95, 1.05, as(0x2a2b2f), { y, face: 0.4, flap: as(0x232427) }); box('cream', 9.9, 10, y + 3.95, y + 6.1, 0.25, 0.95, as(0x24454a));
}
const slateSide = (w: Wall, high: number) => { const { long, floor, barrel, shop } = w, y = floor(3, 0); cornice(w, high - 0.55, high + 0.52, 0.8, SLATED, SLATED, 0.82); for (let m = 1.9; m + 1.2 < long; m += 3.3) capped(w, m, 0.98, y); field(w, 0, long, -1, y + 2.9, GRANITE, 0.06); shop(0.6, 5.2, 2.7, { n: 3, sill: 0.8, strip: 0, frame: PALE, base: GRANITE, d: 0.1 }); shop(8, 9, 2.6, { n: 1, door: 0, strip: 0, d: 0.1 }); barrel(-0.02, 5.6, 4, 2.7, 1.05, as(0x2a2b2f), { y, face: 0.4 }); };
/** The long brown house: two outer parts and a middle that stand forward, a row of arches over green windows, and round awnings in black, white and green. */
function brownArches(w: Wall, high: number) {
  const { box, plate, long, pavement, shop, window, barrel } = w, y = pavement(long / 2), MUD = as(0x7d6048), COCOA = as(0x493a35), LEAF = as(0x3f6a54), D = 0.75;
  const parts: [number, number][] = [[0, 3.9], [6.5, 15.2], [17.2, long]];
  for (const [a, b] of parts) { box('cream', a, b, y + 3.6, high + 0.1, 0, D, MUD); box('cream', a - 0.12, b + 0.12, high + 0.1, high + 0.52, 0, D + 0.4, COCOA); for (let s = a + 0.1; s < b; s += 0.36) box('cream', s, s + 0.15, high - 0.2, high + 0.1, D, D + 0.2, COCOA); box('cream', a, b, high - 0.28, high - 0.2, 0, D + 0.05, COCOA); }
  for (const [a, b] of [[3.9, 6.5], [15.2, 17.2]]) { box('cream', a, b, high + 0.1, high + 0.52, 0, 0.35, COCOA); for (let s = a + 0.1; s < b; s += 0.36) box('cream', s, s + 0.15, high - 0.2, high + 0.1, 0, 0.18, COCOA); const m = (a + b) / 2; window(a + 0.15, b - 0.15, y + 4.75, y + 5.45, { n: 2, frame: LEAF }); box('cream', a, b, y + 4.55, y + 4.68, 0, 0.14, COCOA); w.put(new TorusGeometry(0.3, 0.09, 6, 18).translate(m, y + 6.5, 0.05), 'cream', COCOA); box('cream', m - 0.12, m + 0.12, y + 6.38, y + 6.62, 0, 0.12, as(0xd2c391)); }
  // A flat gable over each outer window.
  for (const m of [1.95, (17.2 + long) / 2]) { window(m - 1.4, m + 1.4, y + 4.45, y + 6.2, { n: 3, frame: LEAF, up: 0.65, d: D + 0.05 }); plate('cream', [[m - 1.65, y + 6.5], [m, y + 7], [m + 1.65, y + 6.5], [m + 1.65, y + 6.42], [m - 1.65, y + 6.42]], D, D + 0.14, COCOA); plate('cream', [[m - 1.35, y + 6.53], [m, y + 6.88], [m + 1.35, y + 6.53]], D + 0.12, D + 0.15, MUD); }
  // The windows of the middle, with an arch over each and a wide one over the pair.
  for (const [a, b] of [[6.75, 7.95], [8.25, 9.45], [9.75, 10.7], [10.95, 11.9], [12.2, 13.4], [13.7, 14.9]]) window(a, b, y + 4.45, y + 6.1, { n: 1, frame: LEAF, up: 0.7, d: D + 0.05, share: 0.4 });
  for (const [m, r] of [[7.35, 0.72], [8.85, 0.72], [10.82, 1.18], [12.8, 0.72], [14.3, 0.72]]) { const T = new TorusGeometry(r, 0.07, 5, 16, Math.PI); w.put(T.scale(1, 0.85, 1).translate(m, y + 6.2, D + 0.03), 'cream', COCOA); }
  for (const s of [6.6, 8.1, 9.6, 12.05, 13.55, 15.05]) box('cream', s - 0.1, s + 0.1, y + 6.12, y + 6.32, D, D + 0.1, COCOA);
  field(w, 0, long, -0.4, y + 3.6, GRANITE, 0.3);
  shop(0.5, 3.5, 2.6, { n: 2, sill: 0.7, strip: 0, base: GRANITE, d: 0.34 }); shop(4, 5, 2.6, { n: 1, door: 0, strip: 0.3, d: 0.32 }); shop(5.7, 6.8, 2.6, { n: 1, door: 0, strip: 0.3, frame: LEAF, d: 0.32 }); shop(7.4, 9.9, 2.5, { n: 2, sill: 0.95, strip: 0, base: GRANITE, d: 0.34 }); shop(10.6, 12.2, 2.7, { n: 2, door: 1, strip: 0, d: 0.31 }); shop(13, 15.5, 2.6, { n: 2, sill: 0.7, strip: 0, base: GRANITE, d: 0.34 }); shop(15.8, 16.8, 2.6, { n: 1, door: 0, strip: 0.3, d: 0.32 }); shop(17.3, 18.3, 2.6, { n: 1, door: 0, strip: 0.3, frame: LEAF, d: 0.32 }); shop(18.7, long - 0.3, 2.6, { n: 1, sill: 0.6, strip: 0, base: GRANITE, d: 0.34 });
  const COAL = as(0x2b2c30);
  barrel(0, 5.6, 4.05, 2.75, 1.45, COAL, { y, face: 0.45 }); barrel(5.62, 9.9, 4.05, 2.75, 1.45, as(0xcac7bc), { y, face: 0.45, flap: COAL }); barrel(9.92, 12.5, 4.35, 2.75, 1.6, GREEN, { y, face: 0.3 }); barrel(12.52, 17.1, 4.05, 2.75, 1.45, as(0x25262a), { y, face: 0.45, flap: COAL }); barrel(17.12, long, 4.05, 2.75, 1.45, as(0x36373b), { y, face: 0.45 });
  // Dark spots on the white awning.
  for (const [s, k] of [[6, 0.35], [6.7, 0.8], [7.5, 0.25], [8.1, 0.7], [8.9, 0.4], [9.5, 0.85]]) { const t = k * 1.2, up = 0.86 * Math.sin(t), out = 1.45 * Math.cos(t); w.put(new BoxGeometry(0.42, 0.3, 0.03).rotateZ(s).rotateX(-t).translate(s, y + 3.21 + up, out + 0.01), 'cream', NIGHT); }
}
/** The yellow house over a pink board: a blue roof edge, two wide windows, and blue tiles round the shop. */
function yellowPink(w: Wall, high: number) {
  const { box, long, pavement, shop, window } = w, y = pavement(long / 2), PINK = as(0xb9485a), COBALT = as(0x3a3f63), MOSAIC = as(0x8fa596);
  box('cream', -0.05, long + 0.05, high + 0.05, high + 0.52, 0, 0.35, as(0x3a4266)); box('cream', 0, long, high - 0.1, high + 0.05, 0, 0.12, as(0x8d8a80));
  for (const m of [1.9, 5.3]) { window(m - 1.1, m + 1.1, y + 5.35, y + 6.9, { n: 4, up: 0.6, frame: as(0xc9c6bb) }); }
  box('cream', 0, long, y + 3.15, y + 4.45, 0, 0.3, PINK); box('cream', 1.7, 6.4, y + 2.6, y + 3.1, 0, 0.26, as(0xb03434)); box('cream', 1.75, 2.9, y + 2.66, y + 3.04, 0.26, 0.275, as(0x2c3466));
  field(w, 0, long, -0.4, y + 3.15, MOSAIC, 0.05); box('cream', 0.5, 1.3, y, y + 2.4, 0, 0.1, NIGHT); box('cream', 0.62, 1.18, y + 0.7, y + 2.2, 0.1, 0.115, PALE); for (const [a, b] of [[1.45, 1.75], [6.4, long]]) box('cream', a, b, -0.4, y + 3.1, 0, 0.13, COBALT);
  shop(1.8, 6.4, 2.6, { n: 4, door: 2, sill: 0.6, strip: 0, frame: PALE, base: COBALT, d: 0.1 });
}
/** The dark shops under a slanted metal roof: a row of small windows, one long awning, and orange wood round the glass. */
function slantShops(w: Wall, high: number) {
  const { box, run, long, pavement, shop, window, awning } = w, y = pavement(long / 2), AMBER = as(0x9c5a30);
  run('zinc', [[0, high + 0.5], [0.05, high + 0.5], [0.7, y + 5.45], [0.7, y + 5.3], [0, y + 5.3]], -0.05, long - 0.6, as(0x6b6e74, 'zinc')); box('cream', long - 0.6, long, -0.4, high + 0.6, 0, 0.7, as(0x33353a));
  field(w, 0, long, y + 3.7, y + 5.3, as(0x2c2e33), 0.05); for (let i = 0; i < 7; i++) window(0.4 + i * 1.57, 1.65 + i * 1.57, y + 4.05, y + 5.1, { n: 2, d: 0.1, share: 0.3 }); for (const s of [2.4, 5.5, 8.7]) box('steel', s, s + 0.7, y + 4.05, y + 4.5, 0.05, 0.5);
  awning(0, long - 0.65, 3.95, 2.85, 1.25, as(0x2a2d36), { y, flap: 0.28 }); field(w, 0, long, -0.4, y + 3.7, DARK, 0.03);
  shop(0.3, 1.9, 2.7, { n: 1, sill: 0.4, strip: 0, d: 0.09 }); shop(2, 3, 2.7, { n: 1, door: 0, strip: 0.3, frame: PALE, d: 0.08 }); shop(3.2, 4.2, 2.7, { n: 1, door: 0, strip: 0.3, frame: PALE, d: 0.08 }); shop(4.5, 8.2, 2.7, { n: 3, sill: 0.45, strip: 0.55, frame: AMBER, base: DARK, d: 0.1 }); shop(8.3, 9.3, 2.7, { n: 1, door: 0, strip: 0.4, frame: AMBER, d: 0.06 }); shop(9.4, long - 0.7, 2.7, { n: 1, sill: 0.45, strip: 0.55, frame: AMBER, base: DARK, d: 0.1 });
}
/** Two low restaurants: a black one with a stepped top, a wooden board and a wall of small panes, and a pale one with a striped awning. */
function blackWhite(w: Wall, high: number) {
  const { box, plate, long, pavement, shop, window, awning } = w, y = pavement(long / 2), half = 5.7, OAK = as(0x9c7748);
  plate('cream', [[0, -0.4], [0, high], [0.9, high], [0.9, high + 0.45], [1.5, high + 0.45], [1.5, high + 0.8], [half - 0.5, high + 0.8], [half - 0.5, high + 0.45], [half, high + 0.45], [half, -0.4]], 0, 0.08, as(0x25282e)); for (const [a, b, v] of [[0, 0.9, 0], [0.85, 1.5, 0.45], [1.45, half - 0.45, 0.8]]) box('cream', a, b, high + v, high + v + 0.1, -0.1, 0.18, as(0x5d4b40));
  for (let k = 0; k < 5; k++) box('cream', 1.7, 4, y + 4.45 + k * 0.23, y + 4.66 + k * 0.23, 0.08, 0.16, k % 2 ? OAK : as(0xa98352)); box('cream', 2, 3.7, y + 4.7, y + 5.3, 0.16, 0.17, as(0x6f5230));
  shop(0.4, 3.9, 2.7, { n: 4, sill: 0.1, strip: 0, d: 0.12 }); for (const v of [0.65, 1.2, 1.75, 2.25]) box('cream', 0.45, 3.85, y + v, y + v + 0.06, 0.1, 0.18, NIGHT); shop(4.2, 5.3, 2.7, { n: 1, door: 0, strip: 0.3, frame: as(0x8b6a48), d: 0.12 }); w.hood(-0.05, half, 3.95, 2.85, 1, as(0x1f2123), { y, face: 0.95 });
  field(w, half, long, -0.4, high + 0.45, as(0xb7b5b0), 0.05); box('cream', half, long, high + 0.4, high + 0.52, 0, 0.12, as(0x77756f)); for (let s = half + 0.2, k = 0; s < long - 0.1; s += 0.22, k++) awning(s, s + 0.22, 3.75, 3.35, 0.7, k % 2 ? NIGHT : WHITE, { y, flap: 0.14 });
  for (const s of [half + 0.6, half + 2]) window(s, s + 0.95, y + 1, y + 2.4, { n: 1, up: 0.5, d: 0.1 }); field(w, half, half + 3.2, -0.4, y + 0.8, as(0x37393c), 0.09); shop(half + 3.6, half + 4.8, 2.65, { n: 1, door: 0, strip: 0.3, d: 0.1 });
}
const OXIDE = as(0x7f3c2c, 'brick'), PLUM = as(0x43343b);
/** The red brick corner at Kitchener: two plum bays with small roofs, a heavy roof edge, and a street floor of broken pale stone with an arched black door. */
function redBrick(w: Wall, high: number) {
  const { box, long, pavement, window, shop, bars } = w, y = pavement(long / 2), STONES = [0xa79a90, 0x8d827b, 0xb3a598, 0x777276, 0x9c8f8a];
  cornice(w, high - 0.75, high + 0.52, 0.85, PLUM, PLUM, 0.48);
  for (const m of [2.55, 7.45]) { bay(w, m, y + 4.75, y + 8, [[y + 5.55, y + 7]], { wide: 1.45, mid: 0.78, out: 0.75, tint: PLUM, frame: as(0xb5a878), trim: as(0x574750), n: 1 }); for (let k = 0; k < 4; k++) { const e = 0.3 - k * 0.16; slab(w, [[m - 1.45 - e, 0], [m - 0.78 - e, 0.75 + e], [m + 0.78 + e, 0.75 + e], [m + 1.45 + e, 0]], y + 8 + k * 0.13, y + 8.14 + k * 0.13, as(0x5f5554)); } }
  box('cream', -0.1, long + 0.05, y + 4.35, y + 4.6, 0, 0.45, PLUM); box('cream', 0, long, y + 4, y + 4.35, 0, 0.2, PLUM);
  field(w, 0, long, -0.4, y + 4, as(0x8f847d), 0.06);
  for (let i = 0; i < 90; i++) { const s = (i * 0.618034 % 1) * (long - 0.55), v = (i * 0.754877 % 1) * 3.6, a = 0.28 + 0.3 * (i * 0.37 % 1); box('cream', s, s + a, y + v, y + v + a * 0.75, 0, 0.09 + 0.01 * (i % 3), as(STONES[i % 5])); }
  for (const [a, b] of [[0.8, 3.2], [6.6, 9]]) { box('cream', a - 0.1, b + 0.1, y, y + 3.55, 0, 0.15, NIGHT); window(a, b, y + 1.25, y + 3.4, { n: 2, up: 0.55, frame: NIGHT, d: 0.17, share: 0.9 }); box('cream', a, b, y + 0.15, y + 1.1, 0.1, 0.2, DARK); }
  vault(w, 4.9, 1, y - 0.3, y + 2.35, 0, 0.2, NIGHT); vault(w, 4.9, 0.78, y + 0.1, y + 2.35, 0.1, 0.23, undefined, 'glass'); bars(4.15, 5.65, y + 0.1, y + 2.7, 0.24, 0.2, NIGHT); box('cream', 4.05, 5.75, y + 2.3, y + 2.42, 0.2, 0.28, NIGHT); box('cream', 3.7, 6.3, y + 3.55, y + 3.95, 0.2, 0.4, NIGHT);
}
/** Its side on Kitchener: more brick, windows in two rows, and boxes with green. */
function redBrickSide(w: Wall, high: number) {
  const { box, long, floor, window, shop } = w, y = floor(long - 3, 0);
  cornice(w, high - 0.75, high + 0.52, 0.85, PLUM, PLUM, 0.48); box('cream', 0, long, y + 4, y + 4.6, 0, 0.3, PLUM);
  for (let i = 0; i < 8; i++) { const s = 2.4 + i * (long - 4.6) / 7; window(s - 0.55, s + 0.55, y + 5.5, y + 7.2, { n: 1, up: 0.5, frame: as(0xb5a878) }); box('cream', s - 0.7, s + 0.7, y + 5.28, y + 5.44, 0, 0.12, PALE); }
  field(w, long - 7, long, -1, y + 4, as(0x8f847d), 0.05); shop(long - 6.2, long - 3.6, 3.3, { n: 2, sill: 0.8, strip: 0, d: 0.1 }); shop(long - 3, long - 0.6, 3.3, { n: 2, sill: 0.8, strip: 0, d: 0.1 });
  for (const s of [long - 6, long - 3.6]) { const f = floor(s, 0.8); box('cream', s, s + 1.8, f - 0.2, f + 0.8, 0.35, 1.15, PLUM); box('leaf', s + 0.08, s + 1.72, f + 0.75, f + 1.5, 0.42, 1.08); }
}

/** The houses on the Drive. */
export const HOUSES4: House[] = [
  { at: AT.plantShop, tone: 'cream', tint: as(0x8a8a86), front: plantShop, south: plantSide, upper: { tone: 'brick', tint: as(0x70402f, 'brick') } },
  { at: AT.darkRibs, tone: 'cream', tint: as(0x4a4643), front: darkRibs, south: (w, h) => sides(w, h, 3, [h - 2.8], 1.2, 1) },
  { at: AT.yellowArch, tone: 'cream', tint: as(0xb58a35), front: yellowArch, north: yellowSide },
  { at: AT.greyBays, tone: 'cream', tint: as(0x9b968c), front: greyBays, south: (w, h) => sides(w, h, 4, [h - 2.9], 1.3, 0.9) },
  { at: AT.creamBays, tone: 'cream', tint: as(0x9c967e), front: creamBays, south: (w, h) => field(w, 0, w.long, h - 2.6, h + 0.4, as(0xa69f83), 0.02), north: (w, h) => field(w, 0, w.long, h - 3, h + 0.4, as(0x9a9482), 0.02) },
  { at: AT.peach, tone: 'cream', tint: as(0xc0a183), front: peach },
  { at: AT.brickArches, tone: 'brick', tint: CLINKER, front: brickArches, north: brickArchesSide, south: (w, h) => field(w, 0, w.long, h - 2, h + 0.4, as(0x9b9a94), 0.02) },
  { at: AT.starAwning, tone: 'brick', tint: as(0x7b7264, 'brick'), front: starAwning, south: starSide, north: (w, h) => w.box('white', 0, w.long, h - 3, h + 0.4, 0, 0.04, as(0x8a8f92, 'white')) },
  { at: AT.orangeLow, tone: 'cream', tint: as(0x7d6455), front: orangeLow },
  { at: AT.whiteBrick, tone: 'brick', tint: as(0xc3c1ba, 'brick'), front: whiteBrick, south: (w, h) => sides(w, h, 4, [h - 3.8], 1.4, 0.9) },
  { at: AT.creamBoards, tone: 'white', tint: as(0xbab49e, 'white'), front: creamBoards, north: (w, h) => w.box('white', 0, w.long, 0, h + 0.4, 0, 0.04, as(0x5f4a38, 'white')) },
  { at: AT.greyWood, tone: 'cream', tint: as(0x8c8e92), front: greyWood, north: greySide, south: (w, h) => sides(w, h, 5, [h - 2.6], 1.6, 1, SOOT) },
  { at: AT.yellowBrick, tone: 'brick', tint: STRAW, front: yellowBrick, south: yellowBrickSide, north: (w, h) => sides(w, h, 5, [h - 3.6], 1.5, 1) },
  { at: AT.darkBoards, tone: 'white', tint: as(0x6a5846, 'white'), front: darkBoards },
  { at: AT.brownBoards, tone: 'white', tint: as(0x6c5b48, 'white'), front: brownBoards },
  { at: AT.whiteLong, tone: 'cream', tint: LIME, front: whiteLong, north: whiteSide, south: (w, h) => field(w, 0, w.long, 0, h, LIME, 0.01) },
  { at: AT.slateTrim, tone: 'cream', tint: TAUPE, front: slateTrim, south: slateSide },
  { at: AT.brownArches, tone: 'cream', tint: as(0x765b45), front: brownArches },
  { at: AT.yellowPink, tone: 'cream', tint: as(0xbdb084), front: yellowPink, south: (w, h) => field(w, 0, w.long, h - 2, h + 0.4, as(0x9b998f), 0.02), north: (w, h) => sides(w, h, 3, [h - 2.6], 1.3, 0.9) },
  { at: AT.slantShops, tone: 'cream', tint: as(0x33353a), front: slantShops },
  { at: AT.blackWhite, tone: 'cream', tint: as(0x8d8b86), front: blackWhite },
  { at: AT.redBrick, tone: 'brick', tint: OXIDE, front: redBrick, north: redBrickSide, south: (w, h) => { w.box('white', 0, w.long, h - 4, h + 0.4, 0, 0.04, as(0xa9a7a0, 'white')); } },
];
