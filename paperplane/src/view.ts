// The camera: a side view that follows the plane, and the canvas size.
import { Vector3 } from 'three';
import { onQuality, pixelRatio } from '../../shared/stim.js';
import { renderer, stage } from './setup.ts';
import { camera, sun } from './scene/world.ts';

// Offsets from the followed point, look-at lead and height, lens.
// fit is the half width, in metres, that a narrow stage keeps in view.
// The Dev sheet (?dev) edits these.
export const CAM = { back: -3, side: 14.5, y: 6.2, lead: 3.2, ly: 3.7, fov: 38, fit: 5 };
export type CamKey = keyof typeof CAM;

const look = new Vector3();
// The followed point: place along the atrium, and height above the frame.
const focus = { x: 0, high: 0 };
const want = { x: 0, high: 0 };

export function aim() {
  const { x, high } = focus;
  camera.position.set(x + CAM.back, CAM.y + high * 0.5, CAM.side + high * 1.1);
  look.set(x + CAM.lead, CAM.ly + high * 0.6, 0);
  camera.lookAt(look);
  // A narrow stage widens the lens until the fit width shows.
  const d = camera.position.distanceTo(look);
  const tall = 2 * Math.atan(CAM.fit / d / camera.aspect) * 180 / Math.PI;
  camera.fov = Math.max(CAM.fov, Math.min(75, tall));
  camera.updateProjectionMatrix();
  // The shadow box travels with the view.
  sun.position.set(x + 2, 22, 9);
  sun.target.position.set(x + 4, 0, 0);
}
// Eases toward the plane; returns true while the view still moves.
export function follow(px: number, py: number, dt: number): boolean {
  want.x = Math.max(0, Math.min(36, px - 1));
  want.high = Math.max(0, py - 6.5);
  const k = 1 - Math.exp(-dt * 4);
  focus.x += (want.x - focus.x) * k;
  focus.high += (want.high - focus.high) * k;
  const moving = Math.abs(want.x - focus.x) > 0.01 || Math.abs(want.high - focus.high) > 0.01;
  if (!moving) Object.assign(focus, want);
  aim();
  return moving;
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
