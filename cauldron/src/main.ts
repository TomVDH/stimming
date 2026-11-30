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

initPage({ id: 'cauldron' });

try {
  const view = await createView(document.getElementById('view') as HTMLCanvasElement);
  view.scene.add(createRoom(view.scene), createPot(), createSoup());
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
  await view.start();
} catch (err) {
  // No WebGPU, no WebGL2 or no float targets: the stage says so.
  console.error(err);
  document.querySelector<HTMLElement>('.stage--cauldron .fail')?.removeAttribute('hidden');
}
