// Planetarium: boot. The bar loads first, so stored picks set the scene.
import { Group } from 'three/webgpu';
import { H, ui, tray } from './ui/bar.ts';
import { onReducedChange, reduced, whenVisible } from '../../shared/stim.js';
import { makeRail } from '../../shared/catalog/rail.js';
import { canvas, fail, introDone, markReady, stage } from './setup.ts';
import { state } from './state.ts';
import { createView, FULL_LENS, PHASE, SUN } from './view/view.ts';
import { earthMaterial, loadEarthMaps, seasonOf } from './world/earth.ts';
import { makeAir } from './world/air.ts';
import { makeSun } from './world/sun.ts';
import { makeRig, type Stops } from './view/rig.ts';
import { bindInput } from './view/input.ts';
import { NOTCH, Z_MAX, orbitText, zoomText } from './view/zoom.ts';
import { createLoop } from './loop.ts';
import { makeGlobe, type Globe } from './world/globe.ts';
import { WORLDS, axisOf, type WorldId } from './world/bodies.ts';
import { speed, spinRate } from './turn.ts';
import { makeInfo } from './ui/info.ts';
import { exposeQA } from './qa.ts';

const cover = () => ui.cover?.() ?? { top: 0, bottom: 0 };
const info = makeInfo({ style: () => String(ui.setting('cardStyle').value), cover });
let cardTimer: ReturnType<typeof setTimeout> | undefined;
const playCard = (ms: number) => { clearTimeout(cardTimer); cardTimer = setTimeout(() => { if (!tray()?.isOpen) info.show(state.world); }, ms); };
H.info = () => info.press(state.world);
H.card = () => info.show(state.world);
H.escape = () => { if (!info.article.isOpen()) return false; info.article.close(); return true; };
H.tray = on => { if (on) { clearTimeout(cardTimer); info.clear(); info.clock.hide(); } };

// The Dev rows set each stop's point of view.
const n = (id: string) => Number(ui.setting(id).value);
const stops = (): Stops => ({
  long: { phase: n('longPhase'), lens: n('longLens'), size: n('longSize'), across: n('longAcross'), up: n('longUp'), sink: 1 },
  wide: { phase: n('widePhase'), lens: n('wideLens'), size: n('wideSize'), across: n('wideAcross'), up: n('wideUp'), sink: n('wideSink') },
  full: { phase: PHASE, lens: FULL_LENS, size: 1, across: 0, up: 0, sink: 0 },
  blade: n('blade'), weight: n('zoomWeight'),
});

try {
  // The maps load while the renderer starts; without them Earth stays grey.
  const mapsP = loadEarthMaps().catch(err => { console.warn('Planetarium: Earth maps', err); return null; });
  const view = await createView(canvas, cover);
  const maps = await mapsP;
  const earth = maps ? earthMaterial(maps, SUN) : null;
  // The globes stand ready in one group; only the picked one shows.
  const turner = new Group();
  view.scene.add(turner);
  const globes = {} as Record<WorldId, Globe>;
  for (const id of Object.keys(WORLDS) as WorldId[]) {
    globes[id] = makeGlobe(WORLDS[id], id === 'earth' ? earth?.material : undefined);
    globes[id].group.visible = id === state.world;
    turner.add(globes[id].group);
  }
  // Earth's air: the shell holds the limb; Earth's material, the ground.
  const air = makeAir(SUN);
  globes.earth.spin.add(air.mesh);
  if (earth) air.apply(earth.material, earth.cover);
  // The Sun and its flare, over the frame.
  const sun = makeSun(SUN, () => view.renderer.domElement.height);
  view.scene.add(sun.mesh);
  const days = () => WORLDS[state.world].dayH / 24;
  const DAY0 = Date.now() / 864e5;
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

  const frame = (stage.closest('.stim-frame') || stage.parentElement) as HTMLElement;
  // The plain orbit and zoom, unless the Dev Views row picks the crest views.
  const orbit = () => String(ui.setting('views').value) !== 'crest';
  const rail = makeRail({ frame, mid: NOTCH, max: Z_MAX, notches: [0, 1], text: z => orbit() ? orbitText(z) : zoomText(z), cover, onPick: z => { rig.home(); rig.springTo(z); loop.wake(); } });
  // The long lens and wide notches mark nothing in the plain orbit.
  const notches = () => { for (const el of frame.querySelectorAll<HTMLElement>('.cat-rail-notch')) el.style.display = orbit() ? 'none' : ''; };
  notches();
  // The card plays on the full view: after the glide in, or zoomed out to it.
  let carded: WorldId | null = null;
  const rig = makeRig({
    view, stops, orbit,
    axis: () => axisOf(WORLDS[state.world]),
    fullRadius: () => view.fullRadius(),
    onMove: (z, to) => { rail.show(z, to); if (to !== NOTCH) { clearTimeout(cardTimer); info.card.fade(); } },
    onArrive: from => {
      if (rig.cam.to !== NOTCH) return;
      // From far out or a small wobble, the same world's card does not play again.
      if (from > NOTCH - 0.05 && carded === state.world) return;
      carded = state.world;
      // After the glide in the card waits 2 s.
      playCard(from > NOTCH + 1 ? 2000 : 300);
    },
  });

  const step = (dt: number, pace: number) => {
    rate = Math.exp(Math.log(rate) + (Math.log(target()) - Math.log(rate)) * (1 - Math.exp(-dt * 2.5)));
    const g = globes[state.world], turn = rate * dt * pace;
    g.spin.rotation.y += Math.sign(days()) * turn;
    time[state.world] += turn * Math.abs(days()) * 86400 / (2 * Math.PI);
    clockOn = info.clock.tick(state.world, clockState());
    rig.step(dt, pace);
    // The clouds follow Earth's own days, from today.
    if (earth && state.world === 'earth') earth.clouds.update(DAY0 + time.earth / 86400);
    sun.update(view.camera, g.spin, WORLDS[state.world].au, state.world === 'earth' ? air : null, n('sun'));
  };
  const loop = createLoop(view, step, () => rig.busy(), () => clockOn);
  H.world = id => {
    for (const k of Object.keys(globes) as WorldId[]) globes[k].group.visible = k === id;
    rate = target();
    view.frameOn(id);
    info.clear();
    carded = null;
    // On the full view at rest the card plays now; else when the zoom arrives there.
    if (rig.cam.to === NOTCH && !rig.cam.moving) { carded = id; playCard(700); }
    loop.wake();
  };
  H.rate = () => {
    // Reduced motion keeps the globe still, so no clock counts.
    if (reduced()) return;
    info.clock.show(state.world, { ...clockState(), rate: speed(days(), state.rate) });
    clockOn = true;
    loop.wake();
  };
  H.lens = () => { rig.lens(); loop.wake(); };
  // A change of views starts again from the full view.
  H.views = () => { notches(); rig.home(); rig.springTo(NOTCH); loop.wake(); };
  H.zoom = dz => { if (!tray()?.isOpen) { rig.zoomBy(dz); loop.wake(); } };
  H.camera = () => loop.request();
  H.sun = () => loop.request();
  H.earth = () => {
    air.strength.value = 3 * n('air');
    loop.request();
    if (!earth) return;
    const pick = String(ui.setting('season').value);
    earth.season.value = pick === 'jan' ? 0 : pick === 'jul' ? 1 : seasonOf(new Date());
    earth.relief.value = n('relief');
    earth.glint.value = n('glint');
    earth.clouds.amount.value = n('clouds');
    loop.request();
  };
  H.earth();
  view.frameOn(state.world);
  view.resize();
  rig.step(0, 0);
  await view.renderer.compileAsync(view.scene, view.camera);
  new ResizeObserver(() => { view.resize(); loop.request(); }).observe(stage);
  ui.onCover?.(() => { view.resize(); loop.request(); });
  whenVisible(stage, on => loop.show(on));
  onReducedChange(() => loop.wake());
  bindInput(stage, canvas, rig, () => loop.wake(), () => !!tray()?.isOpen);
  for (const ev of ['pointerdown', 'keydown', 'wheel'] as const) stage.addEventListener(ev, () => loop.wake(), { passive: true });
  exposeQA({ view, globes, loop, info, rig, earth, sun });
  loop.wake();
  state.ready = true;
  requestAnimationFrame(() => {
    canvas.classList.add('on');
    markReady();
  });
  // Once the intro has gone, the view glides in from far out.
  // Reduced motion lands on the full view at once; the card plays.
  await introDone;
  setTimeout(() => { rig.glideIn(); loop.wake(); }, 400);
  // The article text loads off the cold load.
  setTimeout(() => { void info.article.load(); }, 1500);
} catch (err) {
  // No WebGPU and no WebGL 2: the stage says so.
  console.error(err);
  fail();
  markReady();
}
