// Throw out: the soup drains down over 1.4 s, fresh broth fills, it rises over 1.1 s.

export const LOW = -0.55;
const ease = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

// level: the soup's height; refill: true on the one step the pot refills.
// down: 0 to 1 through the down phase, for things to sink and fade.
export type DrainState = { level: number; refill: boolean; active: boolean; down: number };

export function createDrain() {
  let phase: 'idle' | 'down' | 'up' = 'idle', t = 0;
  return {
    // A drain in progress ignores another start.
    start() { if (phase === 'idle') { phase = 'down'; t = 0; } },
    get active() { return phase !== 'idle'; },
    // Reset stops a drain at once.
    cancel() { phase = 'idle'; t = 0; },
    step(dt: number): DrainState {
      if (phase === 'idle') return { level: 0, refill: false, active: false, down: 0 };
      t += dt;
      if (phase === 'down') {
        const k = clamp01(t / 1.4);
        if (k < 1) return { level: LOW * ease(k), refill: false, active: true, down: k };
        phase = 'up'; t = 0;
        return { level: LOW, refill: true, active: true, down: 1 };
      }
      const k = clamp01(t / 1.1);
      if (k < 1) return { level: LOW * (1 - ease(k)), refill: false, active: true, down: 0 };
      phase = 'idle';
      return { level: 0, refill: false, active: false, down: 0 };
    },
  };
}
export type Drain = ReturnType<typeof createDrain>;
