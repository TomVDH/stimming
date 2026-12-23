// The throw: the pointer holds the stone, a flick sends it, the touches mark the water.
import { reduced } from '../../shared/stim.js';
import { countBest } from './best.ts';
import { clearCounts, showCount } from './counts.ts';
import { aimAt, flick } from './flick.ts';
import type { Sample } from './flick.ts';
import { showAim } from './scene/aim.ts';
import { freeStone, hand, holdStone, REST } from './scene/hand.ts';
import { clearSplash, splash } from './scene/splash.ts';
import { stone } from './scene/stone.ts';
import { addRing, clearRings } from './scene/water.ts';
import { camera } from './scene/world.ts';
import { canvas, stage } from './setup.ts';
import { launch, step, STONES } from './skip.ts';
import type { Throw, Touch } from './skip.ts';
import { state } from './state.ts';

// Seconds from the sinking to the next stone in hand.
const RELOAD = 0.7;
let reload = 0;
// The stone in the air; a new pick waits for the next throw.
let flying = STONES[state.stone];
let path: Sample[] = [];
let press = { x: 0, y: 0 };
// The aimed heading, and whether a pointer is over the lake.
let heading = 0;
let over = false;
// The hand's offset from rest: where it is, and where it goes.
const off = { x: 0, y: 0, z: 0 };
const goal = { x: 0, y: 0, z: 0 };

export function throwStone(t: Throw) {
  if (state.flight || reload > 0) return;
  // The stone leaves from the rest point, wherever the hand is.
  state.flight = launch(t, REST.x, REST.y, REST.z);
  flying = STONES[state.stone];
  freeStone();
  stone.position.copy(REST);
  // The hand follows through, then comes home.
  off.x = 0.04 * Math.sin(t.heading); off.y = 0.03; off.z = -0.2;
}

function touch(t: Touch) {
  const soft = reduced() ? 0.55 : 1;
  const f = state.flight!;
  const strength = t.skip ? 0.45 + 0.55 * Math.min(1, t.speed / 12) : 1.4;
  addRing(t.x, t.z, state.clock, strength * soft);
  const along = t.skip ? 0.12 : 0.03;
  splash(t.x, t.z, Math.round((t.skip ? 18 : 60) * soft), (t.skip ? 1 : 1.7) * soft, f.vx * along, f.vz * along);
  if (t.skip) showCount(t.x, t.z, String(t.n), false);
  else {
    const { best, record } = countBest(t.n);
    showCount(t.x, t.z, t.n === 1 ? '1 skip' : `${t.n} skips`, true, `Best ${best}`, record);
  }
}

// Moves the stone and the hand by dt seconds.
export function stepThrow(dt: number) {
  const f = state.flight;
  if (f) {
    for (const t of step(f, flying, dt)) touch(t);
    stone.position.set(f.x, f.y, f.z);
    stone.rotation.y -= dt * 28;
    if (f.sunk) { stone.visible = false; state.flight = null; reload = RELOAD; }
  } else if (reload > 0) {
    reload -= dt;
    if (reload <= 0) holdStone();
  }
  const k = 1 - Math.exp(-dt * (state.pressed ? 30 : 7));
  const to = state.pressed ? goal : { x: 0, y: 0, z: 0 };
  off.x += (to.x - off.x) * k;
  off.y += (to.y - off.y) * k;
  off.z += (to.z - off.z) * k;
  hand.position.set(REST.x + off.x, REST.y + off.y, REST.z + off.z);
  // The line shows only while a stone waits in the hand.
  showAim(!state.flight && reload <= 0 && (state.pressed || over) ? heading : null);
}
export const throwBusy = () => state.flight !== null || reload > 0 || Math.abs(off.x) + Math.abs(off.y) + Math.abs(off.z) > 1e-3;

export function resetThrow() {
  state.flight = null;
  state.pressed = false;
  reload = 0;
  off.x = off.y = off.z = 0;
  hand.position.copy(REST);
  holdStone();
  showAim(null);
  clearRings();
  clearSplash();
  clearCounts();
}

export function bindPointer(wake: () => void) {
  const sample = (e: PointerEvent) => {
    path.push({ t: e.timeStamp, x: e.clientX, y: e.clientY });
    if (path.length > 64) path.shift();
  };
  let id = -1;
  const point = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect();
    heading = aimAt(e.clientX - b.left, b.width, b.height, camera.fov);
    over = true;
  };
  canvas.addEventListener('pointerdown', e => {
    if (id !== -1 || e.button !== 0) return;
    id = e.pointerId;
    canvas.setPointerCapture(id);
    stage.focus({ preventScroll: true });
    press = { x: e.clientX, y: e.clientY };
    // The press fixes the aim; the flick cannot drag it off.
    point(e);
    path = [];
    sample(e);
    goal.x = goal.y = goal.z = 0;
    state.pressed = true;
    wake();
  });
  canvas.addEventListener('pointermove', e => {
    // A mouse with no button down moves the aim.
    if (id === -1) { point(e); wake(); return; }
    if (e.pointerId !== id) return;
    sample(e);
    const h = canvas.clientHeight || 1;
    const dx = (e.clientX - press.x) / h, dy = (e.clientY - press.y) / h;
    // A drag down pulls the hand back; a drag up reaches forward.
    goal.x = Math.max(-0.12, Math.min(0.12, dx * 0.35));
    goal.y = -Math.max(-0.2, Math.min(0.3, dy)) * 0.18;
    goal.z = Math.max(-0.2, Math.min(0.35, dy)) * 0.45;
    wake();
  });
  const end = (e: PointerEvent, thrown: boolean) => {
    if (e.pointerId !== id) return;
    id = -1;
    state.pressed = false;
    if (thrown) {
      sample(e);
      const t = flick(path, canvas.clientHeight || 1, heading);
      if (t) throwStone(t);
    }
    wake();
  };
  canvas.addEventListener('pointerup', e => end(e, true));
  canvas.addEventListener('pointercancel', e => end(e, false));
  canvas.addEventListener('lostpointercapture', e => end(e, false));
  canvas.addEventListener('pointerleave', () => { over = false; wake(); });
}
