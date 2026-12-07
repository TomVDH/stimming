// The frame loop: full rate in play, 30 fps while it only spins, then sleep.
import { reduced } from '../../shared/stim.js';
import { state } from './state.ts';
import { held, qs, renderer } from './setup.ts';
import { camera, scene, spinning } from './scene/world.ts';
import { placeGrain, profile, rebuild } from './piece.ts';
import { GRAIN, woodU } from './wood.ts';
import { chisel, cutAt, kick, stepTool, toolKind, toolMoving } from './tool.ts';
import { tear } from './profile.ts';
import { aim, slowStep } from './view.ts';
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
const ease = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// A very heavy cut can catch: rate is catches a second at full load.
// depth: how deep the edge digs; cool: seconds before the next can come.
export const CATCH = { from: 0.06, full: 0.15, rate: 1.5, depth: 0.025, cool: 1.5 };
// The jolt of the last catch, 1 at the kick, easing to 0.
let jolt = 0, cooling = 0;
function caught(step: number) {
  cooling = Math.max(0, cooling - step);
  if (cooling > 0 || !state.pressed || Math.random() >= CATCH.rate * ease(CATCH.from, CATCH.full, load) * step) return;
  cooling = CATCH.cool;
  const vol = tear(profile, cutAt.x, toolKind.half * 1.6 + 0.02, CATCH.depth, Math.random);
  shave(vol * 3, cutAt.x, cutAt.r, cutAt.side);
  puff(vol, cutAt.x, cutAt.r);
  kick();
  state.spin *= 0.55;
  load = 0;
  jolt = 1;
}
// Shakes the chisel and the view: the chatter now and the jolt of a catch.
// Reduced motion keeps the view still and the chisel's shake out.
function chatter(step: number) {
  jolt *= Math.exp(-step * 10);
  if (jolt < 0.01) jolt = 0;
  const a = reduced() ? 0 : ease(CHATTER.from, CHATTER.full, load) * Math.min(1, state.spin / state.rps);
  if (a <= 0 && jolt === 0) {
    if (shaking) { aim(); shaking = false; }
    return;
  }
  shaking = true;
  // The jolt throws the handle up and the edge out toward the viewer.
  chisel.position.z += jolt * 0.04;
  chisel.rotation.x -= jolt * 0.25;
  chisel.position.y += jig() * a * CHATTER.tool;
  chisel.position.z += jig() * a * CHATTER.tool;
  aim();
  if (reduced()) return;
  const v = a * CHATTER.view + jolt * 0.015;
  camera.position.x += jig() * v;
  camera.position.y += jig() * v;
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
  const gap = (now - (state.lastT || now)) / 1000;
  const dt = Math.min(0.05, gap);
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
  // The slow-frame step counts real frame time; a 0.25 s cap skips a compile hitch.
  if (lively) slowStep(now, Math.min(0.25, gap));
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
      caught(step);
      chatter(step);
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
