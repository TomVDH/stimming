// The North Shore mountains and downtown's towers, far behind the block: dark outlines at their true place on the compass.
import { FARRIDGE_FX } from '../../../../shared/diorama/ridge-fx.js';
import { makeRidge } from '../../../../shared/diorama/ridge.js';
import { fxValues } from '../../../../shared/fxrows.js';
import { DOWNTOWN } from '../downtown.ts';
import { NORTH_SHORE } from '../ridge.ts';
import { TOY } from '../setup.ts';
import { WEATHER } from '../time.ts';
import { fill, scene } from './world.ts';

// The block's back looks along this heading on the compass, in degrees.
const BACK = 32;
/** The town stands before the mountains, a little brighter than its distance asks for, so that it reads against the dark. */
const outlines = { ...NORTH_SHORE, bands: [{ ...DOWNTOWN, gain: 2.1, firm: 8, out: 620 }, ...NORTH_SHORE.bands] };
/** The town and the mountains. The Dev sheet (?dev) edits RIDGE.values. */
export const RIDGE = makeRidge({ scene, fill, outlines, back: BACK, mid: [-8, 0], cover: () => WEATHER.conditions.air.clouds, values: fxValues(FARRIDGE_FX, TOY) });
