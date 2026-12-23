// The frame loop: full rate while the plane or the view moves, else none.
import { HAND, step } from './glide.ts';
import { held, renderer } from './setup.ts';
import { state } from './state.ts';
import { camera, scene } from './scene/world.ts';
import { posePlane } from './scene/plane.ts';
import { placeTally } from './ui/tally.ts';
import { follow } from './view.ts';

// The sim step, small enough for a tight loop.
const STEP = 1 / 240;
let left = 0;

export function draw() {
  try { posePlane(); placeTally(); } finally { renderer.render(scene, camera); }
}
function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  const dt = Math.min(0.05, (now - (state.lastT || now)) / 1000);
  state.lastT = now;
  const p = state.flight;
  let more = false;
  try {
    // The intro holds the sim.
    if (p && !held) {
      for (left += dt; left >= STEP; left -= STEP) step(p, STEP);
    }
    more = follow(p?.x ?? HAND.x, p?.y ?? HAND.y, dt) || (!!p && p.phase !== 'rest');
  } finally { draw(); }
  if (more) state.raf = requestAnimationFrame(loop);
}
export function wake() {
  if (state.ready && state.visible && !state.raf) { state.lastT = performance.now(); state.raf = requestAnimationFrame(loop); }
}
