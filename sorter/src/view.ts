// The camera: high over the front of the hub, and the canvas size.
import { Vector3 } from 'three';
import { onQuality, pixelRatio } from '../../shared/stim.js';
import { renderer, stage } from './setup.ts';
import { camera } from './scene/world.ts';

// Bearing and elevation in degrees, distance, look-at point, lens.
// fit is the half width that a narrow stage keeps in view.
// The Dev sheet (?dev) edits these.
export const CAM = { az: -14, el: 50, dist: 20, lx: 0, lz: 0.5, fov: 32, fit: 4.4 };
export type CamKey = keyof typeof CAM;

const look = new Vector3();

export function aim() {
  const a = CAM.az * Math.PI / 180, e = CAM.el * Math.PI / 180;
  // A short stage steps back and lifts the hub clear of the bar.
  const short = renderer.domElement.clientHeight < 480;
  look.set(CAM.lx, 0.6, CAM.lz + (short ? 0.7 : 0));
  camera.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(CAM.dist).add(look);
  camera.lookAt(look);
  // A narrow stage widens the lens until the fit width shows.
  const tall = 2 * Math.atan(CAM.fit / CAM.dist / camera.aspect) * 180 / Math.PI;
  camera.fov = Math.max(CAM.fov * (short ? 1.12 : 1), Math.min(80, tall));
  camera.updateProjectionMatrix();
  // The tags project through the camera before the next render.
  camera.updateMatrixWorld();
}
// The slow-frame step (docs/standards/code.md).
// After 4 s, frames slower than 1/38 s for 2 s drop one rung.
const slow = { low: false, avg: 1 / 60, over: 0, t0: 0 };
export function slowStep(now: number, dt: number) {
  // The four seconds start with the first frame of play.
  slow.t0 ||= now;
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
