// Soup cauldron, the three.js build: the entry point.
import { initPage } from '../../shared/stim.js';
import { createView } from './view.ts';
import { createPot } from './scene/pot.ts';
import { createRoom } from './scene/room.ts';
import { createSoup } from './scene/soup.ts';
import { createFire } from './scene/fire.ts';

initPage({ id: 'cauldron' });

try {
  const view = await createView(document.getElementById('view') as HTMLCanvasElement);
  view.scene.add(createRoom(view.scene), createPot(), createSoup());
  const fire = createFire(view.renderer);
  view.scene.add(fire.mesh);
  const fireLight = view.scene.getObjectByName('fireLight') as import('three/webgpu').PointLight;
  view.onFrame(dt => { fire.step(dt); fireLight.color.copy(fire.light()); });
  // The QA hook: the console reads the view and the fire from here.
  (window as unknown as { __cauldron: unknown }).__cauldron = { ...view, fire };
  await fire.compile();
  await view.start();
} catch (err) {
  // No WebGPU, no WebGL2 or no float targets: the stage says so.
  console.error(err);
  document.querySelector<HTMLElement>('.stage--cauldron .fail')?.removeAttribute('hidden');
}
