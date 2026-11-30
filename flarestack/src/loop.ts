// The frame loop: full rate in an event, 30 fps while drifting, then sleep.
import { reduced } from '../../shared/stim.js';
import { state } from './state.ts';
import { held, qs, renderer } from './setup.ts';
import { applyDay, camera, clock, scene } from './scene/world.ts';
import { runSea, stepSea } from './sea/sea.ts';
import { renderClouds } from './scene/sky.ts';
import { drift } from './view.ts';

// QA can shorten the sleep with ?sleep=<ms>.
const SLEEP = +qs.get('sleep')! || 60000;
let lastDraw = 0, lastInput = performance.now(), pace = reduced() ? 0 : 1;

export function draw() {
  try { applyDay(); runSea(renderer); renderClouds(renderer, camera); } finally { renderer.render(scene, camera); }
}
function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  const dt = Math.min(0.05, (now - (state.lastT || now)) / 1000);
  state.lastT = now;
  // Ambient motion eases out over 2 s once idle; reduced motion keeps it off.
  const awake = !reduced() && now - lastInput < SLEEP;
  pace = awake ? Math.min(1, pace + dt / 2) : Math.max(0, pace - dt / 2);
  // An hour change in flight is an event.
  const lively = clock.moving;
  if (!lively && pace === 0) { draw(); return; }
  if (lively || now - lastDraw >= 31) {
    // A drift frame covers the gap since the last draw, never more than 0.1 s.
    const step = held ? 0 : lively ? dt : Math.min(0.1, Math.max(dt, (now - lastDraw) / 1000));
    clock.step(step);
    drift(step, pace);
    stepSea(step * pace);
    draw();
    lastDraw = now;
  }
  state.raf = requestAnimationFrame(loop);
}
export function wake() {
  lastInput = performance.now();
  if (state.ready && state.visible && !state.raf) { state.lastT = lastDraw = performance.now(); state.raf = requestAnimationFrame(loop); }
}
