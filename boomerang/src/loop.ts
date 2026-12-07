// The frame loop: it runs while something moves, then stops.
import { reduced } from '../../shared/stim.js';
import { state } from './state.ts';
import { renderer } from './setup.ts';
import { camera, scene } from './scene/world.ts';
import { attempt, drift, launch, NEAR, nextWind, step } from './flight.ts';
import type { WindKind } from './flight.ts';
import { call, showTally } from './ui/hud.ts';
import { jolt, jolting, syncBoomerang } from './scene/boomerang.ts';
import { burst, puffing, stepPuff } from './scene/puff.ts';
import { CAM, faceFront, follow, head, quality } from './view.ts';

// The flight runs on short steps, so the frame rate cannot bend the loop.
const TICK = 1 / 240;
// Seconds a missed boomerang lies before it is back in the hand.
const FETCH = 2.5;
const BEST_KEY = 'stimming.boomerang.best';
let owed = 0;
let fetchTimer = 0;

// Storage is optional.
try { state.best = Number(localStorage.getItem(BEST_KEY)) || 0; } catch { /* none */ }
showTally();

function score(streak: number) {
  state.streak = streak;
  if (streak > state.best) {
    state.best = streak;
    try { localStorage.setItem(BEST_KEY, String(streak)); } catch { /* storage is optional */ }
  }
  showTally();
}

function newWind() {
  state.wind = nextWind(state.kind, state.wind, Math.random);
  showTally();
}

export function draw() {
  try { syncBoomerang(0, reduced()); } finally { renderer.render(scene, camera); }
}

function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  const frame = (now - (state.lastT || now)) / 1000;
  const dt = Math.min(0.05, frame);
  state.lastT = now;
  quality.frame(frame);
  let turning = false;
  try {
    const b = state.body;
    if (state.phase === 'flight' && b) {
      state.age += dt;
      const airborne = b.mode === 'air';
      for (owed += dt; owed >= TICK; owed -= TICK) step(b, TICK);
      if (airborne && b.mode !== 'air') burst(b.x, b.z, b.vx, b.vz, reduced());
      // A new pass brings a new try.
      if (Math.hypot(b.x, b.z) > NEAR) state.tried = false;
      if (b.mode === 'rest') {
        state.phase = 'down';
        score(0);
        call('Missed');
        fetchTimer = window.setTimeout(fetch, FETCH * 1000);
      }
    }
    turning = follow(dt, reduced());
    stepPuff(dt);
    syncBoomerang(dt, reduced());
  } finally { renderer.render(scene, camera); }
  // A still wind-up draws nothing; each pointer move wakes one frame.
  if (state.phase === 'flight' || turning || jolting() || puffing()) state.raf = requestAnimationFrame(loop);
}

export function wake() {
  if (state.ready && state.visible && !state.raf) { state.lastT = performance.now(); state.raf = requestAnimationFrame(loop); }
}

export function throwIt(turn: number, speed: number) {
  state.body = launch(head.yaw + turn, speed, drift(state.wind, head.yaw, turn, state.kind));
  state.phase = 'flight';
  state.tried = false;
  state.age = owed = 0;
  wake();
}

// Puts the boomerang back in the hand.
export function fetch() {
  clearTimeout(fetchTimer);
  // A miss brings the next wind when the boomerang is back.
  if (state.phase === 'down') newWind();
  state.phase = 'hand';
  state.body = null;
  state.pull.x = state.pull.y = 0;
  wake();
}

const WHY = { early: 'Too early', late: 'Too late', high: 'Too high', wide: 'Out of reach' };

// One tap per pass: a tap in the window catches it.
export function tryCatch() {
  if (!state.body || state.tried) return;
  const result = attempt(state.body, CAM.eye);
  if (result === 'far') return;
  if (result !== 'catch') { state.tried = true; call(WHY[result]); return; }
  score(state.streak + 1);
  call('Caught');
  jolt(reduced());
  fetch();
  newWind();
}

// Gives up the throw; a throw in flight breaks the run.
export function giveUp() {
  if (state.phase === 'flight') score(0);
  fetch();
}

export function setWind(kind: WindKind) {
  if (kind === state.kind) return;
  state.kind = kind;
  giveUp();
  score(0);
  newWind();
}

export function reset() { giveUp(); faceFront(); draw(); }
