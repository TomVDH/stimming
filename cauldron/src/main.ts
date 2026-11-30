// Soup cauldron, the three.js build: the entry point.
import { initPage } from '../../shared/stim.js';
import { createView } from './view.ts';
import { createPot } from './scene/pot.ts';
import { createRoom } from './scene/room.ts';
import { createSoup } from './scene/soup.ts';
import { createFire } from './scene/fire.ts';
import { createDye } from './scene/dye.ts';
import { createRipples } from './scene/ripples.ts';
import { createFluid } from './sim/fluid.ts';
import { createTint } from './sim/tint.ts';
import { createInput } from './input.ts';
import { reduced } from '../../shared/stim.js';
import type { Imp } from './scene/ripples.ts';

initPage({ id: 'cauldron' });

try {
  const view = await createView(document.getElementById('view') as HTMLCanvasElement);
  view.scene.add(createRoom(view.scene), createPot());
  const fire = createFire(view.renderer);
  view.scene.add(fire.mesh);
  const fireLight = view.scene.getObjectByName('fireLight') as import('three/webgpu').PointLight;
  view.onFrame(dt => { fire.step(dt); fireLight.color.copy(fire.light()); });
  const fluid = createFluid(), tint = createTint(), dye = createDye(view.renderer), ripples = createRipples(view.renderer);
  // The QA hook: the console reads the view, the fire and the soup from here.
  (window as unknown as { __cauldron: unknown }).__cauldron = { ...view, fire, soup: { fluid, tint, dye, ripples } };
  await fire.compile();
  await dye.compile();
  await ripples.compile();
  dye.fill();
  ripples.clear();
  const soup = createSoup(dye, ripples);
  view.scene.add(soup.mesh);
  // The soup each frame: the hand stirs, the flow moves, the colour and the waves follow.
  const imps: Imp[] = [];
  let level = 0, time = 0;
  const input = createInput(view.renderer.domElement, view.camera, { fluid, tint, imps, level: () => level });
  const heat = 0.5;
  view.onFrame(dt => {
    time += dt;
    input.frame(dt);
    const T = tint.thick();
    if (input.stirring || fluid.energy > 1e-5 || fluid.omega !== 0) fluid.step(dt, T);
    const stir = Math.min(1, Math.abs(fluid.omega) * 0.35 + (input.stirring ? 0.4 : 0));
    dye.step(dt, time, { conv: reduced() ? 0 : heat, stir, relax: 0, mean: tint.mean(), lumps: tint.take(16), fluid });
    ripples.step(dt, time, reduced() ? 0 : heat, imps, dye.dye());
    soup.update(level, fluid.omega, fire.light().r);
  });
  await view.start();
} catch (err) {
  // No WebGPU, no WebGL2 or no float targets: the stage says so.
  console.error(err);
  document.querySelector<HTMLElement>('.stage--cauldron .fail')?.removeAttribute('hidden');
}
