// The wet street's mirror and the rain: the shared diorama kit with this hub's sizes.
import { Vector3 } from 'three';
import { fxValues } from '../../../shared/fxrows.js';
import { WETGROUND_FX } from '../../../shared/wetground-fx.js';
import { PUDDLEMIRROR_FX } from '../../../shared/diorama/puddle-fx.js';
import { makePuddle } from '../../../shared/diorama/puddle.js';
import { BLOCKRAIN_FX } from '../../../shared/diorama/rain-fx.js';
import { makeRain } from '../../../shared/diorama/rain.js';
import { renderer, TOY } from '../setup.ts';
import { look } from '../view.ts';
import { ROOF_GLSL } from './roofs.ts';
import { camera, fill, scene } from './world.ts';

/** No roof or slab that keeps the rain off a street stands over this height. */
export const RAIN_TOP = 11;
/** The puddles' mirror. The Dev sheet (?dev) edits PUDDLE.values and PUDDLE.picture. */
export const PUDDLE = makePuddle({ renderer, scene, camera, fill, values: fxValues(WETGROUND_FX, TOY), picture: fxValues(PUDDLEMIRROR_FX, TOY) });
export const wetUniforms = PUDDLE.uniforms;
/** The drops. light.ts builds them, once the block's field stands. The Dev sheet (?dev) edits RAIN.values. */
export const RAIN = makeRain({ renderer, scene, camera, fill, look, lo: new Vector3(-72, 0, -137), size: new Vector3(140, 30, 164), roofs: ROOF_GLSL, top: RAIN_TOP, values: fxValues(BLOCKRAIN_FX, TOY) });
