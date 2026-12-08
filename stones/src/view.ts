// The camera: low on the shore, behind the hand, and the canvas size.
import { onQuality, pixelRatio } from '../../shared/stim.js';
import { clearCounts } from './counts.ts';
import { renderer, stage } from './setup.ts';
import { camera } from './scene/world.ts';

// Eye height, tilt down in degrees, lens.
// fit is the half width at the hand that a narrow stage keeps in view.
// The Dev sheet (?dev) edits these.
export const CAM = { y: 1.15, tilt: 8, fov: 48, fit: 0.42 };
export type CamKey = keyof typeof CAM;

export function aim() {
  camera.position.set(0, CAM.y, 0);
  camera.rotation.set(-CAM.tilt * Math.PI / 180, 0, 0);
  // A narrow stage widens the lens until the hand shows.
  const tall = 2 * Math.atan(CAM.fit / 1.15 / camera.aspect) * 180 / Math.PI;
  camera.fov = Math.max(CAM.fov, Math.min(72, tall));
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
export function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
  renderer.setPixelRatio(pixelRatio(w, h));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  aim();
  // The old counts no longer sit on their rings.
  clearCounts();
}
onQuality(() => resize());
