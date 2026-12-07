// The frame loop: it runs while the board or the ball moves, then stops.
import { state } from './state.ts';
import { qs, renderer } from './setup.ts';
import { camera, scene } from './scene/world.ts';
import { stepTilt } from './tilt.ts';
import { stepPlay } from './play.ts';
import { slowStep } from './view.ts';

const SLEEP = +(qs.get('sleep') ?? '') || 60000;
let lastInput = performance.now();

export function draw() { renderer.render(scene, camera); }

function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  const gap = Math.max(0, (now - state.lastT) / 1000);
  const dt = Math.min(0.05, gap);
  state.lastT = now;
  let busy = false;
  try {
    const leaning = stepTilt(dt);
    busy = stepPlay(dt) || leaning;
  } finally { draw(); }
  // The 0.25 s cap skips a compile hitch.
  slowStep(now, Math.min(0.25, gap));
  if (busy && now - lastInput < SLEEP) state.raf = requestAnimationFrame(loop);
}
export function wake() {
  lastInput = performance.now();
  if (state.ready && state.visible && !state.raf) { state.lastT = performance.now(); state.raf = requestAnimationFrame(loop); }
}
