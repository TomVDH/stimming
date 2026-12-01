// Beiaard: the bell voice. One strike is five sine partials on the audio clock.
import { PARTS, freq, partialDecay } from './notes.js';

// The oldest voice goes when the tower holds this many.
const MAX_VOICES = 32;
const ATTACK = 0.003;

/** @param {ReturnType<typeof import('../shared/stim.js').audioKit>} kit */
export function bellVoice(kit) {
  /** @type {{ oscs: OscillatorNode[], bus: GainNode, end: number }[]} */
  const voices = [];

  function drop(v, ac, fade) {
    const k = voices.indexOf(v);
    if (k >= 0) voices.splice(k, 1);
    const t = ac.currentTime;
    // A short fade stops the click of a cut sine.
    try {
      v.bus.gain.cancelScheduledValues(t);
      v.bus.gain.setTargetAtTime(0, t, fade / 4);
      for (const o of v.oscs) o.stop(t + fade);
    } catch { /* the voice already ended */ }
  }

  // force runs 0 to 1. A muted or sleeping page returns 0 and plays nothing.
  function strike(i, force = 0.7) {
    const ac = kit.live();
    if (!ac || !kit.out) return 0;
    while (voices.length >= MAX_VOICES) drop(voices[0], ac, 0.04);
    const t = ac.currentTime, f = freq(i);
    const bus = ac.createGain();
    bus.gain.value = 0.16 * (0.25 + 0.75 * force);
    bus.connect(kit.out);
    const v = { oscs: [], bus, end: t + partialDecay(i, 0) + 0.05 };
    PARTS.forEach((p, n) => {
      const o = ac.createOscillator(), e = ac.createGain();
      const dk = partialDecay(i, n);
      o.frequency.value = f * p.ratio;
      // A hard strike wakes the upper partials more than the hum.
      const level = p.level * (n === 0 ? 1 : 0.6 + 0.4 * force);
      e.gain.setValueAtTime(0, t);
      e.gain.linearRampToValueAtTime(level, t + ATTACK);
      e.gain.exponentialRampToValueAtTime(0.0001, t + dk);
      o.connect(e).connect(bus);
      o.start(t);
      o.stop(t + dk + 0.05);
      v.oscs.push(o);
    });
    // The hum ends last; then the voice leaves the graph.
    v.oscs[0].onended = () => {
      const k = voices.indexOf(v);
      if (k >= 0) voices.splice(k, 1);
      bus.disconnect();
    };
    voices.push(v);
    return v.end - t;
  }

  // A hidden tab keeps no sound waiting.
  function hush() {
    const ac = kit.ac;
    if (!ac) { voices.length = 0; return; }
    for (const v of [...voices]) drop(v, ac, 0.05);
  }

  return {
    strike, hush,
    busy: () => voices.length > 0,
    // Seconds until the last voice ends.
    tail: () => {
      const ac = kit.ac;
      return ac ? voices.reduce((m, v) => Math.max(m, v.end - ac.currentTime), 0) : 0;
    },
  };
}
