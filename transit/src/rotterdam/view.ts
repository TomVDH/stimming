// The camera: the shared diorama view with this place's sizes. It starts high over the south side of the Weena and looks over the square to the station.
import { makeView } from '../../../shared/diorama/view.js';
import { BLOCK, DAM, METRO_Y } from './dims.ts';
import { camera } from './scene/world.ts';
import { renderer, stage } from './setup.ts';

/** The view. The Dev sheet (?dev) edits these. */
export const CAM = { az: 12, el: 28, zoom: 1, low: 2, high: 75, near: 0.1, far: 1.7, dip: 6, dist: 500, lx: 104, ly: 0, lz: 74, slide: 0, fov: 34, fit: 150, narrow: 172, end: 0 };
export const VIEW = makeView({
  renderer, stage, camera, cam: CAM, middle: [120, 0, 50], ends: [BLOCK.x0, BLOCK.x1],
  floors: [[DAM.platform, 26, -110], [0, BLOCK.front, 26], [METRO_Y.hall, 194, 53], [METRO_Y.platform, 125, 60]],
});
export const { look } = VIEW;
