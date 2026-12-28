// The camera: the shared diorama view with this place's sizes. It starts over rue Saint-Denis, and looks from the west over the sunken ground.
import { makeView } from '../../../shared/diorama/view.js';
import { BLOCK, LEVELS } from './dims.ts';
import { camera } from './scene/world.ts';
import { renderer, stage } from './setup.ts';

const { x0, x1, back, front } = BLOCK;
/** The view. The Dev sheet (?dev) edits these. */
export const CAM = { az: -28, el: 19, zoom: 1, low: 2, high: 75, near: 0.08, far: 1.6, dip: 8, dist: 440, lx: 10, ly: -9, lz: 4, slide: 0, fov: 34, fit: 160, narrow: 205, end: 0 };
export const VIEW = makeView({ renderer, stage, camera, cam: CAM, middle: [13, 0, -10], ends: [x0, x1], floors: [[0, front, back], [LEVELS.orange.platform, front, back], [LEVELS.yellow.platform, front, back]] });
export const { look } = VIEW;
