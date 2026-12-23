import { rnd } from './util.ts';
import { game } from './state.ts';
import { crumb, rest, scrape } from './sound.ts';
import { updateShavings } from './shavings.ts';
import { updatePreview } from './preview.ts';
import { HOLD, startPress, updatePress } from './press.ts';
import { dirty, physics, rebuildDirty } from './pieces.ts';
import { updateSweep } from './newbar.ts';
import { GUST_DUR, nowS, onScreen } from './main.ts';
import { updateBlade } from './blade.ts';
import { TS } from './bar.ts';
import { K } from './values.ts';
import { updateAuto } from './autocut.ts';
export function wake() {
  if (!game.raf && game.ready && onScreen && !document.hidden) { game.last = performance.now(); game.raf = requestAnimationFrame(frame); }
}
export function frame(ms: number) {
  game.raf = 0;
  const raw = Math.max(0, (ms - game.last) / 1000), dt = Math.min(raw, 1 / 30), now = ms / 1000;
  game.last = ms;
  // Sustained slow frames drop the pixel ratio to 1.
  if (!game.lowDpr) {
    game.slow = raw > 0.03 ? game.slow + 1 : Math.max(0, game.slow - 1);
    if (game.slow > 20) { game.lowDpr = true; dispatchEvent(new Event('perf-low')); }
  }
  let busy = updateAuto(nowS());
  if (game.gust) { busy = true; if (nowS() - game.gust.t0 > GUST_DUR) game.gust = null; }
  // The scrape follows the blade's speed through the soap.
  const st = game.stroke;
  if (st) {
    // A piece knocked loose mid-stroke drops the stroke.
    if (st.pc !== game.bar && !st.done && (st.pc.awake || st.pc.dead)) st.dead = true;
    const inst = st.moved / Math.max(dt, 1 / 240);
    st.moved = 0;
    st.speed += (inst - st.speed) * (inst > st.speed ? 0.5 : 0.25);
    if (st.speed < 0.05) st.speed = 0;
    scrape(st.done || st.dead ? 0 : st.speed * K);
    if (st.speed > 4.5 && !st.done && Math.random() < st.speed * K * dt * 0.3) crumb(rnd(0.08, 0.22), 0, rnd(1, 1.6));
    if (st.speed > 0) busy = true;
    // A still hold on a scored cube becomes a press.
    if (st.press && !game.press && nowS() - st.press.t0 > HOLD) {
      startPress(st.press.rings, 'hold');
      st.press = null;
      st.dead = st.held = true;
    }
    if (st.press) busy = true;
  }
  if (updatePress(nowS(), dt)) busy = true;
  if (physics(dt * TS)) busy = true;
  if (updateShavings(dt * TS)) busy = true;
  if (updateBlade(dt)) busy = true;
  if (updateSweep(nowS())) busy = true;
  // Scores show up as the blade passes, a few times a second.
  if (dirty.size && (!game.stroke || now - game.builtAt > 0.07)) { rebuildDirty(); game.builtAt = now; }
  if (dirty.size) busy = true;
  updatePreview();
  game.renderer.render(game.scene, game.camera);
  // A wake in this frame may have queued the next one.
  if (busy && onScreen && !document.hidden) { if (!game.raf) game.raf = requestAnimationFrame(frame); }
  else if (!game.raf) { scrape(0); rest(); }
}
