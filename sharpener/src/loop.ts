// The frame loop: it runs while the hand or the wood moves, then stops.
import { reduced } from '../../shared/stim.js';
import { newCurl, RULE, settle, step, strain } from './curl.ts';
import { qs, renderer } from './setup.ts';
import { state } from './state.ts';
import { camera, scene } from './scene/world.ts';
import { freshPencil, startSwap, stepPencil, swapping } from './scene/pencil.ts';
import { clearPieces, drop, showCurl, stepPieces } from './scene/ribbon.ts';
import { slowStep } from './view.ts';

const SLEEP = +(qs.get('sleep') ?? '') || 60000;
// Seconds the pencil lags the hand: a little weight.
const WEIGHT = 0.05;
let lastInput = performance.now();

export function draw() { renderer.render(scene, camera); }

// One step of the toy; true while something still moves.
function advance(dt: number, gap: number, now: number): boolean {
  const before = state.spin;
  state.spin += (state.hand - state.spin) * (1 - Math.exp(-dt / WEIGHT));
  if (Math.abs(state.hand - state.spin) < 1e-3) state.spin = state.hand;
  const c = state.curl;
  if (!swapping()) {
    const off = step(c, (state.spin - before) / (Math.PI * 2), dt, gap < 0.12);
    if (off) drop(off.cm);
    if (off?.why === 'sharp') startSwap();
  }
  stepPencil(dt, state.spin, c.cut / RULE.turns);
  // The curl trembles as it nears a break.
  const near = c.cm > 0 && !reduced() ? Math.min(1, Math.max(0, (strain(c) - 0.65) / 0.35)) : 0;
  showCurl(c.cm, near, now / 1000);
  const falling = stepPieces(dt);
  return falling || swapping() || near > 0 || state.spin !== state.hand || Math.abs(c.quick) > 0.02;
}

function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  const gap = Math.max(0, (now - state.lastT) / 1000);
  const dt = Math.min(0.1, gap);
  state.lastT = now;
  let moving = false;
  try {
    if (dt > 0) moving = advance(dt, gap, now);
    else moving = true;
  } finally { draw(); }
  slowStep(now, Math.min(0.25, gap));
  if (moving || (state.pressed && now - lastInput < SLEEP)) state.raf = requestAnimationFrame(loop);
}

export function wake() {
  lastInput = performance.now();
  if (!state.ready || !state.visible || state.raf) return;
  settle(state.curl);
  state.lastT = performance.now();
  state.raf = requestAnimationFrame(loop);
}

// A clean desk and a fresh pencil.
export function reset() {
  state.curl = newCurl();
  state.hand = state.spin = 0;
  freshPencil();
  clearPieces();
  showCurl(0, 0, 0);
  stepPencil(0, 0, 0);
  if (state.ready) draw();
}
