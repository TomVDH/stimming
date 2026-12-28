// The closed bank on the south-east corner, after Street View: raw concrete, deep bays of dark glass, dark boards that slope down from the roof's edge, and a blue fence. A small shop is open at its south end. No name.
import { BoxGeometry, Color } from 'three';
import { street } from '../dims.ts';
import { at, BACK, BROADWAY, DRIVE, FENCE, HIGH, LANE, LONG, SIGN, WALLS, WIDE } from '../southeast.ts';
import type { Bay } from '../southeast.ts';
import type { Point } from '../map.ts';
import { every, joints, shop } from './fronts.ts';
import type { Wall } from './fronts.ts';
import { PARTS } from './grey.ts';
import { body, faces, onWall } from './shapes.ts';
import { boxesIn } from '../../../../shared/diorama/field.js';

// The tints: raw concrete, the roof's dark metal, dark brown boards, bronze frames, white boards, the painted walls, dark glass, and the fence with its wire.
const STONE = new Color(0.95, 0.98, 1.1), CAP = new Color(0.42, 0.34, 0.36), BOARDS = new Color(0.52, 0.86, 1.1), BRONZE = new Color(0.36, 0.3, 0.26), PAPER = new Color(1, 1.03, 1.08), PAINT = new Color(0.98, 0.82, 1.02), DARK = new Color(0.9, 0.9, 0.85), FENCES = new Color(0.8, 1.1, 1.5), WIRE = new Color(0.5, 0.7, 0.8);
const DOWN = -1.4, { board: [B0, B1], glass: TOP, soffit, edge, top, foot } = HIGH;

/** The dark boards that slope from the roof's edge down to the glass. lines are the bay's ends at the street and at the glass. */
function slope(w: Wall, { front: [a, b], glass: [c, d] }: Bay) {
  const n = 9, quad = (t0: number, t1: number, out: number) => {
    const p = (t: number, s: number[]) => [s[0] + (s[1] - s[0]) * t, soffit + (edge - soffit) * t - out, -BACK * (1 - t) + out];
    return [p(t0, [c, a]), p(t0, [d, b]), p(t1, [d, b]), p(t1, [c, a])];
  };
  w.put(faces([quad(0, 1, 0)]), 'black');
  w.put(faces(Array.from({ length: n }, (_, i) => quad((i + 0.09) / n, (i + 0.91) / n, 0.025))), 'sign', BOARDS);
}
/** A bay's dark glass in bronze frames, over a low wall. cuts are the places of its posts, and board is false at the corner. */
function windows(w: Wall, [s0, s1]: number[], cuts: number[], sill: number, board = true) {
  const { box } = w, d = -BACK, [lo, hi] = board ? [B0, B1] : [2.62, 3.02];
  box('slab', s0, s1, DOWN, sill, d - 0.05, d + 0.1, STONE);
  box('black', s0, s1, sill, TOP, d - 0.05, d + 0.02);
  const all = [s0, ...cuts, s1];
  for (let i = 0; i + 1 < all.length; i++) for (const [y0, y1] of [[sill + 0.06, lo], [hi, TOP]]) box('glass', all[i] + 0.03, all[i + 1] - 0.03, y0, y1 - 0.03, d, d + 0.04, DARK);
  for (const s of all) box('steel', s - 0.035, s + 0.035, sill, TOP, d, d + 0.09, BRONZE);
  box('steel', s0, s1, sill, sill + 0.07, d, d + 0.09, BRONZE);
  if (board) box('white', s0 + 0.02, s1 - 0.02, lo, hi, d, d + 0.2, PAPER); else box('steel', s0, s1, lo, hi, d, d + 0.08, BRONZE);
}
/** Doors in the dark glass: a frame, a bar to push, and a step. */
function doors({ box }: Wall, s0: number, s1: number, y: number, leaves: number) {
  const d = -BACK, step = (s1 - s0) / leaves;
  box('slab', s0, s1, DOWN, y + 0.04, d, d + 0.3, STONE);
  box('black', s0, s1, y + 0.04, B0, d, d + 0.05);
  for (let i = 0; i < leaves; i++) {
    const a = s0 + i * step, b = a + step;
    box('glass', a + 0.08, b - 0.08, y + 0.2, B0 - 0.1, d, d + 0.07, DARK);
    for (const s of [a + 0.04, b - 0.04]) box('steel', s - 0.04, s + 0.04, y + 0.04, B0, d, d + 0.1, BRONZE);
    box('zinc', a + 0.1, b - 0.1, y + 1.02, y + 1.08, d + 0.1, d + 0.15);
  }
}
/** The fence: panels of thin wire between blue posts, on wooden feet. */
function fence() {
  const { line, high, out } = FENCE;
  line.slice(1).forEach((b, i) => {
    const a = line[i], w = onWall(a, b, 0), n = Math.max(1, Math.round(w.long / 2.9)), step = w.long / n;
    for (let j = 0; j < n; j++) {
      const s0 = j * step, s1 = s0 + step, m: Point = [a[0] + (b[0] - a[0]) * (j + 0.5) / n, a[1] + (b[1] - a[1]) * (j + 0.5) / n], y = street(...m) + 0.08;
      for (const s of [s0 + 0.03, s1 - 0.03]) w.box('blue', s - 0.024, s + 0.024, y - 0.06, y + high, -0.024, 0.024, FENCES);
      for (const v of [0.03, high * 0.48, high - 0.03]) w.box('blue', s0, s1, y + v - 0.02, y + v + 0.02, -0.02, 0.02, FENCES);
      for (const s of every(s0, s1, 0.24)) w.box('blue', s - 0.004, s + 0.004, y, y + high, -0.004, 0.004, WIRE);
      if (w.long > 2 * out) w.box('yellow', s0 - 0.09, s0 + 0.09, y - 0.08, y + 0.02, -0.28, 0.28);
    }
  });
}
/** Builds the bank. */
export function closed() {
  const low = foot + DOWN, quad = (e0: number, e1: number, s0: number, s1: number): Point[] => [at(e0, s0), at(e1, s0), at(e1, s1), at(e0, s1)], ring = quad(0, WIDE, 0, LONG);
  // The distance field gets the hall, the concrete between the bays, and the roof's edge.
  const solid = (e0: number, e1: number, s0: number, s1: number, y1 = foot + edge, y0 = low) => PARTS.known('slab', null, boxesIn(quad(e0, e1, s0, s1), y0, y1).blocks);
  solid(BACK, WIDE - BACK, BACK, LONG);
  solid(BROADWAY.corner.front[1], BROADWAY.doors.front[0], 0, BACK);
  solid(BROADWAY.doors.front[1], BROADWAY.end.front[0], 0, BACK);
  solid(0, BACK, DRIVE.corner.front[1], DRIVE.window.front[0]);
  solid(0, BACK, DRIVE.window.front[1], DRIVE.shop.front[0]);
  solid(WIDE - BACK, WIDE, LANE.bay, LONG);
  solid(0, WIDE, 0, LONG, foot + top, foot + edge);
  PARTS.into('big', () => { body('slab', WALLS, low, foot + edge, false, [], STONE); body('steel', ring, foot + edge, foot + top, false, [], CAP); });
  body('road', quad(0.3, WIDE - 0.3, 0.3, LONG - 0.3), foot + top - 0.05, foot + top + 0.04, false);
  // Each wall as the street sees it. turn puts metres from the corner along the wall.
  const broadway = onWall(at(WIDE, 0), at(0, 0), foot), drive = onWall(at(0, 0), at(0, LONG), foot), east = onWall(at(WIDE, LONG), at(WIDE, 0), foot), south = onWall(at(0, LONG), at(WIDE, LONG), foot);
  const turned = (long: number, { front: [a, b], glass: [c, d] }: Bay): Bay => ({ front: [long - b, long - a], glass: [long - d, long - c] }), rise = (e: number, s: number) => street(...at(e, s)) - foot;
  PARTS.into('wire', () => {
    const corner = turned(WIDE, BROADWAY.corner), way = turned(WIDE, BROADWAY.doors), end = turned(WIDE, BROADWAY.end), side: Bay = { front: [LONG - LANE.bay, LONG], glass: [LONG - LANE.bay, LONG - BACK] };
    for (const [w, b] of [[broadway, corner], [broadway, way], [broadway, end], [drive, DRIVE.corner], [drive, DRIVE.window], [east, side]] as const) slope(w, b);
    // The corner: one wide window on each street.
    windows(broadway, corner.glass, [], 0.72, false);
    windows(drive, DRIVE.corner.glass, [], 0.72, false);
    // The doors' bay, and the bay at the east end.
    const [c, d] = way.glass, y = rise(10, 0), wide = d - c, door = c + wide * 0.71;
    windows(broadway, way.glass, [c + wide * 0.37, door], y + 0.25);
    doors(broadway, door, d - 0.12, y, 2);
    const [e0, e1] = end.glass, ye = rise(16, 0);
    windows(broadway, end.glass, [e0 + (e1 - e0) * 0.62], ye + 0.3);
    doors(broadway, e0 + (e1 - e0) * 0.62, e1 - 0.05, ye, 1);
    const [w0, w1] = DRIVE.window.glass, wd = w1 - w0;
    windows(drive, DRIVE.window.glass, [0.19, 0.51, 0.63, 0.85].map(v => w0 + wd * v), 0.66);
    // The east side: glass, then painted boards.
    const g = LONG - LANE.glass, ys = rise(WIDE, 4);
    windows(east, [g, LONG - BACK], every(g, LONG - BACK, 1.3), ys + 0.3);
    east.box('lilac', side.front[0], g, DOWN, TOP, -BACK - 0.05, -BACK + 0.04, PAINT);
    for (let v = ys + 0.2; v < TOP; v += 0.2) east.box('zinc', side.front[0], g, v - 0.006, v + 0.006, -BACK, -BACK + 0.05);
    // Bronze posts close both glass corners.
    for (const [e, s] of [[BACK, BACK], [WIDE - BACK, BACK]]) { const [x, z] = at(e, s); PARTS.add(new BoxGeometry(0.24, TOP + 0.05 - DOWN, 0.24).rotateY(-Math.atan2(at(1, 0)[1] - at(0, 0)[1], at(1, 0)[0] - at(0, 0)[0])).translate(x, foot + (TOP + 0.05 + DOWN) / 2, z), 'steel', undefined, BRONZE); }
    // The south wall and the south half of the east wall are painted.
    south.box('lilac', 0, south.long, DOWN, edge, -0.05, 0.03, PAINT);
    east.box('lilac', 0, side.front[0], DOWN, edge, -0.05, 0.03, PAINT);
    south.box('black', 6.35, 6.45, DOWN, edge, 0, 0.1);
    // The roof's metal edge stands out a little, with a joint every few metres.
    for (const w of [broadway, drive, east, south]) { w.box('steel', -0.06, w.long + 0.06, edge, top + 0.06, -0.3, 0.06, CAP); joints(w, every(0, w.long, 3.6), [], [0, 0, edge, top], 0.06); }
    // Joints between the concrete's casts.
    joints(drive, [7.4], [], [0, 0, 0, edge], 0);
    // A blank white box, a hatch, and a blank sheet.
    broadway.box('white', WIDE - 5.45, WIDE - 4.5, 3.5, 4.15, 0, 0.16, PAPER);
    broadway.box('zinc', WIDE - 5.1, WIDE - 4.5, 0.95, 1.85, 0, 0.03);
    broadway.box('white', WIDE - 13.4, WIDE - 12.8, 1.1, 2, 0, 0.02, PAPER);
    // The open shop: doors and windows in bronze, a blank white board, and dark boards over it.
    const { shop: { front: [a, b] } } = DRIVE, yd = rise(0, 25), D = -BACK, cut = [a, a + 0.95, a + 3.3, a + 4.2, b];
    drive.box('slab', a, b, DOWN, yd + 0.42, D - 0.05, D + 0.1, STONE);
    for (let i = 0; i < 4; i++) shop(drive, cut[i], cut[i + 1], i % 2 ? yd + 0.42 : yd + 0.06, 2.22, D + (i % 2 ? 0.12 : 0.16), i === 3 || i % 2 === 0 ? 1 : 2);
    drive.box('steel', a, b, 2.22, 2.32, D, D + 0.2, BRONZE);
    drive.box('black', a, b, 2.32, edge, D, D + 0.1);
    drive.box('slab', a, b, 2.95, edge, -0.4, -0.1, CAP);
    drive.box('white', SIGN.from, LONG + 0.02, SIGN.y[0], SIGN.y[1], -0.1, 0.18, PAPER);
    joints(drive, every(SIGN.from, LONG, 1.4), [], [0, 0, SIGN.y[0], SIGN.y[1]], 0.18);
    for (let v = SIGN.y[1] + 0.03; v < edge - 0.05; v += 0.13) drive.box('sign', SIGN.from, LONG, v, v + 0.1, -0.1, 0.05, BOARDS);
    fence();
  });
  for (const [e, s, a, b, h] of [[7, 9, 2.2, 1.5, 0.9], [11.5, 17, 2.8, 1.9, 1.1], [5, 24, 1.5, 1.5, 0.8]]) { const [x, z] = at(e, s), [p, q] = [at(1, 0), at(0, 0)]; PARTS.add(new BoxGeometry(a, h, b).rotateY(-Math.atan2(p[1] - q[1], p[0] - q[0])).translate(x, foot + top + h / 2, z), 'zinc'); }
}
