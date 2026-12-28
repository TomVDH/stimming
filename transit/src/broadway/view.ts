// The camera: the shared diorama view with this place's sizes. It starts over the Broadway bridge and looks along the trench.
import { makeView } from '../../../shared/diorama/view.js';
import { BLOCK, HALL, lower, street, UPPER } from './dims.ts';
import { camera } from './scene/world.ts';
import { renderer, stage } from './setup.ts';

/** The view. The Dev sheet (?dev) edits these. */
export const CAM = { az: 78, el: 21, zoom: 1, low: 4, high: 70, near: 0.15, far: 2.7, dip: 0, dist: 158, lx: -49, ly: -3, lz: -41, slide: 0, fov: 34, fit: 60, narrow: 40, end: 0 };
export const VIEW = makeView({
  renderer, stage, camera, cam: CAM, middle: [-8, -4, 2], ends: [BLOCK.x0, BLOCK.x1],
  floors: [[UPPER, 106, 24], [HALL.y, BLOCK.front, -24], [street(0, -90), -78, BLOCK.back], [lower(0), -44, -72]],
});
export const { look } = VIEW;
