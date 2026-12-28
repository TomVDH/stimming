// The scene, the camera and the lights: the shared diorama world with this place's sizes.
import { fxValues } from '../../../../shared/fxrows.js';
import { DAYLIGHT_FX } from '../../../../shared/diorama/day-fx.js';
import { makeWorld } from '../../../../shared/diorama/world.js';
import { BASE, BLOCK } from '../dims.ts';
import { TOY } from '../setup.ts';

/** The way to the afternoon sun: west-north-west, so that it lights the side of the first view. */
export const SUN = [66, 60, 44] as const;
/** The scene. The Dev sheet (?dev) edits WORLD.values. */
export const WORLD = makeWorld({ low: [BLOCK.x0 - 4, BASE, BLOCK.back], high: [BLOCK.x1 + 4, 34, BLOCK.front], mid: [-80, 0, -45], sun: SUN, rear: [-80, 40, -260], values: fxValues(DAYLIGHT_FX, TOY) });
export const { scene, camera, fill, key } = WORLD;
// The farthest view stands about 1 km from the block's far corner.
camera.far = 1600;
