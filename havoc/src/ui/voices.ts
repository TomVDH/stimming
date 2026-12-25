// Sound voices: each builds one short Web Audio graph and lets it end by itself.
// Every voice takes { ac, out, noise, t } and its own numbers; nothing here keeps state.

const FLOOR = 0.0001;

export interface VoiceStage {
  ac: AudioContext;
  out: AudioNode;
  noise: AudioBuffer;
  // The start, on the audio clock.
  t: number;
}
// Each voice reads its own few.
export interface VoiceNumbers {
  // Strike radius in metres.
  r?: number;
  seconds?: number;
  // When a wash peaks, as a share of its length.
  peak?: number;
  level?: number;
  knocks?: number;
  // How far a moo rises.
  up?: number;
}
// Time, gain and the way there.
type GainPoint = [at: number, v: number, curve?: 'exp' | 'line'];
interface Sweep { from: number; to: number; t: number; end: number }
interface HissSpec extends Sweep { type: BiquadFilterType; q?: number }
interface ToneSpec extends Sweep { type?: OscillatorType }

function gainOf(ac: AudioContext, out: AudioNode, points: GainPoint[]) {
  const g = ac.createGain();
  g.gain.setValueAtTime(points[0][1], points[0][0]);
  for (const [at, v, curve = 'exp'] of points.slice(1)) curve === 'exp' ? g.gain.exponentialRampToValueAtTime(Math.max(FLOOR, v), at) : g.gain.linearRampToValueAtTime(v, at);
  g.connect(out);
  return g;
}
function hiss({ ac, noise }: VoiceStage, { type, from, to, q = 0.7, t, end }: HissSpec, into: AudioNode) {
  const src = ac.createBufferSource(), f = ac.createBiquadFilter();
  src.buffer = noise;
  src.loop = true;
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, end);
  src.connect(f).connect(into);
  // A random start keeps two bangs from sounding the same.
  src.start(t, Math.random() * noise.duration * 0.9);
  src.stop(end + 0.05);
}
function tone({ ac }: VoiceStage, { type = 'sine', from, to, t, end }: ToneSpec, into: AudioNode) {
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, end);
  o.connect(into);
  o.start(t);
  o.stop(end + 0.05);
  return o;
}

// A blast of radius r metres: a crack, a body, a deep drop and a rolling tail.
export function boom(x: VoiceStage, { r = 60 }: VoiceNumbers) {
  const { ac, out, t } = x, k = Math.min(1.8, Math.max(0.12, r / 100)), len = 0.5 + 1.2 * k, tail = 1.2 + 4.5 * k;
  hiss(x, { type: 'highpass', from: 2400, to: 1200, t, end: t + 0.07 }, gainOf(ac, out, [[t, 0.4 / (0.6 + k)], [t + 0.07, FLOOR]]));
  hiss(x, { type: 'lowpass', from: 2600 - 700 * k, to: 90, t, end: t + len }, gainOf(ac, out, [[t, FLOOR], [t + 0.008, 0.85], [t + len, FLOOR]]));
  tone(x, { from: 130 - 30 * k, to: 30, t, end: t + len }, gainOf(ac, out, [[t, FLOOR], [t + 0.012, 0.35 + 0.4 * k], [t + len, FLOOR]]));
  hiss(x, { type: 'lowpass', from: 220, to: 60, t, end: t + tail }, gainOf(ac, out, [[t, FLOOR], [t + 0.15, 0.55 * Math.min(1, k)], [t + tail, FLOOR]]));
}

// A shell on its way down; it stops when it lands.
export function whistle(x: VoiceStage, { seconds = 1.5 }: VoiceNumbers) {
  const { ac, out, t } = x, end = t + seconds;
  tone(x, { from: 2100, to: 640, t, end }, gainOf(ac, out, [[t, FLOOR], [end - 0.03, 0.13], [end, FLOOR]]));
  hiss(x, { type: 'bandpass', from: 2600, to: 900, q: 6, t, end }, gainOf(ac, out, [[t, FLOOR], [end - 0.03, 0.16], [end, FLOOR]]));
}

// A rock or a rod tearing through the air, louder until it lands.
export function roar(x: VoiceStage, { seconds = 3.6, r = 100 }: VoiceNumbers) {
  const { ac, out, t } = x, end = t + seconds, k = Math.min(1.4, r / 100);
  hiss(x, { type: 'bandpass', from: 180, to: 1500 - 500 * k, q: 0.9, t, end }, gainOf(ac, out, [[t, 0.004], [end - 0.04, 0.35 + 0.2 * k], [end, FLOOR]]));
  hiss(x, { type: 'lowpass', from: 60, to: 160, t, end }, gainOf(ac, out, [[t, 0.01], [end - 0.04, 0.5 * k], [end, FLOOR]]));
}

// A jet passing: thin and high, then full, then low and gone.
export function jet(x: VoiceStage, { seconds = 12 }: VoiceNumbers) {
  const { ac, out, t } = x, end = t + seconds, mid = t + seconds / 2;
  hiss(x, { type: 'bandpass', from: 1700, to: 420, q: 0.8, t, end }, gainOf(ac, out, [[t, FLOOR], [mid, 0.6], [end, FLOOR]]));
  hiss(x, { type: 'lowpass', from: 260, to: 90, t, end }, gainOf(ac, out, [[t, FLOOR], [mid + 0.25, 0.8], [end, FLOOR]]));
}

// A long wash of water; peak says when it is loudest, from 0 to 1.
export function wash(x: VoiceStage, { seconds = 12, peak = 0.3, level = 0.5 }: VoiceNumbers) {
  const { ac, out, t } = x, end = t + seconds, top = t + seconds * peak;
  hiss(x, { type: 'lowpass', from: 300, to: 900, t, end }, gainOf(ac, out, [[t, FLOOR], [top, level], [end, FLOOR]]));
  hiss(x, { type: 'bandpass', from: 1800, to: 2600, q: 0.5, t, end }, gainOf(ac, out, [[t, FLOOR], [top, level * 0.25], [end, FLOOR]]));
}

// A building coming down: a handful of knocks over a short slide.
export function crumble(x: VoiceStage, { knocks = 7 }: VoiceNumbers) {
  const { ac, out, t } = x;
  for (let i = 0; i < knocks; i++) {
    const at = t + Math.random() * 0.7, len = 0.04 + Math.random() * 0.08, f = 260 + Math.random() * 1300;
    hiss(x, { type: 'bandpass', from: f, to: f * 0.6, q: 3, t: at, end: at + len }, gainOf(ac, out, [[at, 0.9], [at + len, FLOOR]]));
  }
}

// A cow with an opinion.
export function moo(x: VoiceStage, { up = 1.2 }: VoiceNumbers) {
  const { ac, out, t } = x, len = 0.8 + Math.random() * 0.5, f0 = 125 + Math.random() * 40, end = t + len;
  const g = gainOf(ac, out, [[t, FLOOR], [t + 0.12, 0.5], [t + len * 0.7, 0.35], [end, FLOOR]]);
  // Two throat shapes make the vowel.
  for (const [f, q, v] of [[430, 5, 1], [980, 7, 0.4]]) {
    const b = ac.createBiquadFilter(), a = ac.createGain();
    b.type = 'bandpass';
    b.frequency.setValueAtTime(f * 0.6, t);
    b.frequency.exponentialRampToValueAtTime(f, t + 0.2);
    b.Q.value = q;
    a.gain.value = v;
    b.connect(a).connect(g);
    tone(x, { type: 'sawtooth', from: f0, to: f0 * up, t, end }, b);
  }
}

// A small bird: two to five quick slides.
export function chirp(x: VoiceStage) {
  const { ac, out, t } = x, base = 2600 + Math.random() * 1600, n = 2 + Math.floor(Math.random() * 4);
  for (let i = 0; i < n; i++) {
    const at = t + i * 0.11, end = at + 0.07;
    tone(x, { from: base * (0.9 + Math.random() * 0.3), to: base * (1 + Math.random() * 0.4), t: at, end }, gainOf(ac, out, [[at, FLOOR], [at + 0.015, 0.05], [end, FLOOR]]));
  }
}
