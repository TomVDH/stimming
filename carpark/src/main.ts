// Robot car park: boot.
import { applyStored } from './ui/bar.ts';
import { onReducedChange, whenVisible } from '../../shared/stim.js';
import { state } from './state.ts';
import { canvas, fail, markReady, renderer, stage, wait } from './setup.ts';
import { camera, scene } from './scene/world.ts';
import { CARS } from './park.ts';
import './scene/build.ts';
import './scene/steel.ts';
import { renew } from './scene/cars.ts';
import { Mesh, MeshStandardMaterial } from 'three';
import { layHaze, setCoarse } from './scene/haze.ts';
import { bindInput } from './input.ts';
import { onRung, resize } from './view.ts';
import { draw, wake } from './loop.ts';
import { film } from './film.ts';

for (let c = 0; c < CARS; c++) renew(c, 1);
scene.traverse(o => {
  if (!(o instanceof Mesh && o.material instanceof MeshStandardMaterial)) return;
  o.castShadow = true;
  o.receiveShadow = true;
});

layHaze();
applyStored();

onReducedChange(() => wake());
whenVisible(stage, (v: boolean) => {
  state.visible = v;
  if (v) { if (state.ready) draw(); wake(); } else { cancelAnimationFrame(state.raf); state.raf = 0; state.lastT = 0; }
});
// A new size clears the canvas, so a still tower draws at once.
onRung(rung => { setCoarse(rung > 1 ? 3 : 2); resize(); if (state.ready) draw(); });
new ResizeObserver(() => { resize(); if (state.ready) draw(); }).observe(stage);
// A lost context stops the loop.
// It also loses the baked surfaces and the haze noise, so the page loads again.
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(state.raf); state.raf = 0; });
canvas.addEventListener('webglcontextrestored', () => location.reload());
bindInput(wake);

(async () => {
  resize();
  // A hidden tab never polls the compile, so a timeout caps the wait.
  await Promise.race([Promise.all([renderer.compileAsync(scene, camera), film.ready]), wait(4000)]);
  draw();
  state.ready = true;
  markReady();
  requestAnimationFrame(() => canvas.classList.add('on'));
  wake();
})().catch(err => { console.error(err); fail(); markReady(); });
