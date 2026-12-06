// Planetarium: boot. The bar loads first, so stored picks set the scene.
import { H, ui } from './ui/bar.ts';
import { onReducedChange, whenVisible } from '../../shared/stim.js';
import { canvas, fail, markReady, stage } from './setup.ts';
import { state } from './state.ts';
import { createView } from './view/view.ts';
import { createLoop } from './loop.ts';
import { makeGlobe, type Globe } from './world/globe.ts';
import { WORLDS, type WorldId } from './world/bodies.ts';
import { spinRate } from './turn.ts';
import { exposeQA } from './qa.ts';

try {
  const view = await createView(canvas, () => ui.cover?.() ?? { top: 0, bottom: 0 });
  // The globes stand ready; only the picked one shows.
  const globes = {} as Record<WorldId, Globe>;
  for (const id of Object.keys(WORLDS) as WorldId[]) {
    globes[id] = makeGlobe(WORLDS[id]);
    globes[id].group.visible = id === state.world;
    view.scene.add(globes[id].group);
  }
  // The turn rate eases to a new pick on a log scale, as Star Chart's.
  const target = () => Math.abs(spinRate(WORLDS[state.world].dayH / 24, state.rate));
  let rate = target();
  const step = (dt: number, pace: number) => {
    rate = Math.exp(Math.log(rate) + (Math.log(target()) - Math.log(rate)) * (1 - Math.exp(-dt * 2.5)));
    const g = globes[state.world];
    g.spin.rotation.y += Math.sign(WORLDS[state.world].dayH) * rate * dt * pace;
  };
  const loop = createLoop(view, step, () => false);
  H.world = id => {
    for (const k of Object.keys(globes) as WorldId[]) globes[k].group.visible = k === id;
    rate = target();
    view.frameOn(id);
    loop.request();
  };
  H.rate = () => loop.wake();
  view.frameOn(state.world);
  await view.renderer.compileAsync(view.scene, view.camera);
  new ResizeObserver(() => { view.resize(); loop.request(); }).observe(stage);
  ui.onCover?.(() => { view.resize(); loop.request(); });
  whenVisible(stage, on => loop.show(on));
  onReducedChange(() => loop.wake());
  for (const ev of ['pointerdown', 'keydown', 'wheel'] as const) stage.addEventListener(ev, () => loop.wake(), { passive: true });
  exposeQA({ view, globes, loop });
  loop.wake();
  state.ready = true;
  requestAnimationFrame(() => { canvas.classList.add('on'); markReady(); });
} catch (err) {
  // No WebGPU and no WebGL 2: the stage says so.
  console.error(err);
  fail();
  markReady();
}
