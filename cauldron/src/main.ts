// Soup cauldron, the three.js build: the entry point.
import { initPage, reduced } from '../../shared/stim.js';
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

initPage({ id: 'cauldron' });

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
  const heat = 0.5;
  const input = createInput(view.renderer.domElement, view.camera, { fluid, tint, imps, level: () => level });
  // Throw out: D, until the bar's button lands.
  const throwOut = () => { if (!drain.active) { drain.start(); fluid.spinUp(2.2); } };
  addEventListener('keydown', e => { if (e.key === 'd' || e.key === 'D') throwOut(); });

  view.onFrame(dt => {
    time += dt;
    fire.step(dt);
    fireLight.color.copy(fire.light());
    // The drain runs the level down, refills fresh broth, and runs it back up.
    const d = drain.step(dt);
    level = d.level;
    if (d.refill) { dye.fill(); ripples.clear(); fluid.clear(); tint.reset(); }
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
    const conv = reduced() || d.active ? 0 : heat;
    dye.step(dt, time, { conv, stir, relax, mean, lumps: tint.take(16), fluid });
    ripples.step(dt, time, conv, imps, dye.dye());
    soup.update(level, fluid.omega, fire.light().r, spin, time);
    const m = tint.mean();
    pot.setSoup(level, labLin([m[0] / m[3], m[1] / m[3], m[2] / m[3]]));
  });
  // The QA hook: the console reads the view, the fire and the soup from here.
  (window as unknown as { __cauldron: unknown }).__cauldron = { ...view, fire, soup: { fluid, tint, dye, ripples, drain, throwOut } };
  await view.start();
} catch (err) {
  // No WebGPU, no WebGL2 or no float targets: the stage says so.
  console.error(err);
  document.querySelector<HTMLElement>('.stage--cauldron .fail')?.removeAttribute('hidden');
}
