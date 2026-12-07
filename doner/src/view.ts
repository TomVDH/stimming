// The camera: close on the spit, and the canvas size.
import { Vector3 } from 'three';
import { onQuality, pixelRatio } from '../../shared/stim.js';
import { renderer, stage } from './setup.ts';
import { BOARD, BOARD_TOP, camera } from './scene/world.ts';

// The point of view: bearing, distance, eye height, look-at point, lens.
// fit is the half width that a narrow stage keeps in view.
// The Dev sheet (?dev) edits these.
export const CAM = { az: -12, dist: 3.7, y: 0.45, lx: 0, ly: -0.28, fov: 30, fit: 0.62 };
export type CamKey = keyof typeof CAM;

// The view of the board while packing: bearing, distance, height, fit.
export const BOARD_CAM = { baz: -8, bdist: 1.4, bup: 0.6, bfit: 0.34 };
export type BoardCamKey = keyof typeof BOARD_CAM;
// The blend from the spit (0) to the board (1).
export const VIEW = { k: 0 };

const look = new Vector3(), eye = new Vector3(), look2 = new Vector3();

export function aim() {
  const a = CAM.az * Math.PI / 180, b = BOARD_CAM.baz * Math.PI / 180;
  const e = VIEW.k * VIEW.k * (3 - 2 * VIEW.k);
  look.set(CAM.lx, CAM.ly, 0);
  look2.set(BOARD.x, BOARD_TOP + 0.05, BOARD.z);
  camera.position.set(CAM.lx + Math.sin(a) * CAM.dist, CAM.y, Math.cos(a) * CAM.dist);
  eye.set(look2.x + Math.sin(b) * BOARD_CAM.bdist, look2.y + BOARD_CAM.bup, look2.z + Math.cos(b) * BOARD_CAM.bdist);
  camera.position.lerp(eye, e);
  look.lerp(look2, e);
  camera.lookAt(look);
  // A narrow stage widens the lens until the fit width shows.
  const d = camera.position.distanceTo(look), fit = CAM.fit + (BOARD_CAM.bfit - CAM.fit) * e;
  const tall = 2 * Math.atan(fit / d / camera.aspect) * 180 / Math.PI;
  camera.fov = Math.max(CAM.fov, Math.min(80, tall));
  camera.updateProjectionMatrix();
}
export function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
  renderer.setPixelRatio(pixelRatio(w, h));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  aim();
}
onQuality(() => resize());
