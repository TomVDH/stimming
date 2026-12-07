// The frame loop: full rate while anything moves, then no frames at all.
import { state } from './state.ts';
import { held, renderer } from './setup.ts';
import { camera, scene } from './scene/world.ts';
import { bake } from './scene/backdrop.ts';
import { poll } from './input.ts';
import { moving, pose, stepRig } from './rig.ts';

export function draw() {
  try { pose(); bake(); } finally { renderer.render(scene, camera); }
}
function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  const dt = Math.max(0, Math.min(0.05, (now - state.lastT) / 1000));
  state.lastT = now;
  try {
    if (!held) { poll(now); stepRig(dt); }
  } finally { draw(); }
  if (state.pressed || moving()) state.raf = requestAnimationFrame(loop);
}
export function wake() {
  if (state.ready && state.visible && !state.raf) { state.lastT = performance.now(); state.raf = requestAnimationFrame(loop); }
}
