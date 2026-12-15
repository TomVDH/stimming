// @ts-check
// Sonder: the city's sound, mixed by the height of the view.
// Four recordings loop and cross over; a distant concert drifts in now and then.
// The files decode ahead, once the page is up, so the sound switch finds them ready.
import { audioKit, sound } from '../shared/stim.js';
import { levelsAt } from './mix.js';

// The whole mix stays low; the far night rises a little with the height.
const QUIET = 0.3;
/** Each layer's level. Every one has a Dev row. */
export const MIX = { volume: 0.6, street: 0.7, road: 0.75, night: 0.8, roof: 0.9, concert: 0.55 };
const LOOPS = /** @type {const} */ (['street', 'road', 'night', 'roof']);
/** The city's sound. Call `step` on each frame; it acts four times a second. */
export function makeSound() {
  const kit = audioKit({ gain: 1, noiseSeconds: 0 });
  /** @type {Record<string, { gain: GainNode, pan: StereoPannerNode, tone: BiquadFilterNode, seed: number }>} */
  const layers = {};
  /** @type {AudioBuffer | null} */
  let concert = null;
  let begun = false, asked = false, at = 0, next = 45 + Math.random() * 80, where = 0, playing = null;
  // The files decode at the speakers' own rate, so a buffer is never resampled a second time when it plays.
  const deviceRate = () => { try { const c = new AudioContext(); const r = c.sampleRate; c.close(); return r; } catch { return 48000; } };
  /** @type {Map<string, Promise<AudioBuffer>>} */
  const bank = new Map();
  // An offline context decodes with no sound switched on and no gesture; a buffer plays in any context.
  let offline = null;
  const load = (ac, name) => {
    if (!bank.has(name)) {
      const p = fetch(new URL(`./sound/${name}.mp3`, import.meta.url)).then(r => { if (!r.ok) throw new Error(name); return r.arrayBuffer(); }).then(b => (ac ?? (offline ??= new OfflineAudioContext(2, 1, deviceRate()))).decodeAudioData(b));
      bank.set(name, p);
      p.catch(() => bank.delete(name));
    }
    return bank.get(name);
  };
  const layer = (ac, name) => {
    const gain = ac.createGain(), pan = ac.createStereoPanner(), tone = ac.createBiquadFilter();
    gain.gain.value = 0;
    tone.type = 'lowpass';
    tone.frequency.value = 9000;
    tone.connect(pan).connect(gain).connect(/** @type {GainNode} */ (kit.out));
    return (layers[name] = { gain, pan, tone, seed: Math.random() * 100 });
  };
  const begin = ac => {
    begun = true;
    for (const name of LOOPS) load(ac, name).then(buffer => {
      const s = ac.createBufferSource();
      s.buffer = buffer;
      s.loop = true;
      // A small change of speed keeps the loops from ever lining up again.
      s.playbackRate.value = 0.97 + Math.random() * 0.06;
      s.connect(layer(ac, name).tone);
      s.start(0, Math.random() * buffer.duration);
    }).catch(() => {});
  };
  // The concert file loads when its show draws near.
  const askConcert = ac => {
    asked = true;
    load(ac, 'concert').then(b => { concert = b; layer(ac, 'concert'); }).catch(() => {});
  };
  return {
    /** Fetches and decodes every file now, in the background, one after another. */
    async preload() {
      for (const name of [...LOOPS, 'concert']) { try { await load(null, name); } catch { /* the sound will try again when it goes on */ } }
    },
    /**
     * @param {number} t The toy's clock, in seconds.
     * @param {{ h: number, late: number, yaw: number }} v Height 0 to 1, night 0 to 1, the view's turn in radians.
     */
    step(t, { h, late, yaw }) {
      if (!sound.on || t - at < 0.25 && t >= at) return;
      const dt = Math.min(1, Math.max(0, t - at));
      at = t;
      const ac = kit.live();
      if (!ac || !kit.out) return;
      if (!begun) begin(ac);
      const now = ac.currentTime, lv = levelsAt(h, late);
      for (const name of LOOPS) {
        const l = layers[name];
        if (!l) continue;
        // Each layer swells and thins on its own slow waves.
        const drift = 0.72 + 0.2 * Math.sin(t * 0.043 + l.seed) + 0.12 * Math.sin(t * 0.107 + l.seed * 2.3);
        l.gain.gain.setTargetAtTime(lv[name] * MIX[name] * MIX.volume * QUIET * (name === 'night' ? 1 + 0.8 * Math.min(1, h) : 1) * drift, now, 1.4);
        l.pan.pan.setTargetAtTime(0.35 * Math.sin(yaw + l.seed), now, 0.6);
        // Height takes the edge off the near sounds.
        l.tone.frequency.setTargetAtTime(name === 'street' || name === 'road' ? 9000 - 6200 * Math.min(1, h) : 7500, now, 1);
      }
      if (!playing) next -= dt;
      if (!asked && next < 20) askConcert(ac);
      const c = layers.concert;
      if (!c || !concert) return;
      // The concert stands at one place in the city for one show.
      c.gain.gain.setTargetAtTime((0.45 + 0.55 * Math.min(1, h)) * MIX.concert * MIX.volume * QUIET * (1 + 0.5 * Math.min(1, h)), now, 2);
      c.pan.pan.setTargetAtTime(0.8 * Math.sin(where + yaw), now, 0.6);
      c.tone.frequency.setTargetAtTime(1500 + 1800 * Math.min(1, h), now, 2);
      if (playing || next > 0) return;
      // No band plays at 3 a.m.
      if (late > 0.85) { next = 60; return; }
      where = Math.random() * Math.PI * 2;
      const s = playing = ac.createBufferSource();
      s.buffer = concert;
      s.connect(c.tone);
      s.onended = () => { playing = null; next = 180 + Math.random() * 300; };
      s.start();
    },
    /** Stops the sound while the page is hidden, and brings it back. */
    show(on) { if (!kit.ac || !sound.on) return; if (on) kit.wake(); else kit.ac.suspend().catch(() => {}); },
  };
}
