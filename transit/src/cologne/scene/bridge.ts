// The river, the start of the bridge over it, and the two kings on horseback beside its ramp.
import { fine, within } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { strips } from '../../shapes.ts';
import { BASE, BED, BLOCK, BRIDGE, DECK, RAIL, TERRACE, WATER } from '../dims.ts';
import { BANK, KINGS, TERRACE as TERRACES } from '../map.ts';
import { band, bar, body, PARTS, post } from './grey.ts';

/** Fills the river. For now it is a flat sheet. */
export function river() {
  const line: Point[] = [...BANK, [BLOCK.x0, BLOCK.front], [BLOCK.x0, BLOCK.back]];
  body('soil', line, BASE, BED, strips(line, BASE, BED, 3));
  body('teal', line, BED, WATER, strips(line, BED, WATER, 3));
}
/** Builds the bridge's first steel: for each pair of tracks a deck, and an arch on both sides with a second bar over it. */
export function bridge() {
  const { x, span, half, portal, rise, pairs } = BRIDGE, END = BLOCK.x0 - 2, STEP = 6;
  const curve = (s: number) => Math.sin(Math.PI * Math.min(1, s / span)), low = (s: number) => DECK.top + rise * curve(s), high = (s: number) => RAIL + portal + (rise + 1.5) * curve(s) * 0.95;
  for (const z of pairs) {
    band('steel', [[x + 2, z], [END, z]], -half - 0.4, half + 0.4, DECK.top - 1.3, DECK.top);
    for (const side of [-half, half]) {
      post('steel', x, z + side, 0, 1, 0.9, DECK.top - 1, high(0));
      for (let s = 0; x - s > END; s += STEP) {
        const a: Point = [x - s, z + side], b: Point = [x - s - STEP, z + side];
        bar('steel', a, b, low(s), low(s + STEP), 0.7, 0.8);
        bar('steel', a, b, high(s), high(s + STEP), 0.6, 0.6);
        bar('steel', a, b, low(s), high(s + STEP), 0.3, 0.3);
        post('steel', b[0], b[1], 0, 0.35, 0.35, DECK.top, high(s + STEP));
      }
    }
    // Bars tie the two arches together over the trains.
    for (let s = 0; x - s > END; s += STEP) { post('steel', x - s, z, Math.PI / 2, half * 2, 0.4, high(s) - 0.5, high(s)); if (s) bar('steel', [x - s + STEP, z - half], [x - s, z + half], high(s - STEP) - 0.2, high(s) - 0.2, 0.2, 0.2); }
  }
  // A path for walkers runs along both outer sides.
  for (const z of [pairs[0] + half + 2.6, pairs[pairs.length - 1] - half - 2.6]) {
    band('slab', [[x + 2, z], [END, z]], -1.7, 1.7, DECK.top - 0.8, DECK.top - 0.2);
    for (const s of [-1.6, 1.6]) band('steel', fine([[x + 2, z + s], [END, z + s]], 6), -0.05, 0.05, DECK.top + 0.7, DECK.top + 0.8, false);
  }
  // The bridge's end stands on the bank.
  PARTS.box('wall', x - 6, x + 1, BASE, DECK.top - 1.3, pairs[2] - half - 4, pairs[0] + half + 4);
}
/** Builds the two kings as simple shapes: a tall base, a horse and its rider. Both look to the city. */
export function kings() {
  for (const [x, z] of KINGS) {
    const foot = TERRACES.some(l => within([x, z], l)) ? TERRACE.top : DECK.top, y = foot + 5.2;
    PARTS.box('pale', x - 3, x + 3, 0, foot + 1, z - 2, z + 2);
    PARTS.box('pale', x - 2.4, x + 2.4, foot + 1, y, z - 1.3, z + 1.3);
    for (const [a, b] of [[-1.2, -0.4], [-1, 0.4], [1.2, -0.4], [1.4, 0.4]]) PARTS.box('black', x + a - 0.16, x + a + 0.16, y, y + 1.9, z + b - 0.16, z + b + 0.16);
    PARTS.box('black', x - 1.7, x + 1.7, y + 1.8, y + 3, z - 0.6, z + 0.6);
    bar('black', [x + 1.4, z], [x + 2.5, z], y + 3.1, y + 4.5, 0.55, 1);
    bar('black', [x + 2.2, z], [x + 3.2, z], y + 4.6, y + 4.1, 0.45, 0.55);
    bar('black', [x - 1.6, z], [x - 2.3, z], y + 2.9, y + 1.6, 0.3, 0.35);
    PARTS.box('black', x - 0.35, x + 0.35, y + 2.9, y + 4.6, z - 0.4, z + 0.4);
    PARTS.box('black', x - 0.22, x + 0.26, y + 4.6, y + 5.2, z - 0.22, z + 0.22);
    for (const s of [-0.72, 0.72]) PARTS.box('black', x - 0.2, x + 0.25, y + 1.8, y + 3.2, z + s - 0.14, z + s + 0.14);
  }
}
