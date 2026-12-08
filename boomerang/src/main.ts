// Boomerang: boot. The bar loads first, so stored Dev values set the camera.
import './ui/bar.ts';
import { Mesh } from 'three';
import { onQuality, onReducedChange, whenVisible } from '../../shared/stim.js';
import { state } from './state.ts';
import { canvas, fail, markReady, renderer, stage, wait } from './setup.ts';
import { camera, scene } from './scene/world.ts';
import './scene/sky.ts';
import './scene/ground.ts';
import './scene/grass.ts';
import './scene/fence.ts';
import './scene/trees.ts';
import { trim } from './scene/trim.ts';
import './scene/boomerang.ts';
import './scene/puff.ts';
import { bindPointer } from './input.ts';
import { onRung, resize } from './view.ts';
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
  if (v) { if (state.ready) draw(); wake(); return; }
  cancelAnimationFrame(state.raf); state.raf = 0; state.lastT = 0;
  // A hidden page drops the wind-up.
  if (state.phase === 'drag') { state.phase = 'hand'; state.pull.x = state.pull.y = 0; }
});
// A new quality clears the canvas, so an idle page draws again.
onQuality(() => { if (state.ready) draw(); });
// The page releases the GPU on leave, unless the browser keeps it.
addEventListener('pagehide', e => { if (!e.persisted) renderer.dispose(); });
new ResizeObserver(() => { resize(); if (state.ready) draw(); }).observe(stage);
// A lost context stops the loop; a restored one draws again.
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(state.raf); state.raf = 0; });
canvas.addEventListener('webglcontextrestored', () => { draw(); wake(); });
bindPointer();
onRung(trim);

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
