// The tracks on their dam: the passage and the cyclists' tunnel under them, the platforms with their stairs, and the walkway over them.
import type { Point } from '../../lines.ts';
import { BLOCK, CYCLE, DAM, DAM_LINE, FLIGHTS, NORTH, PASSAGE, PLATFORMS, STAIRS_Z, WALK, WELLS } from '../dims.ts';
import { layer } from '../layer.ts';
import { TRACKS } from '../map.ts';
import { band, bar, body, lay, PARTS } from './grey.ts';

const { x0, x1 } = BLOCK, box = (a: number, b: number, c: number, d: number): Point[] => [[a, c], [b, c], [b, d], [a, d]];
const SOUTH = 26.1, { way: [W0, W1] } = PASSAGE;
/** Builds the dam, the deck over the passage, and the floors under it. */
export function dam() {
  const under = box(PASSAGE.x0, PASSAGE.x1, PASSAGE.north - 5, SOUTH + 1), cycle = box(CYCLE.x0, CYCLE.x1, -140, SOUTH + 1);
  lay('wall', layer([DAM_LINE], [under, cycle]), DAM.floor - 0.4, DAM.under);
  lay('bed', layer([DAM_LINE], WELLS), DAM.under, DAM.top);
  lay('floor', layer([box(PASSAGE.x0, PASSAGE.x1, -119.5, SOUTH)]), DAM.floor - 0.1, DAM.floor + 0.02, false);
  body('cycle', box(CYCLE.x0, CYCLE.x1, -119.5, SOUTH), NORTH - 0.2, (_x, z) => 0.02 + (z - SOUTH) * 0.004);
  // A low wall runs along both sides of the dam.
  band('pale', [[x0, SOUTH - 0.2], [113, SOUTH - 0.2]], -0.15, 0.15, DAM.top, DAM.platform + 1, false);
}
/** Lays the rails. */
export function tracks() { for (const l of TRACKS) for (const s of [-1, 1]) band('rail', l, s * 0.75 - 0.05, s * 0.75 + 0.05, DAM.top - 0.02, DAM.rail, false); }
/** Builds the platforms, each with a line along its edges, and the escalators and stairs down to the passage. */
export function platforms() {
  for (const { back, front, x0: a, x1: b } of PLATFORMS) {
    lay('floor', layer([box(a, b, back, front)], WELLS), DAM.top, DAM.platform);
    for (const z of front === 26 ? [back + 0.9] : [back + 0.9, front - 0.9]) band('white', [[a, z], [b, z]], -0.08, 0.08, DAM.platform - 0.02, DAM.platform + 0.012, false);
  }
  for (const f of FLIGHTS) PARTS.escalator(f);
  // A low wall of glass stands round each well, but for the side where the stairs begin.
  PARTS.into('pane', () => { for (const [[a, c], [b], , [, d]] of WELLS) { const far = a < 150 ? b : a; for (const z of [c, d]) PARTS.box('glass', a, b, DAM.platform, DAM.platform + 1.1, z - 0.04, z + 0.04); PARTS.box('glass', far - 0.04, far + 0.04, DAM.platform, DAM.platform + 1.1, c, d); } });
}
/** Builds the shops on both sides of the passage, between the stairs, and two rows of columns. */
export function passage() {
  const bays = [...STAIRS_Z].reverse();
  for (const [i, z] of bays.entries()) {
    const from = z + 3.4, to = (bays[i + 1] ?? SOUTH + 4) - 3.4;
    if (to - from > 3) for (const [a, b] of [[PASSAGE.x0, W0], [W1, PASSAGE.x1]]) PARTS.box('pale', a, b, DAM.floor, DAM.under, from, to);
  }
  for (let z = -114; z < 24; z += 9.2) for (const x of [150.5, 163.5]) PARTS.box('pale', x - 0.35, x + 0.35, DAM.floor, DAM.under, z - 0.35, z + 0.35);
}
/** Builds the walkway over the tracks, with stairs to each platform. */
export function walkway() {
  const { x0: a, x1: b, back, front, floor, foot } = WALK;
  PARTS.box('floor', a, b, floor - 0.5, floor, back, front);
  PARTS.into('pane', () => { for (const x of [a, b]) PARTS.box('glass', x - 0.04, x + 0.04, floor, floor + 1.2, back, front); });
  for (const [i, z] of STAIRS_Z.entries()) {
    bar('steel', [b, z], [foot, z], floor, DAM.platform, i === 6 ? 2 : 2.6, 0.5);
    for (const s of [-1.3, 1.3]) bar('pale', [b, z + s], [foot, z + s], floor + 1, DAM.platform + 1, 0.1, 1);
    // Two columns carry it on each platform.
    for (const x of [a + 1.2, b - 1.2]) PARTS.box('pale', x - 0.35, x + 0.35, DAM.platform, floor - 0.5, z - 0.35, z + 0.35);
  }
}
