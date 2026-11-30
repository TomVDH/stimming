// Soup cauldron, the three.js build: the entry point.
import { reduced, pageReady, stage as mark } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { createBar, HEAT0 } from './ui/bar.ts';
import { createBodies, type World } from './sim/bodies.ts';
import { createThingViews } from './scene/things.ts';
import { createPaddle } from './scene/paddle.ts';
import { createSound } from './ui/sound.ts';
import { soupR } from './scene/stage.ts';
import { createView } from './view.ts';
import { createPot } from './scene/pot.ts';
import { createRoom } from './scene/room.ts';
import { createSoup } from './scene/soup.ts';
import { createFire } from './scene/fire.ts';
import { createDye } from './scene/dye.ts';
import { createRipples, type Imp } from './scene/ripples.ts';
import { createFluid } from './sim/fluid.ts';
import { createTint, BROTH } from './sim/tint.ts';
import { createDrain } from './sim/drain.ts';
import { createInput } from './input.ts';
import { labLin } from './color.ts';

import { runGallery } from './gallery.ts';

// The intro plays on the full page; it holds until the first frame.
if (document.querySelector('.intro')) playIntro({ ready: pageReady(9000) });
mark('build');

if (new URLSearchParams(location.search).has('things')) await runGallery(document.getElementById('view') as HTMLCanvasElement);
else await runToy();

async function runToy() {
// The bar's handlers bind once the scene stands.
const H = { add() {}, clear() {}, reset() {}, onHeat(_v: number) {}, pick: 'mix', heat: HEAT0 };
const ui = createBar({ add: () => H.add(), clear: () => H.clear(), reset: () => H.reset(), pick: v => { H.pick = v; }, heat: v => { H.heat = v; H.onHeat(v); } });

try {
  const view = await createView(document.getElementById('view') as HTMLCanvasElement);
  const pot = createPot();
  view.scene.add(createRoom(view.scene), pot.group);
  const fire = createFire(view.renderer);
  view.scene.add(fire.mesh);
  const fireLight = view.scene.getObjectByName('fireLight') as import('three/webgpu').PointLight;
  const fluid = createFluid(), tint = createTint(), drain = createDrain();
  const dye = createDye(view.renderer), ripples = createRipples(view.renderer);
  await fire.compile();
  await dye.compile();
  await ripples.compile();
  dye.fill();
  ripples.clear();
  const soup = createSoup(dye, ripples);
  view.scene.add(soup.mesh);

  // The soup each frame: the hand stirs, the flow moves, the colour and the waves follow.
  const imps: Imp[] = [];
  let level = 0, time = 0, spin = 0, relaxT = 0;
  const bodies = createBodies(), views = createThingViews(view.scene);
  // The world the bodies read each step.
  const world: World = {
    rs: soupR(0), level: 0, surfY: () => level, flow: (x, z) => fluid.sample(x, z), spinAt: (x, z) => fluid.spinAt(x, z),
    omega: 0, heat: H.heat, draining: false, reduced: reduced(), emit: e => tint.emit(e), imps,
  };
  // Any throws the old round in turn; the rest throw the one picked.
  const ORDER = ['fish', 'potato', 'beet', 'leek', 'duck', 'pea', 'garlic', 'boot', 'chilli', 'star', 'tomato', 'noodles', 'mushroom', 'bay', 'carrot', 'onion'];
  let next = 0;
  const throwAt = (x: number, z: number) => {
    if (drain.active) return;
    const LIQUIDS = ['cream', 'ink', 'chillioil', 'saffron'];
    if (LIQUIDS.includes(H.pick)) return;
    const kind = H.pick === 'mix' ? ORDER[next] : H.pick;
    if (H.pick === 'mix') next = (next + 1) % ORDER.length;
    // A handful: seven peas land in a small scatter.
    if (kind === 'pea') for (let i = 0; i < 7; i++) bodies.throwIn('pea', x + Math.random() * 0.24 - 0.12, z + Math.random() * 0.24 - 0.12, world, i * 0.035);
    else bodies.throwIn(kind, x, z, world);
    sound.throwSound();
  };
  const input = createInput(view.renderer.domElement, view.camera, { fluid, tint, imps, level: () => level, click: throwAt });
  const throwOut = () => { if (!drain.active) { drain.start(); fluid.spinUp(2.2); sound.drainSound(); } };
  H.add = () => { const [x, z] = bodies.freeSpot(); throwAt(x, z); };
  H.clear = throwOut;
  H.reset = () => { bodies.list.length = 0; dye.fill(); ripples.clear(); fluid.clear(); tint.reset(); H.pick = 'mix'; next = 0; };
  views.warm(ORDER);
  const sound = createSound({ fire: () => H.heat, omega: () => fluid.omega, spoonX: () => input.spoon.x, simmer: () => ui?.setting?.('simmer')?.value ?? true });
  bodies.onSplash = b => sound.plopSound(b);
  bodies.onBreak = b => sound.breakSound(b);
  H.onHeat = v => sound.fireSound(v);
  const paddle = createPaddle();
  view.scene.add(paddle.group);

  view.onFrame(dt => {
    time += dt;
    fire.setHeat(H.heat);
    fire.step(dt);
    fireLight.color.copy(fire.light());
    // The drain runs the level down, refills fresh broth, and runs it back up.
    const d = drain.step(dt);
    level = d.level;
    if (d.refill) { dye.fill(); ripples.clear(); fluid.clear(); tint.reset(); bodies.list.length = 0; sound.fillSound(); }
    // Things sink and fade while the soup runs out.
    if (d.down > 0) for (const b of bodies.list) if (!b.fly) { b.sink += dt * 0.12 * d.down; b.gone = Math.max(b.gone, Math.min(1, Math.max(0, (d.down - 0.5) * 2)) * 0.99 + 1e-3); }
    if (d.active && !d.refill && d.down === 0 && Math.random() < dt * 30) imps.push([Math.random() * 0.6 - 0.3, Math.random() * 0.6 - 0.3, 0.06, -0.006]);
    input.frame(dt);
    const T = tint.thick();
    if (input.stirring || fluid.energy > 1e-5) fluid.step(dt, T);
    spin += fluid.omega * dt;
    // Only a drain evens the pot out; otherwise the streaks keep.
    let relax = 0;
    relaxT += dt;
    if (relaxT > 0.25) { relax = d.active ? 0.25 : 0; relaxT = 0; }
    if (d.down > 0) relax = Math.max(relax, dt * 2.5);
    const stir = Math.min(1, Math.abs(fluid.omega) * 0.35 + (input.stirring ? 0.4 : 0));
    const mean = d.active ? [BROTH[0], BROTH[1], BROTH[2], 1] : tint.mean();
    const heat = H.heat;
    const conv = reduced() || d.active ? 0 : heat;
    world.rs = soupR(level); world.level = level; world.omega = fluid.omega; world.heat = heat; world.draining = d.active; world.reduced = reduced();
    bodies.step(dt, world);
    views.update(bodies, world.rs);
    paddle.update(input.spoon, world.rs, () => level);
    sound.sync();
    sound.bedSound(dt);
    if (input.stirring) sound.stirSound(Math.hypot(input.spoon.vx, input.spoon.vz), Math.hypot(input.spoon.x, input.spoon.z));
    dye.step(dt, time, { conv, stir, relax, mean, lumps: tint.take(16), fluid });
    ripples.step(dt, time, conv, imps, dye.dye());
    soup.update(level, fluid.omega, fire.light().r, spin, time);
    const m = tint.mean();
    pot.setSoup(level, labLin([m[0] / m[3], m[1] / m[3], m[2] / m[3]]));
  });
  // The QA hook: the console reads the view, the fire and the soup from here.
  (window as unknown as { __cauldron: unknown }).__cauldron = { ...view, fire, soup: { fluid, tint, dye, ripples, drain, throwOut }, bodies, views, throwAt };
  let shown = false;
  view.onFrame(() => { if (!shown) { shown = true; mark('first-frame'); } });
  await view.start();
} catch (err) {
  // No WebGPU, no WebGL2 or no float targets: the stage says so.
  console.error(err);
  document.querySelector<HTMLElement>('.stage--cauldron .fail')?.removeAttribute('hidden');
  mark('first-frame');
}
}
