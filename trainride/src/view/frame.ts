// Load order: cabin/room runs first.
import '../cabin/room.ts';
import * as THREE from 'three';
import { state } from '../state.ts';
import { qs } from '../setup.ts';
import { outCam, outRT } from '../world/base.ts';
import { OUTU } from '../world/land.ts';
import { W } from '../cabin/window.ts';
import { pid, tPid } from '../cabin/pid.ts';
import { bokRT, bokU, d4U, d8U, ds4RT, ds8RT } from '../cabin/bokeh.ts';

/* ---------- framing ---------- */
// The head: x and y lean along the wall, z is the distance to the glass.
// The seated eye sits a little low and to one side, so the recess's sides differ.
export const eye = new THREE.Vector3(-0.07, -0.05, 1), eyeT = eye.clone();
export const REACH = { x: 0.26, y: 0.1, near: 0.3, far: 1 };
// 0 leaned back in the seat, 1 with the head at the glass.
export const nearK = (z: number) => Math.min(1, Math.max(0, (REACH.far - z) / (REACH.far - REACH.near)));
// By the glass the head has more room to move sideways.
export const reachX = (z: number) => REACH.x * (1 + 0.5 * nearK(z));
const asp = { v: 1.6 };
// The gaze tilts down to the track; a tall phone view needs less tilt.
export let pitch0 = -0.115;
export function frame(w: number, h: number, pr: number) {
  asp.v = w / h;
  outCam.aspect = w / h;
  // QA can narrow the view with ?fov= to look at far detail.
  outCam.fov = qs.has('fov') ? +qs.get('fov')! : w >= h ? 44 : 62;
  pitch0 = w >= h ? -0.115 : -0.02;
  outCam.updateProjectionMatrix();
  const tanY = Math.tan(THREE.MathUtils.degToRad(outCam.fov) / 2);
  W.uTan.value.set(tanY * asp.v, tanY);
  // Dense screens take 2 MSAA samples outside (Tom, 2026-11-28); 1x screens keep 4.
  // QA can set the samples with ?aa=.
  const aa = qs.has('aa') ? +qs.get('aa')! : pr >= 1.5 ? 2 : 4;
  // A new sample count needs a fresh target; the texture object stays.
  if (outRT.samples !== aa) { outRT.dispose(); outRT.samples = aa; }
  outRT.setSize(Math.max(1, Math.round(w * pr)), Math.max(1, Math.round(h * pr)));
  const fw = Math.max(1, Math.round(w * pr)), fh = Math.max(1, Math.round(h * pr));
  ds4RT.setSize(Math.max(1, Math.round(fw / 4)), Math.max(1, Math.round(fh / 4)));
  ds8RT.setSize(Math.max(1, Math.round(fw / 8)), Math.max(1, Math.round(fh / 8)));
  bokRT.setSize(Math.max(1, Math.round(fw / 2)), Math.max(1, Math.round(fh / 2)));
  d4U.uTx.value.set(1 / fw, 1 / fh);
  d8U.uTx.value.set(4 / fw, 4 / fh);
  // The disc is 2.4 % of the height across the radius.
  bokU.uRad.value.set(0.024 * h / w, 0.024);
  W.uRes.value.set(w * pr, h * pr);
  OUTU.uView.value.set(w * pr, h * pr);
  // One big window: wide in landscape, tall in portrait.
  // One window, centred in a bright wall.
  // The window fills the view; a slim margin of wall frames it.
  if (w >= h) { W.uHalf.value.set(asp.v * 0.5 - 0.065, 0.435); W.uRad.value = 0.075; W.uC0.value.set(0, -0.01); }
  else { W.uHalf.value.set(asp.v * 0.5 - 0.07, 0.38); W.uRad.value = 0.05; W.uC0.value.set(0, -0.005); }
  // A short landscape phone keeps room for the header and the chips.
  if (w >= h && h < 450) { W.uHalf.value.y = 0.36; W.uC0.value.set(0, -0.005); }
  // The stop line spans most of the window; its canvas keeps the type's aspect.
  const phx = w >= h ? Math.min(W.uHalf.value.x * 0.7, 0.42) : W.uHalf.value.x * 0.95, phy = w >= h ? 0.033 : 0.026;
  // No wall is left over the window, so the stop line stays off; the station signs name it.
  W.uPh.value.set(0, 0);
  const cw = Math.min(1280, Math.round(132 * phx / phy));
  if (pid.width !== cw) { pid.width = cw; tPid.dispose(); state.pidKey = ''; }
  OUTU.uScale.value = (h * pr) / (2 * Math.tan(THREE.MathUtils.degToRad(outCam.fov) / 2)) / 400;
}
