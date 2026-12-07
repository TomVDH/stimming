// The frame loop: it runs only while something moves, then it stops.
// A timer wakes it for each lamp change, so an idle page does no frame work.
import { state } from './state.ts';
import { camera } from './world.ts';
import { composer } from './post.ts';
import { lampsAt, nextChange } from './signal.ts';
import type { Lamp, Lamps } from './signal.ts';
import { lightLamps } from './head.ts';
import { signalTime } from './clock.ts';
import { ease } from './view.ts';

// A filament heats and cools in about this many seconds.
export const FILAMENT = { tau: 0.025 };
const level: Lamps = { red: 0, amber: 0, green: 0 };
const LAMPS: Lamp[] = ['red', 'amber', 'green'];
let lastInput = 0, timer = 0;

// Returns true while a flare still eases.
export function draw(dt = Infinity) {
  try { return lightLamps(level, camera, dt); } finally { composer.render(); }
}

// Moves each lamp toward its goal; true while one still glows up or down.
function heat(dt: number) {
  const goal = lampsAt(signalTime(), state.hour);
  const k = dt > 0 ? 1 - Math.exp(-dt / FILAMENT.tau) : 1;
  let busy = false;
  for (const l of LAMPS) {
    const d = goal[l] - level[l];
    level[l] = Math.abs(d) < 0.002 ? goal[l] : level[l] + d * k;
    if (level[l] !== goal[l]) busy = true;
  }
  return busy;
}

function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  const dt = Math.min(0.05, (now - (state.lastT || now)) / 1000);
  state.lastT = now;
  let busy = false;
  try {
    busy = heat(dt);
    busy = ease(dt) || busy;
  } finally { busy = draw(dt) || busy; }
  if (state.pressed || busy || now - lastInput < 300) { state.raf = requestAnimationFrame(loop); return; }
  state.lastT = 0;
  // Asleep: one timer for the next lamp change.
  clearTimeout(timer);
  timer = window.setTimeout(wake, nextChange(signalTime(), state.hour) * 1000 + 5);
}

export function wake() {
  lastInput = performance.now();
  if (state.ready && state.visible && !state.raf) state.raf = requestAnimationFrame(loop);
}
export function rest() {
  clearTimeout(timer);
  cancelAnimationFrame(state.raf);
  state.raf = 0;
  state.lastT = 0;
}
// The first frame shows the lamps already lit.
export function settle() { heat(0); }
