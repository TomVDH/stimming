// Comet tail sound in Web Audio. Muted by default; the kit holds the context.
// A soft wind rises as the comet swings past the sun.
// A break-up makes a low thump and a crackle.
import type { audioKit } from '../../shared/stim.js';

type AudioKit = ReturnType<typeof audioKit>;

export function makeSound(kit: AudioKit) {
  let wind: { src: AudioBufferSourceNode; bp: BiquadFilterNode; g: GainNode; p: StereoPannerNode } | null = null;

  function makeWind(ac: AudioContext) {
    if (!kit.noise || !kit.out) return null;
    const src = ac.createBufferSource();
    src.buffer = kit.noise;
    src.loop = true;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.4;
    bp.frequency.value = 300;
    const g = ac.createGain();
    g.gain.value = 0;
    const p = ac.createStereoPanner();
    src.connect(bp).connect(g).connect(p).connect(kit.out);
    src.start();
    return { src, bp, g, p };
  }

  // act: the comet's activity, 0 to 3.5. speed: world units per second. pan: -1 to 1.
  function frame(act: number, speed: number, pan: number) {
    const ac = kit.live();
    if (!ac) return;
    wind ||= makeWind(ac);
    if (!wind) return;
    const t = ac.currentTime;
    const level = Math.min(0.5, act * act * 0.05) * Math.min(1, speed * 1.5);
    wind.g.gain.setTargetAtTime(level, t, 0.12);
    wind.bp.frequency.setTargetAtTime(220 + 900 * Math.min(1, speed * 0.8), t, 0.12);
    wind.p.pan.setTargetAtTime(Math.max(-0.8, Math.min(0.8, pan)), t, 0.1);
  }

  function burst(pan: number) {
    const ac = kit.live();
    if (!ac || !kit.out) return;
    const t = ac.currentTime;
    const p = ac.createStereoPanner();
    p.pan.value = Math.max(-0.8, Math.min(0.8, pan));
    p.connect(kit.out);
    // The thump: a sine that falls in pitch.
    const o = ac.createOscillator(), og = ac.createGain();
    o.frequency.setValueAtTime(90, t);
    o.frequency.exponentialRampToValueAtTime(32, t + 0.6);
    og.gain.setValueAtTime(0.7, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    o.connect(og).connect(p);
    o.start(t); o.stop(t + 1);
    // The crackle: noise through a high band, dying over 1.5 s.
    if (kit.noise) {
      const n = ac.createBufferSource(), hp = ac.createBiquadFilter(), ng = ac.createGain();
      n.buffer = kit.noise;
      n.loop = true;
      hp.type = 'highpass';
      hp.frequency.value = 1800;
      ng.gain.setValueAtTime(0.25, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
      n.connect(hp).connect(ng).connect(p);
      n.start(t); n.stop(t + 1.6);
    }
  }

  function quiet() {
    const ac = kit.ac;
    if (wind && ac) wind.g.gain.setTargetAtTime(0, ac.currentTime, 0.05);
  }

  return { frame, burst, quiet };
}
