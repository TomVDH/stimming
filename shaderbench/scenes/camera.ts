// The camera every scene shares: three set views, the moves, the hand.
import { MathUtils, Vector3, type PerspectiveCamera } from 'three/webgpu';
import type { LabScene, View } from './types.js';

export const MOVES = ['still', 'sweep', 'pan', 'track', 'orbit', 'hand'] as const;
export type Move = (typeof MOVES)[number];
export type ViewName = keyof LabScene['views'];

const RAD = MathUtils.DEG2RAD;
// Each move at speed 1, in degrees a second.
const RATE = { still: 0, sweep: 24, pan: 20, track: 14, orbit: 12, hand: 0 };
// How far each move goes to each side, as a share of the view's limits.
const REACH = { sweep: 0.7, pan: 1, track: 0.5, orbit: 0.8 };
/** A triangle wave from -a to a, with a slope of 1. */
const tri = (p: number, a: number) => { const f = (((p + a) % (4 * a)) + 4 * a) % (4 * a); return f < 2 * a ? f - a : 3 * a - f; };
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export function makeCamera(camera: PerspectiveCamera, scene: LabScene) {
  let name: ViewName = 'wide', view: View = scene.views.wide, move: Move = 'still', path = 0, yaw = 0, pitch = 0, zoom = 1;
  const eye = new Vector3(), target = new Vector3(), side = new Vector3(), arm = new Vector3(), UP = new Vector3(0, 1, 0);
  camera.near = scene.near;
  camera.far = scene.far;
  const pose = () => {
    // A scene's knob may move a view.
    view = scene.views[name];
    eye.set(...view.eye);
    target.set(...view.target);
    arm.copy(eye).sub(target);
    side.crossVectors(UP, arm).normalize();
    let turn = yaw;
    if (move === 'sweep') turn += view.yaw * REACH.sweep * Math.sin(path / (view.yaw * REACH.sweep || 1));
    else if (move === 'pan') turn += tri(path, view.yaw * REACH.pan || 1);
    else if (move === 'track') {
      const s = tri(path, view.yaw * REACH.track || 1) * RAD * Math.min(arm.length(), 6);
      eye.addScaledVector(side, s);
      target.addScaledVector(side, s);
    } else if (move === 'orbit') eye.copy(target).add(arm.applyAxisAngle(UP, tri(path, view.yaw * REACH.orbit || 1) * RAD));
    camera.position.copy(eye);
    camera.up.copy(UP);
    camera.lookAt(target);
    camera.rotateOnWorldAxis(UP, clamp(turn, -view.yaw, view.yaw) * RAD);
    camera.rotateX(clamp(pitch, -view.pitch, view.pitch) * RAD);
    // A tall frame keeps the view's width at 4 to 3.
    const k = Math.tan(view.fov * RAD / 2) / zoom;
    camera.fov = 2 * Math.atan(Math.max(k, k * (4 / 3) / camera.aspect)) / RAD;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  };
  return {
    pose,
    /** Keep the hand's turn and zoom while comparing versions of this view. */
    scene(next: LabScene) {
      scene = next;
      camera.near = next.near;
      camera.far = next.far;
    },
    view(next: ViewName) { name = next; view = scene.views[name]; yaw = pitch = path = 0; zoom = 1; },
    move(next: Move) { if (next !== move) { move = next; path = 0; } },
    advance(dt: number, speed: number) { path += dt * speed * RATE[move]; },
    /** A drag in CSS pixels, on a frame h pixels high. */
    drag(dx: number, dy: number, h: number) {
      const k = camera.fov / Math.max(1, h);
      yaw = clamp(yaw + dx * k, -view.yaw, view.yaw);
      pitch = clamp(pitch + dy * k, -view.pitch, view.pitch);
    },
    zoom(by: number) { zoom = clamp(zoom * by, ...view.zoom); },
    home() { yaw = pitch = 0; zoom = 1; },
  };
}
