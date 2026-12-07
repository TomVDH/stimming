// The camera, and the canvas size.
import { Vector3 } from 'three';
import { onQuality, pixelRatio } from '../../shared/stim.js';
import { renderer, stage } from './setup.ts';
import { camera } from './scene/world.ts';

// The point of view: bearing in degrees, distance, eye height, look-at point, lens.
// fit is the half width, in cm, that a narrow stage keeps in view.
// The Dev sheet (?dev) edits these.
export const CAM = { az: 0, dist: 17, y: 14, lx: -0.7, ly: 1.4, lz: 0.9, fov: 28, fit: 6.5 };
export type CamKey = keyof typeof CAM;

const look = new Vector3();

export function aim() {
  const a = CAM.az * Math.PI / 180;
  camera.position.set(CAM.lx + Math.sin(a) * CAM.dist, CAM.y, CAM.lz + Math.cos(a) * CAM.dist);
  look.set(CAM.lx, CAM.ly, CAM.lz);
  camera.lookAt(look);
  // A narrow stage widens the lens until the fit width shows.
  const d = camera.position.distanceTo(look);
  const tall = 2 * Math.atan(CAM.fit / d / camera.aspect) * 180 / Math.PI;
  camera.fov = Math.max(CAM.fov, Math.min(80, tall));
  camera.updateProjectionMatrix();
}
// The slow-frame step (docs/standards/code.md).
// After 4 s, frames slower than 1/38 s for 2 s drop one rung.
// Only lively frames count; it never steps back up.
const slow = { low: false, avg: 1 / 60, over: 0, t0: performance.now() };
export function slowStep(now: number, dt: number) {
  if (slow.low || now - slow.t0 < 4000) return;
  slow.avg += (dt - slow.avg) * 0.1;
  slow.over = slow.avg > 1 / 38 ? slow.over + dt : 0;
  if (slow.over > 2) { slow.low = true; resize(); }
}
export function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
  renderer.setPixelRatio(pixelRatio(w, h, { low: slow.low }));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  aim();
}
onQuality(() => resize());
