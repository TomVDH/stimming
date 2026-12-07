// The frame loop: lively, drifting at 30 fps, asleep, or stopped when hidden.
import { reduced } from '../../shared/stim.js';
import { qs } from './setup.ts';
import { state } from './state.ts';
import type { View } from './view/view.ts';

// QA can shorten the sleep with ?sleep=<ms>.
const SLEEP = Number(qs.get('sleep')) || 60000;
const DRIFT = 1000 / 30;
// Settings > Motion: Film draws every frame at 30; Slow drifts at 15.
const FILM = 1000 / 30, SLOW = 1000 / 15;

type Clock = { start(): void; stop(): void };
export type Loop = { wake(): void; request(): void; show(on: boolean): void };

// step(dt, pace): dt in seconds; pace eases the ambient motion, 0 to 1.
// busy(): true while a glide, a swing or an event needs every frame.
// hold(): true while a part on screen needs drift frames, even asleep.
export function createLoop(view: View, step: (dt: number, pace: number) => void, busy: () => boolean, hold: () => boolean = () => false): Loop {
  // three runs its own frame clock from init(); asleep, it stops too.
  const clock = (view.renderer as unknown as { _animation: Clock })._animation;
  let ticking = true, running = false, dirty = true;
  let lastInput = performance.now(), lastT = 0, lastDraw = 0, pace = reduced() ? 0 : 1;

  const stop = () => {
    running = false;
    view.renderer.setAnimationLoop(null);
    if (ticking) { clock.stop(); ticking = false; }
  };
  const frame = (time?: number) => {
    const t = time ?? performance.now();
    if (!state.visible) { stop(); return; }
    const dt = lastT ? Math.min(0.1, (t - lastT) / 1000) : 0;
    lastT = t;
    // Ambient motion eases out over 2 s once idle; reduced motion keeps it off.
    // Slow holds the ambient motion at 0.4.
    const awake = !reduced() && t - lastInput < SLEEP, top = state.motion === 'slow' ? 0.4 : 1;
    pace = awake ? Math.min(top, pace + dt / 2) : Math.max(0, pace - dt / 2);
    const live = busy();
    if (!live && pace === 0 && !dirty && !hold()) { stop(); return; }
    if (!live && !dirty && t - lastDraw < (state.motion === 'slow' ? SLOW : DRIFT) - 2) return;
    if (state.motion === 'film' && lastDraw && t - lastDraw < FILM - 2) return;
    const gap = lastDraw ? Math.min(0.1, (t - lastDraw) / 1000) : 0;
    lastDraw = t;
    dirty = false;
    try { step(gap, pace); view.watch(dt); } finally { view.render(); }
  };
  const run = () => {
    if (running || !state.visible) return;
    running = true;
    lastT = lastDraw = 0;
    view.renderer.setAnimationLoop(frame);
    if (!ticking) { ticking = true; clock.start(); }
  };
  return {
    wake() { lastInput = performance.now(); run(); },
    request() { dirty = true; run(); },
    show(on) {
      state.visible = on;
      if (on) { dirty = true; run(); } else stop();
    },
  };
}
