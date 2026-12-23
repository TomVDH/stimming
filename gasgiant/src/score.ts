// The briefing's music, in D minor: low hums, the creepy echo and one synth line.
// echo.mp3 rings on D at its recorded speed, so D sets the key.
import type { blast } from '../../starchart/src/choir.js';
import { CUTS } from './brief.js';

export interface ScoreMix { hum: number; echo: number; synth: number }
export type Blast = typeof blast;

const starts = CUTS.reduce<number[]>((a, c) => [...a, a[a.length - 1] + c.secs], [0]);
const [, SCOPE, NEAR, SUN, STORM, END] = starts;
// Star Chart's tap blast on each cut: D, B flat, G, A, D. Seconds, root in Hz, length, strength.
const HUMS = [[0.2, 73.42, 9, 0.6], [SCOPE, 58.27, 7, 0.55], [NEAR, 49, 7, 0.6], [SUN, 55, 9, 0.75], [STORM, 73.42, 9, 0.8]];
// The synth holds one note a shot and slides to the next: A, D, F, D, E, D.
const LINE = [[2.2, 440], [6.1, 587.33], [SCOPE, 698.46], [NEAR, 587.33], [SUN, 659.26], [STORM, 587.33]];
const SLIDE = 1.1, FALL = END - 2.2;
/** The orbit rumble's speed under the music: its B flat becomes D. */
export const RUMBLE = 2 ** (4 / 12);

// A long hall: 5.5 s of noise that darkens and decays.
const halls = new WeakMap<BaseAudioContext, AudioBuffer>();
function hall(ac: BaseAudioContext) {
  let ir = halls.get(ac);
  if (ir) return ir;
  const rate = ac.sampleRate;
  ir = ac.createBuffer(2, Math.ceil(5.5 * rate), rate);
  for (let side = 0; side < 2; side++) {
    const data = ir.getChannelData(side);
    let low = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      low += (0.32 - 0.22 * t / 5.5) * (Math.random() * 2 - 1 - low);
      data[i] = low * Math.min(1, t / 0.03) * Math.exp(-1.25 * t);
    }
  }
  halls.set(ac, ir);
  return ir;
}

/** Plays the music into `out` from a point in the briefing, in seconds. */
export function playScore(ac: BaseAudioContext, out: AudioNode, from: number, mix: ScoreMix, echo: AudioBuffer, hum: Blast) {
  const t0 = ac.currentTime + 0.03;
  const when = (s: number) => t0 + Math.max(0, s - from);
  const gain = (g: number) => { const n = ac.createGain(); n.gain.value = g; return n; };
  const filt = (type: BiquadFilterType, f: number, q = 0.7) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
  const srcs: AudioScheduledSourceNode[] = [];
  const track = <T extends AudioScheduledSourceNode>(n: T) => { srcs.push(n); return n; };
  const bus = gain(0), room = ac.createConvolver();
  room.buffer = hall(ac);
  room.connect(bus);
  bus.connect(out);
  bus.gain.setTargetAtTime(1, t0, 0.25);
  const part = (level: number, wet: number) => {
    const g = gain(level);
    g.connect(bus);
    g.connect(gain(wet)).connect(room);
    return g;
  };
  const parts = { hum: part(mix.hum, 0.5), echo: part(mix.echo, 0.25), synth: part(mix.synth, 0.9) };

  // A hum already past stays silent.
  for (const [s, root, len, K] of HUMS) if (s >= from - 0.3) hum(ac, { t: when(s), root, K, len, out: parts.hum, track });

  // The echo at its own pitch, and an octave up on the other side.
  const veil = gain(0);
  veil.connect(parts.echo);
  veil.gain.setTargetAtTime(1, t0, 1.6);
  veil.gain.setTargetAtTime(0, when(FALL), 0.8);
  for (const [rate, level, pan] of [[1, 0.34, -0.2], [2, 0.2, 0.35]]) {
    const src = ac.createBufferSource(), side = ac.createStereoPanner();
    src.buffer = echo;
    src.loop = true;
    src.playbackRate.value = rate;
    side.pan.value = pan;
    track(src).connect(gain(level)).connect(side).connect(veil);
    src.start(t0, (4 + from * rate) % echo.duration);
  }

  // The synth: two saws and a square through a resonant low pass.
  const voice = gain(0), lp = filt('lowpass', 700, 6), wail = ac.createOscillator(), depth = gain(0);
  lp.connect(filt('highpass', 260)).connect(voice).connect(parts.synth);
  wail.frequency.value = 5.1;
  wail.connect(depth);
  track(wail).start(t0);
  const oscs = ([['sawtooth', -7, 0.4], ['sawtooth', 7, 0.4], ['square', 0, 0.16]] as const).map(([type, cents, level]) => {
    const o = ac.createOscillator();
    o.type = type;
    o.detune.value = cents;
    depth.connect(o.detune);
    track(o).connect(gain(level)).connect(lp);
    o.start(t0);
    return o;
  });
  let n = 0;
  while (LINE[n + 1]?.[0] <= from) n++;
  for (const [i, [s, hz]] of LINE.entries()) {
    if (i < n) continue;
    const t = when(s);
    for (const o of oscs) {
      if (i === n) o.frequency.setValueAtTime(hz, t0);
      else {
        o.frequency.setValueAtTime(LINE[i - 1][1], t);
        o.frequency.exponentialRampToValueAtTime(hz, t + SLIDE);
      }
    }
    // Each note opens the filter; the vibrato comes late.
    lp.frequency.setTargetAtTime(2300, t, 0.7);
    lp.frequency.setTargetAtTime(1150, t + 2.4, 1.3);
    depth.gain.setTargetAtTime(3, t, 0.2);
    depth.gain.setTargetAtTime(17, t + SLIDE + 0.5, 0.8);
  }
  voice.gain.setTargetAtTime(0.05, when(LINE[0][0]), 1.3);
  voice.gain.setTargetAtTime(0, when(FALL), 0.9);

  return {
    t0, from,
    set(next: ScoreMix) {
      for (const key of ['hum', 'echo', 'synth'] as const) parts[key].gain.setTargetAtTime(next[key], ac.currentTime, 0.05);
    },
    stop(fade: number) {
      const t = ac.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setTargetAtTime(0, t, fade);
      for (const s of srcs) s.stop(t + 6 * fade);
      setTimeout(() => bus.disconnect(), 6000 * fade + 200);
    },
  };
}
