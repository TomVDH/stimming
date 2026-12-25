// Load order: sound/sound runs first.
import './sound/sound.ts';
import { reduced, linFit } from '../../shared/stim.js';
import { state } from './state.ts';
import { clamp } from './util.ts';
import { ui, STOPS, act, PAINTS, VIEW } from './bar.ts';
import { S0, SPEED, S1 } from './place.ts';
import { car, advance, bob } from './run/car.ts';
import { swaying, stepSway, sway, lens } from './view/camera.ts';
import { brush, wrap, blowY, stages, AU } from './run/stations.ts';
import { wip, PARK, stepWipers } from './run/wipers.ts';
import { pickStrange, endStrange, stepStrange, clearStrange, odd } from './run/strange.ts';
import { D } from './view/size.ts';
import { initGlass, simStep } from './glass/step.ts';
import { pickLamp, stepLights } from './run/lights.ts';
import { pickRun } from './run/colour.ts';
import { draw } from './draw.ts';
import { soundStep, soundRest, kit, soundGo } from './sound/sound.ts';


let last = 0, lastShot = 0;
// The car holds a moment in the desert, then the film cuts back to the shot.
const HOLD = 3.5;
const busy = () => state.phase === 'shot' || swaying() || car.mode === 'rolling' || car.mode === 'done' || wip.mode !== 'rest' || wip.a > PARK + 1e-4 || !!fading;
// A dip to black: its clock, its length, and what runs at the dark.
type Fade = { t: number; dur: number; swapped: boolean; then(): void };
let fading: Fade | null = null;
export function wake() {
  if (!state.raf && state.visible && state.ready && !reduced()) { last = performance.now(); state.raf = requestAnimationFrame(frame); }
}
function frame(now: number) {
  state.raf = 0;
  // The shot lives quietly at about 30 frames a second.
  const quiet = state.phase === 'shot' && !fading;
  if (quiet && now - lastShot < 30) { state.raf = requestAnimationFrame(frame); return; }
  lastShot = now;
  const raw = (now - last) / 1000;
  last = now;
  // The slow-frame watch counts only the full-rate run.
  if (!quiet) D.frame(raw);
  const dt = clamp(raw, 0, 0.05);
  state.stillFor += dt;
  stepFade(dt);
  stepSway(dt);
  if (state.phase === 'shot') state.time += dt;
  else {
    advance(dt);
    if (car.mode === 'done' && state.time - car.stopAt > HOLD && !fading) cutToShot();
  }
  stepLights();
  draw();
  soundStep(dt);
  if (busy() && state.visible) state.raf = requestAnimationFrame(frame);
  else { soundRest(); kit.rest(() => !state.raf); }
}

// A dip to black and back; then() runs at the darkest point.
function stepFade(dt: number) {
  if (!fading) return;
  fading.t += dt;
  const k = fading.t / fading.dur;
  if (k < 0.45) state.fade = 1 - k / 0.45;
  else if (k < 0.55) { state.fade = 0; if (!fading.swapped) { fading.swapped = true; fading.then(); } }
  else state.fade = Math.min(1, (k - 0.55) / 0.45);
  if (k >= 1) { fading = null; state.fade = 1; }
}
function toEntry() {
  Object.assign(sway, { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 });
  car.s = state.lastS = S0; car.v = 0; car.mode = 'parked'; car.t = 0; car.stopAt = -1;
  brush.y = 0.95 - 1.2; brush.rate = 0; wrap.rate = 0; blowY.y = 0.6;
  initGlass();
}
function roll() {
  car.mode = 'rolling';
  // The chain takes the wheel: the car rocks back a little.
  bob.vp += 0.012; bob.vh -= 0.02;
  soundGo();
}
// Proceed: the shot dips to black and opens on the driver's seat, already rolling.
export function proceed() {
  state.stillFor = 0;
  if (state.phase !== 'shot') { if (reduced()) stepStill(); return; }
  if (reduced()) { pickStrange(); pickRun(); pickLamp(); state.phase = 'run'; toEntry(); stages(0); draw(); syncBar(); return; }
  if (fading) return;
  fading = { t: 0, dur: 2.2, swapped: false, then() { pickStrange(); pickRun(); pickLamp(); state.phase = 'run'; toEntry(); roll(); syncBar(); } };
  wake();
}
// The end: the car waits in the desert, then the film cuts back to the shot.
function cutToShot() {
  fading = { t: 0, dur: 2.6, swapped: false, then() { state.phase = 'shot'; endStrange(); toEntry(); stages(0); syncBar(); } };
}
// Proceed shows only while the shot waits, or while reduced motion steps the run.
export function syncBar() {
  const show = state.phase === 'shot' || reduced();
  const h = ui.action?.('proceed');
  if (h) { h.hidden = !show; h.disabled = !show; }
}
// Reduced motion: each Proceed shows the next stop as a still; after the desert, the shot.
const STOP_ORDER = Object.keys(STOPS);
function stepStill() {
  const next = STOP_ORDER.find(k => STOPS[k] > car.s + 0.05);
  if (!next) { state.phase = 'shot'; endStrange(); toEntry(); stages(0); draw(); syncBar(); return; }
  jumpTo(STOPS[next]);
}
// Runs the glass forward to car place s, step by step, with no drawing between.
function jumpTo(s: number) {
  if (s < car.s - 0.01) toEntry();
  car.mode = 'rolling';
  const dt = 1 / 30;
  let guard = 6000;
  while (car.s < s - 1e-3 && guard-- > 0) {
    state.time += dt;
    state.lastS = car.s;
    car.v = SPEED;
    car.s = Math.min(s, car.s + SPEED * dt);
    stepStrange();
    stepWipers(dt);
    stages(dt);
    simStep(dt);
  }
  // A jump to the desert holds there for a while before the shot returns.
  if (s >= S1 - 0.01) { car.mode = 'done'; car.stopAt = state.time + 8; }
  else if (s <= S0 + 0.01) car.mode = 'parked';
  else if (reduced()) car.mode = 'held';
  car.v = 0;
  stages(0);
  AU.events.length = 0;
  draw();
}
act.proceed = proceed;
act.jump = k => { state.phase = 'run'; fading = null; state.fade = 1; syncBar(); jumpTo(STOPS[k]); state.stillFor = 0; wake(); };
act.force = v => { if (v !== 'random') { clearStrange(); odd.kind = v === 'none' ? null : v; } };
act.reset = () => { fading = null; state.fade = 1; state.phase = 'shot'; clearStrange(); toEntry(); stages(0); syncBar(); draw(); wake(); };
act.paint = v => { state.paint = linFit(...PAINTS[v]); state.gloss = v === 'pearl' ? 0.7 : 1; draw(); };
// A camera row moves the view at once; each Reset puts its camera's rows back.
act.view = () => { lens(); draw(); };
const resetRows = (rows: [string, number][]) => { for (const [id, v] of rows) ui.setting(id)?.set(v); act.view(); };
act.viewReset = () => resetRows(Object.entries(VIEW));
act.shotReset = () => resetRows([['shotX', 0], ['shotY', 0], ['shotZ', 0], ['shotPitch', 0], ['shotYaw', 0], ['shotFov', 1]]);
