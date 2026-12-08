// Tilt maze: boot. The bar loads first, as in other toys.
import './ui/bar.ts';
import { onQuality, onReducedChange, whenVisible } from '../../shared/stim.js';
import { state } from './state.ts';
import { canvas, fail, markReady, renderer, stage, wait } from './setup.ts';
import { camera, scene } from './scene/world.ts';
import { bindTilt } from './tilt.ts';
import './scene/lamp.ts';
import './qa.ts';
import { printed } from './scene/face.ts';
import { resize } from './view.ts';
import { draw, wake } from './loop.ts';
import { rebake } from './env.ts';

onReducedChange(() => wake());
whenVisible(stage, (v: boolean) => {
  state.visible = v;
  if (v) { if (state.ready) draw(); wake(); } else { cancelAnimationFrame(state.raf); state.raf = 0; }
});
// A resize clears the canvas, so it draws again.
const refit = () => { resize(); if (state.ready) draw(); };
new ResizeObserver(refit).observe(stage);
onQuality(refit);
// A lost context stops the loop; a restored one draws again.
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(state.raf); state.raf = 0; });
canvas.addEventListener('webglcontextrestored', () => { rebake(scene); draw(); wake(); });
bindTilt(wake);

(async () => {
  resize();
  await Promise.race([printed, wait(3000)]);
  // A hidden tab never polls the compile; a timeout caps it.
  await Promise.race([renderer.compileAsync(scene, camera), wait(4000)]);
  draw();
  state.ready = true;
  markReady();
  requestAnimationFrame(() => canvas.classList.add('on'));
  wake();
})().catch(err => { console.error(err); fail(); markReady(); });
