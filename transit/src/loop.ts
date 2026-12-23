// The frame loop: it runs while the view turns or a wall moves, then stops.
import { state } from './state.ts';
import { held, renderer } from './setup.ts';
import { camera, scene } from './scene/world.ts';
import { CAM, D, stepView } from './view.ts';
import { stepCut } from './scene/cut.ts';
import { reduced } from '../../shared/stim.js';

/** Draws a still view, with each wall where it belongs. */
export function draw() {
  stepCut(CAM.az, 0, !state.raf);
  renderer.render(scene, camera);
}
function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  const gap = (now - (state.lastT || now)) / 1000;
  state.lastT = now;
  D.frame(gap);
  let moving = false;
  try {
    const dt = Math.min(0.05, gap), turning = stepView(dt);
    moving = stepCut(CAM.az, dt, reduced()) || turning;
  } finally { renderer.render(scene, camera); }
  if (moving || held) state.raf = requestAnimationFrame(loop);
}
export function wake() {
  if (state.ready && state.visible && !state.raf) { state.lastT = performance.now(); state.raf = requestAnimationFrame(loop); }
}
