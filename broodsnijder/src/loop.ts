import { ufoStays } from './ways/pigeons.ts';
import { filmAdd } from './ways/anime.ts';
import { BLUR_SUBS, S } from './util.ts';
import { vars } from './state.ts';
import { cam } from './shots.ts';
import { PIXEL } from './scene/camera.ts';
import { blur, frozen, started, visible } from './main.ts';
import { step } from './machine/steps.ts';
import { place } from './machine/pose.ts';
import { drawFx } from './fx/screen.ts';
import { FPS } from './film.ts';
import { trait } from './breads.ts';
export function render() { vars.renderer.render(vars.scene, vars.camera); }
export function frame(now: number) {
  vars.raf = 0;
  if (!visible || !vars.renderer) return;
  const dt = Math.max(0, Math.min(0.05, (now - vars.last) / 1000));
  vars.last = now;
  let again = false;
  try {
    // A cut shot is film: 24 pictures a second, with no blend between them (Tom, 2026-11-29).
    // The 8-bit special plays at half the rate.
    const rate = trait('pixel') ? FPS / 2 : FPS, span = 1 / rate;
    // Motion blur (Tom, 2026-11-30): the shutter is open for the last half of each picture.
    // The move in that time is drawn in sub-steps, and the picture is their mean.
    const subs = cam.shot !== 'wide' && blur && !frozen && !trait('pixel') && !S.freeze ? BLUR_SUBS : 1;
    for (let i = 0; i < subs; i++) {
      again = step(dt / subs);
      place();
      if (subs === 1) break;
      vars.filmClock += dt / subs;
      if (cam.shot !== 'wide' && vars.filmClock >= span * 0.5) filmAdd();
    }
    if (cam.shot === 'wide') { render(); drawFx(now); }
    else {
      if (subs === 1) vars.filmClock += dt;
      // The last picture of a run shows at once.
      if (vars.filmClock >= span || !again) { vars.filmClock %= span; if (subs === 1) vars.film.reset(); if (subs === 1 || !vars.film.count()) filmAdd(); vars.film.grade(S.mono); if (ufoStays()) vars.film.tint(0.72, 1.12, 0.82, 0.55); else if (trait('limelight')) vars.film.tint(1.14, 0.97, 0.78, 0.7); else if (trait('arena')) vars.film.tint(0.66, 0.68, 0.9, 0.6); else vars.film.tint(0.62, 0.8, 1.15, trait('night') ? 0.9 : 0); vars.film.pixel(trait('pixel') ? PIXEL : 0); vars.film.sepia(trait('sepia') ? 1 : 0); vars.film.lens(cam.shot === 'trail' ? 0.3 + 0.7 * S.trail : 0); vars.film.show(S.freeze); drawFx(now); }
    }
  } finally {
    // The loop stops when nothing moves.
    if (again) vars.raf = requestAnimationFrame(frame);
  }
}
export function wake() {
  if (vars.raf || !visible || !vars.renderer || !started) return;
  vars.last = performance.now();
  vars.raf = requestAnimationFrame(frame);
}
export function halt() { cancelAnimationFrame(vars.raf); vars.raf = 0; }
export const run = (sec: number) => {
  for (let i = 0; i < sec * 60; i++) step(1 / 60);
  vars.runClock += sec * 1000; place();
  if (cam.shot === 'wide') render(); else { vars.film.reset(); filmAdd(); vars.film.grade(S.mono); if (ufoStays()) vars.film.tint(0.72, 1.12, 0.82, 0.55); else if (trait('limelight')) vars.film.tint(1.14, 0.97, 0.78, 0.7); else if (trait('arena')) vars.film.tint(0.66, 0.68, 0.9, 0.6); else vars.film.tint(0.62, 0.8, 1.15, trait('night') ? 0.9 : 0); vars.film.pixel(trait('pixel') ? PIXEL : 0); vars.film.sepia(trait('sepia') ? 1 : 0); vars.film.lens(cam.shot === 'trail' ? 0.3 + 0.7 * S.trail : 0); vars.film.show(S.freeze); }
  drawFx(vars.runClock);
};
