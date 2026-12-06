// Planetarium: boot. The bar loads first, so stored picks set the scene.
import { H, ui, tray } from './ui/bar.ts';
import { onReducedChange, reduced, whenVisible } from '../../shared/stim.js';
import { canvas, fail, markReady, stage } from './setup.ts';
import { state } from './state.ts';
import { createView } from './view/view.ts';
import { createLoop } from './loop.ts';
import { makeGlobe, type Globe } from './world/globe.ts';
import { WORLDS, type WorldId } from './world/bodies.ts';
import { speed, spinRate } from './turn.ts';
import { makeInfo } from './ui/info.ts';
import { exposeQA } from './qa.ts';

const cover = () => ui.cover?.() ?? { top: 0, bottom: 0 };
const info = makeInfo({ style: () => String(ui.setting('cardStyle').value), cover });
// The card plays this long after a world arrives, in ms.
const CARD_AFTER = 700;
let cardTimer: ReturnType<typeof setTimeout> | undefined;
const playCard = (ms = CARD_AFTER) => { clearTimeout(cardTimer); cardTimer = setTimeout(() => { if (!tray()?.isOpen) info.show(state.world); }, ms); };
H.info = () => info.press(state.world);
H.card = () => info.show(state.world);
H.escape = () => { if (!info.article.isOpen()) return false; info.article.close(); return true; };
H.tray = on => { if (on) { clearTimeout(cardTimer); info.clear(); info.clock.hide(); } };

try {
  const view = await createView(canvas, cover);
  // The globes stand ready; only the picked one shows.
  const globes = {} as Record<WorldId, Globe>;
  for (const id of Object.keys(WORLDS) as WorldId[]) {
    globes[id] = makeGlobe(WORLDS[id]);
    globes[id].group.visible = id === state.world;
    view.scene.add(globes[id].group);
  }
  const days = () => WORLDS[state.world].dayH / 24;
  // The turn rate eases to a new pick on a log scale, as Star Chart's.
  const target = () => Math.abs(spinRate(days(), state.rate));
  let rate = target();
  // Each world keeps its own true time, in seconds.
  const time = {} as Record<WorldId, number>;
  for (const id of Object.keys(WORLDS) as WorldId[]) time[id] = 0;
  let clockOn = false;
  const clockState = () => {
    const g = globes[state.world], period = Math.abs(days()) * 86400;
    return { rate: rate * period / (2 * Math.PI), t: time[state.world], phase: ((g.spin.rotation.y / (2 * Math.PI)) % 1 + 1) % 1 };
  };
  const step = (dt: number, pace: number) => {
    rate = Math.exp(Math.log(rate) + (Math.log(target()) - Math.log(rate)) * (1 - Math.exp(-dt * 2.5)));
    const g = globes[state.world], turn = rate * dt * pace;
    g.spin.rotation.y += Math.sign(days()) * turn;
    time[state.world] += turn * Math.abs(days()) * 86400 / (2 * Math.PI);
    clockOn = info.clock.tick(state.world, clockState());
  };
  const loop = createLoop(view, step, () => false, () => clockOn);
  H.world = id => {
    for (const k of Object.keys(globes) as WorldId[]) globes[k].group.visible = k === id;
    rate = target();
    view.frameOn(id);
    info.clear();
    playCard();
    loop.wake();
  };
  H.rate = () => {
    // Reduced motion keeps the globe still, so no clock counts.
    if (reduced()) return;
    info.clock.show(state.world, { ...clockState(), rate: speed(days(), state.rate) });
    clockOn = true;
    loop.wake();
  };
  view.frameOn(state.world);
  await view.renderer.compileAsync(view.scene, view.camera);
  new ResizeObserver(() => { view.resize(); loop.request(); }).observe(stage);
  ui.onCover?.(() => { view.resize(); loop.request(); });
  whenVisible(stage, on => loop.show(on));
  onReducedChange(() => loop.wake());
  for (const ev of ['pointerdown', 'keydown', 'wheel'] as const) stage.addEventListener(ev, () => loop.wake(), { passive: true });
  exposeQA({ view, globes, loop, info });
  loop.wake();
  state.ready = true;
  requestAnimationFrame(() => { canvas.classList.add('on'); markReady(); });
  // The article text loads off the cold load.
  setTimeout(() => { void info.article.load(); }, 1500);
  playCard(1600);
} catch (err) {
  // No WebGPU and no WebGL 2: the stage says so.
  console.error(err);
  fail();
  markReady();
}
