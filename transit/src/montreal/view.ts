// The camera: the shared diorama view with this place's sizes. It starts over rue Saint-Antoine, and looks from the east up the hill.
import { makeView } from '../../../shared/diorama/view.js';
import { BLOCK, PLATFORM, RAIL, ROOM } from './dims.ts';
import { camera } from './scene/world.ts';
import { renderer, stage } from './setup.ts';

/** The view. The Dev sheet (?dev) edits these. */
export const CAM = { az: -45, el: 18, zoom: 1, low: 2, high: 75, near: 0.06, far: 1.6, dip: 4, dist: 640, lx: -45, ly: 16, lz: 10, slide: 0, fov: 34, fit: 264, narrow: 275, end: 0 };
export const VIEW = makeView({
  renderer, stage, camera, cam: CAM, middle: [-35, 20, 13], ends: [BLOCK.x0, BLOCK.x1],
  floors: [[20, BLOCK.front, BLOCK.back], [RAIL + PLATFORM, BLOCK.front, ROOM.back], [0, BLOCK.front, BLOCK.back]],
});
export const { look } = VIEW;
