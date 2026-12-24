// Pencil sharpener: boot. The bar loads first, so stored Dev values apply.
import './ui/bar.ts';
import { onReducedChange, whenVisible } from '../../shared/stim.js';
import { state } from './state.ts';
import { canvas, fail, markReady, renderer, stage, wait } from './setup.ts';
import { bake } from './env.ts';
import { camera, scene } from './scene/world.ts';
import './scene/desk.ts';
import './scene/sharpener.ts';
import './scene/lamp.ts';
import { bindKeys, bindPointer } from './turn.ts';
import { resize } from './view.ts';
import { draw, wake } from './loop.ts';

const stop = () => { cancelAnimationFrame(state.raf); state.raf = 0; };

onReducedChange(() => wake());
whenVisible(stage, (v: boolean) => {
  state.visible = v;
  if (v) { if (state.ready) draw(); wake(); } else stop();
});
new ResizeObserver(() => { resize(); if (state.ready) draw(); }).observe(stage);
// A lost context stops the loop; a restored one draws again.
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); });
canvas.addEventListener('webglcontextrestored', () => { bake(scene); draw(); wake(); });
bindPointer(wake);
bindKeys(wake);

(async () => {
  resize();
  // A hidden tab never polls the compile, so a timeout caps the wait.
  await Promise.race([renderer.compileAsync(scene, camera), wait(4000)]);
  draw();
  state.ready = true;
  markReady();
  requestAnimationFrame(() => canvas.classList.add('on'));
})().catch(err => { console.error(err); fail(); markReady(); });
