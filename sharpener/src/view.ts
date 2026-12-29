// The camera, and the canvas size.
import { Vector3 } from 'three';
import { detail } from '../../shared/detail.js';
import { renderer, stage } from './setup.ts';
import { camera, lamp } from './scene/world.ts';

// The point of view: bearing in degrees, distance, eye height, look-at point, lens.
// fit is the half width, in cm, that a narrow stage keeps in view.
// The slim values serve a tall stage.
// The Dev sheet (?dev) edits these.
export const CAM = { az: 0, dist: 17, y: 14, lx: -0.7, ly: 1.4, lz: 0.9, fov: 28, fit: 6.5, slim: 6.5, slimx: -0.3, slimy: 19, slimd: 14 };
export type CamKey = keyof typeof CAM;

const look = new Vector3();

export function aim() {
  const a = CAM.az * Math.PI / 180;
  // A tall stage looks from higher and nearer, so the desk fills it.
  // Its fit width holds every landing spot of a fallen curl.
  const slim = camera.aspect < 0.9;
  // A low stage drops the scene, clear of the length.
  const low = !slim && stage.clientHeight < 500;
  const x = slim ? CAM.lx + CAM.slimx : CAM.lx;
  const dist = slim ? CAM.slimd : CAM.dist;
  camera.position.set(x + Math.sin(a) * dist, slim ? CAM.slimy : CAM.y, CAM.lz + Math.cos(a) * dist);
  look.set(x, low ? CAM.ly + 1.2 : CAM.ly, CAM.lz);
  camera.lookAt(look);
  // A narrow stage widens the lens until the fit width shows.
  const d = camera.position.distanceTo(look);
  const tall = 2 * Math.atan((slim ? CAM.slim : CAM.fit) / d / camera.aspect) * 180 / Math.PI;
  camera.fov = Math.max(low ? CAM.fov + 2 : CAM.fov, Math.min(80, tall));
  camera.updateProjectionMatrix();
}
// The slow-frame step (docs/standards/code.md): shared/detail.js keeps the watch.
// One rung: a lower pixel ratio and a 1024 shadow map.
// A new quality choice clears the rung.
const D = detail({ onChange: (_level: number, rung: number) => {
  const size = rung > 0 ? 1024 : 2048;
  if (lamp.shadow.mapSize.x !== size) {
    lamp.shadow.mapSize.set(size, size);
    lamp.shadow.map?.dispose();
    lamp.shadow.map = null;
  }
  resize();
} });
// Only lively frames reach the watch: the loop stops at rest.
export const slowStep = (dt: number) => D.frame(dt);
export function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
  renderer.setPixelRatio(D.dpr(w, h));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  aim();
}
