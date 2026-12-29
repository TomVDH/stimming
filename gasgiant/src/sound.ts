// S 4417 b sound: wind, hull vibration, rattles and distant thunder.
// Sound in hydrogen at 5 bar runs at about 1.2 km/s, so thunder comes slowly.
// Raw Web Audio on the shared kit; muted until the toy's sound is on.
import { sound } from '../../shared/stim.js';
import type { audioKit } from '../../shared/stim.js';
import { playScore, RUMBLE, type ScoreMix } from './score.js';
import { MUSIC } from './words.js';
import { cavityRattle, deckWind, pressureLoad, ALT_TOP, ALT_DEEP, BROWN_TOP, ALARM_SECONDS } from './world.js';

export const C_SOUND = 1.2;
export const MIX = {
  windLevel: 1.2, windCenter: 155, windCut: 340, windQ: 0.5, gust: 0.26,
  hullLevel: 1, panels: 1, fittings: 1, vibration: 1, crack: 1, roll: 1,
  echo: 0.16, echoRate: 0.9, echoTone: 2600,
  howl: 0.65, howlPitch: 0.84, howlOpen: 0.38,
  muffle: 0.72, surround: 0.75,
  rumble: 1, cavity: 1, creak: 1, orbit: 1, short: 0.78, alarm: 0.063,
};
export const MIX_KEY = 'stimming.gasgiant.mix';
export function readMix() {
  const mix = { ...MIX };
  try {
    const stored = JSON.parse(localStorage.getItem(MIX_KEY) || '{}');
    for (const key of Object.keys(mix) as (keyof typeof MIX)[]) {
      const max = key === 'alarm' ? 0.3 : key === 'short' ? 1.5 : key === 'muffle' || key === 'surround' ? 1 :
        key === 'echoTone' ? 6000 : key === 'windCut' ? 1600 : key === 'windCenter' ? 650 : 5;
      const min = key === 'echoRate' ? 0.5 : 0;
      if (Number.isFinite(stored[key]) && stored[key] >= min && stored[key] <= max) mix[key] = stored[key];
    }
  } catch { /* Storage is optional. */ }
  return mix;
}

type Kit = ReturnType<typeof audioKit>;
interface Strain {
  source?: AudioBufferSourceNode;
  next: number;
  last: number;
}
interface Bed {
  s: AudioBufferSourceNode; o: OscillatorNode; lp: BiquadFilterNode; bp: BiquadFilterNode;
  gW: GainNode; gO: GainNode; vibration: GainNode; out: GainNode;
  hull: AudioBufferSourceNode; muffle: BiquadFilterNode; rattle: GainNode;
  panels: GainNode; fittings: GainNode; layers: AudioBufferSourceNode[];
  echo: AudioBufferSourceNode; tone: BiquadFilterNode; veil: GainNode;
  undertone: AudioBufferSourceNode; undertoneGain: GainNode; rumble: GainNode;
  outside: GainNode;
  creak: GainNode; creakTone: BiquadFilterNode; joint: Strain; shell: Strain;
  orbit?: GainNode; space?: AudioBufferSourceNode;
  throat: BiquadFilterNode; mouth: BiquadFilterNode; howl: GainNode;
}
interface Arrival { at: number; sources: AudioBufferSourceNode[] }
interface StrikeOptions { preview?: boolean; take?: Strike; returning?: boolean; delay?: number; wall?: boolean }
export const STRIKES = ['clap', 'split', 'peal'] as const;
export type Strike = typeof STRIKES[number];

// Level, initial bearing, final bearing and travel time in seconds.
const YIELD = {
  rail: [0.78, -0.35, -0.1, 1.2],
  cheek: [0.84, 0.66, 0.39, 0.72],
  breach: [1, 0.76, -0.68, 0.14],
} as const;
// Each half-second cell holds the snap and its shorter reply.
// Bearings follow the twelve runs on the pressure pane.
const SPLITS = [
  [0.31, 0.2], [0.2, -0.07], [-0.64, -0.4], [0.2, 0.19],
  [0.85, 0.58], [-0.4, -0.14], [-0.4, -0.46], [0.58, 0.26],
  [-0.07, -0.48], [0.58, 0.34], [-0.14, 0.26], [0.26, 0.2],
];

// A clap excites two shell modes and a shorter, diffuse return.
function hullResponse(ac: AudioContext) {
  const rate = ac.sampleRate;
  const ir = ac.createBuffer(2, Math.ceil(1.45 * rate), rate);
  let seed = 421;
  for (let side = 0; side < 2; side++) {
    const data = ir.getChannelData(side);
    const start = Math.round((0.009 + side * 0.004) * rate);
    for (let i = start; i < data.length; i++) {
      const t = (i - start) / rate;
      seed = seed * 16807 % 2147483647;
      const scatter = (seed / 1073741824 - 1) * Math.exp(-6.4*t);
      const shell = Math.sin(2*Math.PI*91*t) + 0.65*Math.sin(2*Math.PI*157*t);
      data[i] = Math.min(1,t/0.013) * (4.7*scatter/Math.sqrt(rate) + 22*shell*Math.exp(-4.5*t)/rate);
    }
  }
  return ir;
}

// The glass and fittings reflect off the same four cabin surfaces.
function interiorResponse(ac: AudioContext) {
  const rate = ac.sampleRate;
  const ir = ac.createBuffer(2, Math.ceil(0.78 * rate), rate);
  let seed = 823;
  for (let side = 0; side < 2; side++) {
    const data = ir.getChannelData(side);
    const taps = side ? [0.10, 0.33, -0.21, 0.08] : [0.35, 0.12, -0.09, 0.18];
    for (const [i, ms] of [5.3, 8.7, 15.9, 23.1].entries()) {
      data[Math.round(rate * ms / 1000)] = taps[i];
    }
    // The lining absorbs treble before the metal stops ringing.
    const start = Math.round(0.012 * rate);
    let low = 0;
    const cutoff = 1 - Math.exp(-2 * Math.PI * 1800 / rate);
    for (let i = start; i < data.length; i++) {
      const t = (i - start) / rate;
      seed = seed * 16807 % 2147483647;
      const noise = seed / 1073741824 - 1;
      low += cutoff * (noise - low);
      data[i] += Math.min(1, t / 0.009) / Math.sqrt(rate)
        * (4.6 * noise * Math.exp(-18 * t) + 4.2 * low * Math.exp(-8.8 * t));
    }
  }
  return ir;
}

export function diveSound(kit: Kit, mix: typeof MIX) {
  const pending = new Set<Arrival>();
  const failures = new Set<AudioBufferSourceNode>();
  let quietUntil = 0;
  const clips = new Map<string, Promise<AudioBuffer>>();
  let lastStrike: Strike | undefined;
  let bed: Bed | null = null;
  let spaceLoop: Promise<AudioBuffer> | undefined;
  // The briefing's ambience. `cued` tunes the orbit rumble to its key.
  let music: ReturnType<typeof playScore> | undefined, cued = false, loading = false;
  let want = { at: -1, stamp: 0 };
  function stopMusic(fade = 0.9) {
    want.at = -1;
    music?.stop(fade);
    music = undefined;
  }
  function orbitBed(ac: AudioContext, b: Bed, level: number) {
    if (level > 0 && !b.orbit) {
      const bus = b.orbit = gain(ac);
      bus.connect(kit.out as AudioNode);
      // The Sun's root.
      // The module loads with the first orbit sound, not with the page.
      spaceLoop ??= import('../../shared/space-sound.js').then(({ renderBed }) => renderBed(ac, 233.08));
      spaceLoop.then(buffer => {
        if (bed !== b) return;
        const source = b.space = ac.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.playbackRate.value = cued ? RUMBLE : 1;
        source.connect(bus);
        source.start(0, Math.random() * buffer.duration);
      }, () => { spaceLoop = undefined; });
    }
    b.orbit?.gain.setTargetAtTime(0.12 * mix.orbit * level, ac.currentTime, 0.45);
  }
  let resting = false;
  const live = () => (sound.on ? kit.live() : null);
  const gain = (ac: AudioContext, g = 0) => { const n = ac.createGain(); n.gain.value = g; return n; };
  const filt = (ac: AudioContext, type: BiquadFilterType, f: number, q = 0.7) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
  // The pressure wall passes bass. Short returns wrap around the seat.
  function cabin(ac: AudioContext) {
    const input = filt(ac, 'lowpass', 12000, -2);
    const direct = gain(ac), returns = gain(ac);
    input.connect(direct).connect(kit.out as AudioNode);
    const diffuse = filt(ac, 'highpass', 105);
    input.connect(diffuse);
    for (const [ms, pan, weight] of [[5.3, -0.84, 0.46], [8.7, 0.89, 0.43], [15.9, 0.67, 0.29], [23.1, -0.72, 0.26]]) {
      const delay = ac.createDelay(0.05), side = ac.createStereoPanner();
      delay.delayTime.value = ms / 1000;
      side.pan.value = pan;
      diffuse.connect(delay).connect(side).connect(gain(ac, weight)).connect(returns);
    }
    returns.connect(kit.out as AudioNode);
    // Only thunder takes the additional pressure-shell filter.
    const thunder = filt(ac, 'lowpass', 500, -3), outside = gain(ac);
    thunder.connect(outside).connect(input);
    const ring = gain(ac);
    ring.connect(kit.out as AudioNode);
    let response: AudioBuffer | undefined, reverb: ConvolverNode | undefined;
    function clap() {
      if (!reverb) {
        reverb = ac.createConvolver();
        reverb.normalize = false;
        reverb.buffer = response ??= hullResponse(ac);
        reverb.connect(filt(ac, 'highpass', 52)).connect(filt(ac, 'lowpass', 750, -2)).connect(ring);
      }
      return reverb;
    }
    function silence() {
      reverb?.disconnect();
      reverb = undefined;
    }
    // Keep the direct bearing. Both ears hear the scattered return.
    const local = gain(ac, 1), send = filt(ac, 'highpass', 95, -3);
    send.channelCount = 1;
    send.channelCountMode = 'explicit';
    local.connect(kit.out as AudioNode);
    local.connect(send);
    // Let the shell carry a darker return after the scrape ends.
    const metal = gain(ac, 1), plate = filt(ac, 'lowpass', 1100, -3);
    metal.connect(local);
    metal.connect(plate);
    const echoes: DelayNode[] = [];
    const room = gain(ac);
    room.connect(kit.out as AudioNode);
    const lining = filt(ac, 'lowpass', 6400, -3);
    send.connect(lining);
    let reflections: ConvolverNode | undefined, walls: AudioBuffer | undefined;
    function interior() {
      if (!reflections) {
        reflections = ac.createConvolver();
        reflections.normalize = false;
        reflections.buffer = walls ??= interiorResponse(ac);
        lining.connect(reflections).connect(room);
        for (const [seconds, level] of [[0.137, 0.48], [0.319, 0.24]]) {
          const delay = ac.createDelay(0.35);
          delay.delayTime.value = seconds;
          plate.connect(delay).connect(gain(ac, level)).connect(send);
          echoes.push(delay);
        }
      }
      return local;
    }
    function clearInterior() {
      plate.disconnect();
      for (const delay of echoes) delay.disconnect();
      echoes.length = 0;
      lining.disconnect();
      reflections?.disconnect();
      reflections = undefined;
    }
    function tune(initial = false) {
      const set = (p: AudioParam, value: number) => {
        if (initial) p.value = value;
        else p.setTargetAtTime(value, ac.currentTime, 0.06);
      };
      set(input.frequency, 12000 * Math.pow(0.045, mix.muffle));
      set(direct.gain, 1 - 0.24 * mix.surround);
      set(returns.gain, mix.surround);
      set(thunder.frequency, 12000 * Math.pow(0.012, mix.muffle));
      set(outside.gain, 1 - 0.57 * mix.muffle);
      set(ring.gain, mix.surround);
      set(room.gain, mix.surround);
    }
    tune(true);
    return { input, thunder, clap, silence, tune, interior, metal, send, clearInterior,
      disconnect() { direct.disconnect(); returns.disconnect(); ring.disconnect(); room.disconnect(); local.disconnect(); } };
  }
  let pod: ReturnType<typeof cabin> | undefined;
  const cabinMix = (ac: AudioContext) => pod ??= cabin(ac);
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
  // Start times and the final end in the joint and pier recordings.
  const strains = [0, 1.04, 2.3, 3.38, 4.7];
  const groans = [0, 5.6, 10.45, 16.7, 21.85, 28.65, 34.6];
  const groanOrder: number[] = [];
  function nextGroan(last: number) {
    if (!groanOrder.length) {
      // Separate the two singing bends with lower, rougher strains.
      const low = [0, 1, 2, 3];
      const bend = Math.random() < 0.5 ? 4 : 5;
      while (low.length) {
        const i = Math.floor(Math.random() * low.length);
        groanOrder.push(low.splice(i, 1)[0]);
      }
      if (groanOrder[0] === last) groanOrder.push(groanOrder.shift()!);
      groanOrder.splice(1, 0, bend);
      groanOrder.splice(4, 0, bend === 4 ? 5 : 4);
    }
    return groanOrder.shift()!;
  }
  // Start the release before the recording's own short fade.
  function fadeMetal(level: AudioParam, peak: number, start: number, duration: number) {
    const end = start + duration, fade = Math.min(0.86, duration * 0.55);
    level.setValueAtTime(peak, end - fade);
    level.linearRampToValueAtTime(0.86 * peak, end - fade * 0.75);
    level.linearRampToValueAtTime(0.26 * peak, end - fade * 0.32);
    level.linearRampToValueAtTime(0, end);
  }
  function releaseStrain(track: Strain) {
    if (track.source?.buffer) track.source.stop();
    track.source = undefined;
    track.next = 0;
  }
  function strain(ac: AudioContext, b: Bed, track: Strain, stress: number) {
    if (track.source || ac.currentTime < Math.max(track.next, quietUntil)) return;
    const shell = track === b.shell;
    const other = shell ? b.joint : b.shell;
    if (other.source) return;
    const cuts = shell ? groans : strains;
    const count = cuts.length - 1;
    const pick = shell ? nextGroan(track.last)
      : (track.last + 1 + Math.floor(Math.random() * (count - 1))) % count;
    track.last = pick;
    // A wide speed range, a random part and a random tone hide the few recordings.
    const rate = (shell ? 0.72 + 0.4 * Math.random() : 0.7 + 0.62 * Math.random()) - 0.07 * stress;
    const whole = cuts[pick + 1] - cuts[pick], part = whole * Math.min(1, 0.52 + 0.62 * Math.random());
    const skip = Math.random() * (whole - part);
    const attack = skip > 0.02 ? (shell ? 0.25 + 0.6 * Math.random() : 0.06) : 0.025;
    const duration = part / rate;
    // Most gaps are short and a few are long, so no beat settles.
    const gap = shell ? 9 + 25 * Math.random() ** 2 : 4 + 17 * Math.random() ** 2;
    const end = ac.currentTime + duration;
    track.next = end + gap + (5 + Math.random() * 6) * (1 - stress) ** 2;
    other.next = Math.max(other.next, end + (shell ? 2.6 : 1.6) + Math.random() * 2.5);
    const src = track.source = ac.createBufferSource();
    const done = () => { if (track.source === src) track.source = undefined; };
    clip(ac, shell ? 'groans.mp3' : 'creak.mp3').then(buffer => {
      if (bed !== b || track.source !== src || !sound.on) return done();
      const side = ac.createStereoPanner(), env = gain(ac);
      src.buffer = buffer;
      src.playbackRate.value = rate;
      const t = ac.currentTime;
      const pan = Math.random() < 0.5 ? -0.64 : 0.64;
      side.pan.setValueAtTime(pan, t);
      if (shell) side.pan.linearRampToValueAtTime(-pan * 0.32, t + duration);
      const peak = (shell ? 0.87 : 1) * (0.8 + 0.2 * Math.random());
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(peak, t + attack);
      fadeMetal(env.gain, peak, t, duration);
      const plate = filt(ac, 'peaking', 260 * 7 ** Math.random(), 1.3);
      plate.gain.value = -10 + 15 * Math.random();
      src.connect(plate).connect(env).connect(side).connect(b.creak);
      src.onended = done;
      src.start(t, cuts[pick] + skip, part);
    }, done);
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
    const outside = gain(ac, 1);
    outside.connect(cabinMix(ac).input);
    // The pressure shell screens the hiss above the low rush.
    const shell = filt(ac, 'lowpass', 450, -2);
    shell.connect(outside);
    s.connect(lp).connect(bp).connect(gW).connect(shell);
    // Two moving resonances give the same wind its vowel.
    const throat = filt(ac, 'bandpass', 220, 12), mouth = filt(ac, 'bandpass', 620, 9);
    const howl = gain(ac);
    s.connect(throat).connect(howl);
    s.connect(mouth).connect(gain(ac, 0.16)).connect(howl);
    howl.connect(shell);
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
    const echo = ac.createBufferSource(), tone = filt(ac, 'lowpass', mix.echoTone), veil = gain(ac);
    const undertone = ac.createBufferSource(), undertoneGain = gain(ac), rumble = gain(ac);
    undertone.loop = true;
    undertone.connect(filt(ac, 'lowpass', 410)).connect(undertoneGain).connect(tone);
    s.connect(filt(ac, 'bandpass', 74, 1.4)).connect(filt(ac, 'lowpass', 155)).connect(rumble).connect(outside);
    echo.loop = true;
    echo.connect(tone).connect(veil).connect(outside);
    o.connect(gO).connect(out);
    out.connect(kit.out as AudioNode);
    s.start(); o.start();
    const creak = gain(ac), creakTone = filt(ac, 'lowpass', 820);
    // The metal envelope ducks once, independently of the wind and rattles.
    creak.connect(creakTone).connect(cabinMix(ac).metal);
    // Keep continuous vibration below the reflections from individual hits.
    out.connect(gain(ac, 0.48)).connect(cabinMix(ac).send);
    bed = { s, o, lp, bp, gW, gO, vibration, out, outside, hull, muffle, rattle, layers, panels, fittings,
      creak, creakTone, joint: { next: 0, last: Math.floor(Math.random() * (strains.length - 1)) },
      shell: { next: ac.currentTime + 3, last: -1 },
      echo, tone, veil, undertone, undertoneGain, rumble, throat, mouth, howl };
    clip(ac, 'echo.mp3').then(buffer => {
      if (bed?.echo !== echo) return;
      const start = Math.random() * buffer.duration;
      echo.buffer = undertone.buffer = buffer;
      echo.start(0, start);
      undertone.start(0, (start + 0.43 * buffer.duration) % buffer.duration);
    }, () => { /* Keep the cabin audible offline. */ });
    clip(ac, 'hull.mp3').then(buffer => {
      // Mute or sleep can retire this bed during decoding.
      if (bed?.hull !== hull) return;
      for (const src of [hull, ...layers]) {
        src.buffer = buffer;
        src.start(0, Math.random() * buffer.duration);
      }
    }, () => { /* Wind and vibration continue without the recording. */ });
  }
  function stopBed(cut = false) {
    if (!bed) return;
    const b = bed, ac = kit.ac;
    bed = null;
    if (ac) {
      const fade = cut ? 0.003 : 0.2;
      b.out.gain.setTargetAtTime(0, ac.currentTime, fade);
      b.creak.gain.setTargetAtTime(0, ac.currentTime, fade);
      b.orbit?.gain.setTargetAtTime(0, ac.currentTime, fade);
      b.outside.gain.setTargetAtTime(0, ac.currentTime, fade);
      const end = ac.currentTime + (ac.state === 'running' && sound.on ? 5 * fade : 0);
      b.s.stop(end);
      b.o.stop(end);
      b.space?.stop(end);
      for (const track of [b.joint, b.shell]) if (track.source?.buffer) track.source.stop(end);
      for (const src of [b.hull, b.echo, b.undertone, ...b.layers]) if (src.buffer) src.stop(end);
    }
    setTimeout(() => { b.out.disconnect(); b.creak.disconnect(); b.outside.disconnect(); b.orbit?.disconnect(); }, 1200);
  }
  let alarm: AudioBufferSourceNode | undefined;
  let hornFault: AudioBufferSourceNode | undefined;
  let arc: AudioBufferSourceNode | undefined;
  function stopArc() {
    if (arc?.buffer) arc.stop();
    arc = undefined;
  }
  function cue(name: keyof typeof YIELD | 'hairline' | 'creak' | 'creep' | 'short', level: number, start: number, end: number,
    travel: number, offset = 0, duration?: number, delay = 0) {
    const ac = live();
    if (!ac || !kit.out) return;
    const at = ac.currentTime + delay, src = ac.createBufferSource();
    failures.add(src);
    clip(ac, name + '.mp3').then(buffer => {
      if (!failures.has(src) || !sound.on || ac.currentTime - at > 0.18) {
        failures.delete(src);
        return;
      }
      const pan = ac.createStereoPanner(), t = Math.max(ac.currentTime, at);
      pan.pan.setValueAtTime(start, t);
      pan.pan.linearRampToValueAtTime(end, t + travel);
      src.buffer = buffer;
      const env = gain(ac, level), bus = cabinMix(ac);
      const local = bus.interior(), span = duration ?? buffer.duration;
      if (name === 'creak') fadeMetal(env.gain, level, t, span);
      if (name === 'creep' || name === 'short') {
        env.gain.setValueAtTime(0,t);
        env.gain.linearRampToValueAtTime(level,t+0.012);
        env.gain.setValueAtTime(level,t+span*0.75);
        env.gain.linearRampToValueAtTime(0,t+span);
      }
      src.connect(pan).connect(env).connect(name === 'creak' ? bus.metal : local);
      src.onended = () => failures.delete(src);
      src.start(t, offset, span);
    }, () => failures.delete(src));
    return src;
  }
  function silenceAlarm() {
    if (alarm?.buffer) alarm.stop();
    if (hornFault && failures.delete(hornFault) && hornFault.buffer) hornFault.stop();
    hornFault = undefined;
    alarm = undefined;
  }
  function cancel() {
    silenceAlarm();
    stopArc();
    for (const src of failures) if (src.buffer) src.stop();
    failures.clear();
    quietUntil = 0;
    pod?.silence();
    pod?.clearInterior();
    if (bed && kit.ac) {
      releaseStrain(bed.joint);
      releaseStrain(bed.shell);
      for (const g of [bed.vibration, bed.rattle, bed.panels, bed.fittings, bed.creak])
        g.gain.setTargetAtTime(0, kit.ac.currentTime, 0.035);
    }
    for (const hit of pending) for (const src of hit.sources) src.stop();
    pending.clear();
  }
  return {
    tunePod() { pod?.tune(); },
    silenceAlarm,
    strain(hard: boolean) {
      const ac = live();
      if (!ac) return;
      // Do not repeat the strain that was playing as the joint loaded.
      const preferred = hard ? 2 : 1;
      const i = bed?.joint.last === preferred ? (hard ? 3 : 0) : preferred;
      if (bed) bed.joint.last = i;
      const duration = strains[i + 1] - strains[i];
      quietUntil = ac.currentTime + duration;
      cue('creak', (hard ? 0.65 : 0.44) * mix.creak, hard ? 0.5 : -0.5, 0, duration, strains[i], duration);
    },
    failure(name: keyof typeof YIELD) {
      const ac = live();
      if (!ac) return;
      quietUntil = ac.currentTime + (name === 'rail' ? 2.25 : 1.7);
      const [level, start, end, travel] = YIELD[name];
      cue(name, level * (name === 'breach' ? 1 : mix.creak), start, end, travel);
    },
    split(step: number, seconds: number) {
      const ac = live();
      if (!ac) return;
      const [a, b] = SPLITS[step - 1];
      const offset = (step - 1) * 0.5;
      const mid = a + (b - a) * 0.39;
      const level = step === 1 ? 0.55 : 0.41 + step * 0.018;
      quietUntil = Math.max(quietUntil, ac.currentTime + seconds);
      cue('hairline', level, a, mid, seconds * 0.19, offset, 0.17);
      cue('hairline', level * 0.84, mid, b, seconds * 0.5, offset + 0.2, 0.26, seconds * 0.31);
    },
    walk(step: number, i: number, seconds: number) {
      const ac = live();
      if (!ac) return;
      const [a,b] = SPLITS[step-1];
      quietUntil = Math.max(quietUntil,ac.currentTime+seconds);
      cue('creep',0.54,a+(b-a)*0.65,b,seconds,[0,1.09,0.36,1.38][i],seconds);
    },
    prewarn(count: number) {
      const ac = live();
      if (!ac) return;
      // Each new warning adds a lower reply at the annunciator.
      const src = ac.createBufferSource(), pan = ac.createStereoPanner();
      const b = ac.createBuffer(1,Math.ceil(ac.sampleRate*0.22*count),ac.sampleRate);
      const samples = b.getChannelData(0);
      for (let i=0; i<samples.length; i++) {
        const t = i/ac.sampleRate, u = t%0.22;
        const phase = 2*Math.PI*932*0.75**Math.floor(t/0.22)*u;
        samples[i] = (Math.sin(phase)+0.18*Math.sin(2*phase))*Math.min(1,u*140,(0.22-u)*110)*Math.exp(-20*u);
      }
      src.buffer = b;
      pan.pan.value = 0.46;
      src.connect(pan).connect(gain(ac,0.28*mix.alarm)).connect(cabinMix(ac).interior());
      failures.add(src);
      src.onended = () => failures.delete(src);
      src.start();
    },
    masterAlarm() {
      silenceAlarm();
      stopArc();
      const ac = live();
      if (!ac || !kit.out) return;
      // The crackle cuts into the last pulse even on a slow frame.
      hornFault = cue('short',0.43*mix.short,0.46,0.43,0.32,0.16,0.42,ALARM_SECONDS);
      const src = alarm = ac.createBufferSource();
      const at = ac.currentTime;
      clip(ac, 'alarm.mp3').then(buffer => {
        if (alarm !== src || !sound.on || ac.currentTime >= at + ALARM_SECONDS) return;
        src.buffer = buffer;
        // Loop three complete pulses between the quiet troughs.
        src.loop = true; src.loopStart = 0.07; src.loopEnd = 2.47;
        const pan = ac.createStereoPanner();
        pan.pan.value = 0.46;
        src.connect(pan).connect(gain(ac, mix.alarm)).connect(cabinMix(ac).interior());
        src.onended = () => { if (alarm === src) alarm = undefined; };
        src.start(ac.currentTime, ac.currentTime - at);
        src.stop(at + ALARM_SECONDS);
      }, () => { if (alarm === src) alarm = undefined; });
    },
    shortCircuit(delay = 0) {
      // Live failures interrupt even a tone that has not finished decoding.
      if (delay === 0) silenceAlarm();
      const ac = live();
      if (!ac || !kit.out) return;
      stopArc();
      const src = arc = ac.createBufferSource();
      const at = ac.currentTime + delay;
      clip(ac, 'short.mp3').then(buffer => {
        if (src !== arc || !sound.on) return;
        src.buffer = buffer;
        const pan = ac.createStereoPanner();
        pan.pan.value = 0.46;
        src.connect(pan).connect(gain(ac, mix.short)).connect(cabinMix(ac).interior());
        src.onended = () => { if (arc === src) arc = undefined; };
        src.start(Math.max(at, ac.currentTime));
      }, () => { if (arc === src) arc = undefined; });
    },
    update(speed: number, depth: number, load: number, shake: number, solo?: 'wind' | 'echo',
      altitude = ALT_TOP + depth * (ALT_DEEP - ALT_TOP), orbit = 0) {
      resting = false;
      const ac = live();
      if (!ac) { if (bed) stopBed(); return; }
      // Decode during the approach, before the first tip runs.
      if (!solo && !bed) {
        for (const name of ['hairline', 'creep', 'creak', 'groans', 'alarm', ...Object.keys(YIELD)]) void clip(ac, name + '.mp3').catch(() => {});
      }
      const loud = solo === 'echo' ? 0 : Math.min(1, speed / 7);
      if (solo || orbit > 0 || depth > 0.01 || loud > 0.01 || shake > 0.01) startBed(ac);
      if (!bed) return;
      if (!solo && orbit < 1) cabinMix(ac).interior();
      orbitBed(ac, bed, orbit);
      const t = ac.currentTime;
      const pressure = pressureLoad(altitude);
      // The structure strains even when the capsule hangs still.
      const stress = Math.max(0, Math.min(1, (12 - altitude) / 585));
      const loaded = !solo && altitude <= 12 && altitude > ALT_DEEP;
      const duck = t < quietUntil ? 0.14 : 1;
      // Clear space for ice and metal transients.
      bed.out.gain.setTargetAtTime(duck < 1 ? 0.36 : 1, t, duck < 1 ? 0.009 : 0.23);
      bed.outside.gain.setTargetAtTime(duck < 1 ? 0.54 : 1, t, duck < 1 ? 0.012 : 0.23);
      // The hull's higher resonances emerge as the load rises. Keep this
      // envelope live so a sounding strain follows the capsule on ascent too.
      const level = 0.14 + 0.7 * stress ** 1.3 + 0.12 * load;
      // The recorded buckles take over from the random strains.
      const yieldMix = Math.max(0, Math.min(1, (altitude + 595) / 22));
      bed.creak.gain.setTargetAtTime(loaded ? mix.creak * level * duck * yieldMix : 0, t, duck < 1 ? 0.12 : 0.18);
      bed.creakTone.frequency.setTargetAtTime(820 + 1950 * stress, t, 0.35);
      // Stop admitting new strains at a boundary. Let the last one decay.
      if (loaded && yieldMix === 1 && mix.creak) {
        strain(ac, bed, bed.joint, stress);
        if (altitude <= BROWN_TOP) strain(ac, bed, bed.shell, stress);
      }
      const weight = 1 + 0.28 * pressure;
      // Thick air sounds darker: the cut-off falls as the pressure grows.
      const gust = mix.gust * (0.52 * Math.sin(t * 1.71) + 0.31 * Math.sin(t * 3.21) + 0.17 * Math.sin(t * 7.8));
      bed.lp.frequency.setTargetAtTime(mix.windCut * (0.8 * Math.exp(-2.6 * depth) + 0.2) * (1 + gust * 0.5), t, 0.1);
      bed.bp.frequency.setTargetAtTime(mix.windCenter * (0.71 * Math.exp(-1.6 * depth) + 0.29), t, 0.1);
      bed.bp.Q.setTargetAtTime(mix.windQ, t, 0.08);
      bed.gW.gain.setTargetAtTime(0.3 * loud * mix.windLevel * (1 + gust) * weight, t, 0.12);
      const edge = deckWind(altitude, speed);
      const vowel = Math.min(1, edge.open * mix.howlOpen);
      const pitch = mix.howlPitch * (1 - 0.21 * depth) * (1 + gust * 0.09 + 0.027 * Math.sin(t * 2.6));
      bed.throat.frequency.setTargetAtTime((255 + 390 * vowel) * pitch, t, 0.18);
      bed.mouth.frequency.setTargetAtTime((735 + 440 * vowel) * pitch, t, 0.23);
      const voice = solo === 'echo' ? 0 : mix.howl * edge.level * (1 + gust * 0.6);
      bed.howl.gain.setTargetAtTime(voice, t, voice > bed.howl.gain.value ? 0.14 : 0.42);
      bed.o.frequency.setTargetAtTime(30 + 16 * pressure, t, 0.5);
      bed.gO.gain.setTargetAtTime(solo ? 0 : 0.095 * depth * (0.5 + 0.5 * loud) * mix.rumble, t, 0.35);
      bed.rumble.gain.setTargetAtTime(solo ? 0 : mix.rumble * 0.75 * pressure * (1 + 0.3 * gust), t, 0.6);
      // Let the metallic tail surface in the quiet gaps.
      const space = solo === 'wind' ? 0 : solo === 'echo' ? 1 :
        Math.min(1, depth * 3.5) * (1 - 0.68 * Math.min(1, load));
      bed.veil.gain.setTargetAtTime(mix.echo * space * weight, t, solo ? 0.13 : 0.65);
      bed.tone.frequency.setTargetAtTime(mix.echoTone * (1 - 0.45 * depth), t, 0.15);
      const rate = mix.echoRate * (1 - 0.12 * pressure);
      bed.echo.playbackRate.setTargetAtTime(rate, t, 0.4);
      bed.undertone.playbackRate.setTargetAtTime(rate * 0.749, t, 0.55);
      bed.undertoneGain.gain.setTargetAtTime(0.13 + 0.34 * pressure, t, 0.6);
      bed.vibration.gain.setTargetAtTime(0.35 * load * load * mix.vibration, t, 0.08);
      bed.panels.gain.setTargetAtTime(1.8 * load ** 2 * mix.panels, t, 0.16);
      const chatter = Math.max(0, shake - 0.55 * load + 0.18 * load * Math.sin(t * 16));
      bed.fittings.gain.setTargetAtTime(Math.min(1.5, chatter * 2) * mix.fittings * duck, t, 0.02);
      // Leave headroom for a fracture during a hard descent.
      const cavity = solo ? 0 : cavityRattle(altitude, load, t) * mix.cavity;
      bed.rattle.gain.setTargetAtTime(Math.min(1.65, Math.max(cavity, 0.34 * load + 1.4 * shake)) * mix.hullLevel, t, 0.035);
      bed.muffle.frequency.setTargetAtTime(680 + 620 * Math.min(1, shake), t, 0.045);
    },
    thunder(dist: number, level: number, pan: number, { preview, take, returning, delay = 0, wall }: StrikeOptions = {}) {
      const ac = live();
      if (!ac || dist > 45) return;
      const at = ac.currentTime + (preview ? 0.02 + delay : dist / C_SOUND);
      if (preview && !returning) {
        pod?.silence();
        for (const other of pending) {
          pending.delete(other);
          for (const src of other.sources) src.stop();
        }
      }
      // Soften collisions without deleting the rhythm of a return train.
      if (!returning && dist > 1 && [...pending].some(other => Math.abs(other.at - at) < 0.45)) level *= 0.55;
      const hit: Arrival = { at, sources: [] };
      pending.add(hit);
      const options = STRIKES.filter(name => name !== lastStrike);
      const close = dist < 1, far = dist >= 16;
      const name = lastStrike = take ?? (close ? 'clap' : far && !wall ? 'peal' : options[Math.floor(Math.random() * options.length)]);
      const near = Math.exp(-dist / 12);
      const rate = wall ? 0.71 + Math.random() * 0.14 : take ? 1 : close ? 1.08 : 0.73 + 0.21 * near + Math.random() * 0.12;
      Promise.all([clip(ac, name + '.mp3'), clip(ac, 'aftershock.mp3')]).then(([strike, tail]) => {
        if (!pending.has(hit)) return;
        const start = Math.max(at, ac.currentTime + 0.01);
        const p = ac.createStereoPanner();
        p.pan.value = pan * 0.65;
        const cabinBus = cabinMix(ac);
        p.connect(cabinBus.thunder);
        const layer = (buffer: AudioBuffer, offset: number, duration: number, attack: number, peak: number, hz: number) => {
          const src = ac.createBufferSource(), g = gain(ac);
          src.buffer = buffer;
          src.playbackRate.value = rate;
          g.gain.setValueAtTime(0, start);
          g.gain.linearRampToValueAtTime(level * peak, start + attack);
          // The strike decays naturally. Shape only the continuous storm.
          const hold = buffer === strike ? duration * 0.72 : attack + (wall ? 2.4 : 0.25);
          g.gain.setValueAtTime(level * peak, start + hold);
          if (buffer === tail && level * peak > 0) {
            // A second swell rolls back along the opposite wall.
            if (wall) {
              g.gain.linearRampToValueAtTime(level * peak * 0.42, start + duration * 0.39);
              g.gain.linearRampToValueAtTime(level * peak * 0.72, start + duration * 0.55);
              p.pan.setValueAtTime(pan * 0.65, start + hold);
              p.pan.linearRampToValueAtTime(-pan * 0.47, start + duration * 0.58);
            }
            g.gain.exponentialRampToValueAtTime(level * peak * 0.015, start + duration - 0.3);
          }
          g.gain.linearRampToValueAtTime(0, start + duration);
          src.connect(filt(ac, 'lowpass', hz)).connect(g).connect(p);
          if (buffer === strike) g.connect(cabinBus.clap());
          hit.sources.push(src);
          src.onended = () => {
            hit.sources = hit.sources.filter(s => s !== src);
            if (!hit.sources.length) { p.disconnect(); finish(hit); }
          };
          src.start(start, offset);
          src.stop(start + duration);
        };
        const attack = wall ? 0.055 + 0.24 * (1 - near) : close ? 0.003 : far ? 0.32 : 0.016 + 0.034 * (1 - near);
        const crack = wall ? 0.13 + 0.66 * near : close ? 1.35 : 0.12 + 0.86 * near;
        layer(strike, 0, returning ? 0.68 : strike.duration / rate, attack,
          mix.crack * crack * (returning ? 0.74 : 1), wall ? 290 + 380 * near : 210 + 6600 * near ** 2);
        if (!returning) {
          const span = wall ? 12 + 2 * Math.random() : 7.5;
          layer(tail, Math.random() * Math.max(0, tail.duration - span), span / rate, 0.18 + 0.55 * (1 - near),
            mix.roll * (wall ? 0.21 + 0.12 * near : 0.11 + 0.25 * near), 125 + 180 * near);
        }
      }).catch(() => finish(hit));
    },
    /** The briefing's music. at: its second, below 0 for none, Infinity after it. wait: it stands under the title. */
    score(at: number, wait: boolean, level: ScoreMix) {
      const ac = live(), on = at >= 0;
      if (on !== cued) {
        cued = on;
        if (ac) bed?.space?.playbackRate.setTargetAtTime(on ? RUMBLE : 1, ac.currentTime, 0.5);
      }
      if (!on || wait || !ac || !kit.out) { if (music || want.at >= 0) stopMusic(on ? 0.9 : 1.6); return; }
      want = { at, stamp: performance.now() };
      if (music) {
        // A hidden tab stops the briefing's clock, so the music finds its place again.
        const past = at === Infinity;
        // A new order of cuts needs its beats again.
        if (past || music.cuts === MUSIC.cuts && Math.abs(music.from + ac.currentTime - music.t0 - at) < 0.4) return music.set(level, past);
        stopMusic(0.1);
        want = { at, stamp: performance.now() };
      }
      if (loading) return;
      loading = true;
      Promise.all([clip(ac, 'echo.mp3'), import('../../shared/space-sound.js')]).then(([echo, { blast }]) => {
        if (want.at < 0 || music || !live()) return;
        music = playScore(ac, kit.out as AudioNode, want.at + (performance.now() - want.stamp) / 1000, level, echo, blast);
      }).catch(() => {}).finally(() => { loading = false; });
    },
    // Thunder still on its way keeps the context awake.
    get busy() { return pending.size > 0; },
    cancel,
    hide(cut = false) { cancel(); stopMusic(cut ? 0.003 : 0.2); stopBed(cut); pod?.disconnect(); pod = undefined; },
    rest() { resting = true; stopMusic(); stopBed(); kit.rest(() => resting && !pending.size); },
  };
}
