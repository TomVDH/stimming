// Load order: bear/walk runs first.
import './bear/walk.ts';
import { reduced, whenVisible } from '../../shared/stim.js';
import { modelHooks, stageEl, yearHooks } from './setup.ts';
import { DT, simTime, step } from './sim/solve.ts';
import { stepFine } from './sim/fine.ts';
import { holdFlow, nextSeason, stepYear } from './play/year.ts';
import { aimCamera } from './view/director.ts';
import { drawScene } from './water/surface.ts';
import { stepFish } from './fish/school.ts';
import { stepPlume } from './fish/plume.ts';
import { stepTally } from './play/tally.ts';
import { stepFry } from './play/fry.ts';
import { stepBear } from './bear/walk.ts';
import { stepGuide } from './play/guide.ts';
import { stepFoam } from './water/foam.ts';
import { stepPour } from './water/pour.ts';
import { stepTracers } from './view/tracers.ts';
import { viewHooks } from './view/camera.ts';

// Input keeps the page lively for this long, at full frame rate.
const LIVELY_MS = 3000;
// The page falls asleep after this long without input.
const SLEEP_MS = 60000;
// The sleep eases the flow to a stop over this long.
const EASE_MS = 2000;
// The most solver steps in one frame, so a slow frame cannot snowball.
const MAX_STEPS = 6;

let raf = 0;
let visible = true;
let lastT = 0;
let lastDraw = 0;
let lastInput = performance.now();
// The part of a solver step that the last frame did not run.
let carry = 0;

export function draw(): void {
  drawScene(simTime);
}
viewHooks.draw = () => { if (!raf) draw(); };

// The flow's own rate: 1 when awake, 0 when asleep.
function rate(now: number): number {
  const quiet = now - lastInput;
  // Reduced motion: no ambient flow; input runs it for a short time.
  if (reduced()) return quiet < LIVELY_MS ? 1 : Math.max(0, 1 - (quiet - LIVELY_MS) / EASE_MS);
  return quiet < SLEEP_MS ? 1 : Math.max(0, 1 - (quiet - SLEEP_MS) / EASE_MS);
}

function frame(t: number): void {
  raf = 0;
  if (!visible) return;
  const k = rate(t);
  if (k <= 0) { lastT = 0; return; }
  raf = requestAnimationFrame(frame);
  // Drifting pages draw at 30 fps.
  const lively = t - lastInput < LIVELY_MS;
  if (!lively && t - lastDraw < 1000 / 30 - 2) return;
  const dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 1 / 60;
  lastT = t;
  lastDraw = t;
  try {
    carry += dt * k / DT;
    const n = Math.min(MAX_STEPS, Math.floor(carry));
    carry = Math.min(carry - n, 1);
    step(n);
    stepFine(n * DT);
    const ys = stepYear(n * DT);
    // The camera moves in real time, even while the flow eases to sleep.
    aimCamera(ys, dt);
    stepFish(n * DT, ys);
    stepPlume(n * DT);
    stepTally(n * DT, ys);
    stepFry(n * DT, ys);
    stepBear(n * DT, ys);
    stepGuide(ys);
    stepFoam(n * DT);
    stepPour(n * DT);
    stepTracers(n * DT);
  } finally {
    draw();
  }
}

// Dev: runs the creek forward by sec simulated seconds, with no frames between.
// QA uses it where the pane is hidden and the page would sleep.
export function advance(sec: number): void {
  const frames = Math.round(sec * 30);
  for (let f = 0; f < frames; f++) {
    const n = Math.round(1 / 30 / DT);
    step(n);
    stepFine(n * DT);
    const ys = stepYear(n * DT);
    aimCamera(ys, 1 / 30);
    stepFish(n * DT, ys);
    stepPlume(n * DT);
    stepTally(n * DT, ys);
    stepFry(n * DT, ys);
    stepBear(n * DT, ys);
    stepGuide(ys);
    stepFoam(n * DT);
    stepPour(n * DT);
  }
  draw();
}

export function wake(): void {
  lastInput = performance.now();
  if (!raf && visible) raf = requestAnimationFrame(frame);
}

modelHooks.flow = (q: number) => { holdFlow(q); wake(); };
yearHooks.next = () => { nextSeason(); wake(); };

// A hidden page stops the loop and the flow at once.
whenVisible(stageEl, (vis: boolean) => {
  visible = vis;
  if (!vis) { cancelAnimationFrame(raf); raf = 0; lastT = 0; return; }
  wake();
});
