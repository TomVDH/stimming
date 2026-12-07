// The frame loop: it runs while something moves, then stops.
import { reduced } from '../../shared/stim.js';
import { state } from './state.ts';
import { renderer } from './setup.ts';
import { camera, scene } from './scene/world.ts';
import { syncBoomerang } from './scene/boomerang.ts';
import { catchable, launch, step } from './flight.ts';
import { CAM, faceFront, follow, head } from './view.ts';

// The flight runs on short steps, so the frame rate cannot bend the loop.
const TICK = 1 / 240;
// Seconds a missed boomerang lies before it is back in the hand.
const FETCH = 2.5;
let owed = 0;
let fetchTimer = 0;

export function draw() {
  try { syncBoomerang(0, reduced()); } finally { renderer.render(scene, camera); }
}

function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  const dt = Math.min(0.05, (now - (state.lastT || now)) / 1000);
  state.lastT = now;
  let turning = false;
  try {
    const b = state.body;
    if (state.phase === 'flight' && b) {
      state.age += dt;
      for (owed += dt; owed >= TICK; owed -= TICK) step(b, TICK);
      if (b.mode === 'rest') {
        state.phase = 'down';
        fetchTimer = window.setTimeout(fetch, FETCH * 1000);
      }
    }
    turning = follow(dt);
    syncBoomerang(dt, reduced());
  } finally { renderer.render(scene, camera); }
  if (state.phase === 'flight' || state.phase === 'drag' || turning) state.raf = requestAnimationFrame(loop);
}

export function wake() {
  if (state.ready && state.visible && !state.raf) { state.lastT = performance.now(); state.raf = requestAnimationFrame(loop); }
}

export function throwIt(turn: number, speed: number) {
  state.body = launch(head.yaw + turn, speed);
  state.phase = 'flight';
  state.age = owed = 0;
  wake();
}

// Puts the boomerang back in the hand.
export function fetch() {
  clearTimeout(fetchTimer);
  state.phase = 'hand';
  state.body = null;
  state.pull.x = state.pull.y = 0;
  wake();
}

// A tap in the window catches it.
export function tryCatch() {
  if (state.body && catchable(state.body, CAM.eye)) fetch();
}

export function reset() { fetch(); faceFront(); draw(); }
