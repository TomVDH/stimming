// The scene, the camera and the lights: the shared diorama world with this place's sizes.
import { fxValues } from '../../../../shared/fxrows.js';
import { DAYLIGHT_FX } from '../../../../shared/diorama/day-fx.js';
import { makeWorld } from '../../../../shared/diorama/world.js';
import { BASE, BLOCK } from '../dims.ts';
import { TOY } from '../setup.ts';

/** The way to the afternoon sun on this map: south-west, over the Weena and the office block. */
export const SUN = [-58, 62, 50] as const;
/** The scene. The Dev sheet (?dev) edits WORLD.values. */
export const WORLD = makeWorld({ low: [BLOCK.x0 - 4, BASE, BLOCK.back], high: [BLOCK.x1 + 4, 40, BLOCK.front], mid: [120, 0, 50], sun: SUN, rear: [120, 60, -260], values: fxValues(DAYLIGHT_FX, TOY) });
export const { scene, camera, fill, key } = WORLD;
