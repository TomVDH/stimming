// The frame loop: full rate in play, 30 fps on a still lake, then sleep.
import { reduced } from '../../shared/stim.js';
import { splashing, stepSplash } from './scene/splash.ts';
import { ringsAlive, waterU } from './scene/water.ts';
import { camera, scene } from './scene/world.ts';
import { qs, renderer } from './setup.ts';
import { state } from './state.ts';
import { stepThrow, throwBusy } from './throw.ts';

const SLEEP = +(qs.get('sleep') ?? '') || 60000;
let lastDraw = 0, lastInput = performance.now();

export function draw() {
  waterU.uTime.value = state.clock;
  renderer.render(scene, camera);
}
function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  if (state.pressed) lastInput = now;
  const idle = now - lastInput;
  const busy = state.pressed || throwBusy() || splashing() || ringsAlive(state.clock);
  const lively = busy || idle < 1500;
  // Reduced motion has no ambient drift, so a still lake needs no frames.
  if (!lively && (reduced() || idle >= SLEEP)) { draw(); return; }
  // The ambient swell draws at 30 fps.
  if (lively || now - lastDraw >= 1000 / 30 - 2) {
    const dt = Math.min(0.05, (now - (state.lastT || now)) / 1000);
    state.lastT = now;
    try {
      state.clock += dt;
      if (!reduced()) waterU.uDrift.value += dt;
      stepThrow(dt);
      stepSplash(dt);
    } finally { draw(); }
    lastDraw = now;
  }
  state.raf = requestAnimationFrame(loop);
}
export function wake() {
  lastInput = performance.now();
  if (state.ready && state.visible && !state.raf) { state.lastT = lastDraw = performance.now(); state.raf = requestAnimationFrame(loop); }
}
