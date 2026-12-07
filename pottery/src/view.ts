// The camera: close and a little from above, and the canvas size.
import { Vector3 } from 'three';
import { onQuality, pixelRatio } from '../../shared/stim.js';
import { renderer, stage } from './setup.ts';
import { camera } from './world.ts';

// The point of view: bearing in degrees, distance, eye height, look-at height, lens.
// lx moves the view across, so the pot and the ruler sit in the middle.
// fit is the half width that a narrow stage keeps in view.
// follow is how much the view rises with the clay; back, how far it steps away.
// The Dev sheet (?dev) edits these.
export const CAM = { az: 0, dist: 3.6, y: 1.55, lx: 0.22, ly: 0.3, fov: 30, fit: 1.2, follow: 0.5, back: 1.3 };
export type CamKey = keyof typeof CAM;

const look = new Vector3();
// The clay height the view follows, eased.
let lift = 0;

export function aim() {
  const a = CAM.az * Math.PI / 180;
  const up = lift * CAM.follow, dist = CAM.dist + lift * CAM.back;
  camera.position.set(CAM.lx + Math.sin(a) * dist, CAM.y + up + lift * CAM.back * CAM.y / CAM.dist, Math.cos(a) * dist);
  look.set(CAM.lx, CAM.ly + up, 0);
  camera.lookAt(look);
  // A narrow stage widens the lens until the fit width shows.
  const d = camera.position.distanceTo(look);
  const tall = 2 * Math.atan(CAM.fit / d / camera.aspect) * 180 / Math.PI;
  camera.fov = Math.max(CAM.fov, Math.min(80, tall));
  camera.updateProjectionMatrix();
}

// Eases the view toward the clay height. Returns true while it still moves.
export function follow(h: number, dt: number): boolean {
  const goal = Math.max(0, h - 0.34);
  const next = lift + (goal - lift) * Math.min(1, dt * 3);
  const moving = Math.abs(goal - next) > 1e-4;
  lift = moving ? next : goal;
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
