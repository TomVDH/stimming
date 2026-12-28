// The camera: the shared diorama view with this place's sizes. It starts high over Cordova Street and looks over the old station to the harbour.
import { makeView } from '../../../shared/diorama/view.js';
import { BLOCK, PLATFORM, WATER, YARD } from './dims.ts';
import { camera } from './scene/world.ts';
import { renderer, stage } from './setup.ts';

/** The view. The Dev sheet (?dev) edits these. */
export const CAM = { az: -27, el: 29, zoom: 1, low: 2, high: 75, near: 0.1, far: 1.7, dip: 4, dist: 560, lx: 48, ly: -8, lz: -60, slide: 0, fov: 34, fit: 152, narrow: 70, end: 0 };
export const VIEW = makeView({
  renderer, stage, camera, cam: CAM, middle: [40, -6, -60], ends: [BLOCK.x0, BLOCK.x1],
  floors: [[0, BLOCK.front, 36], [PLATFORM.metro, 34, 21], [YARD, 60, -80], [WATER, -80, BLOCK.back]],
});
export const { look } = VIEW;
