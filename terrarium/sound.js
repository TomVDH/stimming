// Terrarium sound in Web Audio. Muted by default; the kit holds the context.
// Three layers: the mist hiss, drop ticks on the glass, one swell as the green wakes.
// Every node ends by itself, so an idle page runs no audio.

const jit = (k = 0.1) => 1 + (Math.random() * 2 - 1) * k;

/**
 * @param {ReturnType<typeof import('../shared/stim.js').audioKit>} kit
 * @param {() => void} onQuiet Runs when the last node ends.
 */
export function makeSound(kit, onQuiet) {
  /** @type {Set<AudioScheduledSourceNode>} */
  const live = new Set();
  const track = node => {
    live.add(node);
    node.onended = () => { live.delete(node); if (!live.size) onQuiet(); };
  };
  function voice(ac, pan = 0) {
    const g = ac.createGain();
    g.gain.value = 0;
    const p = ac.createStereoPanner();
    p.pan.value = pan;
    g.connect(p).connect(kit.out);
    return g;
  }
  function noise(ac, t) {
    const src = ac.createBufferSource();
    src.buffer = kit.noise;
    src.loop = true;
    src.start(t, Math.random() * 0.9);
    track(src);
    return src;
  }

  // The mist: a soft hiss that holds while the pump is down.
  /** @type {{ src: AudioBufferSourceNode, g: GainNode } | null} */
  let spray = null;
  function hiss(on) {
    const ac = kit.live();
    if (!on) {
      if (!spray) return;
      const t = spray.g.context.currentTime;
      spray.g.gain.cancelScheduledValues(t);
      spray.g.gain.setTargetAtTime(0, t, 0.12);
      spray.src.stop(t + 0.7);
      spray = null;
      return;
    }
    if (spray || !ac || !kit.noise) return;
    const t = ac.currentTime + 0.005;
    const hp = ac.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2200;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 0.7;
    bp.frequency.value = 5200 * jit(0.08);
    const g = voice(ac);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.05, t + 0.09);
    const src = noise(ac, t);
    src.connect(hp).connect(bp).connect(g);
    spray = { src, g };
  }

  // A drop lands on the glass: one short, high, wet tick.
  function tick(delay = 0) {
    const ac = kit.live();
    if (!ac) return;
    const t = ac.currentTime + 0.005 + delay;
    const f = 1900 + 2300 * Math.random();
    const o = ac.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.03);
    const g = voice(ac, (Math.random() * 2 - 1) * 0.6);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.02 * jit(0.5), t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0004, t + 0.05);
    o.connect(g);
    o.start(t);
    o.stop(t + 0.06);
    track(o);
  }
  // The tick loop calls this; k is the spray, 0 to 1.
  let due = 0;
  function patter(dt, k) {
    if (k < 0.05) { due = 0; return; }
    due -= dt;
    if (due > 0) return;
    tick();
    due = (0.05 + Math.random() * 0.22) / k;
  }
  // Reduced motion has no tick loop, so the audio clock places the ticks.
  function burst(seconds) {
    for (let t = 0.05; t < seconds; t += 0.05 + Math.random() * 0.22) tick(t);
  }

  // The green wakes: one faint, airy swell.
  function swell() {
    const ac = kit.live();
    if (!ac || !kit.noise) return;
    const t = ac.currentTime + 0.3;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 0.8;
    bp.frequency.setValueAtTime(600, t);
    bp.frequency.exponentialRampToValueAtTime(1400, t + 4);
    const g = voice(ac);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.03, t + 1.8);
    g.gain.exponentialRampToValueAtTime(0.0004, t + 5.5);
    const src = noise(ac, t);
    src.connect(bp).connect(g);
    src.stop(t + 5.6);
  }

  // A hidden tab or a mute cuts every node at once.
  function quiet() {
    spray = null;
    due = 0;
    for (const n of live) { try { n.stop(); } catch { /* It has not started. */ } }
  }

  return { hiss, patter, burst, swell, quiet, get busy() { return live.size > 0; } };
}
