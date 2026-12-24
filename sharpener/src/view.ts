// The camera, and the canvas size.
import { Vector3 } from 'three';
import { onQuality, pixelRatio } from '../../shared/stim.js';
import { renderer, stage } from './setup.ts';
import { camera, lamp } from './scene/world.ts';

// The point of view: bearing in degrees, distance, eye height, look-at point, lens.
// fit is the half width, in cm, that a narrow stage keeps in view.
// The slim values serve a tall stage.
// The Dev sheet (?dev) edits these.
export const CAM = { az: 0, dist: 17, y: 14, lx: -0.7, ly: 1.4, lz: 0.9, fov: 28, fit: 6.5, slim: 6.5, slimx: -0.3, slimy: 19, slimd: 14 };
export type CamKey = keyof typeof CAM;

const look = new Vector3();

export function aim() {
  const a = CAM.az * Math.PI / 180;
  // A tall stage looks from higher and nearer, so the desk fills it.
  // Its fit width holds every landing spot of a fallen curl.
  const slim = camera.aspect < 0.9;
  // A low stage drops the scene, clear of the length.
  const low = !slim && stage.clientHeight < 500;
  const x = slim ? CAM.lx + CAM.slimx : CAM.lx;
  const dist = slim ? CAM.slimd : CAM.dist;
  camera.position.set(x + Math.sin(a) * dist, slim ? CAM.slimy : CAM.y, CAM.lz + Math.cos(a) * dist);
  look.set(x, low ? CAM.ly + 1.2 : CAM.ly, CAM.lz);
  camera.lookAt(look);
  // A narrow stage widens the lens until the fit width shows.
  const d = camera.position.distanceTo(look);
  const tall = 2 * Math.atan((slim ? CAM.slim : CAM.fit) / d / camera.aspect) * 180 / Math.PI;
  camera.fov = Math.max(low ? CAM.fov + 2 : CAM.fov, Math.min(80, tall));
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
  if (slow.over <= 2) return;
  slow.low = true;
  // The shadow map halves with the pixels.
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.map?.dispose();
  lamp.shadow.map = null;
  resize();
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
