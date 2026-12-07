// Scramble crossing: boot. The bar loads first, so stored Dev values set the camera.
import './ui/bar.ts';
import { onReducedChange, whenVisible } from '../../shared/stim.js';
import { state } from './state.ts';
import { canvas, fail, markReady, qs, renderer, stage, wait } from './setup.ts';
import { iso, scene, showSite, top } from './world.ts';
import { loadSite } from './city/site.ts';
import { resize } from './view.ts';
import { draw, redraw, wake } from './loop.ts';
import './ui/tap.ts';
import './ui/zoom.ts';
import './qa.ts';

onReducedChange(() => wake());
whenVisible(stage, (v: boolean) => {
  state.visible = v;
  if (v) { redraw(); wake(); } else { cancelAnimationFrame(state.raf); state.raf = 0; state.lastT = 0; }
});
new ResizeObserver(() => { resize(); redraw(); }).observe(stage);
// A lost context waits; a restored one draws again.
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); });
canvas.addEventListener('webglcontextrestored', () => { redraw(); wake(); });
stage.addEventListener('pointerdown', () => wake());
stage.addEventListener('keydown', () => wake());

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
  wake();
})().catch(err => { console.error(err); fail(); markReady(); });
