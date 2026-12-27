// The shopping centre on the corner, after Street View: a tall green-blue glass wall, a blue band, dark red canopies, a roof of three teeth, a metal stair tower. No name.
import { BoxGeometry, Color } from 'three';
import { at, CANOPY, END, FOOT, GREY, HALL, LOWS, quad, RAW, TEETH, TOWER } from '../centre.ts';
import { street } from '../dims.ts';
import { BUILDINGS } from '../map.ts';
import { PARTS } from './grey.ts';
import type { Tone } from './grey.ts';
import { body, onWall } from './shapes.ts';

type Wall = ReturnType<typeof onWall>;
// The tints: blue and teal glass, green panels between the panes, dark red steel, bright metal, and rooms with a light.
const SKY = new Color(1.7, 2.6, 3.4), TEAL = new Color(1.5, 2.6, 2.8), PALE = new Color(2.3, 3.6, 3.5), SPAN = new Color(2.3, 1.6, 1.8), RED = new Color(1.05, 0.55, 0.62), BAND = new Color(0.95, 0.95, 1.5), METAL = new Color(1.0, 0.9, 0.95), CURTAIN = new Color(1.9, 1.9, 1.8), ROOM = new Color(1.5, 1.75, 2.1);
const LIT = [new Color(1, 1, 1), new Color(0.95, 1.12, 1.35), new Color(0.75, 0.7, 0.62), new Color(0.4, 0.36, 0.3)];
const DOWN = -1.4;
/** The same share for the same place, 0 to 1. */
const chance = (a: number, b: number) => { const r = Math.sin(a * 37.7 + b * 78.2) * 43758.5; return r - Math.floor(r); };
/** A pane of coloured glass, each a little lighter or darker. In this share of them the ceiling lamps of a room show at the top. */
function office({ box }: Wall, s0: number, s1: number, y0: number, y1: number, d: number, tint: Color, share = 0.5) {
  const h = chance(s0 + d, y0), high = Math.min(0.5, (y1 - y0) * 0.24);
  box('glass', s0, s1, y0, y1, d - 0.05, d, tint.clone().multiplyScalar(0.82 + 0.36 * chance(y0, s0)));
  if (h < share) box('glow', s0, s1, y1 - high, y1, d - 0.05, d + 0.01, ROOM);
}
/** A pane of a shop. This share of them has a light behind it. */
function pane({ box }: Wall, s0: number, s1: number, y0: number, y1: number, d: number, share: number, tint: Color) {
  const h = chance(s0 + d, y0);
  if (h < share) box('glow', s0, s1, y0, y1, d - 0.05, d, LIT[Math.floor(h / share * LIT.length)]); else box('glass', s0, s1, y0, y1, d - 0.05, d, tint);
}
/** A shop window: panes in a dark frame over a low wall. A door goes down to the pavement. */
function shop(w: Wall, s0: number, s1: number, y0: number, y1: number, d: number, n = Math.max(1, Math.round((s1 - s0) / 1.45))) {
  const step = (s1 - s0) / n;
  w.box('black', s0, s1, y0, y1, d - 0.08, d);
  for (let i = 0; i < n; i++) pane(w, s0 + i * step + 0.05, s0 + (i + 1) * step - 0.05, y0 + 0.06, y1 - 0.06, d + 0.03, 0.8, CURTAIN);
}
/** A thin canopy of dark red steel: an edge, slats, and an arm about every 2 m. */
function canopy({ box }: Wall, s0: number, s1: number, back = 0) {
  const { y, thick, out } = CANOPY, n = Math.round((s1 - s0) / 2);
  box('sign', s0, s1, y, y + thick, out - 0.08, out, RED);
  box('sign', s0, s1, y + thick - 0.05, y + thick, back, out, RED);
  for (let i = 0; i <= n; i++) { const s = s0 + 0.04 + (s1 - s0 - 0.08) * i / n; box('sign', s - 0.04, s + 0.04, y - 0.02, y + thick + 0.1, back, out - 0.04, RED); }
}
/** Joints between panels, at these places along the wall and at these heights. */
function joints({ box }: Wall, along: number[], up: number[], [s0, s1, y0, y1]: number[], d: number) {
  for (const s of along) box('black', s - 0.012, s + 0.012, y0, y1, d - 0.05, d + 0.006);
  for (const y of up) box('black', s0, s1, y - 0.012, y + 0.012, d - 0.05, d + 0.006);
}
const every = (a: number, b: number, step: number) => { const n = Math.max(1, Math.round((b - a) / step)); return Array.from({ length: n - 1 }, (_, i) => a + (b - a) * (i + 1) / n); };
/** Tells the distance field of a box between these metres west and south, and up to a height over the pavement. */
function solid(tone: Tone, w: number[], n: number[], top: number) {
  const [x, z] = at((w[0] + w[1]) / 2, (n[0] + n[1]) / 2), [far, near] = [at(1, 0), at(0, 0)], a = (w[1] - w[0]) / 2, b = (n[1] - n[0]) / 2;
  PARTS.known(tone, null, [{ lo: [x - a, FOOT + DOWN, z - b], hi: [x + a, FOOT + top, z + b], turn: Math.atan2(far[1] - near[1], far[0] - near[0]) }]);
}

/** The bodies and their roofs. */
function bodies() {
  const low = FOOT + DOWN, roof = (line: ReturnType<typeof quad>, top: number, edge: Tone) => { body(edge, line, FOOT + top, FOOT + top + 0.3, false); body('road', line.map(([x, z]) => { const m = line.reduce((s, p) => [s[0] + p[0] / line.length, s[1] + p[1] / line.length], [0, 0]), k = 0.25 / Math.hypot(x - m[0], z - m[1]); return [x + (m[0] - x) * k, z + (m[1] - z) * k]; }), FOOT + top + 0.26, FOOT + top + 0.31, false); };
  const drive = quad(LOWS.w, LOWS.n), grey = BUILDINGS[17].line, raw = quad(RAW.w, RAW.n);
  body('pale', drive, low, FOOT + LOWS.top); body('road', drive, FOOT + LOWS.top - 0.05, FOOT + LOWS.top + 0.03, false);
  body('pale', grey, low, FOOT + GREY.top); body('road', grey, FOOT + GREY.top - 0.05, FOOT + GREY.top + 0.03, false);
  body('slab', raw, low, FOOT + RAW.top); roof(raw, RAW.top, 'slab');
  // The floor under the corner's canopy, and before the stair tower.
  for (const line of [quad([0, HALL.w[0]], [0, LOWS.n[0]]), quad([0, TOWER.w[0]], TOWER.n)]) body('slab', line, (x, z) => street(x, z) - 0.6, (x, z) => street(x, z) + 0.02, false);
}
/** The hall with its teeth, and the stair tower with its slanted top. Both are metal. */
function metal() {
  const deep = HALL.w[1] - HALL.w[0], wall = onWall(at(HALL.w[0], HALL.n[1]), at(HALL.w[0], 0), FOOT), end = HALL.n[1], { long, count, top } = TEETH, start = end - long * count;
  const line = [[0, DOWN], [end, DOWN], [end, top]];
  for (let i = count - 1; i >= 0; i--) { line.push([start + i * long, HALL.top]); if (i) line.push([start + i * long, top]); }
  line.push([0, HALL.top]);
  solid('lilac', HALL.w, [0, end], HALL.top);
  for (let i = 0; i < count; i++) solid('lilac', HALL.w, [i * long, (i + 0.5) * long], (HALL.top + top) / 2 + 0.3);
  PARTS.into('big', () => wall.plate('lilac', line, -deep, 0, METAL));
  const rear = onWall(at(TOWER.w[0], TOWER.n[1]), at(TOWER.w[0], TOWER.n[0]), FOOT), wide = rear.long, knee = wide * 0.6;
  solid('lilac', TOWER.w, TOWER.n, TOWER.top);
  PARTS.into('big', () => rear.plate('lilac', [[0, DOWN], [wide, DOWN], [wide, TOWER.peak], [knee, TOWER.top], [0, TOWER.top]], TOWER.w[0] - TOWER.w[1], 0, METAL));
  body('road', quad([HALL.w[0] + 0.3, HALL.w[1] - 0.3], [long * count + 0.3, end]), FOOT + HALL.top - 0.05, FOOT + HALL.top + 0.05, false);
  PARTS.into('wire', () => {
    joints(wall, every(0, end, 1.77), [], [0, end, LOWS.top, HALL.top], 0);
    joints(wall, [], [8.8], [0, end, 0, 0], 0);
    for (let i = 0; i < count; i++) {
      const s0 = start + i * long, tip = (s: number) => HALL.top + (top - HALL.top) * (s - s0) / long;
      for (const s of every(s0, s0 + long, 1.77)) wall.box('black', s - 0.012, s + 0.012, HALL.top - 0.05, tip(s) - 0.02, -0.05, 0.006);
      // A pale edge follows each slope, and glass fills each steep side.
      wall.plate('zinc', [[s0, HALL.top], [s0 + long + 0.05, top], [s0 + long + 0.05, top + 0.1], [s0, HALL.top + 0.1]], -0.2, 0.05);
      wall.plate('steel', [[s0, HALL.top], [s0 + long, top], [s0 + long, top + 0.06], [s0, HALL.top + 0.06]], -deep, -0.2);
      if (i < count - 1) for (let k = 0; k < 8; k++) wall.box('glass', s0 + long, s0 + long + 0.04, HALL.top + 0.2, top - 0.15, -deep + 0.2 + k * 1.4, -deep + 1.5 + k * 1.4, SKY);
    }
    rear.plate('steel', [[0.2, TOWER.top], [knee, TOWER.top], [wide - 0.2, TOWER.peak - 0.05], [wide - 0.2, TOWER.peak + 0.01], [knee, TOWER.top + 0.06], [0.2, TOWER.top + 0.06]], TOWER.w[0] - TOWER.w[1] + 0.2, -0.2);
    joints(rear, every(0, wide, 1.45), [], [0, wide, 4.2, TOWER.top], 0);
    joints(rear, [], [5.9, 7.7, 9.5, 11.3], [0, wide, 0, 0], 0);
    for (const [s0, s1, y0, y1] of [[1.3, 2.6, 8.7, 10.1], [5.1, 5.8, 11.4, 12.1], [5.1, 5.8, 10, 10.7]]) { rear.box('zinc', s0 - 0.05, s1 + 0.05, y0 - 0.05, y1 + 0.05, -0.1, 0.03); rear.box('glass', s0, s1, y0, y1, -0.1, 0.05, SKY); }
    // Glass doors at the foot of the tower, under a canopy between the two fronts.
    shop(rear, 0.9, 3.1, 0.05, 3.1, 0.06, 2);
    rear.box('blue', 4.2, 6.6, 2.7, 3.4, 0, 0.08, BAND);
    canopy(rear, 0, wide);
  });
}
/** The glass wall on Broadway: green panels between three rows of panes, over the blue band and the bank's windows. */
function glassWall(w: Wall) {
  const [s0, s1] = HALL.w, top = TEETH.top, y0 = CANOPY.y + CANOPY.thick, { box } = w;
  box('zinc', s0, s1, y0, top - 0.02, 0, 0.1);
  // Six columns, then two past a double bar.
  const step = (s1 - s0 - 0.3) / 8, cols = Array.from({ length: 8 }, (_, i) => s0 + i * step + (i > 5 ? 0.3 : 0));
  for (const s of cols) {
    const a = s + 0.05, b = s + step - 0.05;
    for (const [lo, hi] of [[y0, 4.62], [7.5, 7.88], [9.08, 9.42], [10.72, top - 0.1]]) box('green', a, b, lo + 0.03, hi - 0.03, 0.05, 0.13, SPAN);
    for (const [lo, hi] of [[4.62, 7.5], [7.88, 9.08], [9.42, 10.72]]) office(w, a, b, lo + 0.03, hi - 0.03, 0.14, SKY);
  }
  // The bars stand out before the glass.
  for (const s of [...cols, s1 - 0.02]) box('zinc', s - 0.035, s + 0.035, y0, top, 0.05, 0.2);
  // A metal edge at the corner, and a concrete fin at the far end.
  box('lilac', s0 - 0.02, s0 + 0.22, y0, top + 0.05, -0.2, 0.26, METAL);
  box('zinc', s0, s1, top - 0.06, top + 0.08, -0.4, 0.24);
  box('pale', s1, s1 + 0.6, DOWN, top + 0.55, -0.6, 0.32);
  // The bank: a blue panel at each end, and windows between them.
  box('blue', s0, s1, 3.02, CANOPY.y, 0, 0.16, BAND);
  box('blue', s0, s0 + 0.75, DOWN, 3.02, 0, 0.16, BAND);
  box('blue', s1 - 2.3, s1, DOWN, 3.02, 0, 0.16, BAND);
  box('pale', s0 + 0.75, s1 - 2.3, DOWN, 0.42, 0, 0.12);
  shop(w, s0 + 0.75, s1 - 2.3, 0.42, 3.02, 0.08, 6);
}
/** The grey front beside the theatre: concrete panels over shops, and a deep doorway with two doors. */
function greyFront(w: Wall) {
  const [s0, s1] = GREY.w, { box } = w, high = GREY.top;
  box('pale', s0, s1, CANOPY.y, high, 0, 0.1);
  box('zinc', s0, s1, high - 0.02, high + 0.1, -0.3, 0.16);
  joints(w, [s0 + 1.35, s0 + 4.3, s0 + 4.8, s0 + 6.4, s0 + 9, s0 + 9.5], [4.8, 6.08], [s0, s1, CANOPY.y, high], 0.1);
  for (const [a, b] of [[0, 0.12], [1.5, 1.95], [4.2, 4.8], [9, 9.5], [s1 - s0 - 0.25, s1 - s0]]) box('pale', s0 + a, s0 + b, DOWN, CANOPY.y, 0, 0.18);
  box('pale', s0, s1, 3.05, CANOPY.y, 0, 0.12);
  shop(w, s0 + 0.12, s0 + 1.5, 0.1, 3.05, 0.06, 1);
  box('slab', s0 + 1.95, s0 + 4.2, 2.35, 3.2, 0, 0.16);
  for (const [a, b] of [[2.05, 3.02], [3.12, 4.1]]) box('cream', s0 + a, s0 + b, DOWN, 2.35, 0, 0.04);
  for (const [a, b] of [[4.8, 9], [9.5, s1 - s0 - 0.25]]) { shop(w, s0 + a, s0 + b, -0.4, 3.05, 0.06); box('white', s0 + a + 0.1, s0 + b - 0.1, 3.08, 3.66, 0.1, 0.17); }
}
/** The low front on the Drive: concrete piers, wide windows with a top row, a long blank board, and shops under the canopy. */
function drive(w: Wall, zero: number) {
  const { box } = w, s = (n: number) => zero - n, high = LOWS.top, piers = [34, 30, 24, 18, 11.8, 5.65, 3.2], half = 0.3;
  piers.forEach((n, i) => {
    box('pale', s(n) - half, s(n) + half, DOWN, high, 0, 0.16);
    const m = piers[i + 1];
    if (m === undefined) return;
    const a = s(n) + half, b = s(m) - half, cols = b - a > 3 ? 2 : 1, step = (b - a) / cols, bank = m < 19;
    box('zinc', a, b, 4.62, 7.02, 0, 0.03);
    for (let k = 0; k < cols; k++) {
      const p = a + k * step + 0.05, q = a + (k + 1) * step - 0.05, c = (p + q) / 2;
      office(w, p, q, 4.67, 6.06, 0.06, TEAL);
      for (const [lo, hi] of [[6.12, 6.52], [6.58, 6.97]]) for (const [u, v] of [[p, c - 0.03], [c + 0.03, q]]) box('glass', u, v, lo, hi, 0, 0.06, PALE);
    }
    box('pale', a, b, DOWN, 0.35, 0, 0.05);
    shop(w, a, b, 0.35, 3, 0.04);
    if (bank) box('blue', a, b, 3, CANOPY.y - 0.1, 0, 0.12, BAND); else box('white', a, b, 3.05, CANOPY.y - 0.15, 0, 0.1);
  });
  // A blue panel where the bank ends.
  box('blue', s(18) + half, s(18) + half + 1.7, DOWN, 3.02, 0, 0.14, BAND);
  box('pale', s(34.3), s(2.9), 7.02, high + 0.25, -0.25, 0.1);
  box('pale', s(34.3), s(2.9), 4.05, 4.62, 0, 0.1);
  joints(w, piers.slice(1, -1).flatMap(n => [s(n) - half, s(n) + half]), [], [0, 0, 7.02, high + 0.25], 0.1);
  box('white', s(17.2), s(3), 7.62, 8.2, 0.05, 0.24);
  // The front ends in a pier with a view into the corner.
  const end = onWall(at(0, LOWS.n[0]), at(HALL.w[0], LOWS.n[0]), FOOT);
  end.box('pale', 0, 0.6, DOWN, high, -0.1, 0.03);
  end.box('blue', 0.12, 0.62, 4.5, 6.9, 0, 0.12, BAND);
  shop(end, 0.75, 2.6, 0.15, 3.6, 0.04, 1);
  const door = onWall(at(HALL.w[0], LOWS.n[0]), at(HALL.w[0], 0), FOOT);
  shop(door, 0.15, 2.1, 0.05, 2.75, 0.06, 2);
  door.box('black', 0.15, 2.1, 2.8, 3.6, 0, 0.05);
  joints(door, [1.45], [5.2, 7], [0, door.long, CANOPY.y, LOWS.top], 0);
}
/** The raw concrete part at the block's edge, with one tall blue window. */
function rawFront(w: Wall, zero: number) {
  const s = (n: number) => zero - n, { box } = w, last = s(END) + 0.15;
  joints(w, [s(44.6), s(47)].filter(v => v > last), [2.9, 5.2, 7.5, 9.8], [last, s(43), DOWN, RAW.top], 0);
  const a = Math.max(last, s(48.6)), b = s(45.5);
  if (b - a < 1) return;
  box('zinc', a, b, 2.2, 10.7, -0.1, 0.03);
  const n = b - a > 2.4 ? 2 : 1, step = (b - a) / n;
  for (let k = 0; k < n; k++) for (let y = 0; y < 5; y++) office(w, a + k * step + 0.05, a + (k + 1) * step - 0.05, 2.27 + y * 1.69, 3.86 + y * 1.69, 0.06, SKY);
}
/** Builds the centre. */
export function centre() {
  bodies();
  metal();
  const north = onWall(at(0, 0), at(GREY.w[1], 0), FOOT), zero = END, east = onWall(at(0, zero), at(0, 0), FOOT);
  PARTS.into('wire', () => {
    glassWall(north);
    greyFront(north);
    drive(east, zero);
    rawFront(east, zero);
    canopy(north, -CANOPY.out, HALL.w[1], 0.1);
    canopy(north, GREY.w[0], GREY.w[1], 0.1);
    canopy(east, zero - LOWS.n[1], zero, 0.1);
    // The canopy's corner lies over the doors.
    const roof = onWall(at(0, LOWS.n[0]), at(0, 0), FOOT);
    roof.box('sign', 0, LOWS.n[0], CANOPY.y + CANOPY.thick - 0.05, CANOPY.y + CANOPY.thick, -HALL.w[0], 0.1, RED);
  });
  // Machines on the roofs.
  for (const [w, n, y, a, b] of [[7, 21, HALL.top, 2.6, 1.6], [11, 27, HALL.top, 1.8, 1.8], [20, 9, GREY.top, 2.4, 1.8], [24, 15, GREY.top, 1.6, 1.6]]) { const [x, z] = at(w, n), [p, q] = [at(1, 0), at(0, 0)]; PARTS.add(new BoxGeometry(a, 1.2, b).rotateY(-Math.atan2(p[1] - q[1], p[0] - q[0])).translate(x, FOOT + y + 0.6, z), 'zinc'); }
}
