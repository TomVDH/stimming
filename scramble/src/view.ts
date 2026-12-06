// The camera: straight down from above, north up, and the canvas size.
import { onQuality, pixelRatio } from '../../shared/stim.js';
import { renderer, stage } from './setup.ts';
import { camera } from './world.ts';

// The point of view: eye height and lens; bearing turns the map.
// The Dev sheet (?dev) edits these.
export const CAM = { h: 420, fov: 34, az: 0 };
export type CamKey = keyof typeof CAM;

export function aim() {
  const a = CAM.az * Math.PI / 180;
  camera.position.set(0, CAM.h, 0);
  // Up on screen is north at bearing 0.
  camera.up.set(Math.sin(a), 0, -Math.cos(a));
  camera.lookAt(0, 0, 0);
  // The lens spans the narrow side, so a tall phone shows the same junction.
  const t = Math.tan(CAM.fov * Math.PI / 360);
  camera.fov = camera.aspect < 1 ? Math.atan(t / camera.aspect) * 360 / Math.PI : CAM.fov;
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
