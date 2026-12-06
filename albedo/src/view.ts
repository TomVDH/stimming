// The camera: a roof on our quay, looking across the water at the island.
import { PerspectiveCamera } from 'three';
import { pixelRatio } from '../../shared/stim.js';
import { AHEAD } from '../../shared/megacity/roads.js';
import { renderer, stage, U } from './setup.ts';

// Height in metres; turn and tilt in degrees from the fan's axis; lens in degrees.
// The Dev sheet (?dev) edits these; Copy view puts them on the clipboard.
export const CAM = { h: 60, turn: 8, tilt: 3.5, lens: 38 };
export type CamKey = keyof typeof CAM;

// The near plane stands at 20 m: nothing is closer, and the far city keeps its depth precision.
export const camera = new PerspectiveCamera(CAM.lens, 1, 20, 90000);
let aspect = 1;

export function aim() {
  const a = Math.atan2(AHEAD[0], -AHEAD[1]) + CAM.turn * Math.PI / 180, t = CAM.tilt * Math.PI / 180;
  camera.position.set(0, CAM.h, 0);
  camera.lookAt(Math.sin(a) * Math.cos(t), CAM.h + Math.sin(t), -Math.cos(a) * Math.cos(t));
  camera.aspect = aspect;
  // The lens spans the narrow side, so a tall phone keeps the skyline.
  const k = Math.tan(CAM.lens * Math.PI / 360);
  camera.fov = aspect < 1 ? Math.atan(k / aspect) * 360 / Math.PI : CAM.lens;
  camera.updateProjectionMatrix();
  U.uCam.value.copy(camera.position);
  U.uEye.value = CAM.h / 1000;
}

export function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
  renderer.setPixelRatio(pixelRatio(w, h));
  renderer.setSize(w, h, false);
  aspect = w / h;
  aim();
}

export const viewJSON = () => JSON.stringify(Object.fromEntries(Object.entries(CAM).map(([k, v]) => [k, Math.round(v * 100) / 100])));
