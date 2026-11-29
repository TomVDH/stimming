// Load order: view/tracers runs first.
import './tracers.ts';
import { camera } from '../setup.ts';
import type { Shot } from '../keeper/shots.ts';

// The camera at one shot; view/director picks the shot.
export function setShot(s: Shot): void {
  camera.position.set(s.eye[0], s.eye[1], s.eye[2]);
  camera.lookAt(s.look[0], s.look[1], s.look[2]);
  if (camera.fov !== s.fov) { camera.fov = s.fov; camera.updateProjectionMatrix(); }
}

// The canvas's aspect; main.ts calls it on resize.
export function applyCamera(a: number): void {
  camera.aspect = a;
  camera.updateProjectionMatrix();
}

// A redraw hook; loop.ts sets it.
export const viewHooks: { draw?(): void } = {};
