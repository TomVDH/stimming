// The North Shore mountains, far behind the block: dark outlines at their true place on the compass.
import { FARRIDGE_FX } from '../../../../shared/diorama/ridge-fx.js';
import { makeRidge } from '../../../../shared/diorama/ridge.js';
import { fxValues } from '../../../../shared/fxrows.js';
import { NORTH_SHORE } from '../ridge.ts';
import { TOY } from '../setup.ts';
import { WEATHER } from '../time.ts';
import { fill, scene } from './world.ts';

// The block's back looks along this heading on the compass, in degrees.
const BACK = 32;
/** The mountains. The Dev sheet (?dev) edits RIDGE.values. */
export const RIDGE = makeRidge({ scene, fill, outlines: NORTH_SHORE, back: BACK, mid: [-8, 0], cover: () => WEATHER.conditions.air.clouds, values: fxValues(FARRIDGE_FX, TOY) });
