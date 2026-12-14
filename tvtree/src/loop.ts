import { clamp } from './util.ts';
import { reduce } from './setup.ts';
import { state } from './state.ts';
import { humLevel, resetHum, rest, resumeIfOn, suspend } from './sound/audio.ts';
import { sets, place, moving } from './world/sets.ts';
import { H, physics, sway, wob } from './world/physics.ts';
import { stepScreen } from './screens/channels.ts';
import { shakeLoss, stepParty } from './screens/party.ts';
import { stepWatch } from './screens/watch.ts';
import { stepPass } from './screens/pass.ts';
import { stepLantern } from './play/lantern.ts';
import { stepRemote } from './play/remote.ts';
import { stepLoopback } from './play/loopback.ts';
import { stepMoths } from './play/moths.ts';
import { HOLD_MS, enterAt, enterT, held, hover, kbd, picked, pointer, pointerAt, pointerIn } from './input.ts';
import { stepZoom } from './view/camera.ts';
import { gaze, stepGaze } from './view/gaze.ts';
import { upload } from './view/upload.ts';
import { canvas, draw } from './view/render.ts';

/* ---------- the step: physics, screens and events for one frame ---------- */
// The sim and the channel pictures keep their own clocks.
export let chClock = 0, fxClock = 0;
let simAcc = 0, lively = true;
export function step(dt: number, now: number) {
  fxClock += dt;
  if (!reduce) chClock += dt;
  simAcc += dt;
  let n = 0;
  while (simAcc >= H && n < 8) { physics(H); simAcc -= H; n++; }
  if (n >= 8) simAcc = 0;
  shakeLoss();
  // Busy keeps the loop alive; act marks a touch, a shake or a burst.
  let act = !!held || !!enterT;
  let busy = act, snow = 0, lit = 0, motion = false;
  for (const s of sets) {
    place(s);
    if (stepScreen(s, dt)) act = true;
    if (moving(s)) busy = motion = true;
    if (s.power) { lit++; snow += s.lost > 0 ? 1 : s.interf * 0.5; }
  }
  if (stepParty(dt)) act = true;
  if (stepZoom(dt)) act = true;
  if (stepLantern(dt)) busy = true;
  if (stepRemote(dt, !held && !enterT, pointer.x, pointer.y, pointerIn)) act = true;
  if (stepWatch(dt)) act = true;
  if (stepPass(dt)) act = true;
  if (stepLoopback(dt)) act = true;
  // Moths fly at full rate; with none, this costs a few checks.
  if (stepMoths(dt)) act = true;
  if (Math.abs(gaze.tx - gaze.x) + Math.abs(gaze.ty - gaze.y) > 0.004) {
    busy = true;
    if (now - pointerAt < 1500) act = true;
  }
  if (Math.abs(sway.p[0]) + Math.abs(sway.p[1]) + Math.abs(sway.v[0]) + Math.abs(sway.v[1]) > 3e-4) act = true;
  if (wob.some(W => Math.abs(W.v[0]) + Math.abs(W.v[1]) + Math.abs(W.v[2]) > 3e-4)) act = true;
  for (const s of sets) {
    const h = (held && held.s === s && !held.drag) || (enterT && kbd && sets[picked] === s);
    // The squeeze starts after a quarter of the hold.
    // It stays full until the release switches the set.
    s.pre = h ? clamp((now - (held && held.s === s ? held.t0 : enterAt) - HOLD_MS * 0.27) / (HOLD_MS * 0.73)) : Math.max(0, s.pre - dt * 6);
    const ht = hover === s ? 1 : 0;
    if (s.hov !== ht) { s.hov = ht > s.hov ? Math.min(1, s.hov + dt * 6) : Math.max(0, s.hov - dt * 4); act = true; }
  }
  stepGaze(dt, now);
  upload();
  const fast = sets.reduce((m, s) => Math.max(m, Math.hypot(s.v[0], s.v[1], s.v[2])), 0);
  humLevel(lit / sets.length, snow * 0.5, Math.max(Math.hypot(sway.v[0], sway.v[1]) * 0.6, (fast - 0.8) * 0.25), now);
  // A set in motion runs at full rate until it settles.
  lively = act || motion;
  return busy || act || (lit > 0 && !reduce);
}
/* ---------- one loop: alive while a screen glows or anything moves ---------- */
export let raf = 0;
let last = 0, frames = 0, drawn = 0;
export function wake() {
  lively = true;
  if (!raf && state.visible) { last = performance.now(); raf = requestAnimationFrame(frame); }
}
function frame(now: number) {
  raf = 0;
  if (!state.visible) return;
  // A calm tree steps at a broadcast pace of 24 frames a second.
  if (!lively && now - last < 1000 / 24 - 2) { raf = requestAnimationFrame(frame); return; }
  const raw = Math.max(0, (now - last) / 1000), dt = Math.min(raw, 1 / 20);
  last = now;
  // Sustained slow frames drop the pixel ratio to 1.
  if (!state.lowDpr && lively && ++frames > 30) {
    state.slow = raw > 0.024 ? state.slow + 1 : Math.max(0, state.slow - 1);
    if (state.slow > 40) { state.lowDpr = true; dispatchEvent(new Event('perf-low')); }
  }
  const busy = step(dt, now);
  draw();
  if (++drawn === 2) canvas.classList.add('on');
  if (busy || drawn < 3) raf = requestAnimationFrame(frame);
  else { resetHum(); humLevel(0, 0, 0, now); rest(); }
}
// Off screen or hidden, the tree pauses and goes quiet.
export function vis() {
  const v = state.ready && state.onScreen && !document.hidden;
  if (v === state.visible) return;
  state.visible = v;
  if (v) {
    wake();
    resumeIfOn();
  } else {
    cancelAnimationFrame(raf);
    raf = 0;
    suspend();
  }
}
