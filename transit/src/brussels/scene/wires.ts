// The overhead wires: tall red masts beside the tracks with cross wires between them, grey masts on the platforms, and a wire over each track.
import type { Point } from '../../lines.ts';
import { DECK } from '../dims.ts';
import { crossings, hangAt, MAST, PIECES, POLES, SPANS, WIRE } from '../wires.ts';
import { bar, PARTS } from './grey.ts';
import { LAMPS } from './lamps.ts';

/** The thickness of a wire. It is thicker than a real one, so that it shows. */
const FINE = 0.035, { tube } = LAMPS;
const thread = (a: Point, b: Point, ya: number, yb: number) => bar('black', a, b, ya, yb, FINE, FINE);
const drop = ([x, z]: Point, low: number, high: number) => { if (high > low + 0.05) PARTS.box('black', x - 0.012, x + 0.012, low, high, z - 0.012, z + 0.012); };
/** A mast of four legs with bars between them that go up and down. It narrows to its top, and the upper part is bare grey. */
function mast([x, z]: Point) {
  const half = (y: number) => (MAST.foot + (MAST.top - MAST.foot) * y / MAST.high) / 2, n = 17, step = MAST.high / n, CORNERS = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  const at = (k: number, y: number): [number, number, number] => [x + CORNERS[k % 4][0] * half(y), y, z + CORNERS[k % 4][1] * half(y)], split = MAST.high * MAST.red;
  for (let k = 0; k < 4; k++) {
    tube('red', at(k, 0), at(k, split), 0.075, 0.065);
    tube('zinc', at(k, split), at(k, MAST.high), 0.065, 0.05);
    for (let i = 0; i < n; i++) tube(i * step < split - 0.5 * step ? 'red' : 'zinc', at(k + i % 2, i * step), at(k + 1 - i % 2, (i + 1) * step), 0.032, 0.032);
  }
  PARTS.box('pale', x - 0.65, x + 0.65, -0.1, 0.5, z - 0.65, z + 0.65);
}
/** The wires across the tracks from one mast to the other: two that carry, two straight ones that hold the track wires in place, and a hanger over each track. */
function span(s: (typeof SPANS)[number]) {
  const at = (t: number): Point => [s.front[0] + (s.back[0] - s.front[0]) * t, s.front[1] + (s.back[1] - s.front[1]) * t], n = 28;
  for (let i = 0; i < n; i++) for (const up of [0, 0.45]) thread(at(i / n), at((i + 1) / n), hangAt(i / n) + up, hangAt((i + 1) / n) + up);
  for (const y of [WIRE.y + WIRE.rise + 0.12, WIRE.y + 0.3]) for (let i = 0; i < 8; i++) thread(at(i / 8), at((i + 1) / 8), y, y);
  for (const { t, at: p } of crossings(s)) drop(p, WIRE.y, hangAt(t));
}
/** A grey mast on a platform. An arm reaches to the wires on each side. */
function pole({ x, z, high, to }: (typeof POLES)[number]) {
  tube('steel', [x, DECK.platform, z], [x, high, z], 0.13, 0.1);
  for (const [, w] of to) {
    const side = Math.sign(w - z), up = WIRE.y + WIRE.rise + 0.05;
    tube('steel', [x, up, z], [x, up, w + side * 0.15], 0.035, 0.03);
    tube('steel', [x, Math.min(high - 0.1, up + 1.1), z], [x, up, w - side * 1.2], 0.022, 0.022);
    tube('steel', [x, WIRE.y + 0.45, z], [x, WIRE.y + 0.45, w - side * 0.9], 0.03, 0.026);
    tube('steel', [x, WIRE.y + 0.45, w - side * 0.9], [x, WIRE.y + 0.05, w], 0.018, 0.018);
  }
}
/** Builds the masts and hangs the wires. */
export function wires() {
  for (const s of SPANS) { mast(s.front); mast(s.back); }
  POLES.forEach(pole);
  PARTS.into('wire', () => {
    SPANS.forEach(span);
    PIECES.forEach(({ a, b, ya, yb }, i) => {
      thread(a, b, WIRE.y + FINE, WIRE.y + FINE);
      thread(a, b, WIRE.y + ya, WIRE.y + yb);
      if (i % 2) drop(a, WIRE.y, WIRE.y + ya);
    });
  });
}
