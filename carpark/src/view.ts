// The camera: one front view of the tower, and the canvas size.
import { Vector3 } from 'three';
import { detail } from '../../shared/detail.js';
import { renderer, stage } from './setup.ts';
import { camera } from './scene/world.ts';

// The point of view: bearing in degrees, distance, eye height, look-at point, lens.
// fit is the half width, in scene units, that a narrow stage keeps in view.
// The Dev sheet (?dev) edits these.
export const CAM = { az: -32, dist: 58, y: 11, lx: -4, ly: 5.5, fov: 30, fit: 24 };
export type CamKey = keyof typeof CAM;

// Slow frames step down: pixel ratio, then haze size, then shadow rate.
// main.ts sets the cuts, so the scene keeps its load order.
let cut: (rung: number) => void = () => {};
export const onRung = (fn: (rung: number) => void) => { cut = fn; };
export const D = detail({ steps: 3, settle: 2, onChange: (_level: number, rung: number) => cut(rung) });

const look = new Vector3();

export function aim() {
  const a = CAM.az * Math.PI / 180;
  camera.position.set(CAM.lx + Math.sin(a) * CAM.dist, CAM.y, Math.cos(a) * CAM.dist);
  look.set(CAM.lx, CAM.ly, 0);
  camera.lookAt(look);
  // A narrow stage widens the lens until the fit width shows.
  const d = camera.position.distanceTo(look);
  const tall = 2 * Math.atan(CAM.fit / d / camera.aspect) * 180 / Math.PI;
  camera.fov = Math.max(CAM.fov, Math.min(80, tall));
  camera.updateProjectionMatrix();
}
export function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
  renderer.setPixelRatio(D.dpr(w, h));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  aim();
}
