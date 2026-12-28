// The scene, the camera and the lights: the shared diorama world with this place's sizes.
import { fxValues } from '../../../../shared/fxrows.js';
import { DAYLIGHT_FX } from '../../../../shared/diorama/day-fx.js';
import { makeWorld } from '../../../../shared/diorama/world.js';
import { BASE, BLOCK, QUAY } from '../dims.ts';
import { TOY } from '../setup.ts';

/** The way to the afternoon sun on this map: west-south-west, over the city. */
export const SUN = [-47, 62, 60] as const;
/** The scene. The Dev sheet (?dev) edits WORLD.values. */
export const WORLD = makeWorld({ low: [BLOCK.x0 - 4, BASE, QUAY], high: [BLOCK.x1 + 4, 31, BLOCK.front], mid: [40, -6, -48], sun: SUN, rear: [40, 40, -260], values: fxValues(DAYLIGHT_FX, TOY) });
export const { scene, camera, fill, key } = WORLD;
// The farthest view stands over 1 km from the harbour's end.
camera.far = 1500;
