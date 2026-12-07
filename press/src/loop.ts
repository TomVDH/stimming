// The frame loop: it runs while the ram moves, then stops.
import { state } from './state.ts';
import { held, renderer } from './setup.ts';
import { camera, scene } from './scene/world.ts';
import { ram } from './scene/frame.ts';
import { shown, stepPress } from './ram.ts';
import { press, show, thing } from './thing.ts';
import { stepGauge } from './scene/gauge.ts';

export function draw() {
  try {
    ram.position.y = press.face;
    show(shown(press, thing));
  } finally { renderer.render(scene, camera); }
}
function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  const dt = Math.min(0.05, (now - (state.lastT || now)) / 1000);
  state.lastT = now;
  let moved = false;
  try {
    moved = stepPress(press, thing, state.pressed && !held, dt);
    moved = stepGauge(press.F, dt) || moved;
    moved = thing.step(dt, press.face) || moved;
  } finally { draw(); }
  // A still ram and a still needle end the loop; a press or a release wakes it.
  if (moved || held) state.raf = requestAnimationFrame(loop);
}
export function wake() {
  if (state.ready && state.visible && !state.raf) { state.lastT = performance.now(); state.raf = requestAnimationFrame(loop); }
}
