// The briefing's ambience: the creepy echo, and a synth note on the third cut.
// echo.mp3 rings on D at its recorded speed, so D sets the key.
import { CUTS } from './brief.js';

const END = CUTS.reduce((a, c) => a + c.secs, 0);
// Copies of the echo: speed, level, side, seconds a swell, start in the take.
// An octave down, as recorded, a fifth up, an octave up, two octaves up.
// A swell below 0 starts by sinking, so the copies take turns.
const VEILS = [[0.5, 0.18, -0.15, 23, 2], [1, 0.17, -0.6, -17, 4], [1.4983, 0.08, 0.65, 13, 11], [2, 0.11, 0.5, -19, 16], [4, 0.05, -0.7, 11, 21]];
const FALL = END - 2.6;
// The synth holds D under the third cut, then sinks a semitone as it goes.
const THIRD = CUTS[0].secs + CUTS[1].secs, NOTE = CUTS[2].secs, PITCH = 293.66;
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

/** Plays the ambience into `out` from a point in the briefing, in seconds. */
export function playScore(ac: BaseAudioContext, out: AudioNode, from: number, level: number, synth: number, echo: AudioBuffer) {
  const t0 = ac.currentTime + 0.03;
  const when = (s: number) => t0 + Math.max(0, s - from);
  const gain = (g: number) => { const n = ac.createGain(); n.gain.value = g; return n; };
  const srcs: AudioScheduledSourceNode[] = [];
  const track = <T extends AudioScheduledSourceNode>(n: T) => { srcs.push(n); return n; };
  const bus = gain(0), room = ac.createConvolver();
  room.buffer = hall(ac);
  room.connect(bus);
  bus.connect(out);
  bus.gain.setTargetAtTime(1, t0, 0.25);
  const veil = gain(0), part = gain(level);
  veil.connect(part).connect(bus);
  part.connect(gain(1.1)).connect(room);

  // Each copy swells and crosses the field at its own pace, so no two bars match.
  veil.gain.setTargetAtTime(1, t0, 1.6);
  veil.gain.setTargetAtTime(0, when(FALL), 0.9);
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

  // Three saws and a square through a resonant low pass. A note already under way stays silent.
  const lead = gain(synth);
  lead.connect(bus);
  lead.connect(gain(1.2)).connect(room);
  if (from < THIRD + 0.5) {
    const lp = ac.createBiquadFilter(), voice = gain(0), wail = ac.createOscillator(), depth = gain(0);
    const t = when(THIRD), off = t + NOTE;
    lp.frequency.value = 320;
    lp.Q.value = 4;
    lp.connect(voice).connect(lead);
    wail.frequency.value = 4.8;
    track(wail).connect(depth);
    for (const [type, ratio, cents, loud] of [['sawtooth', 1, -8, 0.36], ['sawtooth', 1, 8, 0.36], ['sawtooth', 0.5, 3, 0.3], ['square', 0.5, 0, 0.12]] as const) {
      const o = ac.createOscillator();
      o.type = type;
      o.detune.value = cents;
      depth.connect(o.detune);
      o.frequency.setValueAtTime(PITCH * ratio, t);
      o.frequency.setValueAtTime(PITCH * ratio, off - 0.4);
      o.frequency.exponentialRampToValueAtTime(PITCH * ratio * 2 ** (-1 / 12), off + 1.4);
      track(o).connect(gain(loud)).connect(lp);
      o.start(t);
      o.stop(off + 7);
    }
    wail.start(t);
    wail.stop(off + 7);
    // The filter opens over the shot. The vibrato comes late.
    lp.frequency.setTargetAtTime(1700, t + 0.2, 1.7);
    lp.frequency.setTargetAtTime(420, off - 0.3, 0.9);
    depth.gain.setTargetAtTime(13, t + 2, 0.9);
    voice.gain.setTargetAtTime(0.055, t, 0.7);
    voice.gain.setTargetAtTime(0, off - 0.2, 0.8);
  }

  return {
    t0, from,
    set(next: number, nextSynth: number) {
      part.gain.setTargetAtTime(next, ac.currentTime, 0.05);
      lead.gain.setTargetAtTime(nextSynth, ac.currentTime, 0.05);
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
