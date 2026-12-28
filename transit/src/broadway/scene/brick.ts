// The brick house on the north-east corner, after Street View: brick piers, bays of white panels under wide windows, glass corners, louvres and a glass canopy. No name.
import { BoxGeometry, Color } from 'three';
import { street } from '../dims.ts';
import { along, BAYS, CORNER, EAST, FAR, HIGH, NORTH, OUT, SIDES } from '../northeast.ts';
import type { Bay } from '../northeast.ts';
import type { Point } from '../map.ts';
import { every, joints, office, shop } from './fronts.ts';
import type { Wall } from './fronts.ts';
import { PARTS } from './grey.ts';
import { body, onWall } from './shapes.ts';

// The tints: warm brick, white frames, white panels in the shade of the sky, window glass, blinds, the canopy's glass, and a plain orange band.
const BRICK = new Color(1.5, 1.95, 1.85), FRAME = new Color(1.5, 1.5, 1.55), PANEL = new Color(0.92, 0.96, 1.05), GLASS = new Color(1.7, 2.1, 2.1), BLIND = new Color(6, 5.9, 5.4), SHELF = new Color(5, 8, 7.5), ORANGE = new Color(1, 1.9, 0.75);
const DOWN = -1.4, { sill, glass, strip, canopy, panels, windows, brick: BAND, top, foot } = HIGH;
/** Where the panes of each kind of bay meet, as shares of its width from its south or west end. */
const PANES: Record<Bay['kind'], number[]> = { corner: [0, 0.69, 1], small: [0, 0.31, 1], large: [0, 0.14, 0.5, 0.85, 1] };

/** A shelf of glass on white arms, out from the wall. */
function shelf({ box }: Wall, s0: number, s1: number, y: number, out: number, step: number) {
  box('zinc', s0, s1, y - 0.04, y + 0.08, 0, 0.1, FRAME);
  box('glass', s0, s1, y + 0.05, y + 0.07, 0.1, out, SHELF);
  box('zinc', s0, s1, y, y + 0.09, out - 0.04, out, FRAME);
  for (const s of [s0 + 0.04, ...every(s0, s1, step), s1 - 0.04]) box('zinc', s - 0.035, s + 0.035, y - 0.08, y + 0.05, 0.05, out + 0.06, FRAME);
}
/** The upper part of a bay: windows over three rows of white panels. flip turns the panes round. band puts the orange band in place of the lower rows. */
function upper(w: Wall, s0: number, s1: number, kind: Bay['kind'], flip: boolean, band = false) {
  const { box } = w, d = 0.1, cuts = PANES[kind].map(v => s0 + (s1 - s0) * (flip ? 1 - v : v)).sort((a, b) => a - b), rows = [panels, 4.18, 4.68, windows];
  box('zinc', s0, s1, panels - 0.1, BAND, -0.05, d, FRAME);
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i] + 0.035, b = cuts[i + 1] - 0.035, blind = Math.abs(Math.sin(a * 5.7 + w.long)) < 0.4;
    if (blind) box('glass', a, b, windows + 0.05, BAND - 0.08, d - 0.05, d + 0.02, BLIND); else office(w, a, b, windows + 0.05, BAND - 0.08, d + 0.02, GLASS, 0.6);
    for (let k = band ? 2 : 0; k < 3; k++) box('white', a, b, rows[k] + 0.03, rows[k + 1] - 0.03, d - 0.05, d + 0.02, PANEL);
  }
  if (band) box('red', s0 + 0.03, s1 - 0.03, panels - 0.02, rows[2] - 0.02, d, d + 0.16, ORANGE);
}
/** The street floor of a bay. y is the pavement there, over the house's foot. */
function floor(w: Wall, s0: number, s1: number, kind: Bay['shop'], y: number, flip: boolean) {
  const { box } = w, d = 0.05, low = y + sill;
  box('slab', s0, s1, DOWN, low, 0, d + 0.06);
  if (kind === 'closed') {
    // A closed shop has white boards, with two vents over them.
    box('zinc', s0, s1, low, strip, 0, d, FRAME);
    const n = 4, step = (s1 - s0) / n;
    for (let i = 0; i < n; i++) for (const [a, b] of [[low, glass], [glass, strip]]) box(i % 2 && a === glass ? 'steel' : 'white', s0 + i * step + 0.03, s0 + (i + 1) * step - 0.03, a + 0.03, b - 0.03, 0, d + 0.04, i % 2 && a === glass ? undefined : PANEL);
  } else {
    // The doors stand between two panes, or beside the first pier.
    const wide = kind === 'doors' ? 1.9 : kind === 'door' ? 1 : 0, m = kind === 'doors' ? (s0 + s1) / 2 : flip ? s1 - 0.55 : s0 + 0.55, a = m - wide / 2, b = m + wide / 2;
    for (const [u, v] of wide ? [[s0, a], [b, s1]] : [[s0, s1]]) if (v - u > 0.25) shop(w, u, v, low, glass, d);
    if (wide) {
      box('slab', a, b, DOWN, y + 0.06, 0, d + 0.12);
      shop(w, a, b, y + 0.06, glass, d + 0.02, kind === 'doors' ? 2 : 1);
      for (const s of kind === 'doors' ? [a, m, b] : [a, b]) box('zinc', s - 0.035, s + 0.035, y + 0.06, glass, 0, d + 0.09, FRAME);
    }
    shop(w, s0, s1, glass + 0.05, strip, d);
  }
  box('zinc', s0, s1, strip, canopy, 0, 0.08, FRAME);
}
/** One front. turn puts metres from the street corner along the wall. at gives the point on the pavement. */
function front(w: Wall, bays: Bay[], turn: (v: number) => number, at: (v: number) => Point) {
  const flip = turn(1) < turn(0), end = w.long;
  bays.forEach(({ from, to, kind, shop: sells }, i) => {
    const [s0, s1] = [turn(from), turn(to)].sort((a, b) => a - b), y = street(...at((from + to) / 2)) - foot, far = i > 0 && kind === 'corner';
    // The wide end of a corner bay lies at the house's corner.
    upper(w, s0, s1, kind, flip !== far, !flip && kind === 'large');
    floor(w, s0, s1, sells, y, flip);
    if (kind !== 'corner') shelf(w, s0, s1, BAND + 0.08, OUT.louvre, 0.9);
    // A brick pier stands out beside the bay.
    const next = bays[i + 1]?.from ?? end, [p0, p1] = [turn(to), turn(next)].sort((a, b) => a - b);
    if (p1 - p0 > 0.1) { w.box('brick', p0, p1, DOWN, BAND, -0.05, 0.16, BRICK); w.box('zinc', p0, p1, BAND - 0.02, BAND + 0.16, 0, 0.18, FRAME); }
  });
  // The brick over the windows, with a few joints, and a pale metal edge.
  w.box('brick', 0, end, BAND + 0.12, top - 0.1, -0.05, 0.16, BRICK);
  joints(w, every(0, end, 6.4), [], [0, 0, BAND + 0.16, top - 0.1], 0.16);
  w.box('zinc', -0.05, end + 0.05, top - 0.1, top + 0.08, -0.3, 0.22, FRAME);
}
/** Builds the house. */
export function brick() {
  const line = [EAST, CORNER, NORTH, FAR], m: Point = [line.reduce((s, p) => s + p[0] / 4, 0), line.reduce((s, p) => s + p[1] / 4, 0)], inner = line.map(([x, z]): Point => { const k = 0.45 / Math.hypot(x - m[0], z - m[1]); return [x + (m[0] - x) * k, z + (m[1] - z) * k]; });
  body('brick', line, foot + DOWN, foot + top - 0.05, true, [], BRICK);
  body('road', inner, foot + top - 0.1, foot + top + 0.03, false);
  const broadway = onWall(CORNER, EAST, foot), drive = onWall(NORTH, CORNER, foot), trench = onWall(FAR, NORTH, foot), { drive: long } = SIDES;
  PARTS.into('wire', () => {
    front(broadway, BAYS.broadway, v => v, v => along(CORNER, EAST, v));
    front(drive, BAYS.drive, v => long - v, v => along(CORNER, NORTH, v));
    // The glass corner turns to the trench. The rest of that side is brick.
    const end = trench.long;
    upper(trench, end - 3, end, 'corner', true);
    trench.box('zinc', -0.05, end + 0.05, top - 0.1, top + 0.08, -0.3, 0.22, FRAME);
    // White posts close the two glass corners.
    drive.box('zinc', long - 0.12, long + 0.12, panels - 0.1, BAND, -0.12, 0.12, FRAME);
    drive.box('zinc', -0.12, 0.12, panels - 0.1, BAND, -0.12, 0.12, FRAME);
    // One canopy runs round the street corner, and one more along the Drive.
    shelf(drive, 0, long + OUT.canopy, canopy, OUT.canopy, 1.2);
    shelf(broadway, 0, broadway.long, canopy, OUT.canopy, 1.2);
    // A brick foot stands at the street corner, under the glass.
    drive.box('brick', long - 0.4, long + 0.1, DOWN, canopy - 0.1, -0.4, 0.1, BRICK);
  });
  for (const [e, n, a, b, h] of [[7, 9, 2.6, 1.8, 1.2], [6, 20, 3.4, 2.2, 1.6], [8, 29, 1.8, 1.8, 1.1]]) { const p = along(CORNER, NORTH, n, 0), u = along(CORNER, EAST, e), x = p[0] + u[0] - CORNER[0], z = p[1] + u[1] - CORNER[1]; PARTS.add(new BoxGeometry(a, h, b).rotateY(-Math.atan2(EAST[1] - CORNER[1], EAST[0] - CORNER[0])).translate(x, foot + top + h / 2, z), 'zinc'); }
}
