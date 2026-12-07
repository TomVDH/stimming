// The frame loop: it runs while the tower or a car moves, then stops.
import { state } from './state.ts';
import { held, renderer } from './setup.ts';
import { camera, scene } from './scene/world.ts';
import { bayX, cars, DECK, floorY, pallets, shade, STREET } from './scene/build.ts';
import { B, EXIT, PALLETS, park } from './park.ts';
import { layout, run, stepRun } from './run.ts';

const xy = new Float32Array(PALLETS * 2);

export function draw() {
  try {
    layout(xy, B);
    for (let p = 0; p < PALLETS; p++) {
      const x = bayX(xy[2 * p]), y = floorY(xy[2 * p + 1]);
      pallets[p].position.set(x, y + DECK / 2, 0);
      const c = park.carOn[p];
      if (c >= 0) { cars[c].position.set(x, y + DECK, 0); cars[c].visible = true; }
    }
    const d = run.drive;
    if (d >= 0) {
      cars[d].visible = run.phase !== 'wait';
      cars[d].position.set(bayX(EXIT % B) - run.off, STREET, 0);
    }
  } finally { renderer.render(scene, camera); }
}
function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  const dt = Math.min(0.05, (now - (state.lastT || now)) / 1000);
  state.lastT = now;
  let moving = false;
  try {
    moving = stepRun(dt, c => shade(c, Math.random() * 1000));
  } finally { draw(); }
  // A still tower ends the loop; a tap wakes it.
  if (moving || held) state.raf = requestAnimationFrame(loop);
}
export function wake() {
  if (state.ready && state.visible && !state.raf) { state.lastT = performance.now(); state.raf = requestAnimationFrame(loop); }
}
