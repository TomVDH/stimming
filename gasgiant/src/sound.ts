// Gas giant dive sound: wind, hull vibration, rattles and distant thunder.
// Sound in hydrogen at 5 bar runs at about 1.2 km/s, so thunder comes slowly.
// Raw Web Audio on the shared kit; muted until the toy's sound is on.
import { sound } from '../../shared/stim.js';
import type { audioKit } from '../../shared/stim.js';

export const C_SOUND = 1.2;

type Kit = ReturnType<typeof audioKit>;
interface Bed {
  s: AudioBufferSourceNode; o: OscillatorNode; lp: BiquadFilterNode; bp: BiquadFilterNode;
  gW: GainNode; gO: GainNode; vibration: GainNode; out: GainNode;
  hull: AudioBufferSourceNode; muffle: BiquadFilterNode; rattle: GainNode;
}
interface Arrival { at: number; dist: number; source?: AudioBufferSourceNode }

export function diveSound(kit: Kit) {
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
    s.connect(lp).connect(bp).connect(filt(ac, 'lowpass', 460)).connect(gW).connect(out);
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
    o.connect(gO).connect(out);
    out.connect(kit.out as AudioNode);
    s.start(); o.start();
    bed = { s, o, lp, bp, gW, gO, vibration, out, hull, muffle, rattle };
    clip(ac, 'hull.mp3').then(buffer => {
      // Mute or sleep can retire this bed during decoding.
      if (bed?.hull !== hull) return;
      hull.buffer = buffer;
      hull.start(0, Math.random() * buffer.duration);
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
      if (b.hull.buffer) b.hull.stop(end);
    }
    setTimeout(() => b.out.disconnect(), 1200);
  }
  function cancel() {
    if (bed && kit.ac) {
      bed.vibration.gain.setTargetAtTime(0, kit.ac.currentTime, 0.035);
      bed.rattle.gain.setTargetAtTime(0, kit.ac.currentTime, 0.035);
    }
    for (const hit of pending) hit.source?.stop();
    pending.clear();
  }
  return {
    update(speed: number, depth: number, load: number, shake: number) {
      resting = false;
      const ac = live();
      if (!ac) { if (bed) stopBed(); return; }
      const loud = Math.min(1, speed / 7);
      if (loud > 0.01 || shake > 0.01) startBed(ac);
      if (!bed) return;
      const t = ac.currentTime;
      // Thick air sounds darker: the cut-off falls as the pressure grows.
      bed.lp.frequency.setTargetAtTime(380 * Math.exp(-2.6 * depth) + 95, t, 0.3);
      bed.bp.frequency.setTargetAtTime(145 * Math.exp(-1.6 * depth) + 60, t, 0.3);
      bed.gW.gain.setTargetAtTime(0.3 * loud, t, 0.25);
      bed.o.frequency.setTargetAtTime(26 + 26 * depth, t, 0.5);
      bed.gO.gain.setTargetAtTime(0.12 * depth * (0.4 + 0.6 * loud), t, 0.5);
      bed.vibration.gain.setTargetAtTime(0.35 * load * load, t, 0.08);
      // Leave headroom for a fracture during a hard descent.
      bed.rattle.gain.setTargetAtTime(Math.min(1.65, 0.34 * load + 1.4 * shake), t, 0.035);
      bed.muffle.frequency.setTargetAtTime(680 + 620 * Math.min(1, shake), t, 0.045);
    },
    // Time the impact, not the start of the recording.
    thunder(dist: number, level: number, pan: number) {
      const ac = live();
      if (!ac || dist > 45) return;
      const at = ac.currentTime + dist / C_SOUND;
      // Keep the closer strike when two impacts would mask each other.
      const overlaps = [...pending].filter(other => Math.abs(other.at - at) < 1.8);
      if (overlaps.some(other => other.dist <= dist || other.at < ac.currentTime + 0.5)) return;
      for (const other of overlaps) {
        pending.delete(other);
        other.source?.stop();
      }
      const hit: Arrival = { at, dist };
      pending.add(hit);
      const close = dist < 16;
      clip(ac, close ? 'thunder.mp3' : 'thunder-far.mp3').then(buffer => {
        if (!pending.has(hit)) return;
        if (ac.currentTime > at) { finish(hit); return; }
        const src = ac.createBufferSource(), p = ac.createStereoPanner();
        // Short cracks arrive faster than long rolls.
        const snap = Math.random();
        const rate = 2 ** ((snap * 6 + Math.random() * 3 - 5.5) / 12);
        const near = 1 - dist / 45;
        src.buffer = buffer;
        src.playbackRate.value = rate;
        p.pan.value = pan * 0.65;
        const start = Math.max(ac.currentTime, at - (close ? 0.35 : 0.3) / rate);
        const peak = level * (0.12 + 0.58 * near);
        const envelope = gain(ac);
        const attack = (1 - snap) ** 2 * 0.23;
        const tail = 1.45 + (buffer.duration - 2) * (1 - snap) * (0.6 + 0.4 * Math.random());
        envelope.gain.setValueAtTime(0, start);
        envelope.gain.linearRampToValueAtTime(peak, at + attack);
        envelope.gain.setValueAtTime(peak, at + 0.45 / rate);
        envelope.gain.exponentialRampToValueAtTime(0.0001, at + tail / rate);
        const cutoff = 360 + (1800 + snap * 2800) * near * near;
        src.connect(filt(ac, 'lowpass', cutoff)).connect(envelope).connect(p).connect(kit.out as AudioNode);
        hit.source = src;
        src.onended = () => { p.disconnect(); finish(hit); };
        src.start(start);
        src.stop(at + tail / rate);
      }, () => finish(hit));
    },
    // Thunder still on its way keeps the context awake.
    get busy() { return pending.size > 0; },
    cancel,
    hide() { cancel(); stopBed(); },
    rest() { resting = true; stopBed(); kit.rest(() => resting && !pending.size); },
  };
}
