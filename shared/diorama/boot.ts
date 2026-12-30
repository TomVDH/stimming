// A diorama's start: it builds the light, compiles the shaders, draws the first frame, and keeps up with the page.
import { onReducedChange, whenVisible } from '../stim.js';
import type { Grade } from './grade.js';
import { bindInput } from './input.js';
import type { Light } from './light.js';
import type { Look } from './film.js';
import type { Loop } from './loop.js';
import type { Puddle } from './puddle.js';
import type { Rays } from './rays.js';
import type { Stage } from './stage.js';
import type { View } from './view.js';
import type { World } from './world.js';

// This many ms cap a compile that never ends. A draw before the end makes the page stand still for the rest of it: 14 s on Windows.
const WAIT = 60000;
/** What the start needs. begin() sets the weather and the hour once the light stands. wet() is true when it rains at the start. */
export interface BootPlace { stage: Stage; world: World; view: View; loop: Loop; lights: Light; rays: Rays; grade: Grade; film: Look; puddle: Puddle; begin: () => void; wet: () => boolean }
/** Starts the diorama. Call it when all parts and vehicles stand in the scene. */
export function boot({ stage: { stage, canvas, renderer, state, fail, markReady }, world: { scene, camera }, view, loop: { draw, wake }, lights, rays, grade, film, puddle, begin, wet }: BootPlace) {
  // The loop asks for new shadows while the traffic drives.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  onReducedChange(() => wake());
  whenVisible(stage, (v: boolean) => {
    state.visible = v;
    if (v) { if (state.ready) draw(); wake(); } else { cancelAnimationFrame(state.raf); state.raf = 0; state.lastT = 0; }
  });
  // A new size clears the canvas, so a still block draws at once.
  const redraw = () => { view.resize(); if (state.ready) draw(); };
  view.onRung(redraw);
  new ResizeObserver(redraw).observe(stage);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(state.raf); state.raf = 0; });
  canvas.addEventListener('webglcontextrestored', async () => {
    await lights.relit().catch(() => {});
    film.again();
    renderer.shadowMap.needsUpdate = true;
    redraw();
    wake();
  });
  bindInput({ canvas, stage, view, wake });

  (async () => {
    view.resize();
    // With no bounced light the block keeps its plain lights.
    await lights.lightUp().catch(err => { console.warn('Diorama: no bounced light', err); renderer.resetState(); });
    begin();
    grade.dress(scene, () => { if (state.ready) draw(); });
    await Promise.race([Promise.all([renderer.compileAsync(scene, camera), film.film().ready, rays.ready()]), new Promise(r => setTimeout(r, WAIT))]);
    draw();
    state.ready = true;
    markReady();
    requestAnimationFrame(() => canvas.classList.add('on'));
    if (wet()) puddle.ready(draw);
    wake();
  })().catch(err => { console.error(err); fail(); markReady(); });
}
