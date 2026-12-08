// The camera: a close side view, and the canvas size.
import { onQuality, pixelRatio } from '../../shared/stim.js';
import { renderer, stage } from './setup.ts';
import { camera } from './scene/world.ts';
import { backdrop } from './scene/backdrop.ts';
import { rig, setTarget } from './rig.ts';

// The point of view: aim point, distance and lens. The Dev sheet (?dev) edits these.
export const CAM = { x: 0, y: -0.05, dist: 2.24, fov: 30 };
export type CamKey = keyof typeof CAM;

export function aim() {
  camera.position.set(CAM.x, CAM.y, CAM.dist);
  camera.lookAt(CAM.x, CAM.y, 0);
  camera.fov = CAM.fov;
  camera.updateProjectionMatrix();
  backdrop.dirty = true;
  rig.halfWidth = Math.tan(CAM.fov * Math.PI / 360) * CAM.dist * camera.aspect;
  setTarget(rig.target.x, rig.target.y);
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
