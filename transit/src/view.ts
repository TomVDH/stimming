// The camera: its turn, tilt and zoom, and the canvas size.
import { MathUtils, Vector3 } from 'three';
import { detail } from '../../shared/detail.js';
import { reduced } from '../../shared/stim.js';
import { renderer, stage } from './setup.ts';
import { camera } from './scene/world.ts';

// Bearing and pitch in degrees, distance, look-at point, lens.
// end is the extra distance for a view along the lines, where the block runs at the lens.
// fit is the half width that stays in view; narrow is its value on a phone held upright.
// low, high and far are the hand's limits: the least and most pitch, and the zoom out.
// slide is how far the look-at point moves in depth from lz to the side that faces the camera.
// The first view looks from the station square.
// dip is how far the look-at point sinks at the least pitch, into the underground.
// The Dev sheet (?dev) edits these.
export const CAM = { az: -160, el: 14.5, zoom: 1, low: 1, high: 34, far: 1.3, dip: 6, dist: 171, lx: -7, ly: -8.5, lz: -49.7, slide: 27.3, fov: 30, fit: 70, narrow: 34, end: 20 };
export type CamKey = keyof typeof CAM;

let settled = () => {};
export const onRung = (fn: () => void) => { settled = fn; };
export const D = detail({ steps: 1, settle: 2, onChange: () => settled() });

const look = new Vector3(), rad = Math.PI / 180;
const START = { ...CAM };
export function aim() {
  const a = CAM.az * rad, e = CAM.el * rad;
  look.set(CAM.lx, CAM.ly - CAM.dip * MathUtils.clamp((START.el - CAM.el) / (START.el - CAM.low), 0, 1), CAM.lz + CAM.slide * Math.cos(a));
  camera.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar((CAM.dist + CAM.end * Math.sin(a) ** 2) * CAM.zoom).add(look);
  camera.lookAt(look);
  // A narrow stage widens the lens until the fit width shows.
  const fit = MathUtils.lerp(CAM.narrow, CAM.fit, MathUtils.smoothstep(camera.aspect, 0.6, 1.2));
  const tall = 2 * Math.atan(fit / CAM.dist / camera.aspect) / rad;
  camera.fov = Math.max(CAM.fov, Math.min(80, tall));
  camera.updateProjectionMatrix();
}

// The view that the camera eases to: bearing and pitch in degrees, and the zoom.
const goal = { az: CAM.az, el: CAM.el, zoom: CAM.zoom }, AXES = ['az', 'el', 'zoom'] as const;
// The camera closes the gap at this rate a second.
const EASE = 9;
/** Turns the view round the block by deg degrees. */
export function turn(deg: number) { goal.az += deg; }
/** Tilts the view by deg degrees. A low view looks into the underground. */
export function tilt(deg: number) { goal.el = MathUtils.clamp(goal.el + deg, CAM.low, CAM.high); }
/** Moves the camera out by a factor over 1, or back in to the start by one under 1. */
export function zoom(by: number) { goal.zoom = MathUtils.clamp(goal.zoom * by, 1, CAM.far); }
/** Takes the view back to the start, the short way round. */
export function home() {
  goal.az = CAM.az + ((START.az - CAM.az) % 360 + 540) % 360 - 180;
  goal.el = START.el;
  goal.zoom = 1;
}
/** Sets one camera value at once. */
export function put(id: CamKey, v: number) {
  CAM[id] = v;
  if (id === 'az' || id === 'el' || id === 'zoom') goal[id] = v;
  aim();
}
/** Eases the camera on by dt seconds. Returns true while it moves. */
export function stepView(dt: number): boolean {
  let moving = false, moved = false;
  for (const k of AXES) {
    const left = goal[k] - CAM[k];
    if (!left) continue;
    // Reduced motion moves with no ease.
    CAM[k] = reduced() || Math.abs(left) < (k === 'zoom' ? 0.0005 : 0.02) ? goal[k] : goal[k] - left * Math.exp(-EASE * dt);
    moved = true;
    moving ||= CAM[k] !== goal[k];
  }
  if (moved) aim();
  return moving;
}

export function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
  renderer.setPixelRatio(D.dpr(w, h));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  aim();
}
