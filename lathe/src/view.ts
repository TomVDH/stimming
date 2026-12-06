// The camera: a close view from above and in front, and the canvas size.
import { onQuality, pixelRatio } from '../../shared/stim.js';
import { renderer, stage } from './setup.ts';
import { camera } from './scene/world.ts';

// The point of view: bearing in degrees, distance, eye height, look-at height, lens.
// The Dev sheet (?dev) edits these.
export const CAM = { az: 0, dist: 4.6, y: 1.9, ly: -0.15, fov: 32 };
export type CamKey = keyof typeof CAM;
// A narrow stage widens the lens, so the whole lathe still fits.
const W_MIN = 58 * Math.PI / 180;

export function aim() {
  const a = CAM.az * Math.PI / 180;
  camera.position.set(Math.sin(a) * CAM.dist, CAM.y, Math.cos(a) * CAM.dist);
  camera.lookAt(0, CAM.ly, 0);
  const tall = 2 * Math.atan(Math.tan(W_MIN / 2) / camera.aspect) * 180 / Math.PI;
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
