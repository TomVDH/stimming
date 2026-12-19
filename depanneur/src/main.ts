// Dépanneur: one shift of a corner store, in the snow.
// The set is a blockout: plain boxes at true size, still people.
import { pageReady, reduced, stage as mark } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { SHOT } from './measures.ts';
import { createView } from './view.ts';
import { createStreet } from './scene/street.ts';
import { createShop } from './scene/shop.ts';
import { createSnow } from './snow/grid.ts';
import { createSurface } from './snow/surface.ts';
import { LOOK } from './snow/look.ts';
import { createFlakes } from './snow/flakes.ts';
import { createWeather, SKY } from './snow/weather.ts';
import { createShovel } from './snow/shovel.ts';
import { createInput } from './input.ts';
import { createBar } from './ui/bar.ts';

if (document.querySelector('.intro')) playIntro({ ready: pageReady(9000) });
mark('build');
createBar();

try {
  const view = await createView(document.getElementById('view') as HTMLCanvasElement, SHOT);
  const shop = createShop(), snow = createSnow(), surface = createSurface(snow, view.renderer), shovel = createShovel(snow);
  view.scene.add(createStreet(), shop.group, surface.group, shovel.group);
  shop.set({ sign: true, fridge: true, rows: [true, true, true] });
  const input = createInput(document.getElementById('stage')!, view.renderer.domElement, view.camera, snow, shovel, () => view.wake());
  const flakes = createFlakes(), still = reduced(), weather = createWeather(snow, surface, flakes, still);
  view.over(flakes.scene, flakes.size);
  view.onFrame(dt => {
    weather.step(dt);
    const held = input.step(dt), box = shovel.step(dt);
    if (box) surface.upload(box);
    // Snow falls all night; with reduced motion the frame rests.
    if (!still || held || box || shovel.busy) view.wake();
  });
  // The console reads the scene from here.
  (window as unknown as { __dep: unknown }).__dep = { view, shop, snow, surface, shovel, look: LOOK, flakes, weather, sky: SKY };
  let shown = false;
  view.onFrame(() => { if (!shown) { shown = true; mark('first-frame'); } });
  view.start();
} catch (err) {
  // No WebGPU, no WebGL2 or no float targets: the stage says so.
  console.error(err);
  document.querySelector<HTMLElement>('.stage--depanneur .fail')?.removeAttribute('hidden');
  mark('first-frame');
}
