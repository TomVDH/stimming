import { Euler, Matrix4, PerspectiveCamera, Plane, Quaternion, Raycaster, Vector2, Vector3 } from 'three';
import { clamp, D2R } from '../util.ts';
import { panel, reduce, ui } from '../setup.ts';
import { KX, KY, setShape, treeShape } from '../models/tree.ts';
import { bgU } from '../world/scenery.ts';
import { build, built } from '../world/layout.ts';
import { wake } from '../loop.ts';

/* ---------- the camera: framing, zoom and scratch maths ---------- */
export const FOV = 30, view = { A: 16 / 9, hS: 0.36, cx: 0, cy: 0 };
export const camera = new PerspectiveCamera(FOV, 16 / 9, 0.1, 60);
// Scratch objects for picking and placing; nothing keeps them between calls.
export const ray = new Raycaster(), ndc = new Vector2(), tv3 = new Vector3(), hitV = new Vector3();
export const Y = new Vector3(0, 1, 0), tq = new Quaternion(), tq2 = new Quaternion(), inv = new Matrix4(), eul = new Euler();
export const plane = new Plane(new Vector3(0, 0, 1), 0);
export function ndcOf(x: number, y: number, z: number, m?: Matrix4) {
  tv3.set(x, y, z);
  if (m) tv3.applyMatrix4(m);
  return tv3.project(camera);
}
// The top and foot bands hold every bar part.
// Each band is a share of the stage height.
export let lastBands: [number, number] = [0, 0];
export function bands(): [number, number] {
  const h = panel.clientHeight;
  if (!h) return [0, 0];
  const c = ui.cover();
  return [clamp(c.top / h, 0, 0.2), clamp(c.bottom / h, 0, 0.3)];
}
// The camera frames the whole tree, wide or tall.
export function fit(w: number, h: number) {
  // A tall stage grows a taller tree, so the crown fills the frame.
  const A = w / h, portrait = A < 1.1, [kx, ky] = treeShape(A);
  view.A = A;
  if (kx !== KX || ky !== KY || !built) { setShape(kx, ky); build(); }
  const x0 = -2.0 * KX, x1 = 2.0 * KX, y0 = -0.12, y1 = 3.3 * KY, t = Math.tan((FOV * D2R) / 2);
  // The tree stands back in the dark with room around it.
  // It sits between the bands; a band's own padding is its margin.
  const [a, b] = (lastBands = bands()), m = (y1 - y0) * 0.08, lo = b > 0 ? y0 : y0 - m, hi = a > 0 ? y1 + m * 0.5 : y1 + m;
  const halfH = Math.max((hi - lo) / 2 / (1 - a - b), (((x1 - x0) / 2) * (portrait ? 1.06 : 1.14)) / A), cy = (lo + hi) / 2 - halfH * (b - a);
  camera.aspect = A;
  camera.updateProjectionMatrix();
  baseCam.cy = cy;
  baseCam.d = halfH / t;
  baseCam.hw = halfH * A;
  baseCam.hh = halfH;
  aimCamera();
}
// Zoom 1 shows the whole tree; the user can lean in to 1.9.
// Over a set, the wheel leans in further, to 2.6.
const ZMAX = 1.9, ZSET = 2.6;
export const zoom = { k: 1, goal: 1, fx: 0, fy: 0, gx: 0, gy: 0 }, baseCam = { cy: 1.6, d: 10, hw: 3, hh: 2 };
function aimCamera() {
  const k = zoom.k;
  camera.position.set(zoom.fx, baseCam.cy + zoom.fy + 0.4 / k, baseCam.d / k);
  camera.lookAt(zoom.fx, baseCam.cy + zoom.fy, 0);
  camera.updateMatrixWorld();
  const c = ndcOf(0, 1.75 * KY, 0);
  view.cx = c.x;
  view.cy = c.y;
  const top = ndcOf(0, 2.95 * KY, 0).y, low = ndcOf(0, 0.55 * KY, 0).y;
  view.hS = ((top - low) * 0.5) / 2;
  const b = ndcOf(0, 0, 0);
  bgU.uAspect.value = view.A;
  bgU.uBase.value.set((b.x + 1) / 2, (b.y + 1) / 2);
}
// The point under the hand stays put while the zoom changes.
// At zoom 1 the view is centred again.
export function zoomTo(goal: number, px: number, py: number, max = ZMAX) {
  const k0 = zoom.goal, k1 = clamp(goal, 1, Math.max(max, Math.min(k0, ZSET)));
  if (k1 === k0) return false;
  const lim = (f: number) => (1 - 1 / k1) * f;
  zoom.gx = clamp(px + (zoom.gx - px) * (k0 / k1), -lim(baseCam.hw), lim(baseCam.hw));
  zoom.gy = clamp(py + (zoom.gy - py) * (k0 / k1), -lim(baseCam.hh), lim(baseCam.hh));
  zoom.goal = k1;
  wake();
  return true;
}
// The wheel over a set leans in and slides the set toward the centre.
export function zoomOnto(goal: number, x: number, y: number) {
  const k0 = zoom.goal;
  if (!zoomTo(goal, x, y, ZSET)) return false;
  const k1 = zoom.goal, f = clamp((k1 - k0) / k0 * 1.6, 0, 0.5), lim = (v: number) => (1 - 1 / k1) * v;
  zoom.gx = clamp(zoom.gx + (x - zoom.gx) * f, -lim(baseCam.hw), lim(baseCam.hw));
  zoom.gy = clamp(zoom.gy + (y - zoom.gy) * f, -lim(baseCam.hh), lim(baseCam.hh));
  return true;
}
export function stepZoom(dt: number) {
  const e = 1 - Math.exp(-dt * (reduce ? 40 : 12));
  const d = Math.abs(zoom.goal - zoom.k) + Math.abs(zoom.gx - zoom.fx) + Math.abs(zoom.gy - zoom.fy);
  if (d < 1e-4) return false;
  zoom.k += (zoom.goal - zoom.k) * e;
  zoom.fx += (zoom.gx - zoom.fx) * e;
  zoom.fy += (zoom.gy - zoom.fy) * e;
  aimCamera();
  return true;
}
