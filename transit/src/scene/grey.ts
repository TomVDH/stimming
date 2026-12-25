// The block's parts and its cutaway: the shared diorama kit with this hub's sizes.
import { fxValues } from '../../../shared/fxrows.js';
import { bend, makeParts, TONES } from '../../../shared/diorama/parts.js';
import { makeCurbs } from '../../../shared/diorama/curb.js';
import { CUTAWAY_FX } from '../../../shared/diorama/cut-fx.js';
import { makeCut } from '../../../shared/diorama/cut.js';
import { moveSaved } from '../saved.ts';
import { TOY } from '../setup.ts';
import { BLOCK, FLOOR, SIDE, SQUARE_BACK, STATION, SUB, UNDER } from '../dims.ts';
import { dressSkin } from './skin.ts';
import { DARK, scene } from './world.ts';

export type { Tone } from '../../../shared/diorama/parts.js';

try { moveSaved(localStorage, TOY); } catch { /* storage is off */ }
/** The cutaway. The Dev sheet (?dev) edits CUT.values. */
export const CUT = makeCut({
  dark: DARK, x0: BLOCK.x0, x1: BLOCK.x1, back: SQUARE_BACK, front: BLOCK.front,
  ways: { left: [96, 1.5 - BLOCK.x0], right: [96, BLOCK.x1 + 1.5], back: [158, 2 - SQUARE_BACK], front: [66, BLOCK.front + 0.04] },
  // The front arm lies before the concourse, so it waits for a close view of the street.
  high: [-4, -1.5], highFront: [-0.9, -0.1],
  // The subway, the concourse, the street hall, the viaduct's edge.
  storeys: [
    { below: UNDER.concourse + 0.1, foot: FLOOR.subB - SUB.rise, top: UNDER.concourse },
    { below: UNDER.street + 0.1, foot: FLOOR.concourse, top: UNDER.street },
    { below: UNDER.station + 0.1, foot: FLOOR.pavement, top: UNDER.station },
    { foot: FLOOR.station - STATION.rise, top: FLOOR.station + 0.4 },
  ],
  earth: [UNDER.street, BLOCK.base - 1],
  under: { y: UNDER.street, z: SUB.z },
  tubes: { tubeA: { turn: SUB.turn, y: FLOOR.subA - SUB.rise + SUB.up, side: SIDE.A }, tubeB: { turn: SUB.turn, y: FLOOR.subB - SUB.rise + SUB.up, side: SIDE.B } },
  values: fxValues(CUTAWAY_FX, TOY),
});
export const { uReach, uDark, uCut, fade: FADE } = CUT;
const names = Object.keys(TONES);
/** The block's parts. Each part goes to these, and weld() makes the meshes. */
export const BLOCK_PARTS = makeParts({ scene, front: BLOCK.front, paint: k => CUT.paint(k, m => dressSkin(m, names)), depth: CUT.depth });
export const { tones: GREY, blocks: BLOCKS, solid: SOLID, into, add, box, slab, plate, prism, escalator, piece, mapBig, weld } = BLOCK_PARTS;
/** Lays a curb along a pavement's edge. */
export const curb = makeCurbs(BLOCK_PARTS, FLOOR.pavement);
export { bend };
