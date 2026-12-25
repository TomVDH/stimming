// The scene, the camera and the lights: the shared diorama kit with this hub's sizes.
import { DEEP, makeWorld } from '../../../shared/diorama/world.js';

export { DEEP };
export const WORLD = makeWorld({
  // The block and the square, from corner to corner.
  low: [-84, -2, -140], high: [84, 25, 30], mid: [-7, 0, -26],
  // By default the sun comes over the viewer's left shoulder, so it reaches into the cut.
  sun: [-36, 47, 86], rear: [30, 30, -106],
});
export const { dark: DARK, scene, camera, levels: LIGHT, fill, key, aimKey } = WORLD;
