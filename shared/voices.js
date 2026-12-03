// @ts-check
// Web Audio voice helpers built on audioKit().
// It imports nothing so raw, three.js, and 2D toys reuse it.

/**
 * Adds symmetric random spread round a base value.
 * @param {number} value
 * @param {number} [spread] Fractional half-width round value.
 * @returns {number}
 */
export function jit(value, spread = 0.08) {
  return value * (1 + (Math.random() * 2 - 1) * spread);
}

/**
 * Maps a speed or force to a clamped 0..1 gain level.
 * @param {number} speed
 * @param {number} [lo]
 * @param {number} [hi]
 * @returns {number}
 */
export function level(speed, lo = 0, hi = 1) {
  return Math.min(1, Math.max(0, (speed - lo) / Math.max(1e-6, hi - lo)));
}

/**
 * Lazily builds Tone.js voices once kit.tone() unlocks.
 * Resets on null so a call before gesture unlock retries later.
 * @template T
 * @param {{ tone: () => Promise<any> }} kit
 * @param {(Tone: any) => T | Promise<T>} build
 * @returns {() => Promise<T | null>}
 */
export function toneVoices(kit, build) {
  /** @type {Promise<T | null> | null} */
  let pending = null;
  return () => (pending ??= Promise.resolve(kit.tone()).then(T => {
    if (!T) {
      pending = null;
      return null;
    }
    return build(T);
  }).catch(() => {
    pending = null;
    return null;
  }));
}

/**
 * @typedef {object} AudioKitLike
 * @property {AudioContext | null} ac
 * @property {GainNode | null} out
 * @property {AudioBuffer | null} noise
 * @property {() => AudioContext | null} live
 * @property {(isIdle?: () => boolean) => void} [rest]
 * @property {() => Promise<any>} tone
 */

/**
 * Creates a tracked voice pool on top of audioKit().
 * Enforces polyphony limits and notifies kit.rest() once voices finish.
 * @param {AudioKitLike} kit
 * @param {{ maxVoices?: number }} [opts]
 */
export function createVoices(kit, { maxVoices = 24 } = {}) {
  /** @type {Set<{ end: number, kind: string, nodes: any[] }>} */
  const active = new Set();

  const drop = (/** @type {{ end: number, kind: string, nodes: any[] }} */ entry) => {
    for (const n of entry.nodes) {
      try { n.stop?.(); } catch { /* already stopped */ }
      try { n.disconnect?.(); } catch { /* already disconnected */ }
    }
    active.delete(entry);
  };

  /** Removes finished voices and disconnects their graph nodes. */
  const prune = () => {
    const now = kit.ac?.currentTime ?? 0;
    for (const entry of active) {
      if (entry.end <= now) drop(entry);
    }
  };

  /**
   * Reports whether any tracked voice is still playing.
   * @returns {boolean}
   */
  const pending = () => {
    prune();
    return active.size > 0;
  };

  /**
   * Counts active voices, optionally filtered by kind.
   * @param {string} [kind]
   * @returns {number}
   */
  const count = kind => {
    prune();
    if (!kind) return active.size;
    let n = 0;
    for (const entry of active) if (entry.kind === kind) n++;
    return n;
  };

  /**
   * Registers nodes until end time and evicts oldest voices past maxVoices.
   * @param {number} end AudioContext time in seconds.
   * @param {string} kind
   * @param {...any} nodes
   */
  const track = (end, kind, ...nodes) => {
    prune();
    while (active.size >= maxVoices) {
      const oldest = active.values().next().value;
      if (!oldest) break;
      drop(oldest);
    }
    active.add({ end, kind, nodes });
    kit.rest?.(() => !pending());
  };

  /**
   * Builds a gain and optional stereo panner feeding kit.out.
   * @param {number} [pan] Stereo pan in -1..1.
   * @param {number} [gain] Initial linear gain.
   */
  const bus = (pan = 0, gain = 1) => {
    const ac = kit.live();
    if (!ac || !kit.out) return null;
    const g = ac.createGain();
    g.gain.value = gain;
    if (typeof ac.createStereoPanner === 'function') {
      const p = ac.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p);
      p.connect(kit.out);
      return { in: g, out: p, gain: g, panner: p, nodes: [g, p] };
    }
    g.connect(kit.out);
    return { in: g, out: g, gain: g, panner: null, nodes: [g] };
  };

  /**
   * Plays a filtered white-noise burst with exponential decay.
   * @param {object} [opts]
   * @param {number} [opts.freq]
   * @param {number | null} [opts.freqEnd]
   * @param {number} [opts.q]
   * @param {BiquadFilterType} [opts.type]
   * @param {number} [opts.dur]
   * @param {number} [opts.attack]
   * @param {number} [opts.gain]
   * @param {number} [opts.pan]
   * @param {number} [opts.rate]
   * @param {string} [opts.kind]
   * @param {number} [opts.delay]
   */
  const burst = ({
    freq = 1200,
    freqEnd = null,
    q = 1.2,
    type = 'bandpass',
    dur = 0.12,
    attack = 0.004,
    gain = 0.25,
    pan = 0,
    rate = 1,
    kind = 'burst',
    delay = 0,
  } = {}) => {
    const ac = kit.live();
    if (!ac || !kit.noise || !kit.out) return null;
    const t0 = ac.currentTime + Math.max(0, delay);
    const len = Math.max(0.01, dur);
    const end = t0 + len;
    const b = bus(pan, 0);
    if (!b) return null;
    const src = ac.createBufferSource();
    src.buffer = kit.noise;
    src.loop = true;
    src.playbackRate.value = rate;
    const filter = ac.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (freqEnd != null) filter.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), end);
    const atk = Math.min(attack, len * 0.5);
    b.gain.gain.setValueAtTime(0.0001, t0);
    b.gain.gain.linearRampToValueAtTime(Math.max(0.0001, gain), t0 + atk);
    b.gain.gain.exponentialRampToValueAtTime(0.0001, end);
    src.connect(filter);
    filter.connect(b.in);
    const offset = Math.random() * Math.max(0.01, kit.noise.duration || 1);
    src.start(t0, offset);
    src.stop(end + 0.01);
    track(end + 0.02, kind, src, filter, ...b.nodes);
    return { src, filter, gain: b.gain, end };
  };

  /**
   * Plays a pitched oscillator tone with attack and exponential decay.
   * @param {object} [opts]
   * @param {OscillatorType} [opts.type]
   * @param {number} [opts.freq]
   * @param {number | null} [opts.freqEnd]
   * @param {number} [opts.dur]
   * @param {number} [opts.attack]
   * @param {number} [opts.gain]
   * @param {number} [opts.pan]
   * @param {string} [opts.kind]
   * @param {number} [opts.delay]
   */
  const osc = ({
    type = 'sine',
    freq = 440,
    freqEnd = null,
    dur = 0.2,
    attack = 0.005,
    gain = 0.2,
    pan = 0,
    kind = 'osc',
    delay = 0,
  } = {}) => {
    const ac = kit.live();
    if (!ac || !kit.out) return null;
    const t0 = ac.currentTime + Math.max(0, delay);
    const len = Math.max(0.01, dur);
    const end = t0 + len;
    const b = bus(pan, 0);
    if (!b) return null;
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (freqEnd != null) o.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), end);
    const atk = Math.min(attack, len * 0.5);
    b.gain.gain.setValueAtTime(0.0001, t0);
    b.gain.gain.linearRampToValueAtTime(Math.max(0.0001, gain), t0 + atk);
    b.gain.gain.exponentialRampToValueAtTime(0.0001, end);
    o.connect(b.in);
    o.start(t0);
    o.stop(end + 0.01);
    track(end + 0.02, kind, o, ...b.nodes);
    return { osc: o, gain: b.gain, end };
  };

  /** Stops and disconnects all active tracked voices at once. */
  const stopAll = () => {
    for (const entry of [...active]) drop(entry);
    kit.rest?.(() => true);
  };

  return {
    track,
    prune,
    pending,
    count,
    bus,
    burst,
    osc,
    stopAll,
    jit,
    level,
    /** @template T @param {(Tone: any) => T | Promise<T>} build */
    toneVoices: build => toneVoices(kit, build),
  };
}
