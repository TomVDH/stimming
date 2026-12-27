// The bank on the north-west corner, after Street View: painted brick piers with deep windows, pale boards, a dark band of windows, a red band round the corner. No name.
import { BoxGeometry, Color } from 'three';
import { at, BANK, OPENINGS, RED, UPPER } from '../northwest.ts';
import type { Opening } from '../northwest.ts';
import type { Point } from '../map.ts';
import { every, joints, pane } from './fronts.ts';
import type { Wall } from './fronts.ts';
import { PARTS } from './grey.ts';
import { body, onWall } from './shapes.ts';

// The tints: painted brick, the panels between the windows, pale boards, dark trim, bright red, the orange awning, granite, and clear glass.
const PAINT = new Color(0.17, 0.235, 0.28), PANEL = new Color(0.13, 0.19, 0.205), BOARDS = new Color(1.12, 1.22, 1.5), TRIM = new Color(0.9, 1.05, 1.5), SIGNAL = new Color(0.68, 0.42, 0.85), AWNING = new Color(1.15, 2.7, 0.9), GRANITE = new Color(0.75, 0.8, 0.85), CLEAR = new Color(1.5, 1.7, 1.8), LINES = new Color(0.45, 0.42, 0.5);
const DOWN = -1.4, [BRICK, SILL, HEAD, TOP] = BANK.bands, BEAM = 2.65;

/** The ground floor: painted piers, and glass at the back of each opening. turn puts metres from the corner along the wall. */
function ground(w: Wall, open: Opening[], end: number, turn: (v: number) => number) {
  const { box } = w, span = (a: number, b: number) => [turn(a), turn(b)].sort((p, q) => p - q) as [number, number], d = -BANK.deep;
  let from = 0;
  for (const { from: a, to: b, kind } of [...open, { from: end, to: end, kind: 'window' as const }]) {
    if (a > from) box('lilac', ...span(from, a), DOWN, BEAM, d, 0, PAINT);
    from = b;
    if (b <= a) continue;
    const [s0, s1] = span(a, b), door = kind === 'door', y0 = door ? 0.05 : 0.32, n = door ? Math.max(1, Math.round((b - a) / 1.1)) : 1, step = (s1 - s0) / n;
    if (door) box('slab', s0, s1, DOWN, y0, d, -0.02); else box('slab', s0, s1, DOWN, y0, d, -0.1);
    box('black', s0, s1, y0, BEAM, d, d + 0.06);
    for (let i = 0; i < n; i++) for (const [lo, hi] of [[y0, 1.98], [2.03, 2.28], [2.33, BEAM]]) pane(w, s0 + i * step + 0.05, s0 + (i + 1) * step - 0.05, lo + 0.03, hi - 0.02, d + 0.1, lo < 1 ? 0.8 : 0, CLEAR);
  }
  box('lilac', ...span(0, end), BEAM, BRICK, d, 0.03, PAINT);
}
/** The upper floor: boards, and a dark band with a window every few metres. */
function upper(w: Wall, long: number, [first, step, wide, count]: number[], turn: (v: number) => number) {
  const { box } = w;
  for (const [lo, hi] of [[BRICK, SILL], [HEAD, TOP - 0.2]]) {
    for (let y = lo + 0.2; y < hi - 0.05; y += 0.2) box('zinc', 0, long, y - 0.008, y + 0.008, -0.02, 0.008, LINES);
    box('white', -0.03, long + 0.03, lo, lo + 0.05, -0.05, 0.05);
  }
  box('steel', 0, long, SILL, SILL + 0.2, -0.05, 0.05, TRIM);
  box('steel', 0, long, HEAD - 0.1, HEAD, -0.05, 0.05, TRIM);
  box('black', -0.06, long + 0.06, TOP - 0.2, TOP + 0.12, -0.3, 0.07, TRIM);
  joints(w, every(0, long, 1.3), [], [0, long, SILL + 0.2, HEAD - 0.1], 0);
  for (let i = 0; i < count; i++) {
    const [s0, s1] = [turn(first + i * step), turn(first + i * step + wide)].sort((p, q) => p - q), y0 = SILL + 0.22, y1 = HEAD - 0.14, bar = y0 + (y1 - y0) * 0.4;
    box('black', s0 - 0.06, s1 + 0.06, y0 - 0.04, y1 + 0.04, 0, 0.06);
    pane(w, s0, s1, y0, bar - 0.02, 0.09, 0.45, CLEAR);
    pane(w, s0, s1, bar + 0.02, y1, 0.09, 0.45, CLEAR);
  }
}
/** Three thin red lines under the roof's edge. They start at one end of a wall, and each is shorter than the one over it. */
const lines = ({ box }: Wall, s: number, way: number, long: number) => [1, 0.8, 0.62].forEach((k, i) => box('red', Math.min(s, s + way * long * k), Math.max(s, s + way * long * k), 7.1 - i * 0.16, 7.15 - i * 0.16, 0, 0.03, SIGNAL));
/** Builds the bank. */
export function bank() {
  const { w, n, wing: [a, b], foot, deep } = BANK, low = foot + DOWN, y = (k: number) => foot + BANK.bands[k], ring = (i: number): Point[] => [at(w, i), at(i, i), at(i, n), at(a, n), at(a, b), at(w, b)];
  body('lilac', ring(deep), low, y(0), true, [], PAINT);
  body('cream', ring(0), y(0), y(1), true, [], BOARDS);
  body('lilac', ring(0), y(1), y(2), true, [], PANEL);
  body('cream', ring(0), y(2), y(3), true, [], BOARDS);
  body('road', ring(0.25), y(3) - 0.05, y(3) + 0.05, false);
  const broadway = onWall(at(w, 0), at(0, 0), foot), drive = onWall(at(0, 0), at(0, n), foot), lane = onWall(at(0, n), at(a, n), foot), west = (v: number) => w - v, along = (v: number) => v;
  PARTS.into('wire', () => {
    ground(broadway, OPENINGS.broadway, w, west);
    ground(drive, OPENINGS.drive, n, along);
    upper(broadway, w, UPPER.broadway, west);
    upper(drive, n, UPPER.drive, along);
    upper(lane, a, [1.5, 7, 1.05, 2], along);
    lines(broadway, 0.05, 1, 3.3); lines(broadway, w, -1, 3.3); lines(drive, 0, 1, 3.3); lines(drive, n, -1, 2.6);
    // The painted wall on the lane.
    lane.box('ochre', 0, a, DOWN, BRICK, 0, 0.02);
    // The red band goes round the corner.
    const { y: [y0, y1], out } = RED;
    broadway.box('red', west(RED.w), w + out, y0, y1, 0, out, SIGNAL);
    drive.box('red', 0, RED.n, y0, y1, 0, out, SIGNAL);
    // A cash machine.
    broadway.box('zinc', west(5.65), west(4.95), 0.75, 1.95, -0.05, 0.05);
    broadway.box('glow', west(5.5), west(5.1), 1.35, 1.7, 0, 0.06);
    // The awning over the small food shop.
    broadway.run('red', [[0, 3.15], [0.1, 3.15], [0.95, 2.72], [0.95, 2.45], [0.9, 2.45], [0.9, 2.66], [0, 3.05]], west(20.2), west(14.9), AWNING);
    // Granite beside the door on the Drive, on dark tiles.
    drive.box('slab', 35.1, n + 0.03, 0.92, BEAM, 0, 0.04, GRANITE);
    drive.box('black', 35.1, n + 0.03, DOWN, 0.92, 0, 0.05);
    for (let s = 35.4; s < n; s += 0.3) drive.box('zinc', s - 0.006, s + 0.006, 0, 0.92, 0, 0.054);
    // An upright box sign on each front, with no words.
    for (const [front, s, y0, y1] of [[broadway, west(12.2), 3.15, 5.95], [drive, 35.4, 3.05, 6.45]] as const) { front.box('steel', s - 0.17, s + 0.17, y0, y1, 0.12, 0.8, TRIM); front.box('black', s - 0.05, s + 0.05, y0 + 0.4, y0 + 0.5, 0, 0.2); front.box('black', s - 0.05, s + 0.05, y1 - 0.5, y1 - 0.4, 0, 0.2); }
  });
  for (const [p, q, long, wide] of [[12, 3.4, 1.7, 1.2], [7.2, 3.6, 1.7, 1.2], [6, 14, 2.4, 1.6], [9.5, 24, 1.8, 1.8]]) { const [x, z] = at(p, q), [u, v] = [at(1, 0), at(0, 0)]; PARTS.add(new BoxGeometry(long, 1, wide).rotateY(-Math.atan2(u[1] - v[1], u[0] - v[0])).translate(x, y(3) + 0.5, z), 'zinc'); }
}
