// Load order: run/wipers runs first.
import './wipers.ts';
import { reduced } from '../../../shared/stim.js';
import { state } from '../state.ts';
import { clamp, smooth } from '../util.ts';
import { val, STRANGE } from '../bar.ts';
import { S0, A } from '../place.ts';
import { car } from './car.ts';

// Most runs are an ordinary wash. Now and then one thing is off: quiet, slow, deniable.
const ODDS: Record<string, number> = { off: 0, sometimes: 0.3, often: 0.75 };
type Odd = {
  kind: string | null; t0: number; done: Record<string, boolean>; gone: boolean; cues: string[];
  world: Float32Array; hand: Float32Array; tap: Float32Array; fig: Float32Array; extra: number; mirror: number;
  grav: number; light: number; air: number; hold: number; duck: number;
};
export const odd: Odd = {
  kind: null, t0: -1, done: {}, gone: false, cues: [],
  // The world past the exit: snow, day, lights over the hills, the entrance.
  world: new Float32Array(4),
  // A hand on the glass, a knock on it, a figure; the extra arch, the mirror's lights.
  hand: new Float32Array(4), tap: new Float32Array(4), fig: new Float32Array(4), extra: 0, mirror: 0,
  // Foam's gravity, the lamps, the blower's air, the chain's hold, the world's sound.
  grav: 1, light: 1, air: 1, hold: 0, duck: 1,
};
const ramp = (x: number, a: number, b: number) => clamp((x - a) / (b - a));
export function clearStrange() {
  odd.kind = null; odd.t0 = -1; odd.done = {}; odd.gone = false;
  for (const a of [odd.world, odd.hand, odd.tap, odd.fig]) a.fill(0);
  odd.extra = odd.mirror = odd.hold = 0; odd.grav = odd.light = odd.air = odd.duck = 1;
}
// At Proceed: maybe one moment for this run. The Dev row can force one.
export function pickStrange() {
  clearStrange();
  const f = val('force', 'random'), p = ODDS[val('strange', 'sometimes')] ?? 0.3;
  odd.kind = f === 'none' ? null : f !== 'random' ? f : Math.random() < p ? STRANGE[Math.floor(Math.random() * STRANGE.length)][0] : null;
}
// Back on the shot: snow and the hill lights stay; someone waits under the lamp.
export function endStrange() {
  odd.world[1] = odd.world[3] = 0;
  odd.fig.set(odd.kind === 'figure' ? [4.3, -7.6, 1, 0] : [0, 0, 0, 0]);
  odd.extra = odd.mirror = odd.hold = 0; odd.grav = odd.light = odd.air = odd.duck = 1;
  odd.hand.fill(0); odd.tap.fill(0);
}
// Where each moment starts, as the car's place in metres.
const STRANGE_AT: Record<string, number> = { lights: 8.2, hand: 3.95, figure: 21.0, climb: 4.15, extra: 13.6, taps: 16.6, snow: 15.5, noon: 15.5, hills: 15.5, loop: 15.5 };
export function stepStrange() {
  const s = car.s, k = odd.kind, calm = reduced();
  odd.light = odd.grav = odd.air = odd.duck = 1;
  odd.hold = odd.hand[2] = odd.tap[2] = odd.fig[2] = odd.extra = odd.mirror = 0;
  if (!k) return;
  const cue = (name: string, at: number) => { if (!odd.done[name] && e >= at) { odd.done[name] = true; odd.cues.push(name); } };
  if (odd.t0 < 0 && STRANGE_AT[k] !== undefined && s >= STRANGE_AT[k]) odd.t0 = state.time;
  const e = odd.t0 < 0 ? -1 : state.time - odd.t0;
  if (k === 'mirror') {
    // Two headlights wait far behind and never come closer.
    odd.mirror = ramp(s, S0, S0 + 1.5) * (1 - ramp(s, A.end - 0.5, A.end + 1.5));
    if (!odd.done.mirror) { odd.done.mirror = true; odd.cues.push('mirror'); }
    return;
  }
  if (k === 'extra') odd.extra = 1;
  if (e < 0) return;
  cue(k, 0);
  if (k === 'lights') {
    // The lamps die, the dark holds, then they come back: two flashes, 0.45 s apart.
    const back = calm ? ramp(e, 5.2, 6.8) : (e >= 5.2 && e < 5.32) || e >= 5.77 ? 1 : 0;
    odd.light = e > 7 ? 1 : Math.max(1 - ramp(e, 0, calm ? 1.5 : 0.25), back);
    odd.duck = e < 5.5 ? 0.25 : 1;
    cue('lightson', 5.2);
  } else if (k === 'hand') {
    // A hand presses into the foam from outside, holds, then slides away.
    const slide = smooth(2.3, 4.3, e);
    odd.hand.set([-0.12 + 0.1 * slide, 0.62 - 0.24 * slide, ramp(e, 0, 0.8) * (1 - ramp(e, 4.3, 4.9)), 0]);
    odd.duck = e < 5 ? 0.5 : 1;
    cue('slide', 2.3);
  } else if (k === 'figure') {
    // Someone stands out in the desert, at the far edge of the low beams.
    odd.fig.set([0.9, A.end + 25, calm ? 1 : ramp(e, 0, 2), 0]);
    odd.duck = 0.12;
  } else if (k === 'climb') {
    // The foam runs up the glass for a moment, then falls again.
    odd.grav = 1 - 1.9 * smooth(0, 0.7, e) * (1 - smooth(2.8, 3.8, e));
    odd.duck = e < 3.8 ? 0.3 : 1;
  } else if (k === 'extra') {
    odd.duck = s < 15.4 ? 0.4 : 1;
  } else if (k === 'taps') {
    // The blower stops and the chain holds; two taps on the glass; then the air again.
    odd.air = e > 4 ? 1 : 1 - ramp(e, 0, 0.4) + ramp(e, 3.4, 4);
    odd.hold = e < 4 ? 1 : 0;
    odd.duck = e > 0.2 && e < 3.4 ? 0.08 : 1;
    for (const at of [1.6, 2.05]) if (e >= at && e < at + 0.5) odd.tap.set([0.24, 0.74, Math.exp(-(e - at) / 0.12), 0]);
    cue('tap', 1.6); cue('tap2', 2.05); cue('airon', 3.4);
  } else {
    // The desert past the exit is not the same: snow, noon, lights on the hills, or the entrance.
    const at: Record<string, number> = { snow: 0, noon: 1, hills: 2, loop: 3 };
    const i = at[k];
    odd.world[i] = ramp(e, 0, 2.5);
    odd.duck = 0.3;
  }
}
