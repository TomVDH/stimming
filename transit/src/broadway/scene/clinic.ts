// The health centre beside the bank, after Street View: brick piers, two storeys of glass in white frames with louvres, a pale top floor that stands back. No name.
import { BoxGeometry, Color } from 'three';
import { boxesIn } from '../../../../shared/diorama/field.js';
import { BLOCK, street } from '../dims.ts';
import { at, BANK, BAYS, CLINIC, LONG, quad, W } from '../northwest.ts';
import { every, joints, office, shop } from './fronts.ts';
import type { Wall } from './fronts.ts';
import { PARTS } from './grey.ts';
import type { Tone } from './grey.ts';
import { body, onWall } from './shapes.ts';

// The tints: brick, clear green glass, frosted panels, white frames, pale metal and shop glass covered with paper.
const RED = new Color(1.15, 1.4, 1.5), GREEN = new Color(1.5, 2.3, 2.2), FROST = new Color(6, 8.8, 7.8), FRAME = new Color(1.5, 1.5, 1.5), METAL = new Color(1.35, 1.35, 1.35), PAPER = new Color(4.5, 9, 7);
const DOWN = -1.4, DEEP = BANK.n, { foot, brick, top, back, canopy, out } = CLINIC, zero = BANK.w;

/** A louvre: thin white slats on arms, out from the wall. */
function louvre({ box }: Wall, s0: number, s1: number, y: number, from: number, far: number, arms: number) {
  for (let d = from + 0.12; d < far - 0.05; d += 0.15) box('zinc', s0, s1, y - 0.01, y + 0.02, d, d + 0.07, FRAME);
  box('zinc', s0, s1, y - 0.03, y + 0.05, far - 0.05, far, FRAME);
  for (const s of [s0 + 0.03, ...every(s0, s1, arms), s1 - 0.03]) box('zinc', s - 0.025, s + 0.025, y - 0.06, y + 0.01, from, far - 0.04, FRAME);
}
/** One bay from the brick at its foot to the brick at its top. */
function bay(w: Wall, s0: number, s1: number, entrance: boolean) {
  const { box } = w, y0 = entrance ? 3.62 : 4.45, y1 = 11.1, n = 6, step = (s1 - s0 - 0.16) / n;
  box('zinc', s0, s1, y0, y1, 0, 0.14, FRAME);
  const rows: [number, number, boolean][] = [...(entrance ? [[y0 + 0.1, 5.1, true]] : [[4.55, 5.3, true]]) as [number, number, boolean][], [entrance ? 5.16 : 5.36, 6.85, false], [7.05, 8.7, true], [8.76, 10.6, false], [10.66, 11, true]];
  for (let i = 0; i < n; i++) for (const [lo, hi, frost] of rows) {
    const a = s0 + 0.08 + i * step + 0.03, b = a + step - 0.06;
    if (frost) box('glass', a, b, lo, hi, 0.1, 0.16, FROST); else office(w, a, b, lo, hi, 0.16, GREEN, 0.55);
  }
  for (const y of [6.95, 10.66]) louvre(w, s0 - 0.05, s1 + 0.05, y, 0.14, 0.85, step);
  if (!entrance) return;
  // A pale ribbed panel closes the top of the entrance bay.
  box('white', s0, s1, y1, brick, 0, 0.1);
  joints(w, every(s0, s1, 0.45), [], [0, 0, y1, brick], 0.1);
}
/** The upper edge of the glass over the canopy. The entrance's glass goes on from there. */
const entranceTop = (k: number) => k === 3 ? 3.62 : 3.55;
/** The street floor of one bay: panes from the pavement up, a plain board, and a strip of glass over the canopy. */
function floor(w: Wall, s0: number, s1: number, k: number) {
  const { box } = w, y = street(...at(zero + LONG - (s0 + s1) / 2, 0)) - foot, head = 2.3;
  box('slab', s0, s1, DOWN, y + 0.12, 0, 0.1);
  if (k === 2) { box('zinc', s0, s1, y + 0.12, head, 0, 0.06, FRAME); for (let i = 0; i < 5; i++) { const step = (s1 - s0) / 5; box('glass', s0 + i * step + 0.04, s0 + (i + 1) * step - 0.04, y + 0.18, head - 0.06, 0.03, 0.09, PAPER); } } else shop(w, s0, s1, y + 0.12, head, 0.08, 6);
  // Two doors in white frames.
  if (k !== 2) for (const s of k === 3 ? [-0.95, 0.05] : [-0.45]) { const m = (s0 + s1) / 2 + s; for (const [a, b] of [[m - 0.03, m + 0.04], [m + 0.87, m + 0.94]]) box('zinc', a, b, y + 0.1, head, 0.05, 0.15, FRAME); }
  box('white', s0, s1, head, 2.92, 0, 0.12);
  box('zinc', s0, s1, 3.2, entranceTop(k), 0, 0.06, FRAME);
  for (let i = 0; i < 6; i++) { const step = (s1 - s0) / 6; box('glass', s0 + i * step + 0.04, s0 + (i + 1) * step - 0.04, 3.24, entranceTop(k) - 0.04, 0.02, 0.09, GREEN); }
}
/** The top floor: a strip of glass, a deep louvre, and pale metal over it. */
function above(w: Wall, s0: number, s1: number) {
  const { box } = w, n = Math.round((s1 - s0) / 1.35), step = (s1 - s0) / n;
  box('zinc', s0, s1, 13.6, 14.55, 0, 0.05, FRAME);
  for (let i = 0; i < n; i++) office(w, s0 + i * step + 0.03, s0 + (i + 1) * step - 0.03, 13.66, 14.5, 0.09, GREEN, 0.5);
  louvre(w, s0, s1, 14.7, 0, 1.2, 1.35);
  box('zinc', s0, s1, 14.8, top, 0, 0.06, METAL);
  joints(w, every(s0, s1, 2.7), [15.1, 15.4, 15.7], [s0, s1, 14.8, top], 0.06);
}
/** Builds the health centre. */
export function clinic() {
  const low = foot + DOWN, lap = [zero, zero + LONG + 40], end = at(zero + LONG, 0);
  // The block's edge cuts the house at an angle, so the distance field gets it in strips. No strip passes the edge.
  const strip = (tone: Tone, n0: number, n1: number, high: number) => { const edge = Math.min(...quad(lap, [n0, n1]).filter(([x]) => x < BLOCK.x0 + 0.01).map(p => (p[0] - at(0, 0)[0]) * W[0] + (p[1] - at(0, 0)[1]) * W[1])); PARTS.known(tone, null, boxesIn([at(zero, n0), at(edge, n0), at(edge, n1), at(zero, n1)], low, foot + high).blocks); };
  strip('brick', 0, back, brick);
  for (let i = 0; i < 6; i++) strip('pale', back + (DEEP - back) * i / 6, back + (DEEP - back) * (i + 1) / 6, top);
  PARTS.into('big', () => {
    body('brick', quad(lap, [0, back]), low, foot + brick, false, [], RED);
    body('pale', quad(lap, [back, DEEP]), low, foot + top, false);
  });
  body('road', quad([zero + 0.3, lap[1]], [0.3, back]), foot + brick - 0.05, foot + brick + 0.04, false);
  body('road', quad([zero + 0.3, lap[1]], [back + 0.3, DEEP - 0.3]), foot + top - 0.05, foot + top + 0.04, false);
  const front = onWall(end, at(zero, 0), foot), s = (c: number) => LONG - c, side = onWall(at(zero, 0), at(zero, DEEP), foot), high = onWall(at(zero + LONG - 1.4, back), at(zero, back), foot);
  PARTS.into('wire', () => {
    BAYS.forEach(({ from, to, entrance }, k) => { const s0 = s(to), s1 = s(from); bay(front, s0, s1, entrance); floor(front, s0, s1, k); });
    // Brick piers stand out between the bays, from the pavement to the roof.
    for (const [a, b] of [[-0.02, 1], ...BAYS.slice(1).map((v, i) => [BAYS[i].to, v.from]), [BAYS[4].to, LONG]]) front.box('brick', s(b), s(a), DOWN, brick, -0.05, 0.2, RED);
    // A pale stone edge on both sides of the entrance.
    for (const [a, b] of [[-0.05, BAYS[3].from - 0.4], [BAYS[3].to + 0.35, LONG]]) front.box('cream', s(b), s(a), 11.35, 11.65, 0, 0.5);
    front.box('zinc', 0, LONG + 0.04, brick, brick + 0.1, -0.35, 0.24);
    // The canopy: a steel edge, glass and arms.
    front.box('zinc', 0, LONG, canopy, canopy + 0.12, out - 0.07, out, METAL);
    front.box('glass', 0, LONG, canopy + 0.08, canopy + 0.1, 0.1, out - 0.07, PAPER);
    for (const v of [0.05, ...every(0, LONG, 1.35), LONG - 0.05]) front.box('zinc', v - 0.03, v + 0.03, canopy, canopy + 0.08, 0.1, out - 0.05, METAL);
    above(high, 0, high.long);
    // The east side is pale panels, seen over the bank. The brick turns the corner for half a metre.
    side.box('pale', 0.5, back, DOWN, brick, -0.1, 0.02);
    joints(side, every(0.5, DEEP, 2.4), [8.5, 10.3, 12.1, 13.9], [0.5, DEEP, DOWN, brick], 0.02);
    joints(side, every(0.5, DEEP, 2.4).filter(v => v > back), [], [0, 0, brick, top], 0.02);
    side.box('zinc', back, DEEP, top, top + 0.12, -0.3, 0.05);
    high.box('zinc', 0, high.long, top, top + 0.12, -0.3, 0.1);
  });
  for (const [c, n, a, b, h] of [[9, 14, 5, 3, 1.9], [17, 20, 3, 2.4, 1.4], [6, 28, 2.2, 2.2, 1.3], [24, 9, 2.6, 2, 1.3]]) { const [x, z] = at(zero + c, n), [p, q] = [at(1, 0), at(0, 0)]; PARTS.add(new BoxGeometry(a, h, b).rotateY(-Math.atan2(p[1] - q[1], p[0] - q[0])).translate(x, foot + top + h / 2, z), 'zinc'); }
}
