/* ---------- sound: the shared kit owns the context; Tone.js plays the shot ---------- */
import { mode } from './util.ts';
import { clamp, rnd } from './ui/bar.ts';
import { type BreakMode } from './types.ts';
import { game } from './state.ts';
import { afterPaint, drive, kit } from './main.ts';
export const MAXV = 24, LEAD = 0.004;
export const jit = (x: number) => 1 + (Math.random() * 2 - 1) * x;
export const GESTURE_KEYS = new Set(['r', 'R', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Enter', '1', '2', '3']);
// Inharmonic partials ring like a struck plate.
export function partials(a: AudioContext, dst: AudioNode, t: number, f0: number, ratios: number[], gains: number[], decays: number[], g: number, swell = 0): [OscillatorNode, GainNode[]] {
  const gs: GainNode[] = [];
  let first: OscillatorNode | null = null;
  ratios.forEach((r, k) => {
    const o = a.createOscillator(), og = a.createGain(), end = swell ? t + swell : t + decays[k] * 6;
    o.frequency.value = f0 * r * jit(0.004);
    if (swell) {
      // Reversed: the ring grows out of silence and stops dead.
      og.gain.setValueAtTime(0.0001, t);
      og.gain.exponentialRampToValueAtTime(gains[k] * g, end - 0.012);
      og.gain.linearRampToValueAtTime(0, end);
    } else {
      og.gain.setValueAtTime(0, t);
      og.gain.linearRampToValueAtTime(gains[k] * g, t + 0.002);
      og.gain.setTargetAtTime(0, t + 0.002, decays[k]);
    }
    o.connect(og).connect(dst);
    o.start(t);
    o.stop(end + 0.01);
    gs.push(og);
    if (!first) first = o;
  });
  return [first!, gs];
}
export const RING = [1, 1.593, 2.135, 2.917, 4.15], RING_G = [0.07, 0.05, 0.04, 0.028, 0.02], RING_D = [0.42, 0.28, 0.2, 0.12, 0.07];
// Each glass voices a crack: pitch, ring length, knock and snap.
// Tempered rings high and long; the laminate's interlayer deadens it.
export const VOICE: Record<BreakMode, { f: number; ring: number; knock: number; snap: number }> = {
  annealed: { f: 1, ring: 1, knock: 1, snap: 1 },
  tempered: { f: 1.45, ring: 1.5, knock: 0.5, snap: 0.9 },
  laminated: { f: 0.78, ring: 0.28, knock: 1.4, snap: 0.75 },
  armored: { f: 0.62, ring: 0.2, knock: 1.8, snap: 0.55 },
  rice: { f: 0.7, ring: 0.06, knock: 1.3, snap: 1.25 },
};

// Busy moments soften each voice; the compressor catches the rest.
export const level = () => 1 / (1 + 0.06 * game.voices);
// A live context, or null while muted; the first call loads Tone and the shot.
export function live() {
  const a = kit.live();
  if (!a) return null;
  game.out = kit.out;
  game.noise = kit.noise;
  if (!game.Tone) loadTone();
  return a;
}
export function track(src: AudioScheduledSourceNode, ...tails: AudioNode[]) {
  game.voices++;
  src.onended = () => { game.voices--; tails.forEach(n => n.disconnect()); };
}
// Once the pane settles, the context sleeps until the next gesture.
export const rest = () => kit.rest(() => !game.raf && game.ptr < 0);
export const sfx = (fn: () => void) => (kit.ac ? fn() : afterPaint(fn));
// Each voice pans with its place on the pane.
export function bus(a: AudioContext, x: number) {
  const p: AudioNode & { pan?: AudioParam } = a.createStereoPanner ? a.createStereoPanner() : a.createGain();
  if (p.pan) p.pan.value = clamp(x, -1, 1) * 0.6;
  p.connect(game.out!);
  return p;
}
// A noise burst through one filter; it tidies itself up.
export function burst(a: AudioContext, dst: AudioNode, t: number, type: BiquadFilterType, f: number, q: number, g: number, tau: number, len: number) {
  const src = a.createBufferSource(), fl = a.createBiquadFilter(), ng = a.createGain();
  src.buffer = game.noise;
  fl.type = type;
  fl.frequency.value = f;
  fl.Q.value = q;
  ng.gain.setValueAtTime(0, t);
  ng.gain.linearRampToValueAtTime(g, t + 0.0005);
  ng.gain.setTargetAtTime(0, t + 0.0005, tau);
  src.connect(fl).connect(ng).connect(dst);
  src.onended = () => ng.disconnect();
  src.start(t, Math.random() * 0.8, len);
}
// A crack: a sharp snap, a dull knock and a glassy ring.
// Ticks follow the crack as it runs.
export function crackSound(x: number, hard: boolean, ticks: number[], kind: BreakMode = mode()) {
  const a = live();
  if (!a || game.voices >= MAXV) return;
  const V = VOICE[kind], t = a.currentTime + LEAD, g = level() * (hard ? 1 : 0.78), d = bus(a, x), k = (hard ? 1.35 : 1) * V.ring;
  burst(a, d, t, 'bandpass', 3400 * V.f * jit(0.1), 0.8, 1.1 * g * V.snap, hard ? 0.009 : 0.006, 0.08);
  burst(a, d, t, 'highpass', 7000, 0.7, 0.6 * g * V.snap, 0.0025, 0.03);
  burst(a, d, t, 'lowpass', hard ? 240 : 380, 0.9, (hard ? 0.9 : 0.45) * g * V.knock, 0.03, 0.2);
  const [o, gs] = partials(a, d, t + 0.001, (hard ? 1500 : 2100) * V.f * jit(0.12), RING, RING_G, RING_D.map(v => v * k), g);
  ticks.forEach((dt, i) => burst(a, d, t + dt, 'highpass', rnd(5200, 8200), 0.8, (0.3 - i * 0.016) * g * jit(0.3), 0.0015, 0.02));
  track(o, ...gs, d);
}
// Tempered glass crazes: one bang, then a crackle runs across the pane.
export function crazeSound(x: number, dur: number) {
  crackSound(x, true, [], 'tempered');
  const a = live();
  if (!a) return;
  const t = a.currentTime + LEAD, g = level(), d = bus(a, x);
  burst(a, d, t + 0.003, 'bandpass', 5200, 0.5, 0.7 * g, dur * 0.5, dur + 0.1);
  for (let i = 0; i < 40; i++) {
    burst(a, d, t + dur * (i / 40) ** 0.7 + Math.random() * 0.01, 'highpass', rnd(4800, 9000), 0.8, rnd(0.08, 0.22) * g, 0.0012, 0.015);
  }
  setTimeout(() => d.disconnect(), (dur + 0.6) * 1000);
}
// The dice pour out: a gritty hiss under a falling patter.
export function pourSound(dur: number) {
  const a = live();
  if (!a || game.voices >= MAXV) return;
  const t = a.currentTime + LEAD, g = level(), d = bus(a, 0);
  const src = a.createBufferSource(), bp = a.createBiquadFilter(), ng = a.createGain();
  src.buffer = game.noise;
  src.loop = true;
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(6200, t);
  bp.frequency.exponentialRampToValueAtTime(3000, t + dur);
  bp.Q.value = 0.7;
  ng.gain.setValueAtTime(0.0001, t);
  ng.gain.exponentialRampToValueAtTime(0.16 * g, t + 0.12);
  ng.gain.setTargetAtTime(0, t + 0.3, dur / 3);
  src.connect(bp).connect(ng).connect(d);
  src.start(t);
  src.stop(t + dur * 1.6);
  for (let i = 0; i < 36; i++) {
    burst(a, d, t + dur * Math.random() ** 1.4, 'highpass', rnd(5000, 9000), 0.8, rnd(0.05, 0.16) * g, 0.0015, 0.02);
  }
  track(src, bp, ng, d);
}
// The laminate stretches: a dry crunch and a low creak.
export function popSound(x: number, k: number) {
  const a = live();
  if (!a || game.voices >= MAXV) return;
  const t = a.currentTime + LEAD, g = level() * (0.55 + 0.25 * k), d = bus(a, x);
  burst(a, d, t, 'highpass', rnd(5600, 8000), 0.8, 0.4 * g, 0.0015, 0.02);
  burst(a, d, t, 'bandpass', rnd(800, 1100), 4, 0.8 * g, 0.03, 0.12);
  burst(a, d, t + 0.004, 'lowpass', 170 + 40 * k, 1.2, 0.8 * g, 0.05, 0.25);
  const [o, gs] = partials(a, d, t + 0.001, 1500 * jit(0.1), RING, RING_G.map(v => v * 0.6), RING_D.map(v => v * 0.22), g);
  track(o, ...gs, d);
}
// Shards landing: a tiny tick and a short high ring.
// Smaller shards ring higher.
export function tinkle(size: number, sp: number, x: number) {
  const a = live();
  if (!a || game.voices >= MAXV) return;
  const t0 = a.currentTime + LEAD, t = Math.max(t0, game.tinkNext);
  // A rush of hits thins to a patter instead of a wall.
  if (t - t0 > 0.07) return;
  game.tinkNext = t + 0.01 + Math.random() * 0.014;
  const g = level() * clamp(sp / 3, 0.12, 0.8) * jit(0.2), d = bus(a, x), s = clamp(size / 0.1, 0.6, 1.6);
  // Sugar chunks land with a dull tock, not a ring.
  if (mode() === 'rice') {
    burst(a, d, t, 'bandpass', rnd(900, 1500) / s, 2, 0.7 * g, 0.012, 0.05);
    burst(a, d, t, 'lowpass', 300, 1, 0.4 * g, 0.02, 0.06);
    setTimeout(() => d.disconnect(), 300);
    return;
  }
  burst(a, d, t, 'highpass', 6000, 0.7, 0.35 * g, 0.0015, 0.02);
  const [o, gs] = partials(a, d, t, clamp(4200 * (0.1 / size) ** 0.35, 2400, 8500) * jit(0.08), [1, 1.47, 2.09], [0.1, 0.07, 0.045], [0.08 * s, 0.05 * s, 0.03 * s], g);
  track(o, ...gs, d);
}
// The burst: a hard crack, a wide crash and rings scattering.
export function shatterSound(x: number) {
  crackSound(x, true, []);
  const a = live();
  if (!a) return;
  const t = a.currentTime + LEAD, g = level(), d = bus(a, x);
  burst(a, d, t + 0.004, 'bandpass', 2600, 0.45, 0.9 * g, 0.09, 0.6);
  burst(a, d, t + 0.01, 'highpass', 5500, 0.5, 0.5 * g, 0.05, 0.5);
  let first: OscillatorNode | null = null;
  const all: GainNode[] = [];
  for (let k = 0; k < 9 && game.voices + k < MAXV; k++) {
    const [o, gs] = partials(a, d, t + 0.012 + k * 0.022 + Math.random() * 0.03, rnd(2600, 7200), [1, 1.47, 2.09], [0.06, 0.04, 0.03], [0.09, 0.06, 0.035], g);
    first = first || o;
    all.push(...gs);
  }
  if (first) track(first, ...all, d);
  else setTimeout(() => d.disconnect(), 800);
}
export function loadTone() {
  if (game.toneAsked) return;
  game.toneAsked = true;
  kit.tone().then(T => {
    if (!T) { game.toneAsked = false; return; }
    game.Tone = T;
    game.room = new T.Gain(0.3).connect(new T.Reverb({ decay: 1.3, preDelay: 0.006, wet: 1 }).connect(kit.out!));
    game.shotBuf = new T.ToneAudioBuffer('gunshot.wav');
  }).catch(() => { game.toneAsked = false; });
}
// A shot: the recording, pitched a touch for variety, then the casing.
export function gunSound(x: number, auto = false) {
  const a = live();
  if (!a) return;
  if (game.shotBuf?.loaded) return playShot(a, x, auto);
  if (game.voices >= MAXV - 2) return;
  const t = a.currentTime + LEAD, g = level() * (auto ? 0.8 : 1), d = bus(a, x);
  const sh = a.createWaveShaper(), pre = a.createGain();
  sh.curve = drive;
  pre.gain.value = 1.6;
  pre.connect(sh).connect(d);
  if (game.room) game.Tone!.connect(sh, game.room);
  burst(a, pre, t, 'highpass', 5000, 0.7, 0.9 * g, 0.0012, 0.01);
  burst(a, pre, t + 0.0008, 'bandpass', 2600 * jit(0.08), 0.6, 1.4 * g, 0.009, 0.05);
  burst(a, pre, t + 0.001, 'lowpass', 900, 0.7, 1.1 * g, 0.035, 0.2);
  const o = a.createOscillator(), og = a.createGain();
  o.frequency.setValueAtTime(170 * jit(0.06), t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
  og.gain.setValueAtTime(0.0001, t);
  og.gain.exponentialRampToValueAtTime(1.3 * g, t + 0.003);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  o.connect(og).connect(pre);
  o.start(t);
  o.stop(t + 0.24);
  track(o, og, pre, sh, d);
  // The brass casing lands a moment later and rings twice.
  if (!auto || Math.random() < 0.3) {
    const tc = t + rnd(0.32, 0.48), dc = bus(a, clamp(x + 0.5, -1, 1));
    for (const [dt, k] of [[0, 1], [rnd(0.07, 0.11), 0.45]]) {
      const [oc, gs] = partials(a, dc, tc + dt, 4300 * jit(0.05), [1, 1.52, 2.36], [0.05, 0.035, 0.02], [0.09, 0.06, 0.04], g * k);
      track(oc, ...gs);
    }
    setTimeout(() => dc.disconnect(), 1200);
  }
}
export function playShot(a: AudioContext, x: number, auto: boolean) {
  const t = a.currentTime + LEAD, pan = new game.Tone!.Panner(clamp(x * 0.5, -1, 1) * 0.6).connect(kit.out!);
  game.lastShot?.stop(t);
  const p = new game.Tone!.Player({ url: game.shotBuf!, fadeOut: 0.03, playbackRate: rnd(0.95, 1.05), volume: auto ? -0.7 : 1.2 }).connect(pan);
  p.connect(game.room!);
  p.onstop = () => { if (game.lastShot === p) game.lastShot = null; setTimeout(() => { p.dispose(); pan.dispose(); }, 100); };
  p.start(t);
  game.lastShot = p;
  if (game.voices < MAXV - 4) casing(a, x, t, auto ? 0.8 : 1, auto);
}
// The brass casing lands a moment later and rings twice.
export function casing(a: AudioContext, x: number, t: number, g: number, auto: boolean) {
  if (auto && Math.random() > 0.3) return;
  const tc = t + rnd(0.32, 0.48), dc = bus(a, clamp(x + 0.5, -1, 1));
  for (const [dt, k] of [[0, 1], [rnd(0.07, 0.11), 0.45]]) {
    const [oc, gs] = partials(a, dc, tc + dt, 4300 * jit(0.05), [1, 1.52, 2.36], [0.05, 0.035, 0.02], [0.09, 0.06, 0.04], g * k);
    track(oc, ...gs);
  }
  setTimeout(() => dc.disconnect(), 1200);
}
// A round glancing off armored glass whines away.
export function ricochetSound(x: number) {
  const a = live();
  if (!a || game.voices >= MAXV) return;
  const t = a.currentTime + LEAD + 0.01, g = level(), d = bus(a, x * 0.5 + rnd(-0.3, 0.3));
  const o = a.createOscillator(), og = a.createGain(), lfo = a.createOscillator(), lg = a.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(rnd(2600, 3400), t);
  o.frequency.exponentialRampToValueAtTime(rnd(700, 1000), t + 0.38);
  lfo.frequency.value = rnd(28, 40);
  lg.gain.value = 60;
  lfo.connect(lg).connect(o.frequency);
  og.gain.setValueAtTime(0.0001, t);
  og.gain.exponentialRampToValueAtTime(0.09 * g, t + 0.02);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
  o.connect(og).connect(d);
  o.start(t);
  lfo.start(t);
  o.stop(t + 0.45);
  lfo.stop(t + 0.45);
  track(o, og, lg, d);
}
// A thrown brick: air rushing past, loudest as it arrives.
export function swishSound(dur: number) {
  const a = live();
  if (!a || game.voices >= MAXV) return;
  const t = a.currentTime + LEAD, g = level(), d = bus(a, 0);
  const src = a.createBufferSource(), bp = a.createBiquadFilter(), ng = a.createGain();
  src.buffer = game.noise;
  src.loop = true;
  bp.type = 'bandpass';
  bp.Q.value = 1.4;
  bp.frequency.setValueAtTime(380, t);
  bp.frequency.exponentialRampToValueAtTime(1300, t + dur);
  ng.gain.setValueAtTime(0.0001, t);
  ng.gain.exponentialRampToValueAtTime(0.2 * g, t + dur);
  ng.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.06);
  src.connect(bp).connect(ng).connect(d);
  src.start(t);
  src.stop(t + dur + 0.08);
  track(src, bp, ng, d);
}
// A brick hits: a heavy thud under a dry clack.
export function thudSound(x: number, k: number) {
  const a = live();
  if (!a || game.voices >= MAXV) return;
  const t = a.currentTime + LEAD, g = level() * clamp(k, 0.1, 1.2), d = bus(a, x);
  burst(a, d, t, 'lowpass', 130, 1, 1.4 * g, 0.07, 0.3);
  burst(a, d, t, 'bandpass', rnd(420, 560), 2.5, 0.7 * g, 0.025, 0.1);
  setTimeout(() => d.disconnect(), 600);
}
// Rewinding: noise rising through a sweeping band, rings swelling backwards.
export function whoosh(dur: number) {
  const a = live();
  if (!a || game.voices >= MAXV) return;
  const t = a.currentTime + LEAD, end = t + dur, g = level(), d = bus(a, 0);
  const src = a.createBufferSource(), bp = a.createBiquadFilter(), ng = a.createGain();
  src.buffer = game.noise;
  src.loop = true;
  bp.type = 'bandpass';
  bp.Q.value = 1.1;
  bp.frequency.setValueAtTime(420, t);
  bp.frequency.exponentialRampToValueAtTime(5600, end);
  ng.gain.setValueAtTime(0.0001, t);
  ng.gain.exponentialRampToValueAtTime(0.24 * g, end - 0.015);
  ng.gain.linearRampToValueAtTime(0, end + 0.01);
  src.connect(bp).connect(ng).connect(d);
  src.start(t);
  src.stop(end + 0.02);
  const [, gs] = partials(a, d, t, rnd(2200, 2600), [1, 1.47, 2.09, 2.93], [0.035, 0.028, 0.02, 0.014], [0, 0, 0, 0], g, dur);
  track(src, bp, ng, ...gs, d);
}
// Cracks unzipping: ticks bunch up, then a reversed ring closes the pane.
export function unzipSound(dur: number) {
  const a = live();
  if (!a || game.voices >= MAXV) return;
  const t = a.currentTime + LEAD, g = level(), d = bus(a, 0);
  for (let i = 0; i < 12; i++) {
    const at = dur * (1 - ((12 - i) / 12) ** 1.6);
    burst(a, d, t + at, 'highpass', rnd(5200, 8200), 0.8, (0.1 + i * 0.012) * g * jit(0.3), 0.0015, 0.02);
  }
  const [o, gs] = partials(a, d, t, rnd(1900, 2300), RING, RING_G.map(v => v * 0.7), RING_D, g, dur);
  track(o, ...gs, d);
}
