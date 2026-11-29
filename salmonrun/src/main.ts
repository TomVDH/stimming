// Load order: input runs first.
import './input.ts';
import { buildSteps, idle, onQuality, pixelRatio, stage } from '../../shared/stim.js';
import { bootFail, booted, renderer, stageEl } from './setup.ts';
import { field, flow, readBack, simTime, step, volume } from './sim/solve.ts';
import { applyCamera } from './view/camera.ts';
import { resizeWater } from './water/surface.ts';
import { draw, wake } from './loop.ts';
import { fish } from './fish/school.ts';

// Keep the canvas the size of the stage.
function resize(): void {
  const w = stageEl.clientWidth || 1;
  const h = stageEl.clientHeight || 1;
  renderer.setPixelRatio(pixelRatio(w, h));
  renderer.setSize(w, h, false);
  applyCamera(w / h);
  resizeWater();
  draw();
}
new ResizeObserver(resize).observe(stageEl);
onQuality(() => resize());

// Test hooks for the solve's checks under ?dev.
if (new URLSearchParams(location.search).has('dev')) {
  Object.assign(window, { __qa: { readBack, volume, flow, field, fish, simTime: () => simTime } });
}

// The spin-up fills the creek before the first frame.
// Each chunk runs in idle time, so the intro keeps moving.
const CHUNKS = 4;
const CHUNK_STEPS = 900;
async function boot(): Promise<void> {
  stage('build');
  const done = buildSteps(CHUNKS, ['Filling the creek', 'Settling the pools', 'Finding the riffles', 'Letting it run']);
  for (let k = 0; k < CHUNKS; k++) {
    await idle();
    step(CHUNK_STEPS);
    done(k);
  }
  resize();
  stage('first-frame');
  booted();
  wake();
}
boot().catch(bootFail);
