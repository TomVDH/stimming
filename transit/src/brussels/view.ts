// The camera: the shared diorama view with this place's sizes. It starts over the houses of avenue Fonsny and looks west.
import { makeView } from '../../../shared/diorama/view.js';
import { BLOCK, DECK, DEEP, HALL } from './dims.ts';
import { camera } from './scene/world.ts';
import { renderer, stage } from './setup.ts';

/** The view. The Dev sheet (?dev) edits these. A low view sinks and looks into the metro station. */
export const CAM = { az: 38, el: 20, zoom: 1, low: 1, high: 70, near: 0.12, far: 2.4, dip: 9, dist: 262, lx: 40, ly: 6, lz: -14, slide: 0, fov: 34, fit: 82, narrow: 44, end: 0 };
export const VIEW = makeView({
  renderer, stage, camera, cam: CAM, middle: [50, 10, -40], ends: [BLOCK.x0, BLOCK.x1],
  floors: [[DECK.platform, 26, BLOCK.back], [0, BLOCK.front, BLOCK.back], [HALL, BLOCK.front, -70], [DEEP.lower, BLOCK.front, -66]],
});
export const { look } = VIEW;
