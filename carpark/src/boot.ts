// The boot of the picked garage: cars, shadows, stored values and the first frame.
import { applyStored } from './ui/bar.ts';
import { onReducedChange, reduced, whenVisible } from '../../shared/stim.js';
import { state } from './state.ts';
import { canvas, fail, markReady, old, renderer, stage, wait } from './setup.ts';
import type { N } from './gpu.ts';
import { scene } from './scene/world.ts';
import { garage, site } from './site.ts';
import { fullness } from './fullness.ts';
import { renew } from './scene/cars.ts';
import { Mesh } from 'three';
import { clear, setCoarse } from './scene/haze.ts';
import { warm } from './picture.ts';
import { bindInput } from './input.ts';
import { onRung, resize } from './view.ts';
import { draw, wake } from './loop.ts';
import { film } from './film.ts';

stage.setAttribute('aria-label', site.label);
const seed = 1 + Math.floor(Math.random() * 1e6);
garage.fill(seed, fullness());
for (let c = 0; c < site.cars; c++) renew(c, seed);
scene.traverse(o => {
  if (!(o instanceof Mesh && (o.material as N).isMeshStandardNodeMaterial)) return;
  // Light goes through glass.
  o.castShadow = !clear.includes(o);
  o.receiveShadow = true;
});

applyStored();

onReducedChange(() => wake());
whenVisible(stage, (v: boolean) => {
  state.visible = v;
  if (v) { if (state.ready) draw(); wake(); } else { cancelAnimationFrame(state.raf); state.raf = 0; state.lastT = 0; }
});
// A new size clears the canvas, so a still garage draws at once.
onRung(rung => { setCoarse(rung > 1 ? 3 : 2); resize(); if (state.ready) draw(); });
new ResizeObserver(() => { resize(); if (state.ready) draw(); }).observe(stage);
// A lost GPU also loses the baked surfaces and the haze noise, so the page loads again.
// A second loss within a minute shows the fail line instead.
const lost = renderer.onDeviceLost;
renderer.onDeviceLost = info => {
  lost.call(renderer, info);
  cancelAnimationFrame(state.raf);
  state.raf = 0;
  state.ready = false;
  if (performance.now() > 60000) location.reload(); else fail();
};
bindInput(wake);

(async () => {
  resize();
  // A hidden tab can hold the compile back, so a timeout caps the wait.
  await Promise.race([Promise.all([warm(), film.ready]), wait(6000)]);
  draw();
  state.ready = true;
  markReady();
  requestAnimationFrame(() => canvas.classList.add('on'));
  // The new garage fades in over the old one's picture, then the picture goes.
  canvas.addEventListener('transitionend', () => old?.remove(), { once: true });
  if (reduced()) old?.remove();
  wake();
})().catch(err => { console.error(err); fail(); markReady(); });
