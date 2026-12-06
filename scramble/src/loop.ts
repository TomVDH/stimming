// The frame loop: the crowd moves at 30 fps, then sleeps after a quiet minute.
import { reduced } from '../../shared/stim.js';
import { state } from './state.ts';
import { held, qs, renderer } from './setup.ts';
import { scene, stepWorld } from './world.ts';
import { camera } from './view.ts';

// QA can shorten the sleep with ?sleep=<ms>.
const SLEEP = +(qs.get('sleep') ?? '') || 60000;
const FRAME = 1000 / 30;
let lastDraw = 0, lastInput = performance.now(), pace = reduced() ? 0 : 1;

export function draw() {
  renderer.render(scene, camera);
}
function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  const dt = Math.min(0.1, (now - (state.lastT || now)) / 1000);
  state.lastT = now;
  // Motion eases out over 2 s once idle; reduced motion keeps it off.
  const awake = !reduced() && now - lastInput < SLEEP;
  pace = awake ? Math.min(1, pace + dt / 2) : Math.max(0, pace - dt / 2);
  if (pace === 0) { draw(); return; }
  if (now - lastDraw >= FRAME - 2) {
    const step = held ? 0 : Math.min(0.1, (now - lastDraw) / 1000);
    stepWorld(step * pace);
    draw();
    lastDraw = now;
  }
  state.raf = requestAnimationFrame(loop);
}
// Starts the loop, or keeps it awake.
export function wake() {
  lastInput = performance.now();
  if (state.ready && state.visible && !state.raf) { state.lastT = lastDraw = performance.now(); state.raf = requestAnimationFrame(loop); }
}
// One frame for a still change, such as a Dev row while asleep.
export function redraw() {
  if (!state.ready || !state.visible) return;
  if (state.raf) return;
  state.raf = requestAnimationFrame(() => { state.raf = 0; draw(); });
}
