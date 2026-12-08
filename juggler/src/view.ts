// The camera frames the boards to the top of the throws, and the canvas size.
import { onQuality, pixelRatio } from '../../shared/stim.js';
import { renderer, stage } from './setup.ts';
import { sim } from './state.ts';
import { HAND_Y } from './pattern.ts';
import { camera } from './scene/world.ts';

// Lens, eye lift, half width kept in view, and the span below and above.
// The Dev sheet (?dev) edits these.
export const CAM = { fov: 30, lift: 0.7, fit: 0.72, foot: -0.25, head: 0.28 };
export type CamKey = keyof typeof CAM;

// The framed height follows the throw height with a short lag.
let top = 0;
const goal = () => HAND_Y + Math.max(0.8, sim.h) + CAM.head;
export const framing = () => Math.abs(goal() - top) > 0.002;

export function aim(dt = 0) {
  top = !dt || !top ? goal() : top + (goal() - top) * (1 - Math.exp(-5 * dt));
  const mid = (top + CAM.foot) / 2, t = Math.tan(CAM.fov * Math.PI / 360);
  const dist = Math.max((top - CAM.foot) / 2 / t, CAM.fit / (t * camera.aspect));
  camera.fov = CAM.fov;
  camera.position.set(0, mid + CAM.lift, dist);
  camera.lookAt(0, mid, 0);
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
