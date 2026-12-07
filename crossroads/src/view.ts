// The camera: an orbit round the pole, from the whole crossroads to the lens.
// Far off it looks at the pole; close in it looks at the head.
import { MathUtils, Vector3 } from 'three';
import { onQuality, pixelRatio, reduced } from '../../shared/stim.js';
import { renderer, stage } from './setup.ts';
import { camera, SCENE } from './world.ts';
import { rig } from './head.ts';
import { postSize } from './post.ts';

// The opening view: a little off the road's axis.
// The viewer uses a longer lens from further back, as a street photographer does.
export const WIDE = SCENE ? { az: 28, el: 9, dist: 16 } : { az: 28, el: 4, dist: 6.2 };
// Bearing and elevation in degrees, distance in metres, the narrowest lens.
// The Dev sheet edits these.
export const CAM = { ...WIDE, fov: SCENE ? 35 : 24 };
export type CamKey = keyof typeof CAM;
export const LIMIT = { near: 1.0, far: SCENE ? 45 : 18, low: -4, high: 70 };

// The goal the pointer sets; CAM eases toward it.
export const goal = { az: CAM.az, el: CAM.el, dist: CAM.dist };
const look = new Vector3();

export function clampGoal() {
  goal.el = MathUtils.clamp(goal.el, LIMIT.low, LIMIT.high);
  goal.dist = MathUtils.clamp(goal.dist, LIMIT.near, LIMIT.far);
}
export function setGoal(az: number, el: number, dist: number) {
  goal.az = az; goal.el = el; goal.dist = dist;
  clampGoal();
}

// Moves CAM toward the goal; true while it still moves.
export function ease(dt: number) {
  const k = reduced() ? 1 : 1 - Math.exp(-dt * 9);
  let moving = false;
  for (const key of ['az', 'el', 'dist'] as const) {
    const d = goal[key] - CAM[key];
    CAM[key] = Math.abs(d) < 1e-4 * (key === 'dist' ? CAM.dist : 1) ? goal[key] : CAM[key] + d * k;
    if (CAM[key] !== goal[key]) moving = true;
  }
  aim();
  return moving;
}

export function aim() {
  // 0 far off, 1 at the lens, on a log scale of distance.
  const near = MathUtils.smoothstep(Math.log(LIMIT.far / CAM.dist) / Math.log(LIMIT.far / LIMIT.near), 0.25, 0.95);
  // The viewer keeps the head in frame; the scene shows the pole.
  const lowY = SCENE ? Math.min(1.7, rig.far.y) : rig.far.y;
  look.set(MathUtils.lerp(rig.far.x, rig.look.x, near), MathUtils.lerp(lowY, rig.look.y, near), MathUtils.lerp(rig.far.z, rig.look.z + 0.12, near));
  const a = CAM.az * Math.PI / 180, e = CAM.el * Math.PI / 180;
  camera.position.set(look.x + Math.sin(a) * Math.cos(e) * CAM.dist, look.y + Math.sin(e) * CAM.dist, look.z + Math.cos(a) * Math.cos(e) * CAM.dist);
  // The eye stays above the ground.
  camera.position.y = Math.max(0.25, camera.position.y);
  camera.lookAt(look);
  // A narrow stage widens the lens so the width keeps 30 degrees, 20 in the viewer.
  const half = (SCENE ? 15 : 10) * Math.PI / 180;
  const tall = 2 * Math.atan(Math.tan(half) / camera.aspect) * 180 / Math.PI;
  camera.fov = Math.min(80, Math.max(CAM.fov, tall));
  camera.updateProjectionMatrix();
}
export function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
  renderer.setPixelRatio(pixelRatio(w, h));
  renderer.setSize(w, h, false);
  postSize(w, h);
  camera.aspect = w / h;
  aim();
}
onQuality(() => resize());
