// Scramble crossing: boot. The bar loads first, so stored Dev values set the camera.
import './ui/bar.ts';
import { whenVisible } from '../../shared/stim.js';
import { state } from './state.ts';
import { canvas, fail, markReady, qs, renderer, stage, wait } from './setup.ts';
import { iso, scene, showSite, top } from './world.ts';
import { loadSite } from './city/site.ts';
import { resize } from './view.ts';
import { draw, redraw } from './loop.ts';
import './qa.ts';

whenVisible(stage, (v: boolean) => { state.visible = v; if (v) redraw(); });
new ResizeObserver(() => { resize(); redraw(); }).observe(stage);
// A lost context waits; a restored one draws again.
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); });
canvas.addEventListener('webglcontextrestored', () => redraw());

(async () => {
  // QA can open another baked site with ?site=<id>.
  showSite(await loadSite(qs.get('site') ?? 'ginza'));
  resize();
  // A hidden tab never polls the compile, so a timeout caps the wait.
  await Promise.race([renderer.compileAsync(scene, top), renderer.compileAsync(scene, iso), wait(4000)]);
  draw();
  state.ready = true;
  markReady();
  requestAnimationFrame(() => canvas.classList.add('on'));
})().catch(err => { console.error(err); fail(); markReady(); });
