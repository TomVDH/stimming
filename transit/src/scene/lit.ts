// The block's light: the shared diorama kit with this hub's sizes. light.ts puts it on the materials.
import { fxValues } from '../../../shared/fxrows.js';
import { PROBEGI_FX } from '../../../shared/probegi-fx.js';
import { makeFolk } from '../../../shared/diorama/folk.js';
import { BLOCKLIGHT_FX } from '../../../shared/diorama/light-fx.js';
import { makeLit } from '../../../shared/diorama/lit.js';
import { makeProbes } from '../../../shared/diorama/probes.js';
import { makeSoft } from '../../../shared/diorama/soft.js';
import { makeSolids } from '../../../shared/diorama/solid.js';
import { AVENUE, BLOCK, STRIP, SUBWAY, UNDER } from '../dims.ts';
import { renderer, TOY } from '../setup.ts';
import { BLOCKS, GREY } from './grey.ts';
import { LAMPS, PALE, WARM } from './lamps.ts';
import { camera, fill, key } from './world.ts';

/** The light's shared state. The Dev sheet (?dev) edits LIT.values. */
export const LIT = makeLit({ renderer, camera, key, values: fxValues(BLOCKLIGHT_FX, TOY) });
export const { uniforms } = LIT;
/** The people, for the rays to the sun. */
export const FOLK = makeFolk();

const LO: [number, number, number] = [-70, BLOCK.base - 0.2, -138], TOP = 22.8, f = (v: number) => v.toFixed(4);
/** Makes the distance field of the block, once its parts stand. */
export const solids = () => makeSolids(BLOCKS, { lo: LO, size: [144, TOP - LO[1], BLOCK.front + 138], cell: 0.6 }, uniforms);
/** The lamps' light and the soft light. */
export const SOFT = makeSoft({ renderer, uniforms, low: [-100, LO[1], LO[2]], cells: [134, Math.round((TOP - LO[1]) / 1.5), 107], lamps: { at: () => LAMPS, warm: WARM, pale: PALE, paleOver: 8 } });
/** The bounced light. The Dev sheet (?dev) edits GI.values. */
export const GI = makeProbes({
  renderer, lit: LIT, soft: SOFT, key, fill, tones: GREY, horizon: [-12, 14],
  room: { lo: [-57, SUBWAY ? -21.8 : -9.4, -134], hi: [61, 21.6, 18], count: [31, SUBWAY ? 8 : 6, 39] },
  // The ceilings underground are lit, and the hall under the station a little less.
  rooms: `p.y < -1.0 ? 1.0 : abs(p.y - ${f(UNDER.station)}) < 0.5 && p.x > ${f(AVENUE.kerb[1])} && p.x < ${f(BLOCK.x1)} && p.z < ${f(STRIP.station[0])} && p.z > ${f(BLOCK.back)} ? 0.45 : 0.0`,
  values: fxValues(PROBEGI_FX, TOY),
});
