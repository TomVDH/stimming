// The thrower's head: where it looks, and the canvas size.
import { detail } from '../../shared/detail.js';
import { renderer, stage } from './setup.ts';
import { camera } from './scene/world.ts';
import { state } from './state.ts';

// Slow frames step down: pixel ratio, then shadow, then grass and leaves.
// main.ts sets the scene cuts, so the scene keeps its load order.
let cut: (rung: number) => void = () => {};
export const onRung = (fn: (rung: number) => void) => { cut = fn; };
export const quality = detail({ steps: 3, settle: 2, onChange: (_level: number, rung: number) => { cut(rung); resize(); } });

// Eye height, lens, rest pitch and head speed; the Dev sheet (?dev) edits these.
export const CAM = { eye: 1.7, fov: 58, pitch: 0.02, follow: 6 };
export type CamKey = keyof typeof CAM;

// The head turn in radians, positive to the right, and the tilt up.
export const head = { yaw: 0, pitch: CAM.pitch };
// Near the eye the head holds still, so a pass cannot whip it round.
const HOLD = 3;
// The head turns this fast at most, in radians a second.
const TURN = 3.5;

export function aim() {
  camera.position.set(0, CAM.eye, 0);
  camera.rotation.set(head.pitch, -head.yaw, 0);
  camera.fov = camera.aspect < 1 ? Math.max(CAM.fov, 68) : CAM.fov;
  camera.updateProjectionMatrix();
}

// Follows the boomerang; returns true while the head still moves.
export function follow(dt: number, calm: boolean): boolean {
  const b = state.body;
  let yaw = head.yaw, pitch = head.pitch;
  if (b && (state.phase === 'flight' || state.phase === 'down')) {
    const far = Math.hypot(b.x, b.z);
    if (far > HOLD) {
      yaw = Math.atan2(b.x, -b.z);
      pitch = Math.max(-0.35, Math.min(0.45, Math.atan2(b.y - CAM.eye, far)));
    }
  } else pitch = CAM.pitch;
  const dy = Math.atan2(Math.sin(yaw - head.yaw), Math.cos(yaw - head.yaw));
  // Reduced motion turns the head more gently.
  const soft = calm ? 0.5 : 1;
  const k = 1 - Math.exp(-dt * CAM.follow * soft);
  head.yaw += Math.max(-TURN * soft * dt, Math.min(TURN * soft * dt, dy * k));
  head.pitch += (pitch - head.pitch) * k;
  aim();
  return Math.abs(dy) > 1e-3 || Math.abs(pitch - head.pitch) > 1e-3;
}

export function faceFront() { head.yaw = 0; head.pitch = CAM.pitch; aim(); }

export function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
  renderer.setPixelRatio(quality.dpr(w, h));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  aim();
}