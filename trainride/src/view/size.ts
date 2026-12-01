// Load order: post/chain runs first.
import '../post/chain.ts';
import { pixelRatio } from '../../../shared/stim.js';
import { state } from '../state.ts';
import { renderer, stage } from '../setup.ts';
import { S } from '../ride/ride.ts';
import { composer, grade } from '../post/chain.ts';
import { draw } from '../loop.ts';

/* ---------- size ---------- */
// Slow frames step down one rung: High to Standard, Standard to 1x.
state.rung = 0;
export let size = { w: 1, h: 1, dpr: 1 };
export function resize(force = false) {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, r.width), h = Math.max(1, r.height);
  const dpr = pixelRatio(w, h, { maxDpr: 2, budget: 2.6e6, low: state.rung > 0 });
  if (!force && w === size.w && h === size.h && dpr === size.dpr) return;
  size = { w, h, dpr };
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  composer.setPixelRatio(dpr);
  composer.setSize(w, h);
  grade.uniforms.uRes.value.set(w * dpr, h * dpr);
  S.frame(w, h, dpr);
  if (state.ready) draw();
}
let runT = 0, avg = 1 / 60, slowT = 0;
export function watchdog(dt: number) {
  if (!dt || state.rung) return;
  runT += dt;
  avg += (dt - avg) * 0.1;
  if (runT < 4) return;
  slowT = avg > 1 / 38 ? slowT + dt : 0;
  if (slowT > 2) { state.rung = 1; resize(true); }
}
