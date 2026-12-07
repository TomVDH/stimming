// Lathe: boot. The bar loads first, so stored Dev values set the camera.
import './ui/bar.ts';
import { onReducedChange, whenVisible } from '../../shared/stim.js';
import { state } from './state.ts';
import { canvas, fail, markReady, renderer, stage, wait } from './setup.ts';
import { camera, scene } from './scene/world.ts';
import './scene/rig.ts';
import './scene/lamp.ts';
import './scene/room.ts';
import './scene/shavings.ts';
import './scene/dust.ts';
import { bindPointer } from './tool.ts';
import { Mesh } from 'three';
import { resize } from './view.ts';
import { draw, wake } from './loop.ts';
import { rebake } from './env.ts';

// Every solid part casts and takes shadow, except the lamp itself.
scene.traverse(o => {
  if (!(o instanceof Mesh) || o.userData.noShadow) return;
  o.castShadow = true;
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
canvas.addEventListener('webglcontextrestored', () => { rebake(scene); draw(); wake(); });
bindPointer(wake);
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
