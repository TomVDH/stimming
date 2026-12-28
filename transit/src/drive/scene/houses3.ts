// The houses of segment 3, East 2nd to Graveley Street, each after its own picture in Street View (July 2024; three from 2014 to 2018). Looked at only; nothing is copied. No names, numbers or logos.
// West of the Drive the street sees a front from the south end to the north end, and east of it from the north end to the south end.
import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, LatheGeometry, Shape, TorusGeometry, Vector2 } from 'three';
import type { Color } from 'three';
import type { Tone } from '../../../../shared/diorama/parts.js';
import { PLACES3 as AT } from '../built.ts';
import { fruit, sides } from './houses1.ts';
import type { House } from './houses1.ts';
import { edge, field } from './houses2.ts';
import { as, BLACK, onWall, WHITE } from './wall.ts';
import type { Wall } from './wall.ts';

const DARK = as(0x2a2b2e), NIGHT = as(0x1b1c1f), NAVY = as(0x232a3c), CREAM = as(0xc8c1a8), PALE = as(0xb8b5aa), BROWN = as(0x4a3c33), TEAL = as(0x5b9a83), RED = as(0xa02c28), WINE = as(0x6e1f24), BLUE = as(0x2f3f63);

/** An outline seen from above, in s and d, from y0 to y1. */
export const slab = ({ put }: Wall, line: number[][], y0: number, y1: number, tint: Color, tone: Tone = 'cream') => put(new ExtrudeGeometry(new Shape(line.map(([s, d]) => new Vector2(s, -d))), { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0), tone, tint);
/** An upright round part. */
export const round = ({ put }: Wall, s: number, d: number, r: number, y0: number, y1: number, tint?: Color, tone: Tone = 'cream', n = 32) => put(new CylinderGeometry(r, r, y1 - y0, n).translate(s, (y0 + y1) / 2, d), tone, tint);
/** A thin bar on the wall from one point to another. */
export const bar = ({ put }: Wall, [s0, y0]: number[], [s1, y1]: number[], d: number, wide: number, tint: Color) => put(new BoxGeometry(Math.hypot(s1 - s0, y1 - y0), wide, wide).rotateZ(Math.atan2(y1 - y0, s1 - s0)).translate((s0 + s1) / 2, (y0 + y1) / 2, d), 'cream', tint);
/** A pane that stands at an angle: from one point in s and d to another. */
const slant = ({ put }: Wall, [s0, d0]: number[], [s1, d1]: number[], y0: number, y1: number, tone: Tone, tint?: Color) => put(new BoxGeometry(Math.hypot(s1 - s0, d1 - d0), y1 - y0, 0.05).rotateY(-Math.atan2(d1 - d0, s1 - s0)).translate((s0 + s1) / 2, (y0 + y1) / 2, (d0 + d1) / 2), tone, tint);
/** A bay window round m: a wide middle and two slanted sides, from y0 to y1, with windows on these heights. */
export function bay(w: Wall, m: number, y0: number, y1: number, floors: [number, number][], { wide = 1.5, mid = 0.9, out = 0.7, tint = WHITE, frame = WHITE, trim = tint, n = 2 }: { wide?: number; mid?: number; out?: number; tint?: Color; frame?: Color; trim?: Color; n?: number } = {}) {
  const line = (by: number) => [[m - wide - by, 0], [m - mid - by, out + by], [m + mid + by, out + by], [m + wide + by, 0]];
  slab(w, line(0), y0, y1, tint);
  for (const y of [y0, y1 - 0.12]) slab(w, line(0.13), y - 0.1, y + 0.12, trim);
  for (const [a, b] of floors) {
    w.window(m - mid + 0.14, m + mid - 0.14, a, b, { n, frame, d: out + 0.04, up: 0.35, wide: 0.06 });
    for (const k of [-1, 1]) {
      const p = (t: number, by: number) => [m + k * (mid + (wide - mid) * t) + k * by, out * (1 - t) + by];
      slant(w, p(0.14, 0.02), p(0.86, 0.02), a - 0.06, b + 0.06, 'cream', frame); slant(w, p(0.22, 0.05), p(0.78, 0.05), a, b, 'glass');
    }
    for (const y of [a - 0.2, b + 0.12]) slab(w, line(0.07), y, y + 0.08, trim);
  }
}
/** A roof edge that comes forward on brackets. */
export function cornice(w: Wall, y0: number, y1: number, out: number, tint: Color, teeth = tint, step = 0.5) {
  const { box, long } = w, h = y1 - y0;
  box('cream', 0, long, y0, y0 + h * 0.45, 0, out * 0.3, tint); box('cream', -0.05, long + 0.05, y0 + h * 0.62, y1, 0, out, tint);
  for (let s = step / 2; s < long; s += step) box('cream', s - 0.07, s + 0.07, y0 + h * 0.3, y0 + h * 0.62, 0, out * 0.75, teeth);
}
/** Black bars that fold before a shop at night. */
export const grille = (w: Wall, s0: number, s1: number, y0: number, y1: number, d: number, tint = NIGHT, step = 0.2) => {
  const h = y1 - y0;
  for (let s = s0 + step / 2; s < s1; s += step) for (const k of [-1, 1]) { const e = Math.min(s1, Math.max(s0, s + k * h * 0.28)), part = Math.abs(e - s) / (h * 0.28); bar(w, [s, y0], [e, y0 + h * part], d, 0.018, tint); }
  for (const s of [s0, s1]) w.box('cream', s - 0.03, s + 0.03, y0, y1, d - 0.03, d + 0.03, tint);
};

/** The corner at East 2nd: one half maroon and one half cream, each with its round awning, on dark brick. */
function roundAwnings(w: Wall, high: number) {
  const { box, long, pavement, shop, barrel, table } = w, y = pavement(long / 2), half = 5.1, FOOT = as(0x57382f, 'brick');
  field(w, 0, half, y + 3.6, high + 0.2, as(0x4a2a31)); field(w, half, long, y + 3.6, high + 0.2, as(0xc3b88e));
  box('cream', -0.1, half, high + 0.12, high + 0.52, 0, 0.28, as(0x8f8a80)); box('cream', half, long, high + 0.12, high + 0.52, 0, 0.28, as(0xc5bfa9));
  box('brick', 0, long, -0.4, y + 2.75, 0, 0.05, FOOT);
  shop(0.35, 3.8, 2.6, { n: 2, sill: 0.6, strip: 0, frame: DARK, base: as(0x57382f), d: 0.1 }); shop(4, 5.9, 2.6, { n: 2, door: 1, strip: 0, d: 0.06 }); shop(6.3, 9.9, 2.6, { n: 4, door: 0, sill: 0.45, strip: 0.55, base: as(0x57382f), d: 0.1 });
  barrel(-1, half - 0.02, 4.2, 2.7, 1.35, NAVY, { face: 0.3, y, flap: NAVY }); barrel(half + 0.02, long, 4.2, 2.7, 1.35, as(0xcfcab9), { face: 0.3, y, flap: as(0xcfcab9) });
  for (const s of [6.9, 8.7]) table(s, 0.85, as(0x4a3426));
}
/** Its side on East 2nd: brick under the end of the awning, then plaster. */
function roundSide(w: Wall, high: number) {
  const { box, long, floor, shop } = w, y = floor(long - 3, 0);
  box('brick', 0, long, -1.4, y + 2.75, 0, 0.05, as(0x57382f, 'brick')); shop(long - 3.6, long - 0.4, 2.6, { n: 2, sill: 0.6, strip: 0, base: as(0x57382f), d: 0.1 });
  sides(w, high, 4, [y + 3.9], 1, 1.2, DARK); box('cream', 0, long, high + 0.12, high + 0.52, 0, 0.2, as(0x8f8a80));
}
/** The yellow house: a roof of round tiles on brown brackets, a black awning over the door, and tables along the wall. */
function yellowTiles(w: Wall, high: number) {
  const { box, run, long, pavement, shop, awning, barrel, table } = w, y = pavement(long / 2), YELLOW = as(0xb5842b), TILE = as(0x6c4033, 'ribs');
  field(w, 0, long, y + 2.6, y + 4.3, YELLOW); box('brick', 0, long, -0.4, y + 2.6, 0, 0.06, as(0x6b4238, 'brick'));
  run('ribs', [[0, high + 0.5], [0.25, high + 0.5], [1.05, y + 4.35], [1.05, y + 4.2], [0, y + 4.2]], -0.05, long + 0.05, TILE);
  // The round tiles run down in rows.
  for (let s = 0; s < long; s += 0.34) run('cream', [[0.2, high + 0.56], [0.3, high + 0.56], [1.1, y + 4.4], [1.02, y + 4.32]], s, s + 0.15, as(0x7f4f3f));
  box('cream', 0, long, y + 3.95, y + 4.2, 0, 0.3, BROWN); for (let s = 0.5; s < long; s += 1.25) box('cream', s - 0.08, s + 0.08, y + 3.8, y + 4.18, 0, 0.75, BROWN);
  shop(0.4, 3.6, 2.5, { n: 3, strip: 0.4, sill: 0.35 }); shop(4, 6, 2.5, { n: 2, door: 0, strip: 0.4 }); shop(6.4, 9.3, 2.5, { n: 3, door: 2, strip: 0.4, sill: 0.35 });
  for (const [a, b] of [[0, 3.7], [6.2, long]]) awning(a, b, 3.05, 2.75, 1, DARK, { y, flap: 0.18 });
  barrel(3.95, 6.05, 3.65, 2.65, 0.95, NIGHT, { face: 0.2, y });
  for (const s of [1, 2.6, 7, 8.5]) table(s, 0.85);
  // A lamp on the wall.
  box('cream', 2.1, 2.3, y + 3.3, y + 3.75, 0, 0.25, DARK);
}
/** The wide brick house: a heavy grey roof edge, two shallow bays, and an arch of dark stone between the shops. */
function brickPair(w: Wall, high: number) {
  const { box, plate, long, pavement, shop, window } = w, y = pavement(long / 2), GREY = as(0x8b9296), STONE = as(0x2b2d2f), b = y + 4.35;
  box('cream', -0.1, long + 0.1, high + 0.05, high + 0.52, 0, 0.75, GREY); box('cream', 0, long, high - 0.5, high + 0.05, 0, 0.35, GREY); box('cream', 0, long, high - 1.1, high - 0.95, 0, 0.12, GREY);
  for (const m of [2.6, long - 2.6]) {
    slab(w, [[m - 1.7, 0], [m - 1.25, 0.32], [m + 1.25, 0.32], [m + 1.7, 0]], b, high - 0.9, as(0x9a8160, 'brick'), 'brick'); slab(w, [[m - 1.8, 0], [m - 1.3, 0.42], [m + 1.3, 0.42], [m + 1.8, 0]], high - 1.2, high - 0.9, GREY);
    window(m - 0.45, m + 0.45, b + 0.45, high - 1.4, { n: 1, up: 0.45, d: 0.36 }); for (const k of [-1, 1]) window(m + k * 0.95 - 0.17, m + k * 0.95 + 0.17, b + 0.45, high - 1.4, { n: 1, d: 0.36 });
  }
  for (const s of [6.3, 13.3]) window(s - 0.55, s + 0.55, b + 0.45, high - 1.4, { n: 1, up: 0.45 }); for (const s of [8.9, 10.7]) window(s - 0.4, s + 0.4, b + 0.45, high - 1.4, { n: 1, up: 0.45 });
  box('cream', 0, long, b - 0.2, b, 0, 0.3, as(0xb9b6ab)); field(w, 0, long, -0.4, b - 0.2, STONE, 0.06);
  shop(0.6, 5.4, 3.3, { n: 4, sill: 0.45, strip: 0, frame: GREY, base: as(0x9a978d), d: 0.1 }); shop(5.9, 10.5, 3.3, { n: 4, door: 3, sill: 0.3, strip: 0.5, frame: DARK, base: STONE, d: 0.1 }); shop(14.9, long - 0.6, 3.3, { n: 3, sill: 0.55, strip: 0, frame: GREY, base: PALE, d: 0.1 });
  for (const [a, c] of [[0.5, 5.5], [5.9, 10.5], [14.8, long - 0.5]]) box('cream', a, c, y + 3.35, y + 3.95, 0, 0.16, as(0x8d9088));
  // The arch over the way in, with upright bars in its half circle.
  const m = 12.7, r = 1.35, top = y + 2.3, arc = (q: number) => Array.from({ length: 13 }, (_, i) => [m - q * Math.cos(Math.PI * i / 12), top + q * Math.sin(Math.PI * i / 12)]);
  plate('cream', [[m - r, y - 0.4], ...arc(r), [m + r, y - 0.4]], 0, 0.36, as(0x55524c), [[[m - r + 0.38, y - 0.3], ...arc(r - 0.38), [m + r - 0.38, y - 0.3]]]);
  plate('glass', [[m - 0.97, y + 0.1], ...arc(0.97), [m + 0.97, y + 0.1]], 0.05, 0.1);
  for (let s = -0.8; s < 0.9; s += 0.27) box('cream', m + s - 0.03, m + s + 0.03, top, top + Math.sqrt(0.94 - s * s), 0.1, 0.14, PALE);
  box('cream', m - 0.97, m + 0.97, top - 0.08, top, 0.1, 0.16, PALE); for (const s of [-0.95, 0, 0.9]) box('cream', m + s, m + s + 0.06, y, top, 0.1, 0.15, PALE);
}
/** Two small shops under one old edge: a red round awning on black and orange tiles, and a grey green one on white tiles, with an old sign frame over it. */
function redHood(w: Wall, high: number) {
  const { box, long, pavement, shop, barrel } = w, y = pavement(long / 2), OLD = as(0x7b725e), half = 4.95;
  box('cream', 0, half, high + 0.2, high + 0.5, 0, 0.3, as(0x8f8a7c)); box('cream', half, long, high + 0.12, high + 0.46, 0, 0.36, OLD); box('cream', half, long, high - 0.45, high - 0.32, 0, 0.12, OLD);
  shop(0.2, 1.9, 2.6, { n: 2, sill: 0.6, strip: 0.55, base: NIGHT }); shop(2, 2.9, 2.6, { n: 1, door: 0, strip: 0.4, frame: PALE }); shop(3, 4.7, 2.6, { n: 1, sill: 0.6, strip: 0.55, base: NIGHT });
  for (const [a, b] of [[0.3, 1.8], [3.1, 4.6]]) for (let s = a; s < b; s += 0.36) box('cream', s, s + 0.17, y + 0.12, y + 0.42, 0.1, 0.12, as(0xb5602c));
  shop(half + 0.2, half + 2, 2.6, { n: 1, sill: 0.65, strip: 0.7, frame: as(0xb0552d), base: WHITE }); shop(half + 2.1, half + 3.3, 2.6, { n: 1, door: 0, strip: 0.4, frame: WHITE }); shop(half + 3.4, long - 0.15, 2.6, { n: 1, sill: 0.65, strip: 0.7, frame: as(0xb0552d), base: WHITE });
  barrel(0, half - 0.05, 3.95, 2.65, 0.85, as(0x8f3f38), { face: 0.7, y, board: as(0xa9613f) }); barrel(half + 0.05, long, 3.75, 2.65, 0.95, as(0x46574f), { face: 0.35, y, flap: as(0x34443d) });
  // The old sign: plain boxes one over the other, on two stays.
  const m = 7.6;
  for (const [a, b, tint] of [[4.05, 4.6, 0x7f4a35], [4.6, 5.3, 0xa7442f], [5.3, 5.75, 0x55707f], [5.75, 6.5, 0xa7442f]] as const) box('cream', m - 0.12, m + 0.12, y + a, y + b, 0.45, 1.15 + 0.25 * Math.sin(a * 5), as(tint));
  bar(w, [m, y + 6.4], [m - 0.6, y + 7.4], 0.4, 0.04, DARK); bar(w, [m, y + 7.4], [m + 0.7, y + 5.1], 0.3, 0.04, DARK); bar(w, [m - 0.6, y + 7.4], [m, y + 7.4], 0.4, 0.04, DARK);
}
/** The bank: a plain block of rough concrete over a deep dark front, with a long blue board. */
function bank(w: Wall, high: number) {
  const { box, long, pavement, shop, pane } = w, y = pavement(long / 2), CONCRETE = as(0x8f887b), JOINT = as(0x77716a), open = y + 2.65;
  box('cream', 0, long, open, high + 0.35, 0, 0.7, CONCRETE); box('cream', -0.03, long + 0.03, high + 0.35, high + 0.52, 0, 0.75, as(0x2c3340));
  box('cream', 0, 1.1, -0.6, open, 0, 0.7, CONCRETE); box('cream', long - 1.2, long, -0.6, open, 0, 0.7, CONCRETE);
  for (const s of [2.6, 6.2, 10.6]) box('cream', s, s + 0.035, open, high + 0.35, 0.69, 0.706, JOINT);
  field(w, 1.1, long - 1.2, -0.4, open, as(0x3a322e), 0.02);
  // A ramp behind a low wall, a pale panel, then glass with the doors, and a grey box beside them.
  box('cream', 1.3, 3.6, y - 0.5, y + 0.95, 0.3, 0.45, as(0xa8a294)); box('cream', 3.8, 5, y - 0.4, y + 2.1, 0, 0.45, as(0xb3b0a6)); box('steel', 4.1, 4.7, y + 0.9, y + 1.6, 0.4, 0.49);
  shop(6.2, 9.1, 2.55, { n: 2, sill: 0.1, strip: 0.5, frame: as(0x3b3029), d: 0.08 }); shop(9.1, 10.7, 2.55, { n: 2, door: 0, strip: 0.35, frame: NIGHT, d: 0.08 });
  pane(10.8, 14.2, y + 2.05, open - 0.05, 0.1, 0.2); box('cream', 10.8, 13.4, y - 0.4, y + 2, 0, 0.5, as(0xaaa79c));
  box('cream', 6.7, 13.3, y + 3.85, y + 4.85, 0.7, 0.86, as(0x1d3f96)); box('cream', 6.62, 13.38, y + 3.78, y + 4.92, 0.7, 0.8, as(0x6d7885));
}
/** Its side at the car park: a blue board, and a row of windows with green frames. */
function bankSide(w: Wall, high: number) {
  const { box, long, floor, window } = w, y = floor(2, 0);
  box('cream', 2, 6.6, y + 3.7, y + 4.7, 0, 0.12, as(0x1d3f96)); box('cream', 0, long, high + 0.35, high + 0.52, 0, 0.06, as(0x2c3340));
  for (let s = 8.5; s + 2.6 < long; s += 3.4) window(s, s + 2.6, floor(s, 0) + 0.9, floor(s, 0) + 2.7, { n: 2, frame: as(0x3c6a64) });
}

const PLASTER = as(0xd3ccba), STAND = as(0xc6bea9), LOGGIA = as(0xb4964e), TRIM = as(0x7a403b), POST = as(0x973f37), WATER = as(0x3f857c), DRUM = as(0xcbb67d), CLOTH = as(0x37332f);
/** The red-brown edge on the roof: three steps that come forward. */
function crown({ box }: Wall, s0: number, s1: number, top: number) { box('cream', s0, s1, top - 0.85, top - 0.45, 0, 0.62, TRIM); box('cream', s0 - 0.08, s1 + 0.08, top - 0.45, top - 0.12, 0, 0.82, TRIM); box('cream', s0 - 0.12, s1 + 0.12, top - 0.12, top, 0, 0.92, DARK); }
/** Low rail panels: white fields with a cross, in red-brown frames. */
function panels(w: Wall, s0: number, s1: number, y: number, d: number, n = 3) {
  const step = (s1 - s0) / n;
  for (let i = 0; i < n; i++) {
    const a = s0 + i * step + 0.04, b = a + step - 0.08;
    w.box('cream', a, b, y, y + 0.86, d - 0.05, d, POST); w.box('cream', a + 0.06, b - 0.06, y + 0.07, y + 0.79, d - 0.04, d + 0.012, WHITE);
    for (const k of [0, 1]) bar(w, [a + 0.06, y + (k ? 0.07 : 0.79)], [b - 0.06, y + (k ? 0.79 : 0.07)], d + 0.012, 0.02, as(0xb58d7e));
    w.box('cream', (a + b) / 2 - 0.07, (a + b) / 2 + 0.07, y + 0.36, y + 0.5, d, d + 0.03, POST);
  }
}
/** The long wings of the shopping centre: open galleries over shops with thin red bars, each bay under its own dark awning. */
function wing(w: Wall, s0: number, s1: number, n: number, high: number, over: Color = CLOTH) {
  const { box, pavement, window, shop, awning } = w, step = (s1 - s0) / n, D = 0.6;
  for (let i = 0; i < n; i++) {
    const a = s0 + i * step, b = a + step, y = pavement((a + b) / 2), p = 0.34;
    field(w, a, b, y + 4.1, y + 6.3, LOGGIA, 0.02); window(a + 0.75, b - 0.75, y + 4.3, y + 6, { n: 4, frame: WATER, up: 0.5, share: 0.3 });
    panels(w, a + p, b - p, y + 4.15, D - 0.04);
    // The piers and the walls between the openings stand forward.
    box('cream', a, a + p, -0.6, high, 0, D, PLASTER); box('cream', b - p, b, -0.6, high, 0, D, PLASTER);
    box('cream', a, b, y + 6.25, high, 0, D, PLASTER); box('cream', a, b, y + 2.95, y + 4.12, 0, D, PLASTER);
    shop(a + p, b - p, 2.9, { n: 5, door: i % 2 ? 0 : 4, sill: 0.5, strip: 0.7, frame: TRIM, base: PLASTER, d: 0.16 });
    awning(a + 0.12, b - 0.12, 3.6, 3.05, 1.65, over, { y, flap: 0.16 });
    if (i % 2) round(w, a, D + 0.12, 0.24, y - 0.2, y + 3, POST, 'cream', 16);
  }
  crown(w, s0, s1, high + 0.5);
}
/** A part that stands higher: its walls and its edge. */
function stand(w: Wall, s0: number, s1: number, high: number, tint = STAND) { w.box('cream', s0, s1, -0.6, high + 0.9, 0, 0.85, tint); w.box('cream', s0, s1, high, high + 0.9, -2.2, 0, tint); w.box('cream', s0 - 0.1, s1 + 0.1, high + 0.75, high + 1.25, -2.3, 0, TRIM); const { box } = w; box('cream', s0 - 0.12, s1 + 0.12, high + 0.35, high + 0.75, 0, 1.05, TRIM); box('cream', s0 - 0.24, s1 + 0.24, high + 0.75, high + 1.13, 0, 1.25, TRIM); box('cream', s0 - 0.28, s1 + 0.28, high + 1.13, high + 1.25, 0, 1.32, DARK); }
/** A steep red or dark awning on a high part, with a window of glass blocks over it and a shop under it. */
function hoodBay(w: Wall, a: number, b: number, tint: Color) {
  const { box, pane, shop, awning } = w, y = w.pavement((a + b) / 2), D = 0.85;
  box('cream', a, b, y + 4.55, y + 6.3, 0, D + 0.05, as(0x8fa39d)); for (let s = a; s < b - 0.1; s += (b - a) / Math.round((b - a) / 0.42)) for (const k of [0, 1, 2, 3]) pane(s + 0.04, s + (b - a) / Math.round((b - a) / 0.42) - 0.03, y + 4.6 + k * 0.42, y + 4.98 + k * 0.42, D + 0.07, 0.25);
  box('cream', a - 0.1, b + 0.1, y + 6.3, y + 6.5, 0, D + 0.25, TRIM);
  shop(a, b, 2.75, { n: Math.max(1, Math.round((b - a) / 1.1)), door: 0, sill: 0.5, strip: 0, frame: WATER, base: PLASTER, d: D + 0.03 });
  awning(a - 0.12, b + 0.12, 4.4, 2.85, D + 1, tint, { y, flap: 0.12 });
}
/** The round corner: red posts before curved glass, a band between the floors, and a high round wall over it. */
function drum(w: Wall, s: number, d: number, high: number, y: number, two: boolean) {
  const r = 5.2, up = two ? 6.4 : 3.5, top = high + 1.6;
  round(w, s, d, 3.9, y - 0.4, up + y, undefined, 'glass'); round(w, s, d, 3.96, y - 0.4, y + 0.5, DRUM);
  for (let i = 0; i < 24; i++) { const t = Math.PI * 2 * i / 24; round(w, s + 3.92 * Math.cos(t), d + 3.92 * Math.sin(t), 0.05, y, y + up, TRIM, 'cream', 6); }
  if (two) { round(w, s, d, 4.15, y + 2.95, y + 3.9, DRUM); round(w, s, d, 4.2, y + 3.9, y + 4, TRIM); }
  round(w, s, d, r, y + up, top - 0.3, DRUM, 'cream', 48); round(w, s, d, r + 0.1, y + up, y + up + 0.22, WHITE, 'cream', 48);
  if (!two) {
    // A band of windows runs round the upper floor.
    round(w, s, d, r + 0.03, y + 4.6, y + 6.4, undefined, 'glass', 48); for (const v of [4.6, 5.2, 5.8, 6.35]) round(w, s, d, r + 0.07, y + v, y + v + 0.07, as(0xb98d62), 'cream', 48);
    for (let i = 0; i < 40; i++) { const t = Math.PI * 2 * i / 40; round(w, s + (r + 0.05) * Math.cos(t), d + (r + 0.05) * Math.sin(t), 0.035, y + 4.6, y + 6.4, as(0xb98d62), 'cream', 5); }
  }
  for (const [by, from, to] of [[0.18, -0.75, -0.45], [0.36, -0.45, -0.14]]) round(w, s, d, r + by, top + from, top + to, TRIM, 'cream', 48);
  round(w, s, d, r + 0.42, top - 0.14, top, DARK, 'cream', 48); round(w, s, d, r, top - 0.1, top + 0.03, as(0x6f6d68, 'road'), 'road', 48);
  for (let i = 0; i < 16; i++) { const t = Math.PI * 2 * i / 16; round(w, s + 4.85 * Math.cos(t), d + 4.85 * Math.sin(t), 0.26, y - 0.3, y + up, POST, 'cream', 16); }
}
/** The shopping centre along the whole block: a round corner at each end, galleries between higher parts, and a gate under arches of thin steel. */
function centre(w: Wall, high: number) {
  const { foot } = w, D = 0.85, S = onWall([680.7, -12.6], [701.2, -12.6], foot), G = onWall([701.2, -17.2], [711, -17.2], foot), y = S.pavement(10), RED_CLOTH = as(0x8a2c31);
  // South of the gate.
  drum(S, -1, -5, high, S.pavement(0), true);
  stand(S, 1.5, 6.7, high);
  for (const s of [2.1, 4.4]) { S.window(s, s + 1.75, y + 4.6, y + 6.45, { n: 3, frame: WATER, up: 0.5, d: D + 0.05 }); S.awning(s - 0.1, s + 1.85, 6.85, 6.55, D + 0.4, TRIM, { y, flap: 0.06 }); S.window(s, s + 1.75, y + 0.9, y + 2.9, { n: 3, frame: WATER, d: D + 0.05, share: 0.9 }); }
  wing(S, 6.7, 15.3, 3, high);
  stand(S, 15.3, 20.5, high);
  // A tall field of crossed bars beside the door.
  for (let k = 0; k < 4; k++) { const a = 15.85, b = 17.15, c = y + 0.6 + k * 1.43, e = c + 1.43; for (const [p, q] of [[[a, c], [b, c]], [[a, e], [b, e]], [[a, c], [a, e]], [[b, c], [b, e]], [[a, c], [b, e]], [[a, e], [b, c]]]) S.put(new BoxGeometry(Math.hypot(q[0] - p[0], q[1] - p[1]), 0.06, 0.06).rotateZ(Math.atan2(q[1] - p[1], q[0] - p[0])).translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, D + 0.04), 'cream', as(0xa9674c)); S.box('cream', (a + b) / 2 - 0.1, (a + b) / 2 + 0.1, (c + e) / 2 - 0.1, (c + e) / 2 + 0.1, D, D + 0.1, POST); }
  hoodBay(S, 17.9, 19.4, RED_CLOTH);
  // The gate: glass doors under a striped awning, a round shop on each side, and a vault of white-green steel.
  const g = G.pavement(5), STEEL = as(0xa3c0b6), m = 5.4, r = 2.5, spring = g + 7;
  field(G, 0, G.long, g + 3.1, high + 0.3, LOGGIA, 0.05); crown(G, 0, G.long, high + 0.5);
  G.shop(2.6, 8.2, 3, { n: 5, door: 2, sill: 0.1, strip: 0.55, frame: WATER, d: 0.1 }); G.window(3.1, 7.7, g + 4.4, g + 7.2, { n: 5, frame: TRIM, up: 0.5, d: 0.12, share: 0.5 });
  for (const s of [0.4, G.long - 0.4]) {
    round(G, s, 0.6, 2.5, g - 0.3, g + 3, undefined, 'glass'); round(G, s, 0.6, 2.56, g - 0.4, g + 0.55, PLASTER); round(G, s, 0.6, 2.62, g + 2.5, g + 3.5, DARK); round(G, s, 0.6, 2.75, g + 3.5, g + 4.1, PLASTER);
    for (let i = 0; i < 14; i++) { const t = Math.PI * 2 * i / 14; round(G, s + 2.52 * Math.cos(t), 0.6 + 2.52 * Math.sin(t), 0.05, g, g + 2.6, TRIM, 'cream', 6); round(G, s + 2.68 * Math.cos(t), 0.6 + 2.68 * Math.sin(t), 0.035, g + 4.1, g + 4.95, POST, 'cream', 5); }
    G.put(new TorusGeometry(2.68, 0.045, 5, 40).rotateX(Math.PI / 2).translate(s, g + 4.95, 0.6), 'cream', POST);
  }
  for (let k = 0; k < 7; k++) G.awning(3.1 + k * 0.66, 3.76 + k * 0.66, 4.2, 3, 3.2, k % 2 ? WHITE : as(0xa03038), { y: g, flap: 0.3 });
  for (const d of [0.4, 1.8, 3.2, 4.5]) {
    G.put(new TorusGeometry(r, 0.055, 5, 24, Math.PI).translate(m, spring, d), 'cream', STEEL);
    if (d > 4 || d === 1.8) for (const k of [-1, 1]) G.box('cream', m + k * r - 0.06, m + k * r + 0.06, d > 4 ? g : g + 4, spring, d - 0.06, d + 0.06, STEEL);
  }
  for (let i = 0; i <= 10; i++) { const t = Math.PI * i / 10, s = m + r * Math.cos(t), v = spring + r * Math.sin(t); G.box('cream', s - 0.035, s + 0.035, v - 0.035, v + 0.035, 0.4, 4.5, STEEL); }
  // Thin bars fill the first arch. A plain red board hangs on it.
  for (let s = -2; s <= 2; s += 0.8) G.box('cream', m + s - 0.02, m + s + 0.02, spring, spring + Math.sqrt(r * r - s * s), 4.46, 4.5, STEEL);
  for (const v of [0.7, 1.4]) { const e = Math.sqrt(r * r - v * v); G.box('cream', m - e, m + e, spring + v - 0.02, spring + v + 0.02, 4.46, 4.5, STEEL); }
  G.box('cream', m - r - 0.3, m + r + 0.3, spring - 0.75, spring - 0.05, 4.55, 4.66, as(0xb02c30));
  // A round window with green bars stands behind the arch.
  G.put(new CylinderGeometry(1.9, 1.9, 0.12, 32).rotateX(Math.PI / 2).translate(m, spring - 0.1, 0.1), 'glass'); G.put(new TorusGeometry(1.9, 0.09, 5, 32).translate(m, spring - 0.1, 0.16), 'cream', WATER);
  for (const v of [-1.2, -0.4, 0.4, 1.2]) { const e = Math.sqrt(3.6 - v * v); G.box('cream', m + v - 0.03, m + v + 0.03, spring - 0.1 - e, spring - 0.1 + e, 0.14, 0.2, WATER); G.box('cream', m - e, m + e, spring - 0.13 + v, spring - 0.07 + v, 0.14, 0.2, WATER); }
  // North of the gate.
  const n = w.pavement(18);
  stand(w, 0, 10.2, high);
  hoodBay(w, 2.6, 5.7, as(0x24262d)); hoodBay(w, 6.5, 9.5, RED_CLOTH); w.shop(0.3, 1.9, 2.75, { n: 2, sill: 0.4, strip: 0, base: PLASTER, d: D + 0.03 }); round(w, 2.2, D + 0.1, 0.24, n - 0.4, n + 3, POST, 'cream', 16);
  wing(w, 10.2, 32.2, 6, high);
  stand(w, 32.2, 35.4, high); hoodBay(w, 32.7, 34.9, RED_CLOTH);
  drum(w, 36.6, -5, high, w.pavement(w.long), false);
}
/** Its sides on the two side streets: a higher part at the corner, then bays with red awnings. */
const centreSide = (near: 'start' | 'end') => (w: Wall, high: number) => {
  const { box, long, floor, window } = w, at = (s: number) => near === 'end' ? long - s : s, span = (a: number, b: number): [number, number] => at(a) < at(b) ? [at(a), at(b)] : [at(b), at(a)];
  const [p, q] = span(0.6, 7), y = floor(at(4), 0);
  box('cream', p, q, -2, high + 0.9, 0, 0.4, STAND); box('cream', p - 0.15, q + 0.15, high + 0.4, high + 1.2, -2, 0.75, TRIM);
  for (const s of [1.1, 4.1]) { const [a, b] = span(s, s + 2.2); window(a, b, y + 4.6, y + 6.4, { n: 3, frame: WATER, up: 0.5, d: 0.45 }); window(a, b, y + 0.9, y + 2.9, { n: 3, frame: WATER, d: 0.45, share: 0.9 }); }
  for (let s = 7.6; s + 4 < long; s += 4.4) { const [a, b] = span(s, s + 3.6), f = floor((a + b) / 2, 0); window(a, b, f + 0.7, f + 2.7, { n: 4, frame: TRIM, share: 0.7 }); w.awning(a - 0.1, b + 0.1, 3.7, 2.9, 1, as(0x8a2c31), { y: f, flap: 0.15 }); window(a + 0.4, b - 0.4, f + 4.5, f + 6, { n: 3, frame: WATER }); }
  const [a, b] = span(7, long); box('cream', a, b, high + 0.1, high + 0.5, 0, 0.35, TRIM);
};

const LEAD = as(0x20252a), TILES = as(0x7d9385), DENT = as(0x7c2f30);
/** The top edge of the grey green corner: cream over a row of red teeth. */
const redTeeth = (w: Wall, high: number) => { const { box, long } = w; box('cream', -0.05, long + 0.05, high + 0.15, high + 0.52, 0, 0.6, CREAM); box('cream', 0, long, high - 0.35, high + 0.15, 0, 0.16, CREAM); for (let s = 0.12; s < long; s += 0.3) box('cream', s, s + 0.15, high - 0.14, high + 0.13, 0.1, 0.34, DENT); };
/** The grey green corner at East 2nd: two bays with garlands, black and red awnings over tiled shop fronts, and a door in the cut corner. */
function sageCorner(w: Wall, high: number) {
  const { box, long, foot, right, pavement, shop, window, awning } = w, y = pavement(long / 2), b = y + 4.25;
  redTeeth(w, high); box('cream', 0, long, b - 0.35, b - 0.1, 0, 0.25, CREAM); field(w, 0, long, y + 3.6, b - 0.35, LEAD, 0.12);
  for (const s of [1, 3.5, 14.8]) { window(s - 0.62, s + 0.62, b + 0.75, b + 2.5, { n: 2, frame: LEAD, up: 0.4 }); box('cream', s - 0.8, s + 0.8, b + 0.5, b + 0.68, 0, 0.16, as(0x45544f)); }
  for (const m of [6.8, 11.5]) {
    bay(w, m, b, high - 0.85, [[b + 0.85, b + 2.55]], { frame: as(0x33454a), tint: CREAM });
    for (const k of [-0.6, 0, 0.6]) for (let i = 0; i < 5; i++) { const t = i / 4 - 0.5; box('cream', m + k + t * 0.5 - 0.05, m + k + t * 0.5 + 0.05, b + 0.36 + 0.8 * t * t, b + 0.48 + 0.8 * t * t, 0.7, 0.75, DENT); }
  }
  field(w, 0, long, -0.4, y + 3.6, CREAM, 0.04);
  shop(0.4, 5.1, 2.8, { n: 4, door: 1, sill: 0.5, strip: 0, base: TILES, d: 0.09 }); shop(5.6, 7, 2.7, { n: 2, door: 0, strip: 0.3, frame: as(0x4a2226), d: 0.06 }); shop(7.6, 12.2, 2.8, { n: 4, door: 2, sill: 0.5, strip: 0, base: TILES, d: 0.09 }); shop(12.8, long - 0.2, 2.8, { n: 2, sill: 0.7, strip: 0, base: TILES, d: 0.09 });
  awning(0, 6.1, 3.85, 2.95, 1.35, DARK, { y, flap: 0.4 }); awning(6.1, 12.6, 3.85, 2.95, 1.35, as(0x7d2430), { y, flap: 0.4 }); awning(12.6, long + 0.4, 3.85, 2.95, 1.35, DARK, { y, flap: 0.4 });
  // The cut corner with the door.
  const cut = onWall(right, [571.2, 14.9], foot), c = cut.long, m = c / 2; redTeeth(cut, high);
  field(cut, 0, c, -0.4, y + 3.6, CREAM, 0.04); cut.box('cream', 0, c, b - 0.35, b - 0.1, 0, 0.25, CREAM); field(cut, 0, c, y + 3.6, b - 0.35, LEAD, 0.12);
  cut.window(m - 0.62, m + 0.62, b + 0.75, b + 2.5, { n: 1, frame: LEAD, up: 0.45 }); cut.shop(m - 1, m + 1, 2.8, { n: 2, door: 0, strip: 0.4, d: 0.09 }); cut.awning(-0.55, c + 0.55, 3.85, 2.95, 1.35, DARK, { y, flap: 0.4 });
}
/** Its side on East 2nd: a row of narrow windows, and a terrace behind dark boards. */
function sageSide(w: Wall, high: number) {
  const { box, long, floor, shop, window, awning, table, parasol } = w, y = floor(2, 0), b = y + 4.25, WOOD = as(0x2c2826);
  redTeeth(w, high); box('cream', 0, long, b - 0.35, b - 0.1, 0, 0.2, CREAM);
  for (let i = 0; i < 6; i++) { const s = 1.4 + i * (long - 2.6) / 5; window(s - 0.4, s + 0.4, b + 0.75, b + 2.5, { n: 1, frame: LEAD, up: 0.45 }); }
  shop(0.3, 1.9, 2.8, { n: 1, sill: 0.7, strip: 0, base: TILES, d: 0.09 }); awning(-0.4, 2.3, 3.85, 2.95, 1.2, DARK, { y, flap: 0.4 });
  for (const s of [3.4, 5.6, 7.8]) { table(s, 1); parasol(s + 0.1, 1.05, s < 5 || s > 7 ? as(0x9cc3cf) : WHITE, 1); }
  const f = floor(6, 1.9);
  for (const v of [0.1, 0.36, 0.62, 0.88]) { box('cream', 2.6, 9, f + v, f + v + 0.2, 1.9, 1.97, WOOD); box('cream', 2.56, 2.64, f + v, f + v + 0.2, 0.2, 1.97, WOOD); }
  for (let s = 2.6; s <= 9; s += 1.6) box('cream', s - 0.05, s + 0.05, f - 0.3, f + 1.15, 1.85, 1.97, WOOD);
}
/** Two low shops: one all in black with a boarded window, one white with a brown board and blue tiles. */
function blackLow(w: Wall, high: number) {
  const { box, long, pavement, shop, window, awning } = w, y = pavement(long / 2), half = 4.9, AZURE = as(0x3f5c74);
  field(w, 0, half, -0.4, high + 0.47, NIGHT); box('cream', 0, half, high + 0.3, high + 0.5, 0, 0.2, as(0x4a4c4e)); field(w, half, long, y + 3.5, high + 0.2, as(0xb7b4a9)); field(w, half, long, -0.4, y + 3.5, NIGHT, 0.04);
  window(0.3, 4.7, y + 3.4, y + 3.95, { n: 4, frame: DARK, share: 0.15 }); window(half + 0.2, long - 0.2, y + 3.35, y + 3.9, { n: 5, frame: DARK, share: 0.15 });
  box('cream', half + 0.05, long - 0.1, y + 4.15, y + 4.8, 0, 0.16, as(0x4a2c2b)); box('cream', half + 0.05, long - 0.1, y + 4.11, y + 4.84, 0, 0.13, as(0x8d8a80));
  box('cream', 0, half, y + 2.72, y + 3.1, 0, 0.7, NIGHT); box('cream', 0.05, half - 0.1, y + 2.76, y + 3.06, 0.7, 0.715, as(0x6d2620)); awning(half, long, 3.25, 3, 0.95, DARK, { y, flap: 0.34 });
  box('cream', 0.15, 2.4, y - 0.3, y + 2.6, 0, 0.09, as(0x8f7a54)); shop(2.5, 4.4, 2.65, { n: 2, door: 1, strip: 0, d: 0.08 }); shop(half + 0.7, long - 0.9, 2.8, { n: 4, door: 1, sill: 0.35, strip: 0, d: 0.09 });
  for (const s of [half - 0.35, long - 0.75]) box('cream', s, s + 0.7, -0.4, y + 2.8, 0, 0.12, AZURE);
}
/** The food market: grey panels with white awnings upstairs. In the street stand a black restaurant, and stalls of fruit under a big green awning. */
function greenMarket(w: Wall, high: number) {
  const { box, run, long, pavement, shop, window, barrel, awning } = w, y = pavement(long / 2), split = 8.9, JOINT = as(0x7f7b72), GREEN = as(0x2c7a5a);
  box('cream', 0, long, high + 0.35, high + 0.52, 0, 0.1, as(0x4d4b47)); for (let s = 1.62; s < long; s += 1.62) box('cream', s, s + 0.03, y + 6.1, high + 0.35, 0, 0.012, JOINT); box('cream', 0, long, y + 7.3, y + 7.33, 0, 0.012, JOINT);
  for (let i = 0; i < 6; i++) { const a = 0.35 + i * long / 6, c = a + long / 6 - 0.7; window(a, c, y + 4.5, y + 5.5, { n: 3 }); awning(a - 0.12, c + 0.12, 6.1, 5.45, 0.75, as(0xd4cfbd), { y, flap: 0.1 }); }
  field(w, 0, split, -0.4, y + 4.2, NIGHT, 0.06); box('cream', 1.9, 4.6, y + 4.2, y + 4.45, 0, 0.12, NIGHT);
  // Four thin ledges with round ends hang over the door.
  for (let k = 0; k < 4; k++) { const e = 1.15 - 0.08 * k; slab(w, [[0.3, 0], [0.35, e * 0.6], [0.75, e], [3.75, e], [4.15, e * 0.6], [4.2, 0]], y + 3.05 + k * 0.16, y + 3.14 + k * 0.16, as(0x8c8f8d)); }
  shop(0.4, 1.5, 2.7, { n: 1, sill: 0.35, strip: 0, d: 0.1 }); shop(1.8, 3.4, 2.7, { n: 2, door: 0, strip: 0.4, d: 0.1 }); shop(4.4, split - 0.4, 2.7, { n: 3, sill: 0.4, strip: 0, d: 0.1 });
  field(w, split, long, -0.4, y + 2.8, DARK, 0.04); shop(split + 2.7, split + 4.9, 2.6, { n: 2, door: 1, strip: 0, frame: PALE, d: 0.08 });
  barrel(split, long + 0.2, 4.45, 2.85, 1.7, GREEN, { face: 0.35, y });
  for (const [a, b] of [[split + 0.05, 14.1], [14.3, long + 0.4]]) run('cream', [[0.4, y + 2.86], [2.5, y + 2.62], [2.5, y + 2.4], [2.46, y + 2.4], [2.46, y + 2.56], [0.4, y + 2.8]], a, b, as(0x3f8a6b));
  fruit(w, split + 0.3, split + 2.6, 0.2, 4); fruit(w, split + 5, long - 0.2, 0.2, 4); for (const s of [split + 0.2, split + 2.6, split + 5]) box('white', s, s + 0.08, y - 0.2, y + 2.8, 0.05, 0.13, WHITE);
}
/** The tall white house: two bays of old brown wood on three floors, under a heavy roof edge, with a ribbed steel awning. */
function whiteBays(w: Wall, high: number) {
  const { box, long, pavement, shop, window } = w, y = pavement(long / 2), WORN = as(0x5a4a3e);
  box('cream', -0.1, long + 0.1, high + 0.05, high + 0.52, 0, 0.85, BROWN); box('cream', 0, long, high - 0.75, high + 0.05, 0, 0.3, WORN); box('cream', 0, long, high - 1.5, high - 0.9, 0, 0.14, BROWN);
  for (let s = 0.35; s < long; s += 0.9) box('cream', s, s + 0.2, high - 0.75, high + 0.05, 0, 0.62, BROWN);
  const A = y + 5, B = y + 8.1;
  for (const m of [2.6, 8.2]) { bay(w, m, y + 4.25, y + 10.2, [[A, A + 1.65], [B, B + 1.65]], { wide: 1.75, mid: 1, tint: WORN, trim: BROWN }); for (const v of [y + 4.45, y + 7.25]) box('cream', m - 0.8, m + 0.8, v, v + 0.4, 0.6, 0.76, BROWN); }
  for (const a of [A, B]) { window(5, 5.9, a - 0.05, a + 1.65, { n: 1, up: 0.5, frame: PALE }); box('cream', 4.85, 6.05, a - 0.25, a - 0.08, 0, 0.18, WORN); box('cream', 5.33, 5.57, a + 1.72, a + 2.05, 0, 0.12, BROWN); }
  field(w, 0, long, -0.4, y + 4, as(0x2b2422), 0.06);
  w.awning(0, 3.7, 3.85, 2.9, 1.25, as(0xa9adb0, 'ribs'), { y, tone: 'ribs', flap: 0.12 }); w.awning(3.7, 6.3, 3.85, 2.9, 1.25, as(0x4a3230), { y, flap: 0.12 }); w.awning(6.3, 9.2, 3.85, 2.9, 1.25, as(0xa9adb0, 'ribs'), { y, tone: 'ribs', flap: 0.12 });
  shop(0.3, 3.1, 2.8, { n: 2, sill: 0.45, strip: 0, d: 0.1 }); shop(3.2, 4.2, 2.8, { n: 1, door: 0, strip: 0.3, d: 0.08 }); shop(4.3, 9, 2.8, { n: 4, sill: 0.45, strip: 0, d: 0.1 }); box('cream', 9.2, long, y + 2.9, y + 4, 0, 0.12, as(0x9d998e)); shop(9.4, 10.3, 2.7, { n: 1, door: 0, strip: 0.4, d: 0.1 }); shop(10.5, long - 0.1, 2.7, { n: 1, sill: 0.6, strip: 0, d: 0.1 });
}
/** The red shop: black ribs with one big white board over red walls. */
function redShop(w: Wall, high: number) {
  const { box, long, pavement, shop } = w, y = pavement(long / 2);
  box('ribs', 0, long, y + 4, high + 0.3, 0, 0.12, as(0x2b2f35, 'ribs')); for (let s = 0; s < long - 0.05; s += 0.4) box('cream', s, Math.min(long, s + 0.2), high + 0.3, high + 0.5, 0, 0.34, as(0xa86a35)); box('cream', 0, long, high + 0.3, high + 0.49, 0, 0.32, as(0x4c5a44));
  box('cream', 0.7, long - 0.7, y + 4.35, y + 6.75, 0.1, 0.42, as(0xd9d7d0)); field(w, 0, long, y + 3.15, y + 4, NIGHT, 0.2); field(w, 0, long, -0.4, y + 3.15, RED, 0.08); box('cream', 3.5, 6, y + 2.92, y + 3.12, 0, 0.12, as(0xc7594c));
  shop(0.8, 3.9, 2.8, { n: 3, sill: 1.15, strip: 0, frame: WHITE, base: RED, d: 0.12 }); shop(4.1, 5.8, 2.8, { n: 2, door: 0, strip: 0.3, frame: PALE, d: 0.12 }); shop(6, 9.2, 2.8, { n: 2, sill: 1.15, strip: 0, frame: WHITE, base: RED, d: 0.12 });
}
const BAY_RED = as(0x86303a);
/** The brick corner at East 1st: three floors, red bays, one of them round the corner, and two shops under a dark red board. */
function redBays(w: Wall, high: number) {
  const { box, long, pavement, shop, window, table } = w, y = pavement(long / 2), A = y + 4.85, B = y + 7.85;
  box('cream', -0.8, long, high + 0.02, high + 0.52, 0, 1, BAY_RED); box('cream', 0, long, high - 0.65, high + 0.02, 0, 0.4, BAY_RED); for (let s = 0.4; s < long; s += 0.55) box('cream', s, s + 0.16, high - 0.45, high + 0.02, 0, 0.8, BAY_RED);
  bay(w, 7.2, y + 3.85, high - 0.6, [[A, A + 1.55], [B, B + 1.55]], { wide: 1.6, tint: BAY_RED, frame: DARK });
  // The bay on the corner looks both ways.
  const line = (e: number) => [[2 + e, 0], [1.35 + e, 0.75 + e], [-0.1 - e, 0.75 + e], [-0.75 - e, 0.1 + e], [-0.75 - e, -1.4 - e], [0, -2.05 - e]];
  slab(w, line(0), y + 3.85, high, BAY_RED); for (const v of [y + 3.8, A - 0.25, A + 1.72, B - 0.25, B + 1.72, high - 0.1]) slab(w, line(0.12), v, v + 0.13, BAY_RED); slab(w, line(0.35), high + 0.02, high + 0.52, BAY_RED);
  for (const a of [A, B]) {
    window(0.12, 1.15, a, a + 1.55, { n: 1, frame: DARK, up: 0.35, d: 0.79 });
    for (const [p, q] of [[[-0.2, 0.7], [-0.68, 0.22]], [[-0.78, -0.1], [-0.78, -1.2]], [[1.45, 0.68], [1.88, 0.18]]]) { slant(w, p, q, a - 0.05, a + 1.6, 'cream', DARK); const n = [q[1] - p[1], p[0] - q[0]], l = Math.hypot(n[0], n[1]) * (p[0] > 1 ? -1 : 1), by = [n[0] / l * 0.04, n[1] / l * 0.04]; slant(w, [p[0] + by[0] + (q[0] - p[0]) * 0.1, p[1] + by[1] + (q[1] - p[1]) * 0.1], [q[0] + by[0] - (q[0] - p[0]) * 0.1, q[1] + by[1] - (q[1] - p[1]) * 0.1], a, a + 1.55, 'glass'); }
    window(3.4, 4.7, a, a + 1.6, { n: 2, frame: DARK, up: 0.35 }); box('cream', 3.2, 4.9, a - 0.25, a - 0.08, 0, 0.15, PALE);
  }
  field(w, 0, long, y + 2.85, y + 3.8, WINE, 0.28); box('cream', 0, long, y + 3.7, y + 3.86, 0, 0.42, BAY_RED); box('cream', 0, long, y + 2.62, y + 2.85, 0, 0.36, NIGHT);
  field(w, 0, long, -0.4, y + 2.62, NIGHT, 0.05); shop(0.2, 1.1, 2.55, { n: 1, door: 0, strip: 0, frame: RED, d: 0.1 }); shop(1.3, 5, 2.55, { n: 3, sill: 0.6, strip: 0, base: RED, d: 0.1 }); shop(5.5, 6.4, 2.55, { n: 1, door: 0, strip: 0, d: 0.1 }); shop(6.6, long - 0.2, 2.55, { n: 2, sill: 0.35, strip: 0, d: 0.1 });
  for (const s of [2, 3.8]) table(s, 0.75, as(0x9b3030));
}
/** Its side on East 1st. */
function redSide(w: Wall, high: number) {
  const { box, long, floor, shop, window } = w, y = floor(long - 3, 0);
  box('cream', 0, long, high + 0.02, high + 0.52, 0, 0.7, BAY_RED); box('cream', 0, long, high - 0.55, high + 0.02, 0, 0.25, BAY_RED);
  for (let i = 0; i < 6; i++) for (const a of [y + 4.85, y + 7.85]) { const s = 1.8 + i * (long - 5) / 5.4; window(s - 0.55, s + 0.55, a, a + 1.6, { n: 1, up: 0.4, frame: DARK }); box('cream', s - 0.7, s + 0.7, a - 0.24, a - 0.08, 0, 0.12, PALE); }
  field(w, long - 7, long, y + 2.85, y + 3.8, WINE, 0.2); field(w, long - 7, long, -1, y + 2.85, NIGHT, 0.05); shop(long - 6.6, long - 0.4, 2.55, { n: 5, sill: 0.6, strip: 0, base: RED, d: 0.1 }); box('cream', 1.4, 2.4, y - 0.4, y + 2.1, 0, 0.06, DARK);
}

const FLAX = as(0xb3a88f), FOOTING = as(0x85827a);
/** The low corner at East 1st: pale piers with high windows in two rows, on a foot of grey stone. */
function brickCorner(w: Wall, high: number) {
  const { box, long, pavement, shop, window } = w, y = pavement(long / 2);
  field(w, 0, long, -0.4, y + 0.95, FOOTING, 0.08); box('cream', 0, long, high + 0.35, high + 0.52, 0, 0.1, as(0x6d6a62)); box('brick', long - 0.45, long, -0.4, high + 0.4, 0, 0.1, as(0xa07c55, 'brick'));
  for (const s of [0.9, 3.5]) { window(s, s + 1.9, y + 1.15, y + 2.85, { n: 2, frame: DARK, share: 0.8 }); window(s, s + 1.9, y + 3.6, y + 5.2, { n: 2, frame: PALE }); }
  shop(6, 8.1, 2.7, { n: 2, door: 0, strip: 0.35, frame: PALE, d: 0.1 }); window(6, 8.1, y + 3.6, y + 5.2, { n: 2, frame: PALE });
  box('cream', 0.6, long - 0.5, y + 3.05, y + 3.32, 0, 0.14, as(0xc79a35));
}
/** Its side on East 1st: tan brick at the corner, then a row of tall windows between piers. */
function brickCornerSide(w: Wall, high: number) {
  const { box, long, floor, window } = w, y = floor(4, 0), n = 6, step = (long - 3.4) / n;
  box('brick', 0, 2.8, -1, high + 0.4, 0, 0.1, as(0xa07c55, 'brick')); box('brick', 2.8, long, -1, y + 0.9, 0, 0.09, as(0xa07c55, 'brick')); box('cream', 0, long, high + 0.35, high + 0.52, 0, 0.12, as(0x6d6a62));
  for (let i = 0; i < n; i++) { const a = 3.3 + i * step; window(a, a + step - 1, y + 1.1, y + 5, { n: 3, frame: PALE, up: 0.55 }); box('cream', a + step - 0.8, a + step - 0.2, -1, high + 0.2, 0, 0.18, as(0xc2b9a2)); }
}
/** The low white house: upright strips on rough plaster, a wide black awning, and a foot of brown stone. */
function stoneFoot(w: Wall, high: number) {
  const { box, long, pavement, shop } = w, y = pavement(long / 2), STONE = as(0x8c7259, 'brick');
  for (let s = 0.05; s < long; s += (long - 0.4) / 7) box('cream', s, s + 0.32, y + 3.4, high + 0.3, 0, 0.07, as(0xc3c0b2)); box('cream', -0.05, long + 0.05, high + 0.3, high + 0.52, 0, 0.14, PALE);
  field(w, 0, long, -0.4, y + 2.9, as(0xb9b6ab), 0.04); field(w, 1.75, 4.9, -0.4, y + 2.75, as(0x35302b), 0.05);
  shop(0.15, 1.65, 2.75, { n: 1, sill: 0.85, strip: 0, frame: WHITE, d: 0.1 }); shop(2.7, 3.9, 2.65, { n: 1, door: 0, strip: 0.35, frame: PALE, d: 0.09 }); shop(4.95, long - 0.1, 2.75, { n: 2, sill: 0.85, strip: 0, frame: WHITE, d: 0.1 });
  for (const [a, b] of [[0.1, 1.7], [4.9, long - 0.05]]) box('brick', a, b, y - 0.4, y + 0.8, 0, 0.18, STONE);
  w.barrel(-0.1, long + 0.1, 4.15, 2.85, 1.25, as(0x2b2d30), { face: 0.3, y, flap: as(0x2b2d30) });
}
/** The grey house with green wood: a roof edge on brackets, two wide windows, a green ledge, and one white and one red shop behind black grilles. */
function tealTrim(w: Wall, high: number) {
  const { box, run, long, pavement, shop, window } = w, y = pavement(long / 2), LIGHT = as(0x7fb09c);
  run('cream', [[0, high + 0.5], [0.95, high + 0.4], [0.95, high + 0.15], [0.12, high - 0.6], [0, high - 0.6]], 0, long, TEAL);
  for (let s = 0.55; s < long - 0.3; s += 0.52) box('cream', s, s + 0.14, high - 0.45, high + 0.1, 0, 0.62, LIGHT); for (const s of [0, long / 2 - 0.2, long - 0.4]) { box('cream', s, s + 0.4, high - 0.95, high + 0.55, 0, 0.55, TEAL); box('cream', s - 0.04, s + 0.44, high - 0.1, high + 0.58, 0, 1.05, TEAL); }
  for (const m of [2.35, 7.3]) { slab(w, [[m - 1.45, 0], [m - 0.75, 0.2], [m + 0.75, 0.2], [m + 1.45, 0]], y + 4.85, y + 6.95, LIGHT); window(m - 0.62, m + 0.62, y + 5.1, y + 6.75, { n: 1, up: 0.55, frame: DARK, wide: 0.05, d: 0.24 }); for (const k of [-1, 1]) window(m + k * 1.05 - 0.24, m + k * 1.05 + 0.24, y + 5.1, y + 6.75, { n: 1, up: 0.55, frame: DARK, wide: 0.05, d: 0.16 }); box('cream', m - 1.55, m + 1.55, y + 4.72, y + 4.87, 0, 0.32, LIGHT); }
  run('cream', [[0, y + 4.3], [0.7, y + 4.15], [0.7, y + 3.95], [0.15, y + 3.55], [0, y + 3.55]], -0.05, long + 0.05, TEAL); for (const s of [1.6, 3, 6.6, 8]) box('cream', s, s + 0.35, y + 3.6, y + 3.95, 0, 0.5, TEAL);
  field(w, 0, 4.5, -0.4, y + 3.55, as(0xc6c3b8), 0.05); field(w, 4.5, 5.55, -0.4, y + 3.55, as(0x322c29), 0.03); field(w, 5.55, long, -0.4, y + 3.55, as(0x9b2f2a), 0.05);
  shop(0.45, 4.1, 2.8, { n: 3, door: 2, strip: 0, d: 0.08 }); shop(4.65, 5.4, 2.9, { n: 1, door: 0, strip: 0.5, d: 0.06 }); shop(6, 9.2, 2.5, { n: 3, door: 0, strip: 0, d: 0.08 });
  grille(w, 0.55, 4, y + 0.05, y + 2.6, 0.22); grille(w, 6.1, 9.1, y + 0.05, y + 2.4, 0.22);
  box('cream', 5.8, long - 0.15, y + 3.05, y + 3.5, 0, 0.14, as(0xb5453b)); box('cream', 5.9, long - 0.1, y + 2.5, y + 3, 0, 0.3, as(0xc5c1cf));
}
/** The green stalls: old white boards, a big green awning with a second one under it, and fruit on tables on the pavement. */
function greenStalls(w: Wall, high: number) {
  const { box, run, long, pavement, shop } = w, y = pavement(long / 2), GREEN = as(0x2d7a64), CAP = as(0x4c5a68);
  box('cream', 0, 2.2, high + 0.3, high + 0.5, 0, 0.16, CAP); box('cream', 2.2, long - 2.2, high + 0.3, high + 0.72, -0.2, 0.16, CAP); box('cream', long - 2.2, long, high + 0.3, high + 0.5, 0, 0.16, CAP);
  field(w, 0, long, -0.4, y + 3, as(0x33302b), 0.03); shop(2.2, 4, 2.7, { n: 2, strip: 0, sill: 0.8, frame: as(0x4f6a4a), d: 0.07 }); shop(4.4, 6.2, 2.7, { n: 2, door: 1, strip: 0.4, frame: as(0x4f6a4a), d: 0.07 });
  for (const s of [0, long - 0.6]) box('brick', s, s + 0.6, -0.4, y + 3, 0, 0.16, as(0xa39e94, 'brick'));
  w.hood(-0.1, long + 0.1, 5.2, 3, 1.75, GREEN, { face: 0.72, y });
  for (const [a, b] of [[-0.15, 6.1], [6.35, long + 0.2]]) run('cream', [[0.6, y + 3.02], [2.35, y + 2.72], [2.35, y + 2.5], [2.31, y + 2.5], [2.31, y + 2.66], [0.6, y + 2.96]], a, b, as(0x3c8c76));
  fruit(w, 0.8, 4.2, 0.25, 4); fruit(w, 6.6, long - 0.7, 0.25, 4); fruit(w, 4.4, 5.6, 1, 2); for (const s of [3.4, 3.9]) for (const v of [0, 0.36, 0.72]) box('cream', s, s + 0.44, y + v, y + v + 0.33, 1.72, 2.1, as(0xc9b22e));
}
/** The black house under dark tiles: a green awning over folding doors, and a black one over five windows. */
function blackTiles(w: Wall, high: number) {
  const { box, run, long, pavement, shop, awning } = w, y = pavement(long / 2);
  run('ribs', [[0, high + 0.52], [0.12, high + 0.52], [0.6, y + 4.95], [0.6, y + 4.75], [0, y + 4.75]], 0.1, long - 0.1, as(0x2b3242, 'ribs')); box('brick', 0, 0.4, -0.4, high + 0.55, 0, 0.3, as(0x2b2b2d, 'brick')); box('brick', long - 0.4, long, -0.4, high + 0.55, 0, 0.3, as(0x2b2b2d, 'brick'));
  for (const v of [0.35, 0.75, 1.15]) box('cream', 0.4, long - 0.4, y + 4.72 + v, y + 4.75 + v, 0, 0.62 - v * 0.33, as(0x232a38));
  field(w, 0.4, long - 0.4, -0.4, y + 4.75, NIGHT, 0.05); box('cream', 6.4, 9.3, y + 3.75, y + 4.6, 0, 0.1, as(0x8f7a4a)); box('cream', 6.44, 9.26, y + 3.79, y + 4.56, 0, 0.115, as(0x2c2a28));
  shop(0.7, 3.9, 2.75, { n: 4, sill: 0.75, strip: 0, d: 0.1 }); shop(4.2, 5.5, 2.85, { n: 2, door: 1, strip: 0.35, d: 0.07 }); shop(5.8, long - 0.45, 2.85, { n: 5, sill: 0.75, strip: 0, d: 0.1 });
  awning(0.1, 4, 3.55, 2.65, 1.2, as(0x6c8552), { y, flap: 0.18 }); awning(5.9, long - 0.1, 3.5, 2.95, 1.05, as(0x26272a), { y, flap: 0.12 });
}
/** The tall white brick house: two high bays with blue lines, over a shop with a row of small panes and a white folding grille. */
function blueBays(w: Wall, high: number) {
  const { box, long, pavement, shop, window } = w, y = pavement(long / 2), GREY = as(0x77756d), A = y + 5.85, B = y + 9;
  box('cream', -0.1, long + 0.1, high + 0.1, high + 0.52, 0, 0.95, BLUE); box('cream', 0, long, high - 0.65, high + 0.1, 0, 0.3, as(0x9b9a92)); for (let s = 0.2; s < long; s += 0.42) box('cream', s, s + 0.17, high - 0.25, high + 0.1, 0, 0.7, as(0x9b9a92)); for (const s of [0.1, long / 2 - 0.15, long - 0.4]) box('cream', s, s + 0.3, high - 0.9, high + 0.1, 0, 0.85, GREY);
  for (const m of [2, long - 2]) {
    bay(w, m, y + 5.35, high - 0.7, [[A, A + 1.85], [B, B + 1.85]], { wide: 1.6, mid: 0.85, tint: as(0xc4c1b6), trim: BLUE });
    for (const k of [-1, 1]) box('cream', m + k * 0.86 - 0.06, m + k * 0.86 + 0.06, y + 5.35, high - 0.7, 0.6, 0.76, BLUE); for (const v of [A + 2.15, B + 2.1]) box('cream', m - 0.62, m + 0.62, v, v + 0.65, 0.65, 0.73, as(0xa9a79c));
  }
  for (const a of [A, B]) { box('cream', long / 2 - 0.95, long / 2 + 0.95, a - 0.85, a + 1.95, 0, 0.06, BLUE); window(long / 2 - 0.75, long / 2 + 0.75, a, a + 1.75, { n: 2, up: 0.45, d: 0.09 }); box('cream', long / 2 - 0.62, long / 2 + 0.62, a - 0.7, a - 0.18, 0, 0.09, as(0xc4c1b6)); }
  box('cream', 0, long, y + 4.3, y + 5.35, 0, 0.3, GREY); box('cream', 0, long, y + 5.2, y + 5.4, 0, 0.55, GREY); for (let s = 0.7; s < long; s += 1.4) box('cream', s, s + 0.9, y + 4.65, y + 5.05, 0.3, 0.33, as(0x67655e));
  field(w, 0.5, long - 0.5, -0.4, y + 4.3, NIGHT, 0.04); window(0.6, long - 0.7, y + 3.4, y + 4.15, { n: 11, frame: as(0x3a332d), share: 0.2 }); box('cream', 0.5, long - 0.5, y + 3.12, y + 3.3, 0, 0.16, as(0x74402e));
  shop(0.7, 3.3, 3.05, { n: 2, sill: 0.75, strip: 0, d: 0.12 }); shop(3.6, 5.6, 3.05, { n: 2, door: 0, strip: 0.4, d: 0.05 }); shop(5.9, 8.4, 3.05, { n: 2, sill: 0.75, strip: 0, d: 0.12 }); shop(8.5, long - 0.55, 2.7, { n: 1, door: 0, strip: 0.4, frame: PALE, d: 0.06 });
  grille(w, 3.4, 5.8, y + 0.05, y + 2.2, 0.24, WHITE, 0.24);
}
/** The brick house on a blue street floor: two rows of white windows, a red door and a black one. */
function blueFoot(w: Wall, high: number) {
  const { box, long, pavement, shop, window } = w, y = pavement(long / 2), LOW = as(0xa7b4c2), TOPPED = as(0x2c3c5c);
  box('cream', -0.05, long + 0.05, high + 0.12, high + 0.52, 0, 0.55, as(0x3c4048)); box('cream', 0, long, high - 0.5, high - 0.35, 0, 0.1, PALE);
  for (const a of [y + 5.3, y + 8.4]) for (const s of [1.5, 3.75, 6, 8.25]) { window(s - 0.6, s + 0.6, a, a + 1.5, { n: 2 }); box('cream', s - 0.75, s + 0.75, a - 0.22, a - 0.08, 0, 0.14, PALE); }
  field(w, 0, long, y + 2.75, y + 4.55, TOPPED, 0.1); box('cream', 0, long, y + 4.55, y + 4.75, 0, 0.35, as(0x222c42)); for (let s = 0.15; s < long; s += 0.36) box('cream', s, s + 0.16, y + 4.36, y + 4.56, 0, 0.26, as(0x222c42));
  field(w, 0, long, -0.4, y + 2.75, LOW, 0.07); field(w, 0, 0.35, -0.4, y + 2.75, TOPPED, 0.1); field(w, long - 0.35, long, -0.4, y + 2.75, TOPPED, 0.1);
  window(0.7, 2.9, y + 0.5, y + 2.6, { n: 4, frame: NIGHT, up: 0.5, share: 0.8, d: 0.1 }); shop(4.2, 5.2, 2.35, { n: 1, door: 0, strip: 0, frame: PALE, d: 0.09 }); box('cream', 4.3, 5.1, y + 0.05, y + 2.15, 0, 0.2, as(0x9c2f42)); window(6, 7.8, y + 0.75, y + 2.45, { n: 3, frame: NIGHT, share: 0.8, d: 0.1 }); box('cream', 8.35, 9.3, y, y + 2.35, 0, 0.12, PALE); box('cream', 8.42, 9.23, y + 0.03, y + 2.27, 0, 0.16, NIGHT);
  for (const s of [3.6, 5.6, 8.1]) box('cream', s - 0.07, s + 0.07, y + 2.8, y + 3.05, 0, 0.3, DARK);
}
const LAWN = as(0x2d8442);
/** The corner market at Graveley: a deep porch under a huge round green awning. A fence with plain cloths stands before the shut front. */
function greenBarrel(w: Wall, high: number) {
  const { box, long, pavement, barrel, shop } = w, y = pavement(long / 2);
  barrel(0, long - 0.1, 4.9, 2.75, 2.35, LAWN, { face: 0.25, y, flap: as(0x25703a) });
  // The awning goes round the corner.
  const top = y + 3, curve = [new Vector2(2.3, y + 2.5), new Vector2(2.35, y + 2.75), ...Array.from({ length: 7 }, (_, i) => new Vector2(2.35 * Math.cos(Math.PI / 2 * i / 6), top + 1.9 * Math.sin(Math.PI / 2 * i / 6)))];
  w.put(new LatheGeometry(curve, 10, -Math.PI / 2, Math.PI / 2), 'cream', LAWN); edge(w, high, as(0x5a5f63), 0.15);
  field(w, 0, long, -0.4, y + 2.9, as(0x5c5f61), 0.03); shop(0.5, 3.6, 2.6, { n: 3, sill: 0.6, strip: 0.5, d: 0.07 }); shop(3.9, 5.6, 2.6, { n: 2, door: 0, strip: 0.5, d: 0.07 }); shop(5.9, long - 0.4, 2.6, { n: 3, sill: 0.6, strip: 0.5, d: 0.07 });
  const f = w.floor(2, 2);
  for (const [a, b, tint] of [[-1.9, -0.1, 0xa5313a], [0, 1.8, 0x7d6048], [1.95, 3.75, 0x2c5f3e], [3.85, 5.65, 0x4d3b31], [5.8, 7.2, 0x2c5f3e], [7.3, 9.2, 0x8c5d4a]] as const) box('cream', a, b, f + 0.25, f + 1.9, 2.1, 2.13, as(tint));
  for (let s = -2; s <= 9.4; s += 1.9) box('cream', s - 0.03, s + 0.03, f - 0.1, f + 2.1, 2.04, 2.1, as(0x35507f)); box('cream', -2, 9.4, f + 2.02, f + 2.08, 2.04, 2.1, as(0x35507f));
  for (const s of [-2.2, 3.6, 9.2]) box('white', s, s + 0.1, y - 0.2, y + 2.8, 2.18, 2.28, WHITE);
}
/** Its side on Graveley, under the same awning. */
function greenBarrelSide(w: Wall, high: number) {
  const { box, long, floor, barrel, shop } = w, y = floor(long - 4, 0), from = long - 11;
  barrel(from, long, 4.9, 2.75, 2.35, LAWN, { face: 0.25, y, flap: as(0x25703a) }); edge(w, high, as(0x5a5f63), 0.15);
  field(w, 0, from, -1, high + 0.3, as(0x8d5b3f), 0.03); field(w, from, long, -1, y + 2.9, as(0x5c5f61), 0.03); shop(from + 1, long - 1, 2.6, { n: 6, sill: 0.6, strip: 0.5, d: 0.07 });
  sides(w, high, 5, [y + 1.2], 1.1, 1.3, DARK); for (const s of [from + 0.2, from + 5.5]) box('white', s, s + 0.1, y - 0.6, y + 2.8, 2.18, 2.28, WHITE);
}

/** The houses on the Drive. */
export const HOUSES3: House[] = [
  { at: AT.roundAwnings, tone: 'cream', tint: as(0x8a8274), front: roundAwnings, south: roundSide },
  { at: AT.yellowTiles, tone: 'cream', tint: as(0xb5842b), front: yellowTiles },
  { at: AT.brickPair, tone: 'brick', tint: as(0x9a8160, 'brick'), front: brickPair, south: (w, h) => sides(w, h, 4, [h - 2.9], 1.4, 0.9), north: (w, h) => sides(w, h, 4, [h - 2.9], 1.4, 0.9) },
  { at: AT.redHood, tone: 'cream', tint: as(0x7b725e), front: redHood },
  { at: AT.bank, tone: 'cream', tint: as(0x8f887b), front: bank, north: bankSide },
  { at: AT.centre, tone: 'cream', tint: PLASTER, front: centre, south: centreSide('end'), north: centreSide('start') },
  { at: AT.sageCorner, tone: 'brick', tint: as(0x7d8c84, 'brick'), front: sageCorner, south: sageSide, north: (w, h) => sides(w, h, 3, [h - 2.8], 1.5, 0.9, LEAD) },
  { at: AT.blackLow, tone: 'cream', tint: as(0x55534f), front: blackLow },
  { at: AT.greenMarket, tone: 'cream', tint: as(0x979389), front: greenMarket, south: (w, h) => sides(w, h, 4, [h - 3], 1, 1.8) },
  { at: AT.whiteBays, tone: 'brick', tint: as(0xc9c5ba, 'brick'), front: whiteBays, south: (w, h) => sides(w, h, 5, [h - 3.6], 1.5, 0.9), north: (w, h) => { field(w, 0, w.long, h - 4.4, h + 0.4, as(0x6b2a2b), 0.02); sides(w, h, 5, [h - 3.6], 1.5, 0.9); } },
  { at: AT.redShop, tone: 'cream', tint: as(0x3a3c40), front: redShop },
  { at: AT.redBays, tone: 'brick', tint: as(0x92704f, 'brick'), front: redBays, north: redSide, south: (w, h) => sides(w, h, 4, [h - 3.6], 1.5, 0.9, DARK) },
  { at: AT.brickCorner, tone: 'cream', tint: FLAX, front: brickCorner, south: brickCornerSide },
  { at: AT.stoneFoot, tone: 'cream', tint: as(0xaeab9e), front: stoneFoot },
  { at: AT.tealTrim, tone: 'cream', tint: as(0x74726c), front: tealTrim, north: (w, h) => field(w, 0, w.long, h - 3, h + 0.4, as(0x9ba09f), 0.02) },
  { at: AT.greenStalls, tone: 'white', tint: as(0xc7c4ba, 'white'), front: greenStalls },
  { at: AT.blackTiles, tone: 'cream', tint: as(0x2c2c2f), front: blackTiles },
  { at: AT.blueBays, tone: 'brick', tint: as(0xc6c3b8, 'brick'), front: blueBays, south: (w, h) => sides(w, h, 5, [h - 6.6, h - 3.4], 1.5, 0.9) },
  { at: AT.blueFoot, tone: 'brick', tint: as(0x97795a, 'brick'), front: blueFoot, north: (w, h) => { field(w, 0, w.long, 0, h + 0.46, as(0x6c7480), 0.03); sides(w, h, 5, [h - 6, h - 3], 1.3, 0.9); } },
  { at: AT.greenBarrel, tone: 'cream', tint: as(0x7a7c7a), front: greenBarrel, north: greenBarrelSide },
];
