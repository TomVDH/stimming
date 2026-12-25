// Transit hub: boot. The bar loads first, so stored Dev values apply.
import './ui/bar.ts';
import { onReducedChange, whenVisible } from '../../shared/stim.js';
import { state } from './state.ts';
import { canvas, fail, markReady, renderer, stage, wait } from './setup.ts';
import { camera, scene } from './scene/world.ts';
import './scene/build.ts';
import './scene/bikes.ts';
import { GRADE } from './scene/grade.ts';
import { LIGHTS, RAYS } from './scene/light.ts';
import { bindInput } from '../../shared/diorama/input.js';
import { VIEW } from './view.ts';
import { draw, wake } from './loop.ts';
import { opensAt } from './hour.ts';
import { setHour } from './time.ts';
import { chosenSky, setStorm, SKIES } from './weather.ts';
import { PUDDLE } from './scene/wet.ts';
import { FILM } from './film.ts';

// The loop asks for new shadows while the traffic drives.
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;

onReducedChange(() => wake());
whenVisible(stage, (v: boolean) => {
  state.visible = v;
  if (v) { if (state.ready) draw(); wake(); } else { cancelAnimationFrame(state.raf); state.raf = 0; state.lastT = 0; }
});
// A new size clears the canvas, so a still block draws at once.
const redraw = () => { VIEW.resize(); if (state.ready) draw(); };
VIEW.onRung(redraw);
new ResizeObserver(redraw).observe(stage);
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(state.raf); state.raf = 0; });
canvas.addEventListener('webglcontextrestored', async () => {
  await LIGHTS.relit().catch(() => {});
  FILM.again();
  renderer.shadowMap.needsUpdate = true;
  redraw();
  wake();
});
bindInput({ canvas, stage, view: VIEW, wake });

(async () => {
  VIEW.resize();
  // With no bounced light the block keeps its plain lights.
  await LIGHTS.lightUp().catch(err => { console.warn('Transit hub: no bounced light', err); renderer.resetState(); });
  setStorm(SKIES[chosenSky()]);
  setHour(opensAt());
  GRADE.dress(scene, () => { if (state.ready) draw(); });
  // A hidden tab never polls the compile, so a timeout caps the wait.
  await Promise.race([Promise.all([renderer.compileAsync(scene, camera), FILM.film().ready, RAYS.ready()]), wait(4000)]);
  draw();
  state.ready = true;
  markReady();
  requestAnimationFrame(() => canvas.classList.add('on'));
  if (chosenSky() !== 'dry') PUDDLE.ready(draw);
  wake();
})().catch(err => { console.error(err); fail(); markReady(); });
