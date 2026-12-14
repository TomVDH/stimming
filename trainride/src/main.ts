// Load order: dev runs first.
import './dev.ts';
import { onReducedChange, whenVisible } from '../../shared/stim.js';
import { state } from './state.ts';
import { canvas, markReady, qs, renderer, stage, wait } from './setup.ts';
import { S } from './ride/ride.ts';
import { resize } from './view/size.ts';
import { hush } from './sound/sound.ts';
import { draw, wake } from './loop.ts';
import { startSheet } from './sheet.ts';

/* ---------- start ---------- */
// ?sheet opens the object sheet in place of the ride; the ride's loop never starts.
if (qs.has('sheet')) startSheet();
else {
  onReducedChange(() => wake());
  whenVisible(stage, (v: boolean) => {
    state.visible = v;
    if (v) { if (state.ready) draw(); wake(); } else { cancelAnimationFrame(state.raf); state.raf = 0; state.lastT = 0; hush(); }
  });
  new ResizeObserver(() => resize()).observe(stage);
  // Compile first, then draw the first composed frame inside the intro.
  (async () => {
    resize(true);
    // Both scenes compile in parallel where the driver allows it.
    // A hidden tab never polls the compile, so a timeout caps the wait.
    if (renderer.extensions.has('KHR_parallel_shader_compile')) {
      await Promise.race([Promise.all([renderer.compileAsync(...S.outside), renderer.compileAsync(S.scene, S.camera)]), wait(4000)]);
    } else { renderer.compile(...S.outside); renderer.compile(S.scene, S.camera); }
    draw();
    // One finished frame folds the shader work into the intro.
    renderer.getContext().finish();
    state.ready = true;
    markReady();
    requestAnimationFrame(() => canvas.classList.add('on'));
    wake();
  })().catch(err => { console.error(err); stage.querySelector<HTMLElement>('.fail')!.hidden = false; markReady(); });
}
