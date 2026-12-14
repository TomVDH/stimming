// The frame loop: one frame rate (24, 30 or 75), then sleep.
import { Vector3 } from 'three';
import { reduced } from '../../shared/stim.js';
import { makeFilm, type FilmGl } from '../../shared/film-gl.js'; // film-trial
import { filmClock } from '../../shared/film.js'; // film-trial
import { state } from './state.ts';
import { held, qs, renderer, saved } from './setup.ts';
import { applyDay, camera, clock, scene } from './scene/world.ts';
import { runSea, stepSea } from './sea/sea.ts';
import { stepImpact } from './sea/impact.ts';
import { renderClouds } from './scene/sky.ts';
import { bakeBlast, blast, BLAST_END, stepBlast } from './scene/blast.ts';
import { stepLightning } from './scene/lightning.ts';
import { rogueLive, seaWeather } from './sea/sea.ts';
import { drift, CAM } from './view.ts';

// QA can shorten the sleep with ?sleep=<ms>.
const SLEEP = +qs.get('sleep')! || 60000;
// The frame gap in ms; the Dev sheet picks 24, 30 or 75 frames a second.
let frame = 1000 / 30;
export function setFps(v: number) { frame = 1000 / v; }
let lastDraw = 0, lastInput = performance.now(), pace = reduced() ? 0 : 1;

/* ---------- film-trial: Look setting, 30 fps cap, frame blend, shutter blur (a trial; delete this block and the lines marked film-trial) ---------- */
let film: FilmGl | null = null, filmOn = saved('look') === 'film', filmTail = 0;
const filmTick = filmClock(30);
export const filmNow = () => film;
// Film is made on first use, so Lively never meets it. A new context needs a new Film.
export function filmMake() {
  try { film?.dispose(); } catch { /* the context is gone */ }
  film = makeFilm(renderer.getContext() as WebGL2RenderingContext, { look: null, toy: 'flarestack' });
  film.set(filmOn ? film.look : null);
  renderer.resetState();
}
// A cut is not a camera move: the next frame has no blend and no blur.
export const filmCut = () => film?.reset();
export const filmRemake = () => { if (film) filmMake(); };
export const filmRow = () => ({ type: 'choice' as const, id: 'look', label: 'Look', hint: 'Film: a light blend between frames and a touch of shutter blur.', value: filmOn ? 'film' : 'lively', persist: true,
  options: [{ value: 'lively', label: 'Lively' }, { value: 'film', label: 'Film' }], onPick: (v: string) => { filmOn = v === 'film'; if (film) film.set(filmOn ? film.look : null); else if (filmOn) filmMake(); filmTick.reset(); wake(); } });
// The frame gap in ms while Film holds the rate, else 0. Reduced motion draws no Film.
const filmGap = () => (film?.on && !reduced() ? 1000 / film.look.fps : 0);
// The camera orbits the rig: every pixel counts as the orbit distance away.
const filmAim = new Vector3(), filmHit = new Vector3();
function filmPass() {
  if (!film?.on || reduced()) return;
  filmAim.set(0, CAM.ly, 0);
  const dist = Math.max(1, filmHit.copy(camera.position).distanceTo(filmAim));
  film.render(performance.now(), { proj: camera.projectionMatrix.elements, projInv: camera.projectionMatrixInverse.elements, view: camera.matrixWorldInverse.elements, world: camera.matrixWorld.elements, dist });
  renderer.resetState();
}
if (filmOn) filmMake(); // film-trial
/* ---------- end film-trial ---------- */

export function draw() {
  try { if (blast.t >= 0) bakeBlast(renderer); applyDay(); runSea(renderer, camera); stepImpact(renderer); renderClouds(renderer, camera); } finally { renderer.render(scene, camera); filmPass(); } // film-trial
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
  // Film owes three settle frames before sleep: they clear its trail.
  if (!clock.moving && pace === 0) { draw(); if (filmGap() && filmTail > 0) { filmTail--; state.raf = requestAnimationFrame(loop); } return; } // film-trial
  if (filmGap() ? (filmTick.fps = film!.look.fps, filmTick.due(now)) : now - lastDraw >= frame - 2) { // film-trial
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
  filmTail = 3; // film-trial
  if (state.ready && state.visible && !state.raf) { state.lastT = lastDraw = performance.now(); state.raf = requestAnimationFrame(loop); }
}
