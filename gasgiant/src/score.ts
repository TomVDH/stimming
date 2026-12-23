// The briefing's ambience: the creepy echo, and a synth on the first shot and the storm.
// echo.mp3 rings on D at its recorded speed, so D sets the key.
import { CUTS, startOf } from './brief.js';

const END = CUTS.reduce((a, c) => a + c.secs, 0);
// Copies of the echo: speed, level, side, seconds a swell, start in the take.
// Two octaves down, an octave down, as recorded, a fifth up, an octave up.
// A swell below 0 starts by sinking, so the copies take turns.
const VEILS = [[0.25, 0.12, 0.2, 31, 1], [0.5, 0.21, -0.15, 23, 2], [1, 0.14, -0.6, -17, 4], [1.4983, 0.05, 0.65, 19, 11], [2, 0.05, 0.5, -19, 16]];
const PITCH = 293.66;
// The first cut bellows two octaves lower. It climbs into D from a third below, then sinks a fourth.
const LOW = PITCH / 4, NOTE = CUTS[0].secs, RISE = 3.2, SINK = 4.5;
// Taps on the cuts: start, pitch, level, seconds of ring, the filter's peak.
const TAPS = [
  [startOf('storm'), PITCH / 4, 0.17, 1.9, 900],
];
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

/** Plays the ambience into `out` from a point in the briefing, in seconds. Past the briefing the echo plays alone, with no end. */
export function playScore(ac: BaseAudioContext, out: AudioNode, start: number, level: number, synth: number, echo: AudioBuffer) {
  const from = Math.min(start, END);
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

  // Three saws and a square through a resonant low pass. A late start joins the note.
  const lead = gain(synth);
  lead.connect(bus);
  lead.connect(gain(1.2)).connect(room);
  if (from < NOTE) {
    const lp = ac.createBiquadFilter(), voice = gain(0), wail = ac.createOscillator(), depth = gain(0);
    const t = t0, up = when(RISE), down = when(NOTE - SINK), off = when(NOTE);
    lp.frequency.value = 70;
    lp.Q.value = 7;
    lp.connect(voice).connect(lead);
    // A slow shudder, not a vibrato.
    wail.frequency.value = 1.3;
    track(wail).connect(depth);
    for (const [type, ratio, cents, loud] of [['sawtooth', 1, -11, 0.36], ['sawtooth', 1, 11, 0.36], ['sawtooth', 0.5, 4, 0.2], ['square', 0.5, 0, 0.08]] as const) {
      const o = ac.createOscillator();
      o.type = type;
      o.detune.value = cents;
      depth.connect(o.detune);
      o.frequency.setValueAtTime(LOW * ratio * (from < RISE ? 2 ** (-3 / 12) : 1), t);
      o.frequency.exponentialRampToValueAtTime(LOW * ratio, Math.max(up, t + 0.01));
      o.frequency.setValueAtTime(LOW * ratio, Math.max(down, up, t + 0.02));
      o.frequency.exponentialRampToValueAtTime(LOW * ratio * 2 ** (-5 / 12), off + 2);
      track(o).connect(gain(loud)).connect(lp);
      o.start(t);
      o.stop(off + 9);
    }
    wail.start(t);
    wail.stop(off + 9);
    // The throat opens slowly on the way up and shuts as the note sinks.
    lp.frequency.setTargetAtTime(760, t + 0.4, 1.5);
    lp.frequency.setTargetAtTime(110, Math.max(down, t + 0.5), 1.8);
    depth.gain.setTargetAtTime(22, t + 1.5, 1.4);
    voice.gain.setTargetAtTime(0.14, t, 1.3);
    voice.gain.setTargetAtTime(0, Math.max(off - 1, t + 0.05), 1.4);
  }
  for (const [at, pitch, loud, ring, peak] of TAPS) {
    if (from > at + 0.1) continue;
    const t = when(at), lp = ac.createBiquadFilter(), voice = gain(0);
    lp.Q.value = 2.5;
    lp.connect(voice).connect(lead);
    // The filter snaps open and closes over the ring, as on a struck string.
    lp.frequency.setValueAtTime(peak, t);
    lp.frequency.setTargetAtTime(pitch * 1.2, t + 0.02, ring * 0.4);
    voice.gain.setValueAtTime(0, t);
    voice.gain.linearRampToValueAtTime(loud, t + 0.012);
    voice.gain.setTargetAtTime(0, t + 0.03, ring);
    for (const [type, ratio, cents, share] of [['sawtooth', 1, -7, 0.36], ['sawtooth', 1, 7, 0.36], ['triangle', 0.5, 0, 0.5]] as const) {
      const o = ac.createOscillator();
      o.type = type;
      o.detune.value = cents;
      o.frequency.value = pitch * ratio;
      track(o).connect(gain(share)).connect(lp);
      o.start(t);
      o.stop(t + 7 * ring);
    }
  }

  let free = false;
  return {
    t0, from,
    // past: the briefing is over. Notes still to come stay silent when Sink cuts it short.
    set(next: number, nextSynth: number, past: boolean) {
      const now = ac.currentTime;
      if (past && !free) free = from + now - t0 < END - 0.5;
      part.gain.setTargetAtTime(next, now, 0.05);
      lead.gain.setTargetAtTime(free ? 0 : nextSynth, now, free ? 0.4 : 0.05);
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
