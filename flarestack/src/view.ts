// The camera: a low point of view near the sea, and the canvas size.
import { Vector3 } from 'three';
import { onQuality, pixelRatio } from '../../shared/stim.js';
import { renderer, stage } from './setup.ts';
import { camera } from './scene/world.ts';
import { rollerHeight, sea, seaU } from './sea/sea.ts';

// The point of view: bearing in degrees, distance, eye height, look-at height, lens.
// The Dev sheet (?dev) edits these.
// pan turns the view sideways after the look-at; roll tilts the horizon. Both in degrees.
export const CAM = { az: 31, dist: 620, y: 6, ly: 78, fov: 20, pan: -3, roll: 0 };
export type CamKey = keyof typeof CAM;
// The ten cuts: each one is wide, with the far rig small and distant behind the close rig.
// V: after Villeneuve. C: after the Coens. K: after Kojima. T: after Tarkovsky.
export const CUTS: { id: string, label: string, cam: typeof CAM }[] = [
  { id: 'v1', label: 'V1 Monolith', cam: { az: 31, dist: 620, y: 6, ly: 78, fov: 20, pan: -3, roll: 0 } },
  { id: 'v2', label: 'V2 Vast sky', cam: { az: 33, dist: 1150, y: 4, ly: 100, fov: 14, pan: -3, roll: 0 } },
  { id: 'v3', label: 'V3 Under the deck', cam: { az: 22, dist: 150, y: 4, ly: 24, fov: 42, pan: -6, roll: 0 } },
  { id: 'v4', label: 'V4 High oblique', cam: { az: 52, dist: 720, y: 190, ly: 70, fov: 24, pan: 4, roll: 0 } },
  { id: 'c1', label: 'C1 Flat horizon', cam: { az: 22, dist: 400, y: 12, ly: 12, fov: 50, pan: -12, roll: 0 } },
  { id: 'c2', label: 'C2 Low water', cam: { az: 16, dist: 210, y: 4, ly: 40, fov: 60, pan: -12, roll: 0 } },
  { id: 'c3', label: 'C3 Top shot', cam: { az: 38, dist: 430, y: 260, ly: 62, fov: 50, pan: 0, roll: 0 } },
  { id: 'c4', label: 'C4 Long way off', cam: { az: 18, dist: 540, y: 9, ly: 30, fov: 44, pan: -13, roll: 0 } },
  { id: 'k1', label: 'K Approach', cam: { az: 68, dist: 215, y: 40, ly: 56, fov: 58, pan: 16, roll: 5 } },
  { id: 't1', label: 'T Slow water', cam: { az: 35, dist: 820, y: 90, ly: 0, fov: 18, pan: -3, roll: 0 } },
];
export function setCut(id: string) {
  Object.assign(CAM, (CUTS.find(c => c.id === id) ?? CUTS[0]).cam);
  aim();
}
// A narrow stage widens the lens, so the close rig still fits.
const H_MIN = 20 * Math.PI / 180;
let sway = 0;
const UP = new Vector3(0, 1, 0);

export function aim() {
  const a = (CAM.az + sway) * Math.PI / 180;
  const x = Math.sin(a) * CAM.dist, z = Math.cos(a) * CAM.dist;
  // A low eye rides the rollers; a high eye stands still, as from a helicopter.
  const bob = Math.min(1, Math.max(0, 1 - (CAM.y - 4) / 60));
  camera.position.set(x, CAM.y + bob * rollerHeight(x, z), z);
  camera.lookAt(0, CAM.ly, 0);
  camera.rotateOnWorldAxis(UP, -CAM.pan * Math.PI / 180);
  camera.rotateZ(CAM.roll * Math.PI / 180);
  // The ring mesh stays under the camera.
  sea.position.set(camera.position.x, 0, camera.position.z);
  const tall = 2 * Math.atan(Math.tan(H_MIN / 2) / camera.aspect) * 180 / Math.PI;
  camera.fov = Math.max(CAM.fov, Math.min(85, tall));
  camera.updateProjectionMatrix();
  // The water fades each wave by the metres under one pixel.
  seaU.uFocal.value = 0.5 * renderer.domElement.height / Math.tan(camera.fov * Math.PI / 360);
}
// The ambient drift: a slow swing of two degrees about the bearing.
let t = 0;
export function drift(dt: number, pace: number) {
  t += dt * pace;
  sway = 2 * Math.sin(t * 0.05);
  aim();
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
