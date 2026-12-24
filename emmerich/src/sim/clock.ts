// Fixed-step clock. Speed changes how many ticks run, never what a tick does.

export interface Clock {
  scale: number;
  // Real seconds not yet spent on ticks.
  acc: number;
  tick: number;
}

export const TICK = 1 / 30;
export const MAX_TICKS = 4;
const SPEEDS = [0, 0.25, 1, 2];

export function createClock(): Clock {
  return { scale: 1, acc: 0, tick: 0 };
}

export function setScale(c: Clock, s: number) {
  if (!SPEEDS.includes(s)) throw new Error(`speed ${s} is not one of ${SPEEDS.join(', ')}`);
  c.scale = s;
}

export function advance(c: Clock, realDt: number) {
  c.acc += realDt * c.scale;
  // The epsilon absorbs float error in sums like 4 x (1/120).
  const due = Math.floor(c.acc / TICK + 1e-9);
  const n = Math.min(due, MAX_TICKS);
  // Overload drops the backlog so a long pause cannot burst.
  c.acc = Math.max(0, c.acc - due * TICK);
  c.tick += n;
  return n;
}

export function alpha(c: Clock) {
  return Math.min(1, Math.max(0, c.acc / TICK));
}
