// The scene, the camera and the lights: the shared diorama world with this place's sizes.
import { fxValues } from '../../../../shared/fxrows.js';
import { DAYLIGHT_FX } from '../../../../shared/diorama/day-fx.js';
import { makeWorld } from '../../../../shared/diorama/world.js';
import { BASE, BLOCK } from '../dims.ts';
import { TOY } from '../setup.ts';

/** The way to the afternoon sun. It is turned, so that it lights the sunken ground and falls into the station from rue Saint-Denis. */
export const SUN = [-34, 50, 60] as const;
/** The scene. The Dev sheet (?dev) edits WORLD.values. */
export const WORLD = makeWorld({ low: [BLOCK.x0 - 4, BASE, BLOCK.back], high: [BLOCK.x1 + 4, 40, BLOCK.front], mid: [13, 0, -10], sun: SUN, rear: [13, 40, -260], values: fxValues(DAYLIGHT_FX, TOY) });
export const { scene, camera, fill, key } = WORLD;
camera.far = 1500;
