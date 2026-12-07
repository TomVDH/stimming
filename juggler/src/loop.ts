// The frame loop: full rate while the hands juggle, then sleep.
import { reduced } from '../../shared/stim.js';
import { sim, state } from './state.ts';
import { held, qs, renderer } from './setup.ts';
import { step } from './pattern.ts';
import { camera, scene } from './scene/world.ts';
import { syncBalls } from './scene/balls.ts';
import { syncHands } from './scene/hands.ts';
import { aim, framing } from './view.ts';

const SLEEP = +(qs.get('sleep') ?? '') || 60000;
// Reduced motion stops the hands soon after the last input.
const CALM = 8000;
// Seconds the pattern takes to slow to a stop.
const EASE = 2;
let lastInput = performance.now();

export function draw() {
  try { syncHands(); syncBalls(); } finally { renderer.render(scene, camera); }
}
function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  const dt = Math.min(0.05, (now - (state.lastT || now)) / 1000);
  state.lastT = now;
  if (state.pressed) lastInput = now;
  const over = (now - lastInput - (reduced() ? CALM : SLEEP)) / 1000;
  // Balls on the way down finish their fall first.
  const rate = sim.mode === 'loose' ? 1 : Math.min(1, Math.max(0, 1 - over / EASE));
  try {
    if (!held) step(sim, dt * rate);
    aim(dt);
  } finally { draw(); }
  if (rate > 0 || framing()) state.raf = requestAnimationFrame(loop);
}
export function wake() {
  lastInput = performance.now();
  if (state.ready && state.visible && !state.raf) { state.lastT = performance.now(); state.raf = requestAnimationFrame(loop); }
}
