// The camera: a turn round the garage, and the canvas size.
import { Vector3 } from 'three';
import { detail } from '../../shared/detail.js';
import { reduced } from '../../shared/stim.js';
import { renderer, stage } from './setup.ts';
import { camera } from './scene/world.ts';
import { site } from './site.ts';

// The point of view: bearing in degrees, distance, eye height, look-at point, lens.
// fit is the half width, in scene units, that a narrow stage keeps in view.
// The Dev sheet (?dev) edits these.
export const CAM = { ...site.view };
export type CamKey = keyof typeof CAM;

// Slow frames step down: pixel ratio, then haze size, then shadow rate.
// main.ts sets the cuts, so the scene keeps its load order.
let cut: (rung: number) => void = () => {};
export const onRung = (fn: (rung: number) => void) => { cut = fn; };
export const D = detail({ steps: 3, settle: 2, onChange: (_level: number, rung: number) => cut(rung) });

const look = new Vector3();

// How far the view is out for a rush hour, 0 to 1 on its clock, and where it goes.
let out = 0, outTo = 0;
// The time of that move, in seconds.
const WIDEN = 7;
/** Moves the camera back for a rush hour, or home again. */
export function widen(on: boolean) { outTo = on && site.wide ? 1 : 0; }

export function aim() {
  const a = CAM.az * Math.PI / 180, u = out * out * (3 - 2 * out), more = site.wide ?? { dist: 0, lx: 0, ly: 0, fit: 0 };
  const lx = CAM.lx + u * more.lx, ly = CAM.ly + u * more.ly, dist = CAM.dist + u * more.dist;
  camera.position.set(lx + Math.sin(a) * dist, CAM.y, Math.cos(a) * dist);
  look.set(lx, ly, 0);
  camera.lookAt(look);
  // A narrow stage widens the lens until the fit width shows.
  const d = camera.position.distanceTo(look);
  const tall = 2 * Math.atan((CAM.fit + u * more.fit) / d / camera.aspect) * 180 / Math.PI;
  camera.fov = Math.max(CAM.fov, Math.min(80, tall));
  camera.updateProjectionMatrix();
}

// The bearing that the camera eases to, in degrees.
let goal = CAM.az;
// The camera closes this share of the gap in a second, as a rate.
const EASE = 9;
/** Turns the camera round the garage by deg degrees, with a soft stop. */
export function turn(deg: number) { goal = Math.max(-site.swing, Math.min(site.swing, goal + deg)); }
const HOME = CAM.az;
/** Turns the camera back to the front, the short way round. */
export function home() { goal = CAM.az + ((HOME - CAM.az) % 360 + 540) % 360 - 180; }
/** Puts the camera at a bearing at once. */
export function face(az: number) { CAM.az = goal = az; aim(); }
/** Eases the camera on by dt seconds. Returns true while it moves. */
export function stepView(dt: number): boolean {
  const moves = out !== outTo;
  if (moves) out = reduced() ? outTo : outTo > out ? Math.min(outTo, out + dt / WIDEN) : Math.max(outTo, out - dt / WIDEN);
  if (CAM.az === goal) { if (moves) aim(); return moves; }
  const left = goal - CAM.az;
  // Reduced motion turns with no ease.
  CAM.az = reduced() || Math.abs(left) < 0.02 ? goal : goal - left * Math.exp(-EASE * dt);
  aim();
  return moves || CAM.az !== goal;
}

export function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
  renderer.setPixelRatio(D.dpr(w, h));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  aim();
}
