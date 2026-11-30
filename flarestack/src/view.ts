// The camera: a low point of view near the sea, and the canvas size.
import { onQuality, pixelRatio } from '../../shared/stim.js';
import { renderer, stage } from './setup.ts';
import { camera } from './scene/world.ts';
import { rollerHeight, sea, seaU } from './sea/sea.ts';

// The point of view: bearing in degrees, distance, eye height, look-at height, lens.
// The Dev sheet (?dev) edits these.
// The frame: far back on a long lens, the horizon low, the rig small under a wide sky.
// The bearing puts the far rig just left of the close rig.
export const CAM = { az: 34, dist: 620, y: 6, ly: 78, fov: 20 };
export type CamKey = keyof typeof CAM;
// A narrow stage widens the lens, so the close rig still fits.
const H_MIN = 20 * Math.PI / 180;
let sway = 0;
const BOB = 0.7;

export function aim() {
  const a = (CAM.az + sway) * Math.PI / 180;
  const x = Math.sin(a) * CAM.dist, z = Math.cos(a) * CAM.dist;
  // The eye rides the rollers at part of their height, so the bob stays gentle.
  camera.position.set(x, CAM.y + BOB * rollerHeight(x, z), z);
  camera.lookAt(0, CAM.ly, 0);
  // The ring mesh stays under the camera.
  sea.position.set(camera.position.x, 0, camera.position.z);
  const tall = 2 * Math.atan(Math.tan(H_MIN / 2) / camera.aspect) * 180 / Math.PI;
  camera.fov = Math.max(CAM.fov, Math.min(85, tall));
  camera.updateProjectionMatrix();
  // The water fades each wave by the metres under one pixel.
  seaU.uFocal.value = 0.5 * renderer.domElement.height / Math.tan(camera.fov * Math.PI / 360);
}
// The ambient drift: a slow swing of two degrees about the bearing.
let t = 0;
export function drift(dt: number, pace: number) {
  t += dt * pace;
  sway = 2 * Math.sin(t * 0.05);
  aim();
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
