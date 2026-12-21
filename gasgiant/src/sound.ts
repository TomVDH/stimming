// Gas giant dive sound: wind, hull vibration, rattles and distant thunder.
// Sound in hydrogen at 5 bar runs at about 1.2 km/s, so thunder comes slowly.
// Raw Web Audio on the shared kit; muted until the toy's sound is on.
import { sound } from '../../shared/stim.js';
import type { audioKit } from '../../shared/stim.js';

export const C_SOUND = 1.2;
const jit = (v: number, k: number) => v * (1 + (Math.random() * 2 - 1) * k);

type Kit = ReturnType<typeof audioKit>;
interface Bed { s: AudioBufferSourceNode; o: OscillatorNode; lp: BiquadFilterNode; bp: BiquadFilterNode; gW: GainNode; gO: GainNode; vibration: GainNode; out: GainNode }

// A loose fitting rebounds against its seat with diminishing force.
function fitting(ac: AudioContext, heavy: boolean) {
  const rate = ac.sampleRate;
  const buffer = ac.createBuffer(1, Math.ceil(rate * 0.32), rate);
  const data = buffer.getChannelData(0);
  const modes = heavy ? [144, 293, 641, 1130, 1950] : [790, 1480, 2340, 3380, 4610];
  const hits = 3 + Math.floor(Math.random() * 4);
  let at = 0, gap = jit(heavy ? 0.044 : 0.027, 0.25);
  for (let hit = 0; hit < hits; hit++) {
    const strength = jit(0.78 ** hit, 0.22);
    const start = Math.round(at * rate);
    // A short scrape excites the ringing metal.
    const contact = (heavy ? 0.006 : 0.003) * rate;
    for (let i = 0; i < contact && start + i < data.length; i++) {
      data[start + i] += strength * (Math.random() - 0.5) * (1 - i / contact);
    }
    for (const f of modes) {
      const step = 2 * Math.PI * jit(f, 0.025) / rate;
      const decay = jit(heavy ? 0.026 : 0.012, 0.35) / (1 + f / 2400);
      const fade = Math.exp(-1 / (rate * decay));
      let amp = strength * jit(0.22, 0.4);
      for (let i = 0; start + i < data.length && amp > 0.0001; i++) {
        data[start + i] += amp * Math.sin(step * i);
        amp *= fade;
      }
    }
    at += gap;
    gap *= jit(0.77, 0.2);
  }
  // The liner absorbs the highest frequencies before they reach the seat.
  const k = 1 - Math.exp(-2 * Math.PI * (heavy ? 1430 : 2380) / rate);
  let body = 0, seat = 0;
  for (let i = 0; i < data.length; i++) {
    body += k * (data[i] - body);
    seat += k * (body - seat);
    data[i] = seat;
  }
  return buffer;
}

export function diveSound(kit: Kit) {
  const pending = new Set<AudioBufferSourceNode>();
  let bed: Bed | null = null, buffT = 0, nextRattle = 0;
  const fittings: AudioBuffer[][] = [[], []];
  const live = () => (sound.on ? kit.live() : null);
  const gain = (ac: AudioContext, g = 0) => { const n = ac.createGain(); n.gain.value = g; return n; };
  const filt = (ac: AudioContext, type: BiquadFilterType, f: number, q = 0.7) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
  function track(src: AudioBufferSourceNode, tail: AudioNode) {
    pending.add(src);
    src.onended = () => { pending.delete(src); tail.disconnect(); };
  }
  // ShipEffectsContinued layers small rattles before heavier hull knocks.
  function rattle(ac: AudioContext, load: number, buffet: boolean) {
    const t = ac.currentTime;
    if (load < 0.12 || t < nextRattle) return;
    const heavy = load > 0.58 && (buffet || Math.random() < 0.45 * load);
    const bank = fittings[heavy ? 1 : 0];
    const i = Math.floor(Math.random() * 5);
    const s = ac.createBufferSource(), pan = ac.createStereoPanner();
    s.buffer = bank[i] ??= fitting(ac, heavy);
    s.playbackRate.value = jit(heavy ? 0.94 : 1, 0.14);
    pan.pan.value = (i - 2) * 0.26;
    const level = jit((heavy ? 0.36 : 0.18) * load, 0.25);
    s.connect(gain(ac, level)).connect(pan).connect(kit.out as AudioNode);
    track(s, pan);
    s.start(t);
    nextRattle = t + jit(0.085 + 0.56 * (1 - load) ** 2, 0.55);
  }
  function burst(ac: AudioContext, { at, f, q = 0.7, level, attack, decay, rate = 1, pan = 0 }: { at: number; f: number; q?: number; level: number; attack: number; decay: number; rate?: number; pan?: number }) {
    const t = ac.currentTime + at, s = ac.createBufferSource(), g = gain(ac), lp = filt(ac, 'lowpass', f, q);
    const p = ac.createStereoPanner();
    p.pan.value = Math.max(-0.8, Math.min(0.8, pan));
    p.connect(kit.out as AudioNode);
    s.buffer = kit.noise as AudioBuffer; s.loop = true; s.playbackRate.value = jit(rate, 0.12);
    s.connect(lp).connect(g).connect(p);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    s.start(t, Math.random() * 0.5);
    s.stop(t + attack + decay + 0.05);
    track(s, p);
  }
  // The bed: wind noise through a low-pass that falls with pressure, and a low hum.
  function startBed(ac: AudioContext) {
    if (bed || !kit.noise) return;
    const s = ac.createBufferSource();
    s.buffer = kit.noise as AudioBuffer; s.loop = true; s.playbackRate.value = 0.6;
    const lp = filt(ac, 'lowpass', 900, 0.6), bp = filt(ac, 'bandpass', 300, 0.5);
    const o = ac.createOscillator();
    o.type = 'sine'; o.frequency.value = 30;
    const gW = gain(ac), gO = gain(ac), out = gain(ac, 1);
    s.connect(lp).connect(bp).connect(gW).connect(out);
    // A narrow resonance carries vibration through the pressure shell.
    const vibration = gain(ac);
    s.connect(filt(ac, 'bandpass', 178, 3.5)).connect(filt(ac, 'lowpass', 440)).connect(vibration).connect(out);
    o.connect(gO).connect(out);
    out.connect(kit.out as AudioNode);
    s.start(); o.start();
    bed = { s, o, lp, bp, gW, gO, vibration, out };
  }
  function stopBed() {
    if (!bed) return;
    const b = bed, ac = kit.ac;
    bed = null;
    if (ac) {
      b.out.gain.setTargetAtTime(0, ac.currentTime, 0.2);
      try { b.s.stop(ac.currentTime + 1); b.o.stop(ac.currentTime + 1); } catch { /* stopped */ }
    }
    setTimeout(() => b.out.disconnect(), 1200);
  }
  function cancel() {
    nextRattle = 0;
    buffT = 0;
    if (bed && kit.ac) bed.vibration.gain.setTargetAtTime(0, kit.ac.currentTime, 0.035);
    for (const s of pending) { try { s.stop(); } catch { /* not started */ } }
    pending.clear();
  }
  return {
    // Each frame: the fall speed in km/s, the depth 0 to 1, and whether the hand dives.
    update(dt: number, speed: number, depth: number, diving: boolean, load: number) {
      const ac = live();
      if (!ac) { if (bed) stopBed(); return; }
      const loud = Math.min(1, speed / 7);
      if (loud > 0.01 || diving) startBed(ac);
      if (!bed) return;
      const t = ac.currentTime;
      // Thick air sounds darker: the cut-off falls as the pressure grows.
      bed.lp.frequency.setTargetAtTime(1400 * Math.exp(-2.6 * depth) + 90, t, 0.3);
      bed.bp.frequency.setTargetAtTime(420 * Math.exp(-1.6 * depth) + 60, t, 0.3);
      bed.gW.gain.setTargetAtTime(0.5 * loud, t, 0.25);
      bed.o.frequency.setTargetAtTime(26 + 26 * depth, t, 0.5);
      bed.gO.gain.setTargetAtTime(0.12 * depth * (0.4 + 0.6 * loud), t, 0.5);
      bed.vibration.gain.setTargetAtTime(0.54 * load * load, t, 0.08);
      rattle(ac, load, diving && buffT <= dt);
      if (diving && loud > 0.15) {
        buffT -= dt;
        if (buffT <= 0) {
          buffT = 0.25 + Math.random() * 0.9;
          burst(ac, { at: 0, f: 160 + 200 * (1 - depth), level: 0.25 * loud, attack: 0.02, decay: 0.35, rate: 0.5, pan: Math.random() * 1.2 - 0.6 });
        }
      }
    },
    // Thunder from a flash dist km away, late by the speed of sound in hydrogen.
    thunder(dist: number, level: number, pan: number) {
      const ac = live();
      if (!ac || dist > 45) return;
      const at = dist / C_SOUND, near = Math.max(0, 1 - dist / 45);
      if (dist < 12) burst(ac, { at, f: 2400, level: 0.3 * level * near, attack: 0.005, decay: 0.25, pan });
      burst(ac, { at: at + 0.03, f: 120 + 260 * near, q: 0.9, level: 0.6 * level * (0.3 + 0.7 * near), attack: 0.08, decay: jit(4.5, 0.3), rate: 0.4, pan });
      burst(ac, { at: at + jit(0.6, 0.4), f: 90, level: 0.35 * level * near, attack: 0.3, decay: jit(3, 0.3), rate: 0.3, pan: -pan * 0.5 });
    },
    // Thunder still on its way keeps the context awake.
    get busy() { return pending.size > 0; },
    cancel,
    hide() { cancel(); stopBed(); },
    rest() { stopBed(); kit.rest(() => pending.size === 0); },
  };
}
