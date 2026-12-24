// The briefing's ambience: the creepy echo, alone.
// echo.mp3 rings on D at its recorded speed, so D sets the key.
import { INTRO } from './brief.js';
import { MUSIC } from './words.js';

const END = INTRO.reduce((a, c) => a + c.secs, 0);
// Copies of the echo: speed, level, side, seconds a swell, start in the take.
// Two octaves down, an octave down, as recorded, a fifth up, an octave up.
// A swell below 0 starts by sinking, so the copies take turns.
const VEILS = [[0.25, 0.12, 0.2, 31, 1], [0.5, 0.21, -0.15, 23, 2], [1, 0.14, -0.6, -17, 4], [1.4983, 0.05, 0.65, 19, 11], [2, 0.05, 0.5, -19, 16]];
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
export function playScore(ac: BaseAudioContext, out: AudioNode, start: number, level: number, echo: AudioBuffer) {
  const from = Math.min(start, END);
  const t0 = ac.currentTime + 0.03;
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

  return {
    t0, from,
    set(next: number) { part.gain.setTargetAtTime(next, ac.currentTime, 0.05); },
    stop(fade: number) {
      const t = ac.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setTargetAtTime(0, t, fade);
      for (const s of srcs) s.stop(t + 6 * fade);
      setTimeout(() => bus.disconnect(), 6000 * fade + 200);
    },
  };
}
