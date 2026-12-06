// The frame loop: full rate in play, 30 fps while it only spins, then sleep.
import { reduced } from '../../shared/stim.js';
import { state } from './state.ts';
import { held, qs, renderer } from './setup.ts';
import { camera, scene, spinning } from './scene/world.ts';
import { placeGrain, rebuild } from './piece.ts';
import { GRAIN, woodU } from './wood.ts';
import { stepTool, toolMoving } from './tool.ts';
import { driftDust, syncDust } from './scene/dust.ts';

const SLEEP = +(qs.get('sleep') ?? '') || 60000;
// Reduced motion lets the lathe run down soon after the hand stops.
const CALM = 3000;
// The motor takes about a second to spin up and two to run down.
const SPIN_UP = 1.2, SPIN_DOWN = 0.5;
let lastDraw = 0, lastInput = performance.now();

export function draw() {
  try { rebuild(); placeGrain(); syncDust(); } finally { renderer.render(scene, camera); }
}
function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  const dt = Math.min(0.05, (now - (state.lastT || now)) / 1000);
  state.lastT = now;
  if (state.pressed) lastInput = now;
  const idle = now - lastInput;
  const on = !held && idle < (reduced() ? CALM : SLEEP);
  const goal = on ? state.rps : 0;
  const rate = (goal > state.spin ? SPIN_UP : SPIN_DOWN) * Math.max(state.rps, 0.5);
  state.spin = goal > state.spin ? Math.min(goal, state.spin + rate * dt) : Math.max(goal, state.spin - rate * dt);
  const lively = state.pressed || idle < 1500 || toolMoving();
  if (state.spin === 0 && !lively) { woodU.uBlur.value = 0; draw(); return; }
  // While it only spins, the loop draws at 30 fps.
  if (lively || now - lastDraw >= 1000 / 30 - 2) {
    const step = Math.min(0.1, (now - (lastDraw || now)) / 1000) || dt;
    try {
      const turn = state.spin * Math.PI * 2 * step;
      spinning.rotation.x -= turn;
      woodU.uBlur.value = Math.min(Math.PI * 2, turn * GRAIN.shutter);
      stepTool(step);
      driftDust(step);
    } finally { draw(); }
    lastDraw = now;
  }
  state.raf = requestAnimationFrame(loop);
}
export function wake() {
  lastInput = performance.now();
  if (state.ready && state.visible && !state.raf) { state.lastT = lastDraw = performance.now(); state.raf = requestAnimationFrame(loop); }
}
