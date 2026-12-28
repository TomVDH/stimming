// The camera: a turn round the garage, a zoom, and the canvas size.
import { type Object3D, Raycaster, Vector2, Vector3 } from 'three';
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

// The zoom: 1 is the whole garage. off moves the look-at point to what the hand zooms in on.
const MOST = 6, near = { at: 1, off: new Vector3() }, want = { at: 1, off: new Vector3() };
const ray = new Raycaster(), point = new Vector2(), spot = new Vector3(), ahead = new Vector3();
/** Zooms by a factor, over 1 for closer, towards a place on the canvas: x and y from -1 to 1. things: what the pointer can meet. */
export function zoom(by: number, things: Object3D[], x = 0, y = 0) {
  const from = want.at, to = Math.max(1, Math.min(MOST, from * by));
  if (to === from) return;
  want.at = to;
  // Going out, the view returns to the whole garage.
  if (to < from) { want.off.multiplyScalar((to - 1) / (from - 1)); return; }
  ray.setFromCamera(point.set(x, y), camera);
  const hit = ray.intersectObjects(things, false)[0];
  if (hit) spot.copy(hit.point);
  else {
    // With nothing under the pointer, the point lies as far away as the look-at point.
    camera.getWorldDirection(ahead);
    const far = camera.position.distanceTo(look) / Math.max(0.2, ray.ray.direction.dot(ahead));
    ray.ray.at(far, spot);
  }
  // The look-at point goes to the pointer's point by the share that the distance shrinks.
  want.off.add(spot.sub(look).multiplyScalar(1 - from / to));
}

// How far the view is out for a rush hour, 0 to 1 on its clock, and where it goes.
let out = 0, outTo = 0;
// The time of that move, in seconds.
const WIDEN = 7;
/** Opens the view for a rush hour, or closes it again. */
export function widen(on: boolean) { outTo = on && site.wide ? 1 : 0; }

export function aim() {
  const u = out * out * (3 - 2 * out), more = { dist: 0, lx: 0, ly: 0, fit: 0, fov: 0, az: 0, ...site.wide }, a = (CAM.az + u * more.az) * Math.PI / 180;
  const lx = CAM.lx + u * more.lx, ly = CAM.ly + u * more.ly, dist = CAM.dist + u * more.dist;
  camera.position.set(Math.sin(a) * dist, CAM.y - ly, Math.cos(a) * dist);
  // A narrow stage widens the lens until the fit width shows.
  const d = camera.position.length();
  look.set(lx, ly, 0).add(near.off);
  camera.position.divideScalar(near.at).add(look);
  camera.lookAt(look);
  const tall = 2 * Math.atan((CAM.fit + u * more.fit) / d / camera.aspect) * 180 / Math.PI;
  camera.fov = Math.max(CAM.fov + u * more.fov, Math.min(80, tall));
  camera.updateProjectionMatrix();
}

// The bearing that the camera eases to, in degrees.
let goal = CAM.az;
// The camera closes this share of the gap in a second, as a rate.
const EASE = 9;
/** Turns the camera round the garage by deg degrees, with a soft stop. */
export function turn(deg: number) { goal = Math.max(-site.swing, Math.min(site.swing, goal + deg)); }
const HOME = CAM.az;
/** Turns the camera back to the front, the short way round, and shows the whole garage. */
export function home() { want.at = 1; want.off.set(0, 0, 0); goal = CAM.az + ((HOME - CAM.az) % 360 + 540) % 360 - 180; }
/** Puts the camera at a bearing at once. */
export function face(az: number) { CAM.az = goal = az; aim(); }
/** Eases the camera on by dt seconds. Returns true while it moves. */
export function stepView(dt: number): boolean {
  const moves = out !== outTo;
  if (moves) out = reduced() ? outTo : outTo > out ? Math.min(outTo, out + dt / WIDEN) : Math.max(outTo, out - dt / WIDEN);
  const zooms = near.at !== want.at || !near.off.equals(want.off);
  if (zooms) {
    const u = reduced() || Math.abs(want.at / near.at - 1) < 0.001 && near.off.distanceTo(want.off) < 0.005 ? 1 : 1 - Math.exp(-EASE * dt);
    near.at = u === 1 ? want.at : near.at * (want.at / near.at) ** u;
    if (u === 1) near.off.copy(want.off); else near.off.lerp(want.off, u);
  }
  if (CAM.az === goal) { if (moves || zooms) aim(); return moves || zooms; }
  const left = goal - CAM.az;
  // Reduced motion turns with no ease.
  CAM.az = reduced() || Math.abs(left) < 0.02 ? goal : goal - left * Math.exp(-EASE * dt);
  aim();
  return moves || zooms || CAM.az !== goal;
}

export function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
  renderer.setPixelRatio(D.dpr(w, h));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  aim();
}
