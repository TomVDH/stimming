// The frame loop: full rate in play, 30 fps while it only spins, then sleep.
import { reduced } from '../../shared/stim.js';
import { state } from './state.ts';
import { held, qs, renderer } from './setup.ts';
import { camera, scene, spinning } from './scene/world.ts';
import { placeGrain, rebuild } from './piece.ts';
import { GRAIN, woodU } from './wood.ts';
import { chisel, cutAt, stepTool, toolMoving } from './tool.ts';
import { aim } from './view.ts';
import { shave, shavingsFlying, stepShavings } from './scene/shavings.ts';
import { dustAlive, puff, stepDust, syncDust } from './scene/dust.ts';

const SLEEP = +(qs.get('sleep') ?? '') || 60000;
// Reduced motion lets the lathe run down soon after the hand stops.
const CALM = 3000;
// Seconds from rest to full speed, and from full speed to rest.
export const MOTOR = { up: 3.5, down: 5 };
// The cut loads the motor: sag is the most speed it can lose, k how fast load reaches it.
// bog: seconds to fall from full speed under load.
export const LOAD = { sag: 0.7, k: 8, bog: 0.5 };
// Wood removed a second, eased.
let load = 0;
// A heavy cut chatters: from load `from` it starts, at `full` it peaks.
// tool and view: the most each one shakes, in scene units.
export const CHATTER = { from: 0.02, full: 0.08, tool: 0.006, view: 0.004 };
let shaking = false;
const jig = () => Math.random() * 2 - 1;
// Shakes the chisel and the view by the chatter now; reduced motion keeps both still.
function chatter() {
  const t = Math.min(1, Math.max(0, (load - CHATTER.from) / (CHATTER.full - CHATTER.from)));
  const a = reduced() ? 0 : t * t * (3 - 2 * t) * Math.min(1, state.spin / state.rps);
  if (a <= 0) {
    if (shaking) { aim(); shaking = false; }
    return;
  }
  shaking = true;
  chisel.position.y += jig() * a * CHATTER.tool;
  chisel.position.z += jig() * a * CHATTER.tool;
  aim();
  camera.position.x += jig() * a * CHATTER.view;
  camera.position.y += jig() * a * CHATTER.view;
}
let lastDraw = 0, lastInput = performance.now();

// The bar sets this hook, so the button follows the switch.
let shown: (on: boolean) => void = () => {};
export function onMotor(f: (on: boolean) => void) { shown = f; }
export function setMotor(on: boolean) {
  if (state.motor === on) return;
  state.motor = on;
  shown(on);
  wake();
}

export function draw() {
  try { rebuild(); placeGrain(); syncDust(); } finally { renderer.render(scene, camera); }
}
function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  const dt = Math.min(0.05, (now - (state.lastT || now)) / 1000);
  state.lastT = now;
  if (state.pressed) lastInput = now;
  const idle = now - lastInput;
  // A long idle switches the motor off.
  if (state.motor && idle >= (reduced() ? CALM : SLEEP)) setMotor(false);
  // A heavy cut drags the spin down; it recovers on the run-up rate.
  const sag = LOAD.sag * (1 - Math.exp(-load * LOAD.k));
  const goal = state.motor && !held ? state.rps * (1 - sag) : 0;
  const fall = state.motor && goal > 0 ? LOAD.bog : MOTOR.down;
  const rate = state.rps / Math.max(0.1, goal > state.spin ? MOTOR.up : fall);
  state.spin = goal > state.spin ? Math.min(goal, state.spin + rate * dt) : Math.max(goal, state.spin - rate * dt);
  const lively = state.pressed || idle < 1500 || toolMoving() || shavingsFlying();
  // Dust in the air keeps the loop at 30 fps until it settles.
  if (state.spin === 0 && !lively && !dustAlive()) { woodU.uBlur.value = 0; draw(); return; }
  // While it only spins, the loop draws at 30 fps.
  if (lively || now - lastDraw >= 1000 / 30 - 2) {
    const step = Math.min(0.1, (now - (lastDraw || now)) / 1000) || dt;
    try {
      const turn = state.spin * Math.PI * 2 * step;
      // The front of the work runs down past the edge.
      spinning.rotation.x += turn;
      // Spin blur follows the speed: streaks in the run-up, a full smear at speed.
      woodU.uBlur.value = Math.min(Math.PI * 2, 0.4 * state.spin * GRAIN.shutter);
      const vol = stepTool(step);
      load += (vol / step - load) * (1 - Math.exp(-step * 6));
      chatter();
      shave(vol, cutAt.x, cutAt.r, cutAt.side);
      puff(vol, cutAt.x, cutAt.r);
      stepShavings(step);
      stepDust(step);
    } finally { draw(); }
    lastDraw = now;
  }
  state.raf = requestAnimationFrame(loop);
}
export function wake() {
  lastInput = performance.now();
  if (state.ready && state.visible && !state.raf) { state.lastT = lastDraw = performance.now(); state.raf = requestAnimationFrame(loop); }
}
