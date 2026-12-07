// The small station: boot. The bar loads first, so stored values apply.
import './ui/bar.ts';
import { onReducedChange, whenVisible } from '../../shared/stim.js';
import { state } from './state.ts';
import { canvas, fail, markReady, renderer, stage, wait } from './setup.ts';
import { camera, scene } from './scene/world.ts';
import './scene/floor.ts';
import './scene/hub.ts';
import './scene/belt.ts';
import './scene/cages.ts';
import './scene/lamps.ts';
import { bindInput } from './input.ts';
import { resize } from './view.ts';
import { draw, wake } from './loop.ts';
import { showTags } from './ui/hud.ts';
import { lightRoom } from './env.ts';

stage.setAttribute('aria-label', 'Parcels ride a belt toward three cages. Tap a gate, or press 1 or 2, to flip it and send each parcel to the cage of its label colour.');

onReducedChange(() => wake());
whenVisible(stage, (v: boolean) => {
  state.visible = v;
  if (v) { if (state.ready) draw(); wake(); } else { cancelAnimationFrame(state.raf); state.raf = 0; state.lastT = 0; }
});
new ResizeObserver(() => { resize(); showTags(); if (state.ready) draw(); }).observe(stage);
// A lost context stops the loop; a restored one draws again.
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(state.raf); state.raf = 0; });
canvas.addEventListener('webglcontextrestored', () => { lightRoom(scene); draw(); wake(); });
bindInput(wake);
stage.addEventListener('keydown', () => wake());

(async () => {
  resize();
  // A hidden tab never polls the compile, so a timeout caps the wait.
  await Promise.race([renderer.compileAsync(scene, camera), wait(4000)]);
  draw();
  state.ready = true;
  markReady();
  requestAnimationFrame(() => canvas.classList.add('on'));
  wake();
})().catch(err => { console.error(err); fail(); markReady(); });
