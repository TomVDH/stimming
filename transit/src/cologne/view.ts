// The camera: the shared diorama view with this place's sizes. It starts over the curve, and looks from the north-east to the cathedral.
import { makeView } from '../../../shared/diorama/view.js';
import { BLOCK, CITY, RAIL, TERRACE } from './dims.ts';
import { camera } from './scene/world.ts';
import { renderer, stage } from './setup.ts';

/** The view. The Dev sheet (?dev) edits these. */
export const CAM = { az: -34, el: 18, zoom: 1, low: 2, high: 75, near: 0.06, far: 1.6, dip: 4, dist: 620, lx: -90, ly: 34, lz: -45, slide: 0, fov: 34, fit: 200, narrow: 212, end: 0 };
export const VIEW = makeView({
  renderer, stage, camera, cam: CAM, middle: [-70, 20, -45], ends: [BLOCK.x0, BLOCK.x1],
  floors: [[TERRACE.top, -60, BLOCK.back], [RAIL, BLOCK.front, -100], [0, BLOCK.front, BLOCK.back], [CITY.platform, -34, -62]],
});
export const { look } = VIEW;
