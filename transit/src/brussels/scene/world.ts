// The scene, the camera and the lights: the shared diorama world with this place's sizes.
import { fxValues } from '../../../../shared/fxrows.js';
import { DAYLIGHT_FX } from '../../../../shared/diorama/day-fx.js';
import { makeWorld } from '../../../../shared/diorama/world.js';
import { BASE, BLOCK } from '../dims.ts';
import { TOY } from '../setup.ts';

/** The way to the noon sun on this map: a little east of south, over avenue Fonsny. */
export const SUN = [-48, 62, 64] as const;
/** The scene. The Dev sheet (?dev) edits WORLD.values. */
export const WORLD = makeWorld({ low: [BLOCK.x0 - 4, BASE, BLOCK.back], high: [BLOCK.x1 + 4, 44, BLOCK.front], mid: [50, 0, -40], sun: SUN, rear: [40, 60, -240], values: fxValues(DAYLIGHT_FX, TOY) });
export const { scene, camera, fill, key } = WORLD;
