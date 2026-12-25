// The camera: the shared diorama view with this hub's sizes.
import { makeView } from '../../shared/diorama/view.js';
import { ENDS, FLOORS } from './focus.ts';
import { camera } from './scene/world.ts';
import { renderer, stage } from './setup.ts';

/** The view. The Dev sheet (?dev) edits these. It starts from the station square. */
export const CAM = { az: -160, el: 23, zoom: 1, low: 1, high: 34, near: 0.2, far: 2, dip: 4, dist: 184, lx: 2, ly: -1, lz: -53, slide: 30.9, fov: 30, fit: 75, narrow: 34, end: 20 };
export const VIEW = makeView({ renderer, stage, camera, cam: CAM, floors: FLOORS, ends: ENDS });
export const { look, D } = VIEW;
