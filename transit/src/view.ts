// The camera: a turn round the block, and the canvas size.
import { MathUtils, Vector3 } from 'three';
import { detail } from '../../shared/detail.js';
import { reduced } from '../../shared/stim.js';
import { renderer, stage } from './setup.ts';
import { camera } from './scene/world.ts';

// Bearing and pitch in degrees, distance, look-at point, lens.
// end is the extra distance for a view along the lines, where the block runs at the lens.
// fit is the half width that stays in view; narrow is its value on a phone held upright.
// The Dev sheet (?dev) edits these.
export const CAM = { az: -20, el: 14.5, dist: 165, lx: -7, ly: -8.5, lz: -18, fov: 30, fit: 70, narrow: 34, end: 20 };
export type CamKey = keyof typeof CAM;

let settled = () => {};
export const onRung = (fn: () => void) => { settled = fn; };
export const D = detail({ steps: 1, settle: 2, onChange: () => settled() });

const look = new Vector3(), rad = Math.PI / 180;
export function aim() {
  const a = CAM.az * rad, e = CAM.el * rad;
  look.set(CAM.lx, CAM.ly, CAM.lz);
  camera.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(CAM.dist + CAM.end * Math.sin(a) ** 2).add(look);
  camera.lookAt(look);
  // A narrow stage widens the lens until the fit width shows.
  const fit = MathUtils.lerp(CAM.narrow, CAM.fit, MathUtils.smoothstep(camera.aspect, 0.6, 1.2));
  const tall = 2 * Math.atan(fit / CAM.dist / camera.aspect) / rad;
  camera.fov = Math.max(CAM.fov, Math.min(80, tall));
  camera.updateProjectionMatrix();
}

const HOME = CAM.az;
// The bearing that the camera eases to, in degrees.
let goal = HOME;
// The camera closes the gap at this rate a second.
const EASE = 9;
/** Turns the view round the block by deg degrees. */
export function turn(deg: number) { goal += deg; }
/** Turns the view back to the front, the short way round. */
export function home() { goal = CAM.az + ((HOME - CAM.az) % 360 + 540) % 360 - 180; }
/** Puts the camera at a bearing at once. */
export function face(az: number) { CAM.az = goal = az; aim(); }
/** Eases the camera on by dt seconds. Returns true while it turns. */
export function stepView(dt: number): boolean {
  if (CAM.az === goal) return false;
  const left = goal - CAM.az;
  // Reduced motion turns with no ease.
  CAM.az = reduced() || Math.abs(left) < 0.02 ? goal : goal - left * Math.exp(-EASE * dt);
  aim();
  return CAM.az !== goal;
}

export function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
  renderer.setPixelRatio(D.dpr(w, h));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  aim();
}
