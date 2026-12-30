// The camera: the shared diorama view with this place's sizes. It starts over the bus station and looks north, at the cut.
import { makeView } from '../../../shared/diorama/view.js';
import { BLOCK, DECK, LOW, PARK } from './dims.ts';
import { camera } from './scene/world.ts';
import { renderer, stage } from './setup.ts';

/** The view. The Dev sheet (?dev) edits these. A low view sinks and looks into the car park and the tunnel. */
export const CAM = { az: -48, el: 19, zoom: 1, low: 1, high: 70, near: 0.12, far: 2.4, dip: 7, dist: 350, lx: -12, ly: 0, lz: -12, slide: 0, fov: 34, fit: 138, narrow: 52, end: 0 };
export const VIEW = makeView({
  renderer, stage, camera, cam: CAM, middle: [0, 2, -28], ends: [BLOCK.x0, BLOCK.x1],
  floors: [[DECK.platform, 60, -44], [0, BLOCK.front, BLOCK.back], [LOW.floor, BLOCK.front, -42], [PARK.floors[2], BLOCK.front, PARK.z0]],
});
export const { look } = VIEW;
