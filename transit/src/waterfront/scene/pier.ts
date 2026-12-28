// The floating pier with its two docks, and the house where the walkway ends.
import type { Point } from '../../lines.ts';
import { BED, LEDGE, moored, PIER, SLIPS, WATER, YARD } from '../dims.ts';
import { DOCKS, HOLDS, PIER as LINE, SHED, TERMINAL } from '../map.ts';
import { band, blocksIn, body, PARTS, post } from './grey.ts';

const shut = (l: readonly Point[]): Point[] => [...l, l[0]];
/** The dock that a point lies in, and how far the point lies to the right of its middle. */
const dockOf = ([x, z]: Point) => SLIPS.map(s => { const [mx, mz] = moored(s), [u, v] = s.way; return { s, along: (x - mx) * u + (z - mz) * v, off: (z - mz) * u - (x - mx) * v }; }).find(d => Math.abs(d.off) < LEDGE.to + 0.3 && d.along > -20);
const inDock = (p: Point) => !!dockOf(p);
/** A point in a dock moves to the pier beside it. */
function onPier(p: Point): Point {
  const d = dockOf(p);
  if (!d) return p;
  const go = Math.sign(d.off) * (LEDGE.to + 0.6) - d.off, [u, v] = d.s.way;
  return [p[0] - v * go, p[1] + u * go];
}
/** Builds the pier, its roof and glass, and the small docks beside it. */
export function pier() {
  const { hull, deck, roof, shed } = PIER;
  body('slab', LINE, hull, deck, blocksIn(LINE, hull, deck));
  body('zinc', TERMINAL, roof - 0.4, roof, blocksIn(TERMINAL, roof - 0.4, roof));
  // The roof reaches over the docks, but its posts and its glass stay on the pier. Beside a dock it has no glass, so people can board.
  PARTS.into('pane', () => shut(TERMINAL).slice(1).forEach((b, i) => { const a = TERMINAL[i]; if (!inDock(a) && !inDock(b)) band('glass', [a, b], -0.05, 0.05, deck, roof - 0.4, false); }));
  for (const p of TERMINAL) { const [x, z] = onPier(p); post('pale', x, z, 0, 0.4, 0.4, deck, roof - 0.4); }
  body('pale', SHED, YARD - 0.5, shed, blocksIn(SHED, YARD - 0.5, shed));
  for (const l of DOCKS) body('slab', l, WATER - 1, WATER + 0.7);
  for (const l of HOLDS) body('slab', l, BED, WATER + 3.4, blocksIn(l, BED, WATER + 3.4));
  // The ledges on both sides of each dock, with black fenders on their edge.
  const { from, to, long, thick } = LEDGE;
  for (const slip of SLIPS) for (const s of [-1, 1]) {
    const [x, z] = moored(slip), [u, v] = slip.way, turn = Math.atan2(v, u), at = (off: number, along = 0): Point => [x - v * s * off + u * along, z + u * s * off + v * along];
    post('slab', ...at((from + to) / 2), turn, long, to - from, deck - thick, deck);
    for (let a = -10; a <= 10; a += 5) post('black', ...at(from - 0.08, a), turn, 0.5, 0.2, deck - 1.4, deck - 0.05);
  }
}
