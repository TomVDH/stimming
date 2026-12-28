// The water jets on the square, on the shared fountain.
import { fxValues } from '../../../../shared/fxrows.js';
import { FOUNTAIN_FX } from '../../../../shared/diorama/fountain-fx.js';
import { makeFountain } from '../../../../shared/diorama/fountain.js';
import { JETS } from '../green.ts';
import { renderer, TOY } from '../setup.ts';
import { fill, key, scene } from './world.ts';

/** The jets. The Dev sheet (?dev) edits FOUNTAIN.values. */
export const FOUNTAIN = makeFountain({ renderer, scene, key, fill, jets: JETS, values: fxValues(FOUNTAIN_FX, TOY) });
