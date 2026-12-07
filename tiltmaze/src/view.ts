// The camera, above and a little in front, and the canvas size.
import { Vector3 } from 'three';
import { pixelRatio } from '../../shared/stim.js';
import { renderer, stage } from './setup.ts';
import { camera, fog } from './scene/world.ts';
import { deskLamp } from './scene/lamp.ts';

// el: degrees above the table. fov: lens. lz: look-at depth.
// fitX, fitZ: the half size, in scene units, that stays in view.
// The Dev sheet (?dev) edits these.
export const CAM = { el: 63, fov: 30, lz: 0.24, fitX: 1.98, fitZ: 1.9 };
export type CamKey = keyof typeof CAM;

const look = new Vector3();

export function aim() {
  const a = CAM.el * Math.PI / 180;
  const t = Math.tan(CAM.fov * Math.PI / 360);
  // The depth looks shorter from a low eye.
  const dist = Math.max(CAM.fitX / (t * camera.aspect), CAM.fitZ * Math.sin(a) / t);
  look.set(0, 0, CAM.lz);
  camera.position.set(0, Math.sin(a) * dist, CAM.lz + Math.cos(a) * dist);
  camera.lookAt(look);
  camera.fov = CAM.fov;
  // A narrow screen would show only a sliver of the lamp.
  deskLamp.visible = camera.aspect >= 1.2;
  // The haze starts just past the board, at any screen shape.
  fog.near = dist + 0.6;
  fog.far = dist + 7;
  camera.updateProjectionMatrix();
}
// The slow-frame step (docs/standards/code.md).
// After 4 s, 2 s of slow frames drop one rung.
const slow = { low: false, avg: 1 / 60, over: 0, t0: performance.now() };
// Returns true when it resized, which clears the canvas.
export function slowStep(now: number, dt: number): boolean {
  if (slow.low || now - slow.t0 < 4000) return false;
  slow.avg += (dt - slow.avg) * 0.1;
  slow.over = slow.avg > 1 / 38 ? slow.over + dt : 0;
  if (slow.over <= 2) return false;
  slow.low = true;
  resize();
  return true;
}
export function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
  renderer.setPixelRatio(pixelRatio(w, h, { low: slow.low }));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  aim();
}
