// The turn: each body turns at its true rate, sped up by its own factor.
// Star Chart's clockOf rule: at ×10 one turn takes 60 to 120 s.
// The screen time grows on a log scale of the true period.

export const TURN_S = [60, 120] as const;
// The true periods, in days, that map to the two ends.
export const TURN_P = [0.22, 5e4] as const;

// id, bar label, times the body's base; real time has none.
export const RATES = [['real', 'Real time', 0], ['x5', '×5', 5], ['x10', '×10', 10], ['x25', '×25', 25], ['x100', '×100', 100]] as const;
export type RateId = (typeof RATES)[number][0];
export const RATE0: RateId = 'real';

export const isRate = (v: string | null): v is RateId => RATES.some(r => r[0] === v);

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// Screen seconds for one turn at ×10.
export function turnSeconds(days: number) {
  const f = clamp(Math.log(Math.abs(days) / TURN_P[0]) / Math.log(TURN_P[1] / TURN_P[0]));
  return TURN_S[0] + f * (TURN_S[1] - TURN_S[0]);
}

// True seconds per screen second for a period and a rate pick.
export function speed(days: number, rate: RateId) {
  const k = RATES.find(r => r[0] === rate)?.[2] ?? 10;
  if (!k) return 1;
  return Math.abs(days) * 86400 / turnSeconds(days) * k / 10;
}

// Radians per screen second; a negative period turns backward.
export function spinRate(days: number, rate: RateId) {
  return Math.sign(days) * 2 * Math.PI * speed(days, rate) / (Math.abs(days) * 86400);
}
