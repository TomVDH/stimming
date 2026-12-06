// The camera: three views of the lathe, and the canvas size.
import { Vector3 } from 'three';
import { onQuality, pixelRatio } from '../../shared/stim.js';
import { renderer, stage } from './setup.ts';
import { camera } from './scene/world.ts';

// The point of view: bearing in degrees, distance, eye height, look-at point, lens.
// fit is the half width, in scene units, that a narrow stage keeps in view.
// The Dev sheet (?dev) edits these.
export const CAM = { az: -30, dist: 3.1, y: 1.2, lx: 0.1, ly: -0.1, fov: 30, fit: 1.4 };
export type CamKey = keyof typeof CAM;
type Cam = typeof CAM;
// Close: angled in on the wood. Iso: high and narrow, nearly flat. Wide: the whole lathe.
export const VIEWS: { id: string, label: string, cam: Cam }[] = [
  { id: 'close', label: 'Close', cam: { az: -30, dist: 3.1, y: 1.2, lx: 0.1, ly: -0.1, fov: 30, fit: 1.4 } },
  { id: 'iso', label: 'Iso', cam: { az: -45, dist: 9, y: 6.4, lx: 0, ly: -0.3, fov: 16, fit: 2 } },
  { id: 'wide', label: 'Wide', cam: { az: 0, dist: 4.6, y: 1.9, lx: 0, ly: -0.15, fov: 32, fit: 2.7 } },
];
export function setView(id: string) {
  Object.assign(CAM, (VIEWS.find(v => v.id === id) ?? VIEWS[0]).cam);
  aim();
}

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
  renderer.setPixelRatio(pixelRatio(w, h));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  aim();
}
onQuality(() => resize());
