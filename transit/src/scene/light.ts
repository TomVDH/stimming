// The block's traced shadows and mirrors, and the light on every material: the shared diorama kit.
// lit.ts makes the field, the lamps, the soft light and the bounced light.
import { Vector3 } from 'three';
import { LAMPSHADE_FX } from '../../../shared/diorama/lampshade-fx.js';
import { makeLight } from '../../../shared/diorama/light.js';
import { makeRays } from '../../../shared/diorama/rays.js';
import { BLOCKSHADE_FX } from '../../../shared/diorama/shade-fx.js';
import { makeShade } from '../../../shared/diorama/shade.js';
import { fxValues } from '../../../shared/fxrows.js';
import { renderer, TOY } from '../setup.ts';
import { look } from '../view.ts';
import { BLOCK_PARTS, uReach } from './grey.ts';
import { LAMPS } from './lamps.ts';
import { FOLK, GI, LIT, SOFT, solids } from './lit.ts';
import { AREA, V } from './vehicles.ts';
import { PUDDLE, RAIN } from './wet.ts';
import { camera, key, scene } from './world.ts';

const place = { scene, lit: LIT, soft: SOFT, gi: GI, rain: RAIN, parts: BLOCK_PARTS, uReach, vehicles: V };
/** The traced edges of the shadows. The Dev sheet (?dev) edits SHADE.values. */
export const SHADE = makeShade({ renderer, camera, key, values: fxValues(BLOCKSHADE_FX, TOY) });
/** The rays and the mirrors. */
export const RAYS = makeRays({ ...place, renderer, camera, key, look, folk: FOLK, shade: SHADE, puddle: PUDDLE, area: AREA, mid: new Vector3(0, 4, -36), top: 25, flare: LAMPS.flare, lampshade: fxValues(LAMPSHADE_FX, TOY) });
/** The light on the materials. */
export const LIGHTS = makeLight({ ...place, shade: SHADE, rays: RAYS, solids });
