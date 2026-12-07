// The frame loop: it runs while something moves or the clock runs.
import { state } from './state.ts';
import { qs, renderer } from './setup.ts';
import { camera, scene } from './scene/world.ts';
import { stepTilt } from './tilt.ts';
import { running, stepPlay } from './play.ts';
import { slowStep } from './view.ts';

const SLEEP = +(qs.get('sleep') ?? '') || 60000;
let lastInput = performance.now();
// Frames still to draw after an input, for Dev rows and Reset.
let owed = 0;

export function draw() { renderer.render(scene, camera); }

function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  const gap = Math.max(0, (now - state.lastT) / 1000);
  const dt = Math.min(0.05, gap);
  state.lastT = now;
  let moving = false;
  try {
    const leaning = stepTilt(dt);
    moving = stepPlay(dt) || leaning;
  } finally {
    // A resting ball under a running clock needs no new picture.
    if (moving || owed > 0) { draw(); owed--; }
  }
  // The 0.25 s cap skips a compile hitch.
  if (slowStep(now, Math.min(0.25, gap))) draw();
  // Sleep pauses the clock too.
  if ((moving || running()) && now - lastInput < SLEEP) state.raf = requestAnimationFrame(loop);
}
export function wake() {
  lastInput = performance.now();
  owed = 2;
  if (state.ready && state.visible && !state.raf) { state.lastT = performance.now(); state.raf = requestAnimationFrame(loop); }
}
