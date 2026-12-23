// The loaf waits front right, clear of the crumb drawer.
import * as THREE from 'three';
import { SLICES, T } from './loaf.ts';
export const REST = new THREE.Vector3(0.62, 0, 1.0);
// The loaf centre travels this far through the blades.
export const Z0 = -0.22, TRAVEL = 0.44;
export const BAG_X = -0.98, BAG_Z = 0.25;
// The loaf's length: the slices and the two round heels.
export const LOAF_LEN = SLICES * T + 0.068;
export const LEVER = { rest: -0.6, full: 1.25, len: 0.52 };
export const CAM = { az: 30, el: 22, dist: 3.9, fov: 30 };
