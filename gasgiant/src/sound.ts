// Gas giant dive sound: wind, hull vibration, rattles and distant thunder.
// Sound in hydrogen at 5 bar runs at about 1.2 km/s, so thunder comes slowly.
// Raw Web Audio on the shared kit; muted until the toy's sound is on.
import { sound } from '../../shared/stim.js';
import type { audioKit } from '../../shared/stim.js';

export const C_SOUND = 1.2;
export const MIX = {
  windLevel: 1, windCenter: 205, windCut: 475, windQ: 0.5, gust: 0.32,
  hullLevel: 1, panels: 1, fittings: 1, vibration: 1, crack: 1, roll: 1,
};
export const MIX_KEY = 'stimming.gasgiant.mix';
export function readMix() {
  const mix = { ...MIX };
  try {
    const stored = JSON.parse(localStorage.getItem(MIX_KEY) || '{}');
    for (const key of Object.keys(mix) as (keyof typeof MIX)[]) {
      const max = key === 'windCut' ? 1600 : key === 'windCenter' ? 650 : 5;
      if (Number.isFinite(stored[key]) && stored[key] >= 0 && stored[key] <= max) mix[key] = stored[key];
    }
  } catch { /* Storage is optional. */ }
  return mix;
}

type Kit = ReturnType<typeof audioKit>;
interface Bed {
  s: AudioBufferSourceNode; o: OscillatorNode; lp: BiquadFilterNode; bp: BiquadFilterNode;
  gW: GainNode; gO: GainNode; vibration: GainNode; out: GainNode;
  hull: AudioBufferSourceNode; muffle: BiquadFilterNode; rattle: GainNode;
  panels: GainNode; fittings: GainNode; layers: AudioBufferSourceNode[];
}
interface Arrival { at: number; dist: number; source?: AudioBufferSourceNode }

export function diveSound(kit: Kit, mix: typeof MIX) {
  const pending = new Set<Arrival>();
  const clips = new Map<string, Promise<AudioBuffer>>();
  let bed: Bed | null = null;
  let resting = false;
  const live = () => (sound.on ? kit.live() : null);
  const gain = (ac: AudioContext, g = 0) => { const n = ac.createGain(); n.gain.value = g; return n; };
  const filt = (ac: AudioContext, type: BiquadFilterType, f: number, q = 0.7) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
  function clip(ac: AudioContext, file: string) {
    let buffer = clips.get(file);
    if (!buffer) {
      buffer = fetch(file).then(r => r.arrayBuffer()).then(data => ac.decodeAudioData(data));
      clips.set(file, buffer);
      buffer.catch(() => clips.delete(file));
    }
    return buffer;
  }
  function finish(hit: Arrival) {
    pending.delete(hit);
    if (resting && !pending.size) kit.rest(() => resting && !pending.size);
  }
  // The bed: wind noise through a low-pass that falls with pressure, and a low hum.
  function startBed(ac: AudioContext) {
    if (bed || !kit.noise) return;
    const s = ac.createBufferSource();
    s.buffer = kit.noise as AudioBuffer; s.loop = true; s.playbackRate.value = 0.6;
    const lp = filt(ac, 'lowpass', 400, 0.6), bp = filt(ac, 'bandpass', 180, 0.5);
    const o = ac.createOscillator();
    o.type = 'sine'; o.frequency.value = 30;
    const gW = gain(ac), gO = gain(ac), out = gain(ac, 1);
    // The pressure shell screens the hiss above the low rush.
    s.connect(lp).connect(bp).connect(filt(ac, 'lowpass', 900)).connect(gW).connect(out);
    // A narrow resonance carries vibration through the pressure shell.
    const vibration = gain(ac);
    s.connect(filt(ac, 'bandpass', 178, 3.5)).connect(filt(ac, 'lowpass', 440)).connect(vibration).connect(out);
    // Split one take so both layers hit together.
    const hull = ac.createBufferSource(), muffle = filt(ac, 'lowpass', 680), rattle = gain(ac);
    const bass = filt(ac, 'lowshelf', 155);
    bass.gain.value = 4.5;
    hull.loop = true;
    hull.connect(filt(ac, 'highpass', 52)).connect(bass).connect(muffle).connect(gain(ac, 2.35)).connect(rattle);
    hull.connect(rattle).connect(out);
    const layers: AudioBufferSourceNode[] = [];
    function layer(rate: number, low: number, high: number, pan: number) {
      const src = ac.createBufferSource(), p = ac.createStereoPanner(), g = gain(ac);
      src.loop = true;
      src.playbackRate.value = rate;
      p.pan.value = pan;
      src.connect(filt(ac, 'highpass', low)).connect(filt(ac, 'lowpass', high)).connect(g).connect(p).connect(out);
      layers.push(src);
      return g;
    }
    const panels = layer(0.68, 55, 310, -0.3);
    const fittings = layer(1.28, 820, 4600, 0.4);
    o.connect(gO).connect(out);
    out.connect(kit.out as AudioNode);
    s.start(); o.start();
    bed = { s, o, lp, bp, gW, gO, vibration, out, hull, muffle, rattle, layers, panels, fittings };
    clip(ac, 'hull.mp3').then(buffer => {
      // Mute or sleep can retire this bed during decoding.
      if (bed?.hull !== hull) return;
      for (const src of [hull, ...layers]) {
        src.buffer = buffer;
        src.start(0, Math.random() * buffer.duration);
      }
    }, () => { /* Wind and vibration continue without the recording. */ });
  }
  function stopBed() {
    if (!bed) return;
    const b = bed, ac = kit.ac;
    bed = null;
    if (ac) {
      b.out.gain.setTargetAtTime(0, ac.currentTime, 0.2);
      const end = ac.currentTime + (ac.state === 'running' && sound.on ? 1 : 0);
      b.s.stop(end);
      b.o.stop(end);
      for (const src of [b.hull, ...b.layers]) if (src.buffer) src.stop(end);
    }
    setTimeout(() => b.out.disconnect(), 1200);
  }
  function cancel() {
    if (bed && kit.ac) {
      for (const g of [bed.vibration, bed.rattle, bed.panels, bed.fittings])
        g.gain.setTargetAtTime(0, kit.ac.currentTime, 0.035);
    }
    for (const hit of pending) hit.source?.stop();
    pending.clear();
  }
  return {
    update(speed: number, depth: number, load: number, shake: number, windOnly = false) {
      resting = false;
      const ac = live();
      if (!ac) { if (bed) stopBed(); return; }
      const loud = Math.min(1, speed / 7);
      if (loud > 0.01 || shake > 0.01) startBed(ac);
      if (!bed) return;
      const t = ac.currentTime;
      // Thick air sounds darker: the cut-off falls as the pressure grows.
      const gust = mix.gust * (0.52 * Math.sin(t * 1.71) + 0.31 * Math.sin(t * 3.21) + 0.17 * Math.sin(t * 7.8));
      bed.lp.frequency.setTargetAtTime(mix.windCut * (0.8 * Math.exp(-2.6 * depth) + 0.2) * (1 + gust * 0.5), t, 0.1);
      bed.bp.frequency.setTargetAtTime(mix.windCenter * (0.71 * Math.exp(-1.6 * depth) + 0.29), t, 0.1);
      bed.bp.Q.setTargetAtTime(mix.windQ, t, 0.08);
      bed.gW.gain.setTargetAtTime(0.3 * loud * mix.windLevel * (1 + gust), t, 0.12);
      bed.o.frequency.setTargetAtTime(26 + 26 * depth, t, 0.5);
      bed.gO.gain.setTargetAtTime(windOnly ? 0 : 0.12 * depth * (0.4 + 0.6 * loud), t, 0.15);
      bed.vibration.gain.setTargetAtTime(0.35 * load * load * mix.vibration, t, 0.08);
      bed.panels.gain.setTargetAtTime(1.8 * load ** 2 * mix.panels, t, 0.16);
      const chatter = Math.max(0, shake - 0.55 * load + 0.18 * load * Math.sin(t * 16));
      bed.fittings.gain.setTargetAtTime(Math.min(1.5, chatter * 2) * mix.fittings, t, 0.02);
      // Leave headroom for a fracture during a hard descent.
      bed.rattle.gain.setTargetAtTime(Math.min(1.65, 0.34 * load + 1.4 * shake) * mix.hullLevel, t, 0.035);
      bed.muffle.frequency.setTargetAtTime(680 + 620 * Math.min(1, shake), t, 0.045);
    },
    thunder(dist: number, level: number, pan: number, preview = false) {
      const ac = live();
      if (!ac || !kit.noise || dist > 45) return;
      const at = ac.currentTime + (preview ? 0.02 : dist / C_SOUND);
      // Keep the closer strike when two impacts would mask each other.
      const overlaps = [...pending].filter(other => Math.abs(other.at - at) < 1.8);
      if (!preview && overlaps.some(other => other.dist <= dist || other.at < ac.currentTime + 0.5)) return;
      for (const other of overlaps) {
        pending.delete(other);
        other.source?.stop();
      }
      const src = ac.createBufferSource(), p = ac.createStereoPanner();
      const hit: Arrival = { at, dist, source: src };
      pending.add(hit);
      const near = 1 - dist / 45, far = 1 - near;
      src.buffer = kit.noise;
      src.loop = true;
      src.playbackRate.value = 0.45 + Math.random() * 0.2;
      p.pan.value = pan * 0.65;
      p.connect(kit.out as AudioNode);
      let end = at + 0.01;
      const pulse = (delay: number, hz: number, attack: number, tail: number, strength: number) => {
        if (!strength) return;
        const start = at + delay, g = gain(ac);
        g.gain.setValueAtTime(0, start);
        g.gain.linearRampToValueAtTime(strength * level, start + attack);
        g.gain.exponentialRampToValueAtTime(0.00001, start + attack + tail);
        src.connect(filt(ac, 'bandpass', hz, 0.85)).connect(g).connect(p);
        end = Math.max(end, start + attack + tail);
      };
      pulse(0, 450 + 1400 * near, 0.004 + far * 0.1, 0.42, mix.crack * near ** 3);
      pulse(0.012, 105 + 50 * near, 0.025 + far * 0.2, 1.8, mix.roll * (0.3 + 2 * near));
      // Reflections merge into a slower roll with distance.
      for (let i = 0; i < 5; i++) {
        pulse(0.1 + i * 0.43 + Math.random() * 0.27, 52 + Math.random() * 52,
          0.08 + far * 0.28, 2 + Math.random() * 2, mix.roll * (0.5 + near) * 0.77 ** i);
      }
      src.onended = () => { p.disconnect(); finish(hit); };
      src.start(at, Math.random() * kit.noise.duration);
      src.stop(end);
    },
    // Thunder still on its way keeps the context awake.
    get busy() { return pending.size > 0; },
    cancel,
    hide() { cancel(); stopBed(); },
    rest() { resting = true; stopBed(); kit.rest(() => resting && !pending.size); },
  };
}
