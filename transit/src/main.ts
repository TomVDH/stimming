// Transit hub: boot. The bar loads first, so stored Dev values apply.
import './ui/bar.ts';
import { onReducedChange, whenVisible } from '../../shared/stim.js';
import { state } from './state.ts';
import { canvas, fail, markReady, renderer, stage, wait } from './setup.ts';
import { camera, scene } from './scene/world.ts';
import './scene/build.ts';
import './scene/bikes.ts';
import { grade } from './scene/grade.ts';
import { lightUp, relit } from './scene/light.ts';
import { raysReady } from './scene/rays.ts';
import { bindInput } from './input.ts';
import { onRung, resize } from './view.ts';
import { draw, wake } from './loop.ts';
import { opensAt } from './hour.ts';
import { setHour } from './time.ts';
import { chosenSky, setStorm, SKIES } from './weather.ts';
import { readyMirror } from './scene/puddle.ts';
import { film, refilm } from './film.ts';

// The loop asks for new shadows while the traffic drives.
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;

onReducedChange(() => wake());
whenVisible(stage, (v: boolean) => {
  state.visible = v;
  if (v) { if (state.ready) draw(); wake(); } else { cancelAnimationFrame(state.raf); state.raf = 0; state.lastT = 0; }
});
// A new size clears the canvas, so a still block draws at once.
const redraw = () => { resize(); if (state.ready) draw(); };
onRung(redraw);
new ResizeObserver(redraw).observe(stage);
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(state.raf); state.raf = 0; });
canvas.addEventListener('webglcontextrestored', async () => {
  await relit().catch(() => {});
  refilm();
  renderer.shadowMap.needsUpdate = true;
  redraw();
  wake();
});
bindInput(wake);

(async () => {
  resize();
  // With no bounced light the block keeps its plain lights.
  await lightUp().catch(err => { console.warn('Transit hub: no bounced light', err); renderer.resetState(); });
  setStorm(SKIES[chosenSky()]);
  setHour(opensAt());
  grade(scene, () => { if (state.ready) draw(); });
  // A hidden tab never polls the compile, so a timeout caps the wait.
  await Promise.race([Promise.all([renderer.compileAsync(scene, camera), film.ready, raysReady()]), wait(4000)]);
  draw();
  state.ready = true;
  markReady();
  requestAnimationFrame(() => canvas.classList.add('on'));
  if (chosenSky() !== 'dry') readyMirror(draw);
  wake();
})().catch(err => { console.error(err); fail(); markReady(); });
