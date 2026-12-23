/* ---------- loop ---------- */
// A still shape settles after a short spell; a turning one draws every frame.
import { clamp, drifting } from './util.ts';
import { bezelMoving, feedTape, readoutsMoved } from './tape/tape.ts';
import { game } from './state.ts';
import { pt, sample, settle, sweep } from './signal/traces.ts';
import { FADE } from './signal/space.ts';
import { now, PHOS, visible } from './main.ts';
import { artMoving, paintHud } from './hud.ts';
import { beamPass, decayPass, present } from './crt/passes.ts';
export const STILL = 2.5;

export function frame() {
  game.raf = 0;
  const t = now(), busy = game.stroke || game.picking || game.sliding;
  const dt = clamp(t - game.lastFrame, 0, 0.25);
  game.lastFrame = t;
  game.traces = game.traces.filter(v => !v.dieAt || t < v.dieAt + FADE);
  if (bezelMoving(t) || readoutsMoved(t) || artMoving(t)) paintHud();
  const n = sweep(t), P0 = PHOS[game.phos];
  decayPass(dt);
  beamPass(n, 1, P0.slow);
  present(t);
  if (game.tape) feedTape(t);
  if (!visible) return;
  if (game.tape || busy || drifting() || game.traces.length > 1 || t - game.lastInput < STILL) game.raf = requestAnimationFrame(frame);
  else settle();
}
export function poke() {
  game.lastInput = now();
  if (game.raf || !visible || !game.acc.length) return;
  const t = now();
  game.lastFrame = t; game.tS = t; sample(game.ph, t); game.last = [pt[0], pt[1]];
  game.raf = requestAnimationFrame(frame);
}
