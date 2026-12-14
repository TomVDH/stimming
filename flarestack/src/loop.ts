// The frame loop: one frame rate (24, 30 or 75), then sleep.
import { reduced } from '../../shared/stim.js';
import { state } from './state.ts';
import { held, qs, renderer } from './setup.ts';
import { applyDay, camera, clock, scene } from './scene/world.ts';
import { runSea, stepSea } from './sea/sea.ts';
import { stepImpact } from './sea/impact.ts';
import { stepCrest } from './sea/crestspray.ts';
import { renderClouds } from './scene/sky.ts';
import { bakeBlast, blast, BLAST_END, stepBlast } from './scene/blast.ts';
import { stepLightning } from './scene/lightning.ts';
import { rogueLive, seaWeather } from './sea/sea.ts';
import { drift } from './view.ts';

// QA can shorten the sleep with ?sleep=<ms>.
const SLEEP = +qs.get('sleep')! || 60000;
// The frame gap in ms; the Dev sheet picks 24, 30 or 75 frames a second.
let frame = 1000 / 30;
export function setFps(v: number) { frame = 1000 / v; }
let lastDraw = 0, lastInput = performance.now(), pace = reduced() ? 0 : 1;

export function draw() {
  try { if (blast.t >= 0) bakeBlast(renderer); applyDay(); runSea(renderer, camera); stepImpact(renderer); stepCrest(renderer, camera); renderClouds(renderer, camera); } finally { renderer.render(scene, camera); }
}
function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  const dt = Math.min(0.05, (now - (state.lastT || now)) / 1000);
  state.lastT = now;
  // Ambient motion eases out over 2 s once idle; reduced motion keeps it off.
  // The blast is an event: the loop stays awake until the water fire is out.
  if (blast.t >= 0 && blast.t < BLAST_END) lastInput = now;
  // So is a rogue wave, until it has passed.
  if (rogueLive()) lastInput = now;
  const awake = !reduced() && now - lastInput < SLEEP;
  pace = awake ? Math.min(1, pace + dt / 2) : Math.max(0, pace - dt / 2);
  // An hour change in flight keeps the loop awake.
  if (!clock.moving && pace === 0) { draw(); return; }
  if (now - lastDraw >= frame - 2) {
    // A drift frame covers the gap since the last draw, never more than 0.1 s.
    const step = held ? 0 : Math.min(0.1, Math.max(dt, (now - lastDraw) / 1000));
    clock.step(step);
    drift(step, pace);
    stepSea(step * pace);
    stepBlast(step);
    stepLightning(step * pace, seaWeather(), camera);
    draw();
    lastDraw = now;
  }
  state.raf = requestAnimationFrame(loop);
}
export function wake() {
  lastInput = performance.now();
  if (state.ready && state.visible && !state.raf) { state.lastT = lastDraw = performance.now(); state.raf = requestAnimationFrame(loop); }
}
