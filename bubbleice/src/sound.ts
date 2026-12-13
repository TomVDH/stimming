// Bubble ice sound in Web Audio. Muted by default; the kit holds the context.
// Lake ice sings: a crack rings as a falling chirp, then a deep boom rolls.
// The tick, chirp and boom come from Ice breach's crack.

import { sound, type audioKit } from '../../shared/stim.js';

type Kit = ReturnType<typeof audioKit>;
type Src = AudioScheduledSourceNode;

const jit = (v: number, k: number) => v * (1 + (Math.random() * 2 - 1) * k);

export function makeSound(kit: Kit) {
  // Every scheduled source, so mute and a hidden tab can stop them.
  const pending = new Set<Src>();
  let restT = 0;
  const live = () => (sound.on ? kit.live() : null);
  const gain = (ac: AudioContext, g = 0) => { const n = ac.createGain(); n.gain.value = g; return n; };
  const filt = (ac: AudioContext, type: BiquadFilterType, f: number, q = 0.7) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
  const pan = (ac: AudioContext, x: number) => { const p = ac.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, x)); if (kit.out) p.connect(kit.out); return p; };
  function track(src: Src, tail: AudioNode) {
    pending.add(src);
    src.onended = () => { pending.delete(src); tail.disconnect(); };
  }
  function noise(ac: AudioContext, x: number, o: { at?: number; chain: BiquadFilterNode[]; level: number; attack?: number; hold?: number; decay: number }) {
    if (!kit.noise) return;
    const { at = 0, attack = 0.01, hold = 0 } = o;
    const t = ac.currentTime + at, s = ac.createBufferSource(), g = gain(ac), p = pan(ac, x);
    s.buffer = kit.noise; s.loop = true;
    let n: AudioNode = s;
    o.chain.forEach(f => { n.connect(f); n = f; });
    n.connect(g).connect(p);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(o.level, t + attack);
    g.gain.setValueAtTime(o.level, t + attack + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + o.decay);
    s.start(t, Math.random() * 0.5);
    s.stop(t + attack + hold + o.decay + 0.05);
    track(s, p);
  }
  function tone(ac: AudioContext, x: number, o: { at?: number; f0: number; f1: number; level: number; decay: number; type?: OscillatorType; attack?: number; glide?: number }) {
    const { at = 0, type = 'sine', attack = 0.004, glide = o.decay } = o;
    const t = ac.currentTime + at, osc = ac.createOscillator(), g = gain(ac), p = pan(ac, x);
    osc.type = type;
    osc.frequency.setValueAtTime(o.f0, t);
    osc.frequency.exponentialRampToValueAtTime(o.f1, t + glide);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(o.level, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.decay);
    osc.connect(g).connect(p);
    osc.start(t); osc.stop(t + o.decay + 0.05);
    track(osc, p);
  }

  return {
    // One crack. k: strength 0 to 1. x: pan. thick: ice in metres.
    // Thick ice booms lower, and its song runs longer.
    crack(k: number, x: number, thick: number) {
      const ac = live(); if (!ac) return;
      const low = 1 / (0.6 + thick);
      noise(ac, x, { chain: [filt(ac, 'highpass', 2200)], level: 0.3 * k, attack: 0.001, decay: 0.03 });
      // The song: the slab carries high notes first, so the pitch falls.
      tone(ac, x, { at: 0.004, f0: jit(5200, 0.2), f1: jit(380, 0.2) * low, level: 0.1 * k, decay: jit(0.5, 0.3) + thick * 0.4, glide: 0.3 + thick * 0.3 });
      tone(ac, x, { at: 0.03, f0: jit(2600, 0.2), f1: jit(200, 0.2) * low, level: 0.07 * k, decay: jit(0.7, 0.3) + thick * 0.5, glide: 0.45 + thick * 0.3 });
      // Echoes off the far shore come back as a second, softer song.
      tone(ac, -x, { at: jit(0.35, 0.3), f0: jit(3800, 0.2), f1: jit(300, 0.2) * low, level: 0.035 * k, decay: 0.8, glide: 0.5 });
      // The boom: the whole sheet flexes.
      tone(ac, x * 0.5, { at: 0.02, f0: jit(70, 0.15) * low * 1.4, f1: 26, level: 0.55 * k, decay: 1.4 + thick, attack: 0.02 });
      noise(ac, x * 0.5, { chain: [filt(ac, 'lowpass', 260, 0.8)], level: 0.3 * k, attack: 0.01, hold: 0.1, decay: 1.2 + thick });
    },
    get busy() { return pending.size > 0; },
    // The context sleeps only after the last late sound has played.
    rest() {
      clearTimeout(restT);
      const tryRest = () => { if (pending.size) restT = window.setTimeout(tryRest, 500); else kit.rest(() => pending.size === 0); };
      tryRest();
    },
    hide() {
      clearTimeout(restT);
      for (const s of pending) { try { s.stop(); } catch { /* not started */ } }
      pending.clear();
      kit.ac?.suspend()?.catch(() => {});
    },
  };
}
