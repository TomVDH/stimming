// The scene, the camera and the lights: the shared diorama kit with this hub's sizes.
import { fxValues } from '../../../shared/fxrows.js';
import { DAYLIGHT_FX } from '../../../shared/diorama/day-fx.js';
import { DEEP, makeWorld } from '../../../shared/diorama/world.js';
import { TOY } from '../setup.ts';

export { DEEP };
/** The scene. The Dev sheet (?dev) edits WORLD.values. */
export const WORLD = makeWorld({
  // The block and the square, from corner to corner.
  low: [-84, -2, -140], high: [84, 25, 30], mid: [-7, 0, -26],
  // By default the sun comes over the viewer's left shoulder, so it reaches into the cut.
  sun: [-36, 47, 86], rear: [30, 30, -106], values: fxValues(DAYLIGHT_FX, TOY),
});
export const { dark: DARK, scene, camera, fill, key } = WORLD;
