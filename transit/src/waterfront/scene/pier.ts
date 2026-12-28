// The floating pier with its two docks, the house where the walkway ends, and two ferries as plain shapes.
import { CylinderGeometry } from 'three';
import type { Point } from '../../lines.ts';
import { BED, FERRY, moored, PIER, SLIPS, WATER, YARD } from '../dims.ts';
import { DOCKS, HOLDS, PIER as LINE, SHED, TERMINAL } from '../map.ts';
import { band, blocksIn, body, PARTS, post } from './grey.ts';

const shut = (l: readonly Point[]): Point[] => [...l, l[0]];
/** Builds the pier, its roof and glass, and the small docks beside it. */
export function pier() {
  const { hull, deck, roof, shed } = PIER;
  body('slab', LINE, hull, deck, blocksIn(LINE, hull, deck));
  body('zinc', TERMINAL, roof - 0.4, roof, blocksIn(TERMINAL, roof - 0.4, roof));
  PARTS.into('pane', () => band('glass', shut(TERMINAL), -0.05, 0.05, deck, roof - 0.4, false));
  for (const [x, z] of TERMINAL) post('pale', x, z, 0, 0.4, 0.4, deck, roof - 0.4);
  body('pale', SHED, YARD - 0.5, shed, blocksIn(SHED, YARD - 0.5, shed));
  for (const l of DOCKS) body('slab', l, WATER - 1, WATER + 0.7);
  for (const l of HOLDS) body('slab', l, BED, WATER + 3.4, blocksIn(l, BED, WATER + 3.4));
}
/** Puts a ferry in each dock, as plain shapes: two hulls, a cabin, and a bridge in the middle. */
export function ferries() {
  const { long, wide, hull, cabin, bridge } = FERRY;
  for (const slip of SLIPS) {
    const [x, z] = moored(slip), turn = Math.atan2(slip.way[1], slip.way[0]), n: Point = [-Math.sin(turn), Math.cos(turn)];
    for (const s of [-1, 1]) post('blue', x + n[0] * s * (wide / 2 - 1.8), z + n[1] * s * (wide / 2 - 1.8), turn, long, 3.6, WATER - 1.6, WATER + hull);
    post('blue', x, z, turn, long - 2, wide, WATER + hull - 0.6, WATER + hull);
    post('white', x, z, turn, long - 5, wide - 1, WATER + hull, WATER + hull + 1);
    post('glass', x, z, turn, long - 5.4, wide - 1.4, WATER + hull + 1, WATER + cabin - 0.8);
    post('white', x, z, turn, long - 4.6, wide - 0.8, WATER + cabin - 0.8, WATER + cabin);
    post('glass', x, z, turn, 5.4, 6.4, WATER + cabin, WATER + bridge - 0.3);
    post('white', x, z, turn, 6, 7, WATER + bridge - 0.3, WATER + bridge);
    PARTS.add(new CylinderGeometry(0.1, 0.16, 6, 8).translate(x, WATER + bridge + 3, z), 'steel');
  }
}
