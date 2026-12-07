// The frame loop: the crowd drifts at 30 fps while the page shows.
import { reduced } from '../../shared/stim.js';
import { state } from './state.ts';
import { held, renderer } from './setup.ts';
import { scene, stepWorld, stirring } from './world.ts';
import { camera, zoomStep } from './view.ts';

// The toy never sleeps on idle (Tom, 2026-12-06: "Yes, keep moving").
const FRAME = 1000 / 30;
// Under reduced motion a tap stirs the crowd at half pace (Tom, 2026-12-06: "Yes, softly").
const SOFT = 0.5;
let lastDraw = 0, pace = reduced() ? 0 : 1;

export function draw() {
  renderer.render(scene, camera);
}
function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  const dt = Math.min(0.1, (now - (state.lastT || now)) / 1000);
  state.lastT = now;
  // Reduced motion eases the crowd to a stop over 2 s, after any stir.
  const goal = !reduced() ? 1 : stirring() ? SOFT : 0;
  pace = pace < goal ? Math.min(goal, pace + dt / 2) : Math.max(goal, pace - dt / 2);
  if (pace === 0) { zoomStep(0, true); draw(); return; }
  // A failed step still draws the frame and keeps the loop.
  try {
    if (now - lastDraw >= FRAME - 2) {
      const step = held ? 0 : Math.min(0.1, (now - lastDraw) / 1000);
      try {
        stepWorld(step * pace);
        zoomStep((now - lastDraw) / 1000);
      } finally { draw(); lastDraw = now; }
    }
  } finally { state.raf = requestAnimationFrame(loop); }
}
// Starts the loop.
export function wake() {
  if (state.ready && state.visible && !state.raf) { state.lastT = lastDraw = performance.now(); state.raf = requestAnimationFrame(loop); }
}
// One frame for a still change, such as a Dev row under reduced motion.
export function redraw() {
  if (!state.ready || !state.visible) return;
  if (state.raf) return;
  state.raf = requestAnimationFrame(() => { state.raf = 0; zoomStep(0, true); draw(); });
}
