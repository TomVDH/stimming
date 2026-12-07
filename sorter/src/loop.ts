// The frame loop: the belts run in play, then ease to sleep.
import { reduced } from '../../shared/stim.js';
import { speedOf, step, PACES, makeWorld } from './belts.ts';
import { state } from './state.ts';
import { held, qs, renderer } from './setup.ts';
import { camera, scene } from './scene/world.ts';
import { runBelts } from './scene/belt.ts';
import { setGates, stepGates } from './scene/gates.ts';
import { clearParcels, stepParcels } from './scene/parcels.ts';
import { calmCages, flashCage, stepCages } from './scene/cages.ts';
import { clearMarks, mark, showTags, showTally } from './ui/hud.ts';
import { slowStep } from './view.ts';

const SLEEP = +(qs.get('sleep') ?? '') || 60000;
// Milliseconds the belts take to stop.
const EASE = 2000;
let lastInput = performance.now();

export function draw() {
  renderer.render(scene, camera);
}
function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  const gap = (now - (state.lastT || now)) / 1000;
  const dt = Math.min(0.05, gap);
  state.lastT = now;
  const run = Math.max(0, Math.min(1, 1 - (now - lastInput - SLEEP) / EASE));
  let moving = false;
  try {
    // The belts wait while the intro holds.
    const sdt = held ? 0 : dt * run;
    const pace = PACES[state.pace];
    const arrivals = step(state.world, sdt, pace, Math.random);
    const speed = speedOf(pace, state.world.t);
    for (const a of arrivals) { flashCage(a.cage, a.right); mark(a.cage, a.right, a.run); }
    if (arrivals.length) showTally();
    runBelts(speed * sdt);
    const swinging = stepGates(dt, reduced());
    const falling = stepParcels(state.world.parcels, arrivals, speed, dt, reduced());
    const flashing = stepCages(dt);
    moving = swinging || falling || flashing;
    // The 0.25 s cap skips a compile hitch.
    if (!held) slowStep(now, Math.min(0.25, gap));
  } finally { draw(); }
  if (run > 0 || moving) state.raf = requestAnimationFrame(loop);
}
export function wake() {
  lastInput = performance.now();
  if (state.ready && state.visible && !state.raf) { state.lastT = performance.now(); state.raf = requestAnimationFrame(loop); }
}
// Clears the hub and starts the flow again.
export function reset() {
  state.world = makeWorld();
  clearParcels();
  setGates(state.world);
  calmCages();
  clearMarks();
  showTags();
  showTally();
  wake();
}
