// Load order: run/car runs first.
import '../run/car.ts';
import { reduced } from '../../../shared/stim.js';
import { smooth, mix, D2R } from '../util.ts';
import { val, VIEW } from '../bar.ts';
import { canvas } from '../gl.ts';

// The lens: a narrow frame takes a wider one.
export let F = 1.3, HZ = 0.42, asp = 16 / 9;
// The frame runs from the dash top to the roof lining; a tall frame keeps all of the glass.
export function lens() {
  asp = canvas.width / Math.max(1, canvas.height);
  const tall = smooth(1.3, 0.7, asp);
  const lo = mix(18.5, 18, tall) * D2R, hi = mix(20, 21, tall) * D2R;
  F = 1 / (Math.tan(hi) + Math.tan(lo)) / val('fov', VIEW.fov);
  HZ = Math.tan(lo) * F * val('fov', VIEW.fov);
}
// The camera from the Dev rows: the eye in the car's frame, and a turn, pitch then yaw.
export const cam = { eye: new Float32Array(3), rot: new Float32Array(9) };
// The head turns a little after the mouse, in degrees, on a spring.
export const sway = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 };
export const SWAY_YAW = 1.5, SWAY_PITCH = 0.8;
export function stepSway(dt: number) {
  if (reduced()) { Object.assign(sway, { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 }); return; }
  // Damping under critical gives a small overshoot: the wobble.
  const k = 40, c = 7;
  sway.vx += (k * (sway.tx - sway.x) - c * sway.vx) * dt;
  sway.vy += (k * (sway.ty - sway.y) - c * sway.vy) * dt;
  sway.x += sway.vx * dt;
  sway.y += sway.vy * dt;
}
export const swaying = () => Math.abs(sway.tx - sway.x) + Math.abs(sway.ty - sway.y) + Math.abs(sway.vx) + Math.abs(sway.vy) > 1e-3;
export function camera() {
  cam.eye.set([val('eyeX', VIEW.eyeX), val('eyeY', VIEW.eyeY), val('eyeZ', VIEW.eyeZ)]);
  const p = (val('pitch', VIEW.pitch) + sway.y) * D2R, y = (val('yaw', VIEW.yaw) + sway.x) * D2R, cp = Math.cos(p), sp = Math.sin(p), cy = Math.cos(y), sy = Math.sin(y);
  // Column-major: yaw about y after pitch about x.
  cam.rot.set([cy, 0, -sy, sy * sp, cp, cy * sp, sy * cp, -sp, cy * cp]);
}

// The film's first look: the place from across the lot. Wide and tall stages frame it apart.
// p is the camera in tunnel metres; yaw and pitch in degrees; half is half the frame's height.
const SHOT = {
  wide: { p: [-9.6, 1.65, -16.8], yaw: 28, pitch: 10.5, half: 25.3 },
  tall: { p: [-9.0, 1.5, -26.0], yaw: 16, pitch: 11, half: 34 },
};
export const shot = { pos: new Float32Array(3), rot: new Float32Array(9), F: 1.3 };
export function shotCam() {
  const k = smooth(1.3, 0.6, asp), w = SHOT.wide, t = SHOT.tall;
  shot.pos.set([mix(w.p[0], t.p[0], k) + val('shotX', 0), mix(w.p[1], t.p[1], k) + val('shotY', 0), mix(w.p[2], t.p[2], k) + val('shotZ', 0)]);
  const yaw = (mix(w.yaw, t.yaw, k) + val('shotYaw', 0)) * D2R, pitch = (mix(w.pitch, t.pitch, k) + val('shotPitch', 0)) * D2R;
  shot.F = 0.5 / Math.tan(Math.min(80, mix(w.half, t.half, k) * val('shotFov', 1)) * D2R);
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  // Columns: right, up, ahead.
  shot.rot.set([cy, 0, -sy, -sy * sp, cp, -cy * sp, sy * cp, sp, cy * cp]);
}
