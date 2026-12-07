// The camera: a roof on our quay, looking across the water at the island.
import { PerspectiveCamera } from 'three';
import { pixelRatio } from '../../shared/stim.js';
import { AHEAD, RIGHT } from '../../shared/megacity/roads.js';
import { renderer, stage, U } from './setup.ts';

// Height in metres; turn and tilt in degrees from the fan's axis; lens in degrees.
// The Dev sheet (?dev) edits these; Copy view puts them on the clipboard.
export const CAM = { h: 60, turn: 8, tilt: 3.5, lens: 38 };
export type CamKey = keyof typeof CAM;

// The near plane stands at 20 m: nothing is closer, and the far city keeps its depth precision.
export const camera = new PerspectiveCamera(CAM.lens, 1, 20, 90000);
let aspect = 1, top = false;

// Dev only: a plan view from 20 km up, ahead at the top, our quay at the bottom.
export function setTop(on: boolean) { top = on; aim(); }
// The plan spans u from -500 to 12,400 m and v from -1,000 to 7,000 m.
const PLAN = { u: 5950, v: 3000, hu: 7000, hv: 4500, up: 20000 };

export function aim() {
  if (top) {
    const x = PLAN.u * AHEAD[0] + PLAN.v * RIGHT[0], z = PLAN.u * AHEAD[1] + PLAN.v * RIGHT[1];
    camera.position.set(x, PLAN.up, z);
    camera.up.set(AHEAD[0], 0, AHEAD[1]);
    camera.lookAt(x, 0, z);
    // The clip planes hug the ground, so land and water keep their depth order.
    camera.near = PLAN.up - 2500;
    camera.far = PLAN.up + 100;
    camera.aspect = aspect;
    camera.fov = 2 * Math.atan(Math.max(PLAN.hu, PLAN.hv / aspect) / PLAN.up) * 180 / Math.PI;
    camera.updateProjectionMatrix();
    U.uCam.value.copy(camera.position);
    return;
  }
  camera.up.set(0, 1, 0);
  camera.near = 20;
  camera.far = 90000;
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
