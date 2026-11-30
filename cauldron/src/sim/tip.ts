// Throw out, tipped (Tom, 2026-11-29): the pot tips toward the viewer on its front legs,
// the soup pours over the front rim, the pot rocks back with a clank, fresh broth fills.
import { LOW } from './drain.ts';

// Times in seconds; the angle in radians.
export const TIP = { up: 0.7, pour: 1.3, back: 0.55, settle: 0.3, fill: 1.1, angle: 0.5 };
const ease = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

// level: the soup's height in the pot's own frame. pour: the stream's strength, 0 to 1.
// down: 0 to 1 while the soup runs out. clank and refill are true on one step each.
export type TipState = { angle: number; level: number; pour: number; down: number; clank: boolean; refill: boolean; active: boolean };
const IDLE: TipState = { angle: 0, level: 0, pour: 0, down: 0, clank: false, refill: false, active: false };

export function createTip() {
  let phase: 'idle' | 'up' | 'pour' | 'back' | 'settle' | 'fill' = 'idle', t = 0;
  const api = {
    start() { if (phase === 'idle') { phase = 'up'; t = 0; } },
    get active() { return phase !== 'idle'; },
    cancel() { phase = 'idle'; t = 0; },
    step(dt: number): TipState {
      if (phase === 'idle') return IDLE;
      t += dt;
      const A = TIP.angle;
      if (phase === 'up') {
        const k = clamp01(t / TIP.up);
        // The first spill leaves as the rim comes down.
        const s: TipState = { angle: A * ease(k), level: 0, pour: clamp01((k - 0.55) / 0.45), down: 0, clank: false, refill: false, active: true };
        if (k >= 1) { phase = 'pour'; t = 0; }
        return s;
      }
      if (phase === 'pour') {
        const k = clamp01(t / TIP.pour);
        const s: TipState = { angle: A, level: LOW * ease(k), pour: 1 - clamp01((k - 0.7) / 0.3), down: k, clank: false, refill: false, active: true };
        if (k >= 1) { phase = 'back'; t = 0; }
        return s;
      }
      if (phase === 'back') {
        // It falls back faster and faster, then lands on its leg.
        const k = clamp01(t / TIP.back);
        if (k >= 1) { phase = 'settle'; t = 0; return { angle: 0, level: LOW, pour: 0, down: 1, clank: true, refill: false, active: true }; }
        return { angle: A * (1 - k * k), level: LOW, pour: 0, down: 1, clank: false, refill: false, active: true };
      }
      if (phase === 'settle') {
        // One small rock back the other way.
        const k = clamp01(t / TIP.settle);
        if (k >= 1) { phase = 'fill'; t = 0; return { angle: 0, level: LOW, pour: 0, down: 1, clank: false, refill: true, active: true }; }
        return { angle: -0.035 * Math.sin(Math.PI * k), level: LOW, pour: 0, down: 1, clank: false, refill: false, active: true };
      }
      const k = clamp01(t / TIP.fill);
      if (k >= 1) { phase = 'idle'; t = 0; return IDLE; }
      return { angle: 0, level: LOW * (1 - ease(k)), pour: 0, down: 0, clank: false, refill: false, active: true };
    },
  };
  return api;
}
export type Tip = ReturnType<typeof createTip>;
