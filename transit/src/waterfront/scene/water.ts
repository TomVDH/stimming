// The harbour, on the shared water of the diorama kit.
import { fxValues } from '../../../../shared/fxrows.js';
import { BLOCKWATER_FX } from '../../../../shared/diorama/water-fx.js';
import { makeWater } from '../../../../shared/diorama/water.js';
import { SHIPS } from '../../../../shared/vehicles/sizes.js';
import { BLOCK, WATER } from '../dims.ts';
import { SHORE } from '../map.ts';
import { renderer, TOY } from '../setup.ts';
import { camera, fill, key, scene } from './world.ts';

// The loop stands later than the water.
let redraw = () => {};
/** Tells the water how to draw a frame once its mirror stands. */
export const redrawWith = (draw: () => void) => { redraw = draw; };
/** The harbour's edge: the shore, then the block's own sides. */
export const EDGE = [...SHORE, [BLOCK.x1, BLOCK.back], [BLOCK.x0, BLOCK.back]] as const;
/** The ferry has two hulls, and each one leaves white water. */
const BOAT = { long: SHIPS.ferry.long, wide: SHIPS.ferry.wide, hull: 4.5, cell: 0.4 };
/** The harbour. The Dev sheet (?dev) edits HARBOUR.values. */
export const HARBOUR = makeWater({ renderer, scene, camera, key, fill, level: WATER, outline: EDGE, again: () => redraw(), values: fxValues(BLOCKWATER_FX, TOY), boat: BOAT });
