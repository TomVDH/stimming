// The frame loop: full rate in play, 30 fps turning, then sleep.
import { reduced } from '../../shared/stim.js';
import { state } from './state.ts';
import { held, qs, renderer } from './setup.ts';
import { camera, scene, spinning } from './scene/world.ts';
import { cone, rebuild } from './meat.ts';
import { heat } from './cone.ts';
import { HEAT } from './scene/heater.ts';
import { knifeMoving, stepKnife } from './knife.ts';
import { slicesFalling, stepSlices } from './slices.ts';
import { stepWrap, wrapBusy } from './wrap.ts';

const SLEEP = +(qs.get('sleep') ?? '') || 60000;
// Reduced motion stops the spit soon after the hand stops.
const CALM = 3000;
// Seconds the spit takes to stop, and to start again.
export const SPIN = { ease: 2 };
let lastDraw = 0, lastInput = performance.now();

export function draw() {
  try { rebuild(); } finally { renderer.render(scene, camera); }
}
function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  const dt = Math.min(0.05, (now - (state.lastT || now)) / 1000);
  state.lastT = now;
  if (state.pressed) lastInput = now;
  const idle = now - lastInput;
  // A long idle lets the spit run down; input starts it again.
  const goal = idle < (reduced() ? CALM : SLEEP) && !held ? state.rps : 0;
  const rate = state.rps / Math.max(0.1, SPIN.ease);
  state.spin = goal > state.spin ? Math.min(goal, state.spin + rate * dt) : Math.max(goal, state.spin - rate * dt);
  const lively = state.pressed || idle < 1500 || knifeMoving() || slicesFalling() || wrapBusy();
  if (state.spin === 0 && !lively) { draw(); return; }
  // While the spit only turns, the loop draws at 30 fps.
  if (lively || now - lastDraw >= 1000 / 30 - 2) {
    const step = Math.min(0.1, (now - (lastDraw || now)) / 1000) || dt;
    try {
      spinning.rotation.y += state.spin * Math.PI * 2 * step;
      heat(cone, spinning.rotation.y, HEAT.hot, HEAT.half, HEAT.rate, step);
      stepKnife(step);
      stepSlices(step);
      stepWrap(step);
    } finally { draw(); }
    lastDraw = now;
  }
  state.raf = requestAnimationFrame(loop);
}
export function wake() {
  lastInput = performance.now();
  if (state.ready && state.visible && !state.raf) { state.lastT = lastDraw = performance.now(); state.raf = requestAnimationFrame(loop); }
}
