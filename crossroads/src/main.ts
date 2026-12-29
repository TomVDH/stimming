// Lonely light: boot. The bar loads first, so stored Dev values apply.
import './ui/bar.ts';
import { onReducedChange, whenVisible } from '../../shared/stim.js';
import { state } from './state.ts';
import { canvas, fail, markReady, renderer, stage, wait } from './setup.ts';
import { camera, scene } from './world.ts';
import { build } from './head.ts';
import { place } from './place.ts';
import { SCENE } from './world.ts';

place.visible = SCENE;
import { resize } from './view.ts';
import { bindInput } from './input.ts';
import { pauseClock, resumeClock } from './clock.ts';
import { draw, rest, settle, wake } from './loop.ts';

onReducedChange(() => wake());
whenVisible(stage, (v: boolean) => {
  state.visible = v;
  if (v) { resumeClock(); if (state.ready) draw(); wake(); } else { pauseClock(); rest(); }
});
new ResizeObserver(() => { resize(); if (state.ready) draw(); }).observe(stage);
// A lost context stops the loop; a restored one draws again.
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); rest(); });
canvas.addEventListener('webglcontextrestored', () => { draw(); wake(); });
bindInput(wake);

(async () => {
  // The plate is painted once, so its font loads first.
  await Promise.race([document.fonts.load('700 48px "Iosevka Term Slab"').catch(() => {}), wait(2000)]);
  build(state.region);
  resize();
  settle();
  // A hidden tab never polls the compile, so a timeout caps the wait.
  await Promise.race([renderer.compileAsync(scene, camera), wait(4000)]);
  draw();
  state.ready = true;
  markReady();
  requestAnimationFrame(() => canvas.classList.add('on'));
  wake();
})().catch(err => { console.error(err); fail(); markReady(); });
