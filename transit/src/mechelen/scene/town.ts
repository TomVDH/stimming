// The town behind the block and past its right end: its ground and its trees. scene/houses.ts builds its houses.
// It fades to the dark, and from behind it does not show (cut.ts).
import { BoxGeometry, Color } from 'three';
import { makeTrees } from '../../../../shared/diorama/trees.js';
import { BASE, BEHIND, BLOCK, HALL, MORE } from '../dims.ts';
import { TOWN_TREES } from '../map.ts';
import { CRUST, PAVING } from './ground.ts';
import { PARTS } from './grey.ts';

const { x0, x1, back } = BLOCK, FAR = back - BEHIND - 6, RIGHT = x1 + MORE + 4;
/** The middle of the station street. The station's own paving lies before it, up to the tracks. */
const STREET_Z = -93;
/** Lays the paving on its soil. No box of it goes to the distance field, which ends at the block. */
export function townGround() {
  const lay = (a: number, b: number, c: number, d: number, tint?: Color) => { PARTS.box('soil', a, b, BASE, -CRUST, c, d); PARTS.add(new BoxGeometry(b - a, CRUST, d - c).translate((a + b) / 2, -CRUST / 2, (c + d) / 2), 'floor', undefined, tint); };
  PARTS.into('big', () => { lay(x0, RIGHT, FAR, back, PAVING); lay(x1, RIGHT, back, STREET_Z, PAVING); lay(x1, RIGHT, STREET_Z, HALL.back); });
}
/** Plants the trees among the houses, where the picture of heights has them. */
export function townTrees() {
  // A wire casts no shadow and meets no ray, so far leaves cost little.
  const T = makeTrees({ add: (...part) => PARTS.into('wire', () => PARTS.add(...part)) }, { seed: 29 });
  for (const [x, z, high] of TOWN_TREES) { const k = 0.86 + 0.26 * T.next(); T.tree({ x, z, foot: 0, high, shape: 'round', lush: 0.35, tint: new Color(1.05 * k, 1.1 * k, 0.86 * k) }); }
}
