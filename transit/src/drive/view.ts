// The camera: the shared diorama view, on a rail along the street. It starts at the station's end.
// The shared view works as if the street lay level. climb() then lifts the camera by the street's height at the point in view.
import { Vector3 } from 'three';
import { makeView } from '../../../shared/diorama/view.js';
import { BLOCK, street } from './dims.ts';
import { camera } from './scene/world.ts';
import { renderer, stage } from './setup.ts';

/** The view. The Dev sheet (?dev) edits these. */
export const CAM = { az: 38, el: 24, zoom: 1, low: 3, high: 78, near: 0.14, far: 3.4, dip: 0, dist: 120, lx: 70, ly: 2, lz: 0, slide: 0, fov: 34, fit: 46, narrow: 26, end: 0 };
const level = camera.clone();
export const VIEW = makeView({ renderer, stage, camera: level, cam: CAM, ends: [BLOCK.x0, BLOCK.x1], floors: [[0, BLOCK.front, BLOCK.back]], rail: [BLOCK.x0 + 20, BLOCK.x1 - 20] });
/** The point in view, on the hill. */
export const look = new Vector3();
/** Puts the camera on the hill. Call it before each picture. */
export function climb() {
  const up = street(VIEW.look.x);
  look.copy(VIEW.look).y += up;
  camera.position.copy(level.position).y += up;
  camera.quaternion.copy(level.quaternion);
  Object.assign(camera, { fov: level.fov, near: level.near, aspect: level.aspect });
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
climb();
/** How far the sharp shadows and the people reach to each side of the point in view. It grows with the zoom in a few steps. */
export const reach = () => [70, 100, 145, 210, 300, 420].find(r => r >= 45 + 0.75 * CAM.dist * CAM.zoom) ?? 420;
