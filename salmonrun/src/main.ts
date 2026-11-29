// Load order: input runs first.
import './input.ts';
import { buildSteps, idle, onQuality, pixelRatio, stage } from '../../shared/stim.js';
import { bootFail, booted, camHooks, fishHooks, renderer, stageEl } from './setup.ts';
import { DT, field, flow, readBack, simTime, step, volume } from './sim/solve.ts';
import { stepFine } from './sim/fine.ts';
import { applyCamera } from './view/camera.ts';
import { resizeWater, water } from './water/surface.ts';
import { advance, draw, wake } from './loop.ts';
import { fish, redds } from './fish/school.ts';
import { year } from './play/year.ts';
import { tally } from './play/tally.ts';
import { bearState } from './bear/walk.ts';
import { carvedAt } from './world/logs.ts';
import { keeper } from './play/place.ts';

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
  Object.assign(window, { __qa: { advance, tally, water, bearState, carvedAt, readBack, volume, flow, field, fish, redds, year, keeper, camHooks, fishHooks, simTime: () => simTime } });
}

// The spin-up fills the creek before the first frame.
// Each chunk runs in idle time, so the intro keeps moving.
// The weirs back the pools up, so the creek gets 38 s to settle.
const CHUNKS = 4;
const CHUNK_STEPS = 1200;
// Then the dye runs in: the flow draws its streaks.
const FINE_CHUNKS = 2;
const FINE_STEPS = 60;
async function boot(): Promise<void> {
  stage('build');
  const done = buildSteps(CHUNKS + FINE_CHUNKS, ['Filling the creek', 'Settling the pools', 'Pouring over the logs', 'Finding the riffles', 'Drawing the streaks', 'Letting it run']);
  for (let k = 0; k < CHUNKS; k++) {
    await idle();
    step(CHUNK_STEPS);
    done(k);
  }
  for (let k = 0; k < FINE_CHUNKS; k++) {
    await idle();
    for (let s = 0; s < FINE_STEPS; s++) { step(4); stepFine(4 * DT); }
    done(k);
  }
  resize();
  stage('first-frame');
  booted();
  wake();
}
boot().catch(bootFail);
