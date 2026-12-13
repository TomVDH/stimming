import { clamp, rnd } from '../util.ts';
import { LEAD, MAXV, burst, bus, gap, jit, level, live, noiseSource, tone, track, voices } from './audio.ts';

/* ---------- the voices: knobs, static, power, knocks and the chord ---------- */
// The tuner knob gives two detent clicks over a dull thump.
export function clunk(x: number) {
  const a = live();
  if (!a || voices >= MAXV) return;
  const t = a.currentTime + LEAD;
  if (t < gap.clunk) return;
  gap.clunk = t + 0.05;
  const g = level() * jit(0.08), d = bus(a, x);
  burst(a, d, t, 'bandpass', 1500 * jit(0.1), 1.3, 0.24 * g, 0.004, 0.03);
  burst(a, d, t + 0.042 * jit(0.15), 'bandpass', 1150 * jit(0.1), 1.5, 0.18 * g, 0.005, 0.03);
  burst(a, d, t, 'lowpass', 320, 0.8, 0.45 * g, 0.022, 0.1);
  const [o, og] = tone(a, d, t, 165 * jit(0.05), 72, 0.08, 0.3 * g);
  track(o, og, d);
}
// Each extra set on one channel rings a step higher.
export function matchTone(x: number, n: number) {
  const a = live();
  if (!a || voices >= MAXV) return;
  const t = a.currentTime + LEAD, g = level(), d = bus(a, x), f = [523.25, 659.25, 783.99][Math.min(n, 4) - 2];
  const [o, og] = tone(a, d, t, f, f * 1.003, 0.32, 0.09 * g, 'triangle');
  track(o, og, d);
}
// Static is band-limited noise with a quick swell and soft tail.
export function hiss(x: number, dur: number, k = 1) {
  const a = live();
  if (!a || voices >= MAXV) return;
  const t = a.currentTime + LEAD;
  if (t < gap.hiss) return;
  gap.hiss = t + 0.06;
  const g = level() * k * jit(0.1), d = bus(a, x);
  const src = noiseSource(a), hp = a.createBiquadFilter(), lp = a.createBiquadFilter(), ng = a.createGain();
  hp.type = 'highpass';
  hp.frequency.value = 650;
  lp.type = 'lowpass';
  lp.frequency.value = 3200;
  ng.gain.setValueAtTime(0, t);
  ng.gain.linearRampToValueAtTime(0.085 * g, t + 0.03);
  ng.gain.setValueAtTime(0.085 * g, t + dur * 0.55);
  ng.gain.linearRampToValueAtTime(0, t + dur);
  src.connect(hp).connect(lp).connect(ng).connect(d);
  src.start(t, Math.random() * 0.4, dur + 0.05);
  track(src, hp, lp, ng, d);
}
// Power off makes a tick, a falling zip and a fading fizz.
export function zip(x: number) {
  const a = live();
  if (!a || voices >= MAXV) return;
  const t = a.currentTime + LEAD;
  if (t < gap.zip) return;
  gap.zip = t + 0.08;
  const g = level() * jit(0.06), d = bus(a, x);
  burst(a, d, t, 'bandpass', 1700, 1.2, 0.18 * g, 0.004, 0.03);
  const o = a.createOscillator(), og = a.createGain(), lp = a.createBiquadFilter();
  o.type = 'triangle';
  o.frequency.setValueAtTime(560 * jit(0.04), t);
  o.frequency.exponentialRampToValueAtTime(46, t + 0.36);
  lp.type = 'lowpass';
  lp.frequency.value = 1300;
  og.gain.setValueAtTime(0, t);
  og.gain.linearRampToValueAtTime(0.2 * g, t + 0.012);
  og.gain.setTargetAtTime(0, t + 0.22, 0.06);
  o.connect(lp).connect(og).connect(d);
  o.start(t);
  o.stop(t + 0.62);
  burst(a, d, t + 0.04, 'highpass', 2800, 0.5, 0.025 * g, 0.14, 0.45);
  track(o, lp, og, d);
}
// Power on makes a thump, a crackle and a low swell.
export function powerOn(x: number) {
  const a = live();
  if (!a || voices >= MAXV) return;
  const t = a.currentTime + LEAD;
  if (t < gap.on) return;
  gap.on = t + 0.08;
  const g = level() * jit(0.06), d = bus(a, x);
  burst(a, d, t, 'lowpass', 260, 0.9, 0.6 * g, 0.03, 0.12);
  for (let i = 0; i < 7; i++) burst(a, d, t + 0.02 + Math.random() * 0.28, 'highpass', rnd(2500, 5000), 0.7, rnd(0.04, 0.1) * g, 0.002, 0.012);
  const [o, og] = tone(a, d, t + 0.01, 52, 104, 0.32, 0.22 * g, 'triangle');
  track(o, og, d);
}
// Two sets bump with a plastic knock.
export function bonk(x: number, v: number) {
  const a = live();
  if (!a || voices >= MAXV) return;
  const t = a.currentTime + LEAD;
  if (t < gap.bonk) return;
  gap.bonk = t + 0.035;
  const g = level() * clamp(v / 1.3, 0.14, 0.9) * jit(0.12), d = bus(a, x);
  burst(a, d, t, 'bandpass', 950 * jit(0.15), 2.2, 0.55 * g, 0.012, 0.06);
  const [o, og] = tone(a, d, t, 420 * jit(0.1), 300, 0.05, 0.28 * g);
  track(o, og, d);
}
// A sitting set lands back in its fork.
export function thunk(x: number, v: number) {
  const a = live();
  if (!a || voices >= MAXV) return;
  const t = a.currentTime + LEAD;
  if (t < gap.thunk) return;
  gap.thunk = t + 0.06;
  const g = level() * clamp(v / 1.8, 0.12, 0.8) * jit(0.1), d = bus(a, x);
  burst(a, d, t, 'lowpass', 420, 1.1, 0.7 * g, 0.03, 0.12);
  burst(a, d, t, 'bandpass', 700, 1.5, 0.25 * g, 0.015, 0.05);
  const [o, og] = tone(a, d, t, 120, 70, 0.1, 0.3 * g);
  track(o, og, d);
}
// When the sets agree, a soft chord rises out of the static.
export function syncSound(dur: number) {
  const a = live();
  if (!a || voices >= MAXV - 4) return;
  const t = a.currentTime + LEAD;
  if (t < gap.sync) return;
  gap.sync = t + dur;
  const g = level(), d = bus(a, 0), lp = a.createBiquadFilter(), vg = a.createGain();
  lp.type = 'lowpass';
  lp.Q.value = 2.2;
  lp.frequency.setValueAtTime(180, t);
  lp.frequency.exponentialRampToValueAtTime(1500, t + 0.7);
  lp.frequency.exponentialRampToValueAtTime(420, t + dur);
  vg.gain.setValueAtTime(0, t);
  vg.gain.linearRampToValueAtTime(0.055 * g, t + 0.6);
  vg.gain.setValueAtTime(0.055 * g, t + dur - 0.6);
  vg.gain.linearRampToValueAtTime(0, t + dur);
  lp.connect(vg).connect(d);
  let first: OscillatorNode | null = null;
  for (const f of [110, 138.59, 164.81, 220.5]) {
    const o = a.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = f * jit(0.003);
    o.connect(lp);
    o.start(t);
    o.stop(t + dur + 0.05);
    first = first || o;
  }
  if (first) track(first, lp, vg, d);
}
