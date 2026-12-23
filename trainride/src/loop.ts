// Load order: sound/sound runs first.
import './sound/sound.ts';
import { reduced } from '../../shared/stim.js';
import { state } from './state.ts';
import { held, renderer } from './setup.ts';
import { S } from './ride/ride.ts';
import { bR, bS, bT, bloom, composer, grade } from './post/chain.ts';
import { watchdog } from './view/size.ts';
import { hush, kit, voice } from './sound/sound.ts';
import { updateTable } from './cabin/table.ts';

/* ---------- loop ---------- */
// Full rate in an event, 30 fps while drifting, then sleep.
// QA can shorten the sleep with ?sleep=<ms>.
const SLEEP = +new URLSearchParams(location.search).get('sleep')! || 60000;
state.raf = 0;
state.lastT = 0;
state.visible = true;
state.ready = false;
// The top pace: reduced motion rides at half speed, never at a stand.
const topPace = () => (reduced() ? 0.5 : 1);
let lastDraw = 0, lastInput = performance.now(), pace = topPace();
// Day wants a tight bloom and a punchier grade than night.
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
function look() {
  const d = S.day, u = grade.uniforms;
  bloom.strength = lerp(bS, 0.2, d);
  bloom.radius = lerp(bR, 0.4, d);
  bloom.threshold = lerp(bT, 2.4, d);
  u.uExp.value = lerp(1, 1, d);
  u.uSat.value = lerp(1, 1.12, d);
  u.uCon.value = lerp(1, 1.1, d);
}
export function draw() {
  updateTable();
  look();
  S.before(renderer);
  composer.render();
}
function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  const dt = Math.min(0.05, (now - (state.lastT || now)) / 1000);
  state.lastT = now;
  // The ride eases out over 2 s once idle.
  const awake = now - lastInput < SLEEP, top = topPace();
  pace = awake ? Math.min(top, pace + dt / 2) : Math.max(0, pace - dt / 2);
  if (pace > top) pace = top;
  const lively = S.lively();
  if (!lively && pace === 0) { S.update(0, 0); draw(); hush(); kit.rest(() => !state.raf); return; }
  if (lively || now - lastDraw >= 31) {
    // A drift frame covers the gap since the last draw, never more than 0.1 s.
    const step = held ? 0 : lively ? dt : Math.min(0.1, Math.max(dt, (now - lastDraw) / 1000));
    S.update(step, pace);
    voice(step);
    draw();
    if (lively) watchdog(dt);
    lastDraw = now;
  }
  state.raf = requestAnimationFrame(loop);
}
export function wake() {
  lastInput = performance.now();
  if (state.ready && state.visible && !state.raf) { state.lastT = lastDraw = performance.now(); state.raf = requestAnimationFrame(loop); }
}
