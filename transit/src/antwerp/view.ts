// The camera: the shared diorama view with this place's sizes. It starts over the square and looks south-east, at the stone front and the dome (Tom, 2026-12-27: "Over the square").
import { makeView } from '../../../shared/diorama/view.js';
import { BLOCK, LEVELS } from './dims.ts';
import { camera } from './scene/world.ts';
import { renderer, stage } from './setup.ts';

/** The view. The Dev sheet (?dev) edits these. A low view sinks and looks into the tram stations. */
export const CAM = { az: -50, el: 23, zoom: 1, low: 1, high: 75, near: 0.1, far: 1.7, dip: 12, dist: 560, lx: -22, ly: 6, lz: -14, slide: 0, fov: 34, fit: 190, narrow: 150, end: 0 };
export const VIEW = makeView({
  renderer, stage, camera, cam: CAM, middle: [5, 4, -14], ends: [BLOCK.x0, BLOCK.x1],
  floors: [[LEVELS.up.platform, 25, -45], [0, BLOCK.front, BLOCK.back], [LEVELS.low.platform, 16, -37], [LEVELS.deep.platform, BLOCK.front, -36]],
});
export const { look } = VIEW;
