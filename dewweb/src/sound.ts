// Dew web sound in Web Audio. Muted by default; the kit holds the context.
// A pluck is a soft, short silk string; a falling drop that hits another plinks.

import type { audioKit } from '../../shared/stim.js';

type Kit = ReturnType<typeof audioKit>;

const jit = (k = 0.1) => 1 + (Math.random() * 2 - 1) * k;
// A minor pentatonic from A2, over two octaves: long silk low, short silk high.
const STEPS = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24];
// Plinks closer than this merge into one.
const PLINK_GAP = 0.035;
// The most voices at once.
const MAXV = 14;

export function makeSound(kit: Kit) {
  const live = new Set<AudioScheduledSourceNode>();
  let lastPlink = 0;

  function track(n: AudioScheduledSourceNode) {
    live.add(n);
    n.onended = () => live.delete(n);
  }
  function out(ac: AudioContext, gain: number, pan: number) {
    const g = ac.createGain();
    g.gain.value = gain;
    const p = ac.createStereoPanner();
    p.pan.value = Math.max(-0.85, Math.min(0.85, pan));
    g.connect(p).connect(kit.out!);
    return g;
  }

  // Karplus-Strong: a delay loop with an averaging filter, rendered ahead.
  function string(ac: AudioContext, f: number, t60: number) {
    const sr = ac.sampleRate, len = Math.floor(sr * t60 * 1.2);
    const N = Math.max(2, Math.round(sr / f)), line = new Float32Array(N);
    // A soft pluck: smoothed noise, so silk sounds muffled.
    let s = 0;
    for (let i = 0; i < N; i++) { s += (Math.random() * 2 - 1 - s) * 0.35; line[i] = s; }
    const rho = 10 ** (-3 / (t60 * f)), buf = ac.createBuffer(1, len, sr), d = buf.getChannelData(0);
    const fade = Math.floor(sr * 0.06);
    let idx = 0, prev = 0, hx = 0, hy = 0;
    for (let n = 0; n < len; n++) {
      const x = line[idx], y = rho * 0.5 * (x + prev);
      prev = x; line[idx] = y;
      if (++idx === N) idx = 0;
      // A DC blocker keeps the output centred.
      hy = x - hx + 0.995 * hy; hx = x;
      d[n] = hy * (n > len - fade ? (len - n) / fade : 1);
    }
    return buf;
  }

  // One pluck. pitch: 0 long silk to 1 short silk; level 0 to 1; pan -1 to 1.
  function pluck(pitch: number, level: number, pan: number) {
    const ac = kit.live();
    if (!ac || live.size >= MAXV) return;
    const step = STEPS[Math.round(Math.max(0, Math.min(1, pitch)) * (STEPS.length - 1))];
    const f = 110 * 2 ** (step / 12) * jit(0.006);
    const src = ac.createBufferSource();
    src.buffer = string(ac, f, 0.9 * jit(0.15));
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = f * 6;
    src.connect(lp).connect(out(ac, 0.5 * level, pan));
    src.start(ac.currentTime + 0.005);
    track(src);
  }

  // One plink: a small resonant bubble, its pitch falling. r: drop radius in world units.
  function plink(r: number, pan: number) {
    const ac = kit.live();
    if (!ac || live.size >= MAXV) return;
    const now = ac.currentTime;
    if (now - lastPlink < PLINK_GAP) return;
    lastPlink = now;
    // Bigger drops ring lower.
    const f0 = Math.min(3600, Math.max(900, 26 / r)) * jit(0.08);
    const o = ac.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(f0, now);
    o.frequency.exponentialRampToValueAtTime(f0 * 0.55, now + 0.05);
    const g = ac.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(1, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    o.connect(g).connect(out(ac, 0.08 * jit(0.3), pan));
    o.start(now);
    o.stop(now + 0.09);
    track(o);
  }

  // Stops every voice that still rings.
  function quiet() {
    for (const n of live) { try { n.stop(); } catch { /* not started */ } }
    live.clear();
  }

  return { pluck, plink, quiet, get busy() { return live.size > 0; } };
}

