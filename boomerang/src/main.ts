// Boomerang: boot. The bar loads first, so stored Dev values set the camera.
import './ui/bar.ts';
import { Mesh } from 'three';
import { onReducedChange, whenVisible } from '../../shared/stim.js';
import { state } from './state.ts';
import { canvas, fail, markReady, renderer, stage, wait } from './setup.ts';
import { camera, scene } from './scene/world.ts';
import './scene/sky.ts';
import './scene/ground.ts';
import './scene/grass.ts';
import './scene/fence.ts';
import './scene/trees.ts';
import './scene/boomerang.ts';
import './scene/puff.ts';
import { bindPointer } from './input.ts';
import { resize } from './view.ts';
import { draw, wake } from './loop.ts';

// Every solid part casts and takes shadow, except the sky and the hand.
scene.traverse(o => {
  if (!(o instanceof Mesh) || o.userData.noShadow) return;
  o.castShadow = !o.userData.noCast;
  o.receiveShadow = true;
});

onReducedChange(() => wake());
whenVisible(stage, (v: boolean) => {
  state.visible = v;
  if (v) { if (state.ready) draw(); wake(); } else { cancelAnimationFrame(state.raf); state.raf = 0; state.lastT = 0; }
});
new ResizeObserver(() => { resize(); if (state.ready) draw(); }).observe(stage);
// A lost context stops the loop; a restored one draws again.
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(state.raf); state.raf = 0; });
canvas.addEventListener('webglcontextrestored', () => { draw(); wake(); });
bindPointer();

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
