// The office block beside the station: a big ring round two courts, with a tower across it and one at its corner. It sinks when it is in the way.
import type { Point } from '../../lines.ts';
import { faces } from '../../shapes.ts';
import { BLOCK, OFFICE_TOPS, OFFICE_Y } from '../dims.ts';
import { layer, quads } from '../layer.ts';
import { OFFICE } from '../map.ts';
import { PARTS } from './grey.ts';
import { OUTSIDE } from './ground.ts';

/** Builds the block. */
export function office() {
  const ring = layer([OFFICE.line], [...OFFICE.courts, ...OUTSIDE]);
  PARTS.into('left', () => {
    PARTS.add(faces(quads(ring, 0, OFFICE_Y)), 'pale');
    for (const [a, b, c, d, top] of OFFICE_TOPS) PARTS.box('pale', a, b, OFFICE_Y, top, c, d);
    // The wide court is filled by a lower wing.
    const court: Point[] = [[BLOCK.x0, 125], [18, 125], [18, 137], [BLOCK.x0, 137]];
    PARTS.add(faces(quads(layer([court]), 0, 9.4)), 'wall');
  });
}
