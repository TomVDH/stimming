// Drawing: the scene is still, so a frame draws only on demand.
import { state } from './state.ts';
import { renderer } from './setup.ts';
import { scene } from './world.ts';
import { camera } from './view.ts';

export function draw() {
  renderer.render(scene, camera);
}
// Coalesces many requests into one frame.
export function redraw() {
  if (!state.ready || !state.visible || state.raf) return;
  state.raf = requestAnimationFrame(() => { state.raf = 0; draw(); });
}
