// The briefing's music in D minor: the creepy echo, Star Chart's tap on the cuts, and a synth melody.
// echo.mp3 rings on D at its recorded speed, so D sets the key.
import type { blast } from '../../shared/space-sound.js';
import { INTRO } from './brief.js';
import { MUSIC } from './words.js';

/** The level of each part. */
export interface ScoreMix { echo: number; tap: number; tune: number }

const OWN = INTRO.reduce((a, c) => [...a, a[a.length - 1] + c.secs], [0]);
// Copies of the echo: speed, level, side, seconds a swell, start in the take.
// Two octaves down, an octave down, as recorded, a fifth up, an octave up.
// A swell below 0 starts by sinking, so the copies take turns.
const VEILS = [[0.25, 0.12, 0.2, 31, 1], [0.5, 0.21, -0.15, 23, 2], [1, 0.14, -0.6, -17, 4], [1.4983, 0.05, 0.65, 19, 11], [2, 0.05, 0.5, -19, 16]];
// The phrase, a step a beat: the tap's root in Hz, then the melody's seconds and notes.
// Taps D, B flat, G, A, D. Melody A and D, F, D, E, D.
const PHRASE: [number, [number, number][]][] = [
  [73.42, [[0, 440], [3.9, 587.33]]], [58.27, [[0, 698.46]]], [49, [[0, 587.33]]], [55, [[0, 659.26]]], [73.42, [[0, 587.33]]],
];
const SLIDE = 1.1;
/** The beats: the first text's second, then cuts at least `gap` apart, then the last cut. */
function beats(cuts: number[], first: number) {
  const last = cuts[cuts.length - 2] ?? 0;
  const walk = (gap: number) => {
    const at = [first];
    for (const s of cuts.slice(0, -2)) if (s - at[at.length - 1] >= gap && last - s >= gap) at.push(s);
    if (last > first) at.push(last);
    return at;
  };
  // The gap nearest 9 s that ends on a whole phrase.
  const gaps = Array.from({ length: 33 }, (_, i) => 5 + i / 4).sort((a, b) => Math.abs(a - 9) - Math.abs(b - 9));
  const list = walk(gaps.find(g => walk(g).length % PHRASE.length === 0) ?? 9), phrases = Math.ceil(list.length / PHRASE.length);
  return list.map((at, i) => {
    const phrase = Math.floor(i / PHRASE.length);
    // The melody rests every second phrase. The last phrase always has it.
    return { at, step: PHRASE[i === list.length - 1 ? 4 : i % PHRASE.length], sings: phrases < 3 || phrase % 2 === 0 || phrase === phrases - 1, final: i === list.length - 1 };
  });
}
/** The orbit rumble's speed under the ambience: its B flat becomes D. */
export const RUMBLE = 2 ** (4 / 12);

// A long hall: 9 s of noise that darkens and decays.
const halls = new WeakMap<BaseAudioContext, AudioBuffer>();
function hall(ac: BaseAudioContext) {
  let ir = halls.get(ac);
  if (ir) return ir;
  const rate = ac.sampleRate;
  ir = ac.createBuffer(2, Math.ceil(9 * rate), rate);
  for (let side = 0; side < 2; side++) {
    const data = ir.getChannelData(side);
    let low = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      low += (0.32 - 0.22 * t / 9) * (Math.random() * 2 - 1 - low);
      data[i] = low * Math.min(1, t / 0.12) * Math.exp(-0.75 * t);
    }
  }
  halls.set(ac, ir);
  return ir;
}

/** Plays the music into `out` from a point in the briefing, in seconds. Past the briefing the echo plays alone, with no end. */
export function playScore(ac: BaseAudioContext, out: AudioNode, start: number, level: ScoreMix, echo: AudioBuffer, tap: typeof blast) {
  const cuts = MUSIC.cuts, marks = cuts.length > 1 ? cuts : OWN, end = marks[marks.length - 1], from = Math.min(start, end);
  const t0 = ac.currentTime + 0.03;
  const gain = (g: number) => { const n = ac.createGain(); n.gain.value = g; return n; };
  const srcs: AudioScheduledSourceNode[] = [];
  const track = <T extends AudioScheduledSourceNode>(n: T) => { srcs.push(n); return n; };
  const bus = gain(0), room = ac.createConvolver();
  room.buffer = hall(ac);
  room.connect(bus);
  bus.connect(out);
  bus.gain.setTargetAtTime(1, t0, 0.25);
  const when = (s: number) => t0 + Math.max(0, s - from);
  const veil = gain(0), part = gain(level.echo);
  veil.connect(part).connect(bus);
  part.connect(gain(1.1)).connect(room);

  // Each copy swells and crosses the field at its own pace, so no two bars match.
  // Before this second the rumble plays alone.
  veil.gain.setTargetAtTime(1, t0 + Math.max(0, MUSIC.at - start), 1.6);
  for (const [rate, loud, pan, swell, skip] of VEILS) {
    const src = ac.createBufferSource(), side = ac.createStereoPanner(), g = gain(loud * 0.6), tide = ac.createOscillator();
    src.buffer = echo;
    src.loop = true;
    src.playbackRate.value = rate;
    side.pan.value = pan;
    tide.frequency.value = 1 / Math.abs(swell);
    tide.connect(gain(loud * 0.4 * Math.sign(swell))).connect(g.gain);
    tide.connect(gain(-pan * 0.5)).connect(side.pan);
    track(src).connect(g).connect(side).connect(veil);
    src.start(t0, (skip + from * rate) % echo.duration);
    track(tide).start(t0);
  }

  const taps = gain(level.tap), tune = gain(level.tune), plan = beats(marks, MUSIC.at + 1.4);
  for (const [n, wet] of [[taps, 0.5], [tune, 0.9]] as const) {
    n.connect(bus);
    n.connect(gain(wet)).connect(room);
  }
  // A tap already past stays silent. The last one is the hardest.
  for (const b of plan) if (b.at >= from - 0.3 && from < end) tap(ac, { t: when(b.at), root: b.step[0], K: b.final ? 1 : 0.8, len: 9, out: taps, track });

  // The melody: two saws and a square through a resonant low pass. Each note slides to the next.
  const notes = plan.flatMap(b => b.step[1].map(([s, hz]) => ({ at: b.at + s, hz, on: b.sings })));
  const fall = end - 2.2;
  if (from < fall) {
    const voice = gain(0), lp = ac.createBiquadFilter(), hp = ac.createBiquadFilter(), wail = ac.createOscillator(), depth = gain(0);
    lp.frequency.value = 700;
    lp.Q.value = 6;
    hp.type = 'highpass';
    hp.frequency.value = 260;
    lp.connect(hp).connect(voice).connect(tune);
    wail.frequency.value = 5.1;
    track(wail).connect(depth);
    wail.start(t0);
    const oscs = ([['sawtooth', -7, 0.4], ['sawtooth', 7, 0.4], ['square', 0, 0.16]] as const).map(([type, cents, loud]) => {
      const o = ac.createOscillator();
      o.type = type;
      o.detune.value = cents;
      depth.connect(o.detune);
      track(o).connect(gain(loud)).connect(lp);
      o.start(t0);
      return o;
    });
    // A late start joins the note that sounds.
    const now = Math.max(0, notes.findLastIndex(n => n.at <= from));
    notes.forEach(({ at, hz, on }, i) => {
      if (i < now) return;
      const t = when(at), before = notes[i - 1], next = notes[i + 1]?.at ?? Infinity;
      if (!on) return void voice.gain.setTargetAtTime(0, t, 1.2);
      for (const o of oscs) {
        if (i === now || !before?.on) o.frequency.setValueAtTime(hz, t);
        else {
          o.frequency.setValueAtTime(before.hz, t);
          o.frequency.exponentialRampToValueAtTime(hz, t + SLIDE);
        }
      }
      // Each note opens the filter. The vibrato comes late.
      lp.frequency.setTargetAtTime(2300, t, 0.7);
      lp.frequency.setTargetAtTime(1150, t + 2.4, 1.3);
      depth.gain.setTargetAtTime(3, t, 0.2);
      depth.gain.setTargetAtTime(17, t + SLIDE + 0.5, 0.8);
      voice.gain.setTargetAtTime(0.05, t, 1.3);
      // A long note sinks into the echo.
      if (when(next) > t + 8 && when(fall) > t + 8) voice.gain.setTargetAtTime(0.015, t + 7, 3);
    });
    voice.gain.setTargetAtTime(0, when(fall), 0.9);
  }

  let cut = false;
  return {
    t0, from, cuts,
    // past: the briefing is over. Notes still to come stay silent when Sink cuts it short.
    set(next: ScoreMix, past: boolean) {
      const now = ac.currentTime;
      if (past && !cut) cut = from + now - t0 < end - 0.5;
      part.gain.setTargetAtTime(next.echo, now, 0.05);
      taps.gain.setTargetAtTime(cut ? 0 : next.tap, now, cut ? 0.4 : 0.05);
      tune.gain.setTargetAtTime(cut ? 0 : next.tune, now, cut ? 0.4 : 0.05);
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
