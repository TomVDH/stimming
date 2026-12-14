// Load order: acts is the last link; the chain runs lib, setup, audio, channels, input, acts.
import './acts.ts';
import { idle, stage } from '../../shared/stim.js';
import { panel, ui } from './setup.ts';
import { state } from './state.ts';
import { premesh } from './models/tree.ts';
import { buildScenery } from './world/scenery.ts';
import { initSetMaterials, makeSets } from './world/sets.ts';
import { initLantern, restoreLantern } from './play/lantern.ts';
import { initRemote } from './play/remote.ts';
import { initSpark, pass } from './screens/pass.ts';
import { initAtlas } from './view/atlas.ts';
import { bands, lastBands } from './view/camera.ts';
import { canvas, compileAll, draw, fitRenderer, initEnvironment, initLights, initPost, initRenderer, onSize, renderer, scene, sized } from './view/render.ts';
import { step, vis } from './loop.ts';
import './play/signoff.ts';
import './qa.ts';

/* ---------- start: WebGL setup in idle slices ---------- */
function failed() {
  const fail = panel.querySelector<HTMLElement>('.fail');
  if (fail) fail.hidden = false;
  ui.hideControls();
}
async function start() {
  stage('build');
  if (!initRenderer()) return failed();
  await idle();
  initEnvironment();
  await idle();
  initLights();
  initSetMaterials();
  scene.add(...buildScenery(), initLantern(), initRemote(), initSpark());
  initAtlas();
  makeSets();
  await idle();
  initPost();
  restoreLantern();
  panel.prepend(canvas);
  await premesh(panel.clientWidth || 16, panel.clientHeight || 9);
  fitRenderer(renderer, panel, 2, onSize, 1.4e6);
  // A bar that arrives, wraps or moves refits the tree.
  ui.onCover(() => {
    if (!sized || !panel.clientWidth || !panel.clientHeight) return;
    const [top, foot] = bands();
    // A plain resize already has its fit from the renderer.
    if (top === lastBands[0] && foot === lastBands[1]) return;
    onSize(panel.clientWidth, panel.clientHeight);
  });
  // A panel with no size yet still gets a frame.
  if (!sized) onSize(16, 9);
  state.quiet = false;
  await idle();
  await compileAll();
  // The spark shows only in flight; it stays visible for the compile.
  if (pass.group) pass.group.visible = false;
  state.ready = true;
  step(0, performance.now());
  draw();
  // The lit sets show at once, even before the loop runs.
  canvas.classList.add('on');
  stage('first-frame');
  new IntersectionObserver(([e]) => { state.onScreen = e.isIntersecting; vis(); }).observe(panel);
  document.addEventListener('visibilitychange', vis);
}
start().catch(err => { console.error(err); failed(); });
