// The frame loop: full rate while the hand pulls, 30 fps while it only spins, then sleep.
import { reduced } from '../../shared/stim.js';
import { state } from './state.ts';
import { held, qs, renderer } from './setup.ts';
import { camera, scene, spinning } from './world.ts';
import { clay, clayHeight, rebuild } from './pot.ts';
import { grow, stepFold } from './clay.ts';
import { follow } from './view.ts';
import { noteHeight } from './ruler.ts';
import { keyStep } from './input.ts';

const SLEEP = +(qs.get('sleep') ?? '') || 60000;
// Reduced motion spins the wheel only while the hand works.
const CALM = 1500;
// Seconds from rest to full speed, and from full speed to rest.
export const WHEEL = { up: 1.2, down: 2 };
let lastDraw = 0, lastInput = performance.now();
// A sinking fold keeps the loop at full rate.
let sinkingNow = false;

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
  const awake = state.pressed || idle < (reduced() ? CALM : SLEEP);
  const goal = awake && !held ? state.rps : 0;
  const rate = state.rps / Math.max(0.1, goal > state.spin ? WHEEL.up : WHEEL.down);
  state.spin = goal > state.spin ? Math.min(goal, state.spin + rate * dt) : Math.max(goal, state.spin - rate * dt);
  const lively = state.pressed || state.dirty || sinkingNow || idle < 1500;
  if (lively || now - lastDraw >= 1000 / 30 - 2) {
    const step = Math.min(0.1, (now - (lastDraw || now)) / 1000) || dt;
    let moving = false;
    try {
      // Seen from above, the wheel turns anticlockwise.
      spinning.rotation.y += state.spin * Math.PI * 2 * step;
      keyStep(step);
      // A tall thin wall feeds its own wobble while the wheel turns.
      if (state.spin > 0 && grow(clay, step * state.spin / state.rps)) state.dirty = true;
      // A fold runs on its own clock, wheel or no wheel.
      const sinking = stepFold(clay, step);
      sinkingNow = sinking;
      if (sinking) state.dirty = true;
      const h = clayHeight();
      // Only a standing pot counts toward the best mark.
      if (clay.fold < 0) noteHeight(h, now);
      moving = follow(h, step) || sinking;
    } finally { draw(); }
    lastDraw = now;
    // At rest, with the view settled, the loop stops.
    if (state.spin === 0 && !state.pressed && !moving) return;
  }
  state.raf = requestAnimationFrame(loop);
}
export function wake() {
  lastInput = performance.now();
  if (state.ready && state.visible && !state.raf) { state.lastT = lastDraw = performance.now(); state.raf = requestAnimationFrame(loop); }
}
