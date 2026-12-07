// The space rumble, ported from Star Chart: a deep surround drone.
// Muted by default; the shell's sound button turns it on.
// Left alone 90 s, it fades over 4 s and stops; input brings it back.
import { audioKit, sound, whenVisible } from '../../shared/stim.js';

// Star Chart's Sun sits in A sharp; the rumble takes its root, an octave down.
const ROOT = 233.08 / 2;
// The loop's length and the fold that hides its seam, in seconds.
const LOOP = 24, FADE = 3;
// Star Chart's levels: the bed, the echo send, the kit.
const BED = 0.12, SEND = 0.8;
// The fade in after a start, and the idle cut.
const RISE = 6, CUT_AT = 90, CUT_FADE = 4;
// choir.js ZOOM: the rumble's level in dB, by nearness.
// Nearness is 1 on the long lens, 0 on the full view, -1.75 at x32.
const ZOOM: [number, number][] = [[-1.75, -9], [-0.7, 0], [0, 0], [0.69, 1], [1, 2.3]];
// The Planetarium's zoom to nearness: nearest stop, middle, full, x4, x32.
const NEAR: [number, number][] = [[0, 1], [1, 0.69], [2, 0], [3.6, -0.7], [6, -1.75]];
// A table's value at x, straight between rows, held past each end.
const at = (tab: [number, number][], x: number) => {
  if (x <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) {
    const [x1, y1] = tab[i], [x0, y0] = tab[i - 1];
    if (x <= x1) return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
  }
  return tab[tab.length - 1][1];
};
// The rumble's gain at zoom z: louder as the eye nears the world.
export const rumbleAt = (z: number) => 10 ** (at(ZOOM, at(NEAR, z)) / 20);

// Folds the tail past LOOP back over the head with an equal-power fade.
function seal(buf: AudioBuffer, ac: BaseAudioContext) {
  const sr = buf.sampleRate, n = LOOP * sr, f = FADE * sr;
  const out = ac.createBuffer(2, n, sr);
  for (let ch = 0; ch < 2; ch++) {
    const a = buf.getChannelData(ch), o = out.getChannelData(ch);
    o.set(a.subarray(0, n));
    for (let i = 0; i < f; i++) {
      const k = i / f;
      o[i] = a[i] * Math.sin(k * Math.PI / 2) + a[n + i] * Math.cos(k * Math.PI / 2);
    }
  }
  return out;
}

// Two independent deep noise beds, one per side, and twelve low sines spread wide.
async function renderBed(ac: BaseAudioContext, root: number) {
  const sr = ac.sampleRate, len = LOOP + FADE;
  const c = new OfflineAudioContext(2, len * sr, sr);
  const merge = c.createChannelMerger(2);
  merge.connect(c.destination);
  for (let ch = 0; ch < 2; ch++) {
    const b = c.createBuffer(1, len * sr, sr);
    const d = b.getChannelData(0);
    let x = 0;
    for (let i = 0; i < d.length; i++) { x = (x + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = x * 3.5; }
    const s = c.createBufferSource();
    s.buffer = b;
    const lp = c.createBiquadFilter(), lp2 = c.createBiquadFilter();
    for (const f of [lp, lp2]) { f.type = 'lowpass'; f.frequency.value = 140; f.Q.value = 0.7; }
    s.connect(lp).connect(lp2).connect(merge, 0, ch);
    s.start(0);
  }
  const tone = c.createGain();
  tone.gain.value = 0.05;
  tone.connect(c.destination);
  for (let k = 0; k < 12; k++) {
    const o = c.createOscillator();
    o.frequency.value = root * [0.25, 0.375, 0.5][k % 3] * (1 + (k - 5.5) * 0.0016);
    const p = c.createStereoPanner();
    p.pan.value = ((k * 5) % 12) / 5.5 - 1;
    o.connect(p).connect(tone);
    o.start(0);
  }
  return seal(await c.startRendering(), ac);
}

// Each world's radio voice: a loop drawn into c, or none.
type Voice = (c: OfflineAudioContext, len: number) => void;
// The voice's level over the rumble, and its crossfade in seconds.
const VOICE = 0.5, SWAP = 1.5;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

// A short noise click through a high pass: a lightning stroke's sferic.
function sferic(c: OfflineAudioContext, t: number, amp: number, pan: number, out: AudioNode = c.destination) {
  const n = Math.ceil(0.004 * c.sampleRate), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = c.createBufferSource(), hp = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner();
  s.buffer = b; hp.type = 'highpass'; hp.frequency.value = 1200; g.gain.value = amp; p.pan.value = pan;
  s.connect(hp).connect(g).connect(p).connect(out);
  s.start(t);
}

// Vowel formants in Hz, with each band's gain: the radio sung, not received.
const VOWELS: Record<string, [number, number][]> = {
  ah: [[730, 1], [1090, 0.5], [2440, 0.25]],
  oh: [[570, 1], [840, 0.6], [2410, 0.2]],
  oo: [[300, 1], [870, 0.4], [2240, 0.15]],
  ee: [[270, 1], [2290, 0.5], [3010, 0.3]],
};
// A bus that sings what enters it through a vowel's formant bands.
function sung(c: OfflineAudioContext, vowel: string) {
  const bus = c.createGain(), out = c.createGain();
  // The bands keep little energy; this makes it up.
  out.gain.value = 3;
  out.connect(c.destination);
  for (const [f, k] of VOWELS[vowel]) {
    const bp = c.createBiquadFilter(), g = c.createGain();
    bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 6; g.gain.value = k;
    bus.connect(bp).connect(g).connect(out);
  }
  return bus;
}
// A sung line along a pitch curve: three detuned saws, a small section.
function voiceLine(c: OfflineAudioContext, out: AudioNode, t: number, curve: Float32Array, dur: number, amp: number, pan: number) {
  const g = c.createGain(), p = c.createStereoPanner();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(amp, t + Math.min(0.08, dur / 3));
  g.gain.setTargetAtTime(0, t + dur * 0.6, dur / 5);
  p.pan.value = pan;
  g.connect(p).connect(out);
  for (const cents of [-7, 0, 6]) {
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.detune.value = cents + rnd(-2, 2);
    o.frequency.setValueCurveAtTime(curve, t, dur);
    o.connect(g);
    o.start(t); o.stop(t + dur + 0.3);
  }
}

// Earth's VLF radio, sung: breath for the hiss, voices for chorus and whistlers.
const earth: Voice = (c, len) => {
  const bus = sung(c, 'ah');
  // The band's hiss becomes breath through the vowel.
  const n = len * c.sampleRate, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(), g = c.createGain();
  s.buffer = b; g.gain.value = 0.02;
  s.connect(g).connect(bus);
  s.start(0);
  // Sferics: far lightning, a few soft clicks a second, left dry.
  for (let t = rnd(0, 0.3); t < len; t += rnd(0.08, 0.8)) sferic(c, t, rnd(0.02, 0.12) ** 1.5, rnd(-0.6, 0.6));
  // Dawn chorus, two octaves down: bursts of rising sung notes.
  for (let t = rnd(0.5, 2); t < len - 2; t += rnd(2.5, 5)) {
    const end = t + rnd(1, 2.2), pan = rnd(-0.4, 0.4);
    for (let u = t; u < end; u += rnd(0.12, 0.35)) {
      const dur = rnd(0.25, 0.6), f0 = rnd(250, 500), k = rnd(1.3, 1.8);
      const curve = Float32Array.from({ length: 32 }, (_, i) => f0 * k ** ((i / 31) ** 0.8));
      voiceLine(c, bus, u, curve, dur, rnd(0.02, 0.045), pan + rnd(-0.2, 0.2));
    }
  }
  // Whistlers, three octaves down: a click, then a long falling sung line.
  for (let t = rnd(2, 6); t < len - 3; t += rnd(7, 12)) {
    sferic(c, t, 0.15, 0);
    const dur = rnd(1.8, 2.6), hi = rnd(750, 1000), lo = rnd(80, 110);
    const curve = Float32Array.from({ length: 64 }, (_, i) => { const x = i / 63; return lo + (hi - lo) / (1 + 6 * x) ** 2; });
    voiceLine(c, bus, t + 0.05, curve, dur, 0.05, rnd(-0.2, 0.2));
  }
};
// Jupiter's decametric radio, sung: breath that swells like surf, storms of sung consonants.
const jupiter: Voice = (c, len) => {
  const bus = sung(c, 'oh');
  const n = len * c.sampleRate, b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
  const s = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
  s.buffer = b; bp.type = 'lowpass'; bp.frequency.value = 2400; bp.Q.value = 0.5;
  // L-bursts: the noise swells and ebbs like surf, every second or two.
  g.gain.setValueAtTime(0.02, 0);
  for (let t = rnd(0, 1); t < len; t += rnd(0.8, 2.6)) {
    g.gain.setTargetAtTime(rnd(0.03, 0.12), t, 0.12);
    g.gain.setTargetAtTime(0.008, t + rnd(0.3, 0.7), 0.35);
  }
  s.connect(bp).connect(g).connect(bus);
  s.start(0);
  // S-bursts: dense pops, like rain on a roof, in storms under a second long.
  for (let t = rnd(1, 3); t < len - 1; t += rnd(2, 5)) {
    const end = t + rnd(0.3, 1.2), pan = rnd(-0.5, 0.5);
    for (let u = t; u < end; u += rnd(0.004, 0.035)) sferic(c, u, rnd(0.02, 0.09), pan + rnd(-0.2, 0.2), bus);
  }
};
// Saturn's kilometric radiation, sung an octave down: voices that drift and wind.
const saturn: Voice = (c, len) => {
  const bus = sung(c, 'oo');
  // A faint hiss under the tones.
  const n = len * c.sampleRate, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
  s.buffer = b; bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.7; g.gain.value = 0.01;
  s.connect(bp).connect(g).connect(bus);
  s.start(0);
  // Each tone winds on a smooth random walk with a fast warble on top.
  for (let t = rnd(0, 1); t < len - 1; t += rnd(0.6, 1.8)) {
    const dur = Math.min(rnd(2, 5.5), len - t), k = 96;
    let f = rnd(350, 1100), v = 0;
    const rate = rnd(5, 11), depth = rnd(0.02, 0.06), ph = rnd(0, 6.3);
    const curve = Float32Array.from({ length: k }, (_, i) => {
      v = 0.85 * v + rnd(-1, 1) * 0.02;
      f = Math.min(1600, Math.max(250, f * (1 + v)));
      return f / 2 * (1 + depth * Math.sin(ph + rate * dur * i / (k - 1) * 2 * Math.PI));
    });
    voiceLine(c, bus, t, curve, dur, rnd(0.012, 0.03), rnd(-0.6, 0.6));
  }
};
// Noise through a band pass whose centre wanders: a howling hiss.
function howl(c: OfflineAudioContext, len: number, lo: number, hi: number, amp: number, out: AudioNode) {
  const n = len * c.sampleRate, b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
  const s = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
  s.buffer = b; bp.type = 'bandpass'; bp.Q.value = 3; g.gain.value = amp;
  bp.frequency.setValueAtTime(lo, 0);
  for (let t = 0; t < len; t += rnd(1.5, 3.5)) bp.frequency.setTargetAtTime(rnd(lo, hi), t, 0.8);
  s.connect(bp).connect(g).connect(out);
  s.start(0);
}
// A held sung note that swells and fades: a plasma wave line in Voyager's receiver.
function line(c: OfflineAudioContext, len: number, f: number, amp: number, out: AudioNode) {
  const g = c.createGain();
  g.gain.setValueAtTime(0, 0);
  for (let t = 0; t < len; t += rnd(3, 7)) g.gain.setTargetAtTime(rnd(0, 1) < 0.6 ? amp : 0, t, 1.2);
  g.connect(out);
  for (const cents of [-6, 0, 5]) {
    const o = c.createOscillator();
    o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = cents;
    o.connect(g);
    o.start(0);
  }
}
// Uranus, as Voyager 2 heard it in 1986, sung: a howling breath and two held notes.
const uranus: Voice = (c, len) => {
  const bus = sung(c, 'oo');
  howl(c, len, 400, 1400, 0.03, bus);
  line(c, len, 281, 0.012, bus);
  line(c, len, 421, 0.008, bus);
};
// Neptune, Voyager 2 in 1989, sung: a darker breath, a low held note, falling calls.
const neptune: Voice = (c, len) => {
  const bus = sung(c, 'oo');
  howl(c, len, 200, 700, 0.03, bus);
  line(c, len, 98, 0.015, bus);
  for (let t = rnd(1, 3); t < len - 1; t += rnd(2.5, 6)) {
    const dur = rnd(0.25, 0.6), hi = rnd(900, 1400);
    const curve = Float32Array.from({ length: 24 }, (_, i) => hi / 3 * (1 - 0.45 * i / 23));
    voiceLine(c, bus, t, curve, dur, 0.02, rnd(-0.5, 0.5));
  }
};
// Mercury, as BepiColombo heard it in 2021, sung: a thin, quick chorus, higher than Earth's.
const mercury: Voice = (c, len) => {
  const bus = sung(c, 'ee');
  for (let t = rnd(0.3, 1); t < len - 1; t += rnd(1.5, 3.5)) {
    const end = t + rnd(0.6, 1.4), pan = rnd(-0.5, 0.5);
    for (let u = t; u < end; u += rnd(0.06, 0.16)) {
      const dur = rnd(0.12, 0.3), f0 = rnd(500, 900), k = rnd(1.2, 1.6);
      const curve = Float32Array.from({ length: 24 }, (_, i) => f0 * k ** (i / 23));
      voiceLine(c, bus, u, curve, dur, rnd(0.008, 0.02), pan + rnd(-0.2, 0.2));
    }
  }
};
// Venus, as Parker Solar Probe heard its upper air in 2020, sung: a low, wavering hum.
const venus: Voice = (c, len) => {
  const bus = sung(c, 'oh');
  howl(c, len, 150, 450, 0.015, bus);
  for (const f of [55, 82.5]) {
    const k = 128, ph = rnd(0, 6.3), rate = rnd(0.15, 0.4);
    const curve = Float32Array.from({ length: k }, (_, i) => f * (1 + 0.03 * Math.sin(ph + rate * len * i / (k - 1) * 2 * Math.PI)));
    voiceLine(c, bus, 0, curve, len, 0.02, rnd(-0.3, 0.3));
  }
};
const VOICES: Partial<Record<string, Voice>> = { mercury, venus, earth, jupiter, io: jupiter, saturn, titan: saturn, uranus, neptune };
// A body's voice level against the others: Io stirs Jupiter's bursts; Titan sits deep in Saturn's field.
const LEVEL: Partial<Record<string, number>> = { io: 1.4, titan: 0.6 };

// Renders a world's voice into a sealed loop.
async function renderVoice(ac: BaseAudioContext, v: Voice) {
  const sr = ac.sampleRate, len = LOOP + FADE;
  const c = new OfflineAudioContext(2, len * sr, sr);
  v(c, len);
  return seal(await c.startRendering(), ac);
}

// Star Chart's echo hall: three panned taps behind a low pass.
function hallOf(ac: AudioContext, out: AudioNode) {
  const inp = ac.createGain(), lp = ac.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 3200;
  inp.connect(lp);
  for (const [d, g, p] of [[0.11, 0.3, -0.6], [0.23, 0.22, 0.6], [0.41, 0.15, 0]]) {
    const dl = ac.createDelay(1), gn = ac.createGain(), pn = ac.createStereoPanner();
    dl.delayTime.value = d; gn.gain.value = g; pn.pan.value = p;
    lp.connect(dl).connect(gn).connect(pn).connect(out);
  }
  return inp;
}

type Drone = { ac: AudioContext; g: GainNode; zoom: GainNode; s: AudioBufferSourceNode | null };
type Radio = { id: string; g: GainNode; s: AudioBufferSourceNode | null };

export function bindRumble(stage: HTMLElement) {
  const kit = audioKit({ gain: 0.385, sleepMs: 3000, noiseSeconds: 0 });
  let bed: { ac: AudioContext; b: Promise<AudioBuffer> } | null = null;
  let drone: Drone | null = null;
  let heardAt = performance.now(), timer = 0, shown = true, level = rumbleAt(2);
  // The shown world, its voice playing, and each voice's loop once drawn.
  let world = '', radio: Radio | null = null;
  const loops = new Map<string, { ac: BaseAudioContext; b: Promise<AudioBuffer> }>();

  // Fades the playing voice out and the world's voice in.
  function tune() {
    const d = drone;
    if (!d || radio?.id === world) return;
    const t = d.ac.currentTime;
    if (radio) {
      const old = radio;
      old.g.gain.cancelScheduledValues(t);
      old.g.gain.setTargetAtTime(0, t, SWAP / 3);
      setTimeout(() => { try { old.s?.stop(); } catch { /* not started */ } old.g.disconnect(); }, SWAP * 1000 + 200);
      radio = null;
    }
    const v = VOICES[world];
    if (!v) return;
    const g = d.ac.createGain();
    g.gain.value = 0;
    g.connect(d.g);
    const r: Radio = { id: world, g, s: null };
    radio = r;
    let l = loops.get(world);
    if (!l || l.ac !== d.ac) { l = { ac: d.ac, b: renderVoice(d.ac, v) }; loops.set(world, l); }
    void l.b.then(b => {
      // A newer world or a stop won the race.
      if (radio !== r || drone !== d) return;
      const src = d.ac.createBufferSource();
      src.buffer = b;
      src.loop = true;
      src.connect(g);
      src.start(d.ac.currentTime + 0.02, Math.random() * LOOP);
      g.gain.setTargetAtTime(VOICE * (LEVEL[r.id] ?? 1), d.ac.currentTime, SWAP / 3);
      r.s = src;
    });
  }

  function start() {
    const ac = kit.live() as AudioContext | null;
    if (!ac || drone || !kit.out) return;
    const g = ac.createGain(), t = ac.currentTime;
    g.gain.setValueAtTime(0, t);
    g.gain.setTargetAtTime(1, t, RISE / 3);
    g.connect(kit.out);
    const s = ac.createGain();
    s.gain.value = SEND;
    g.connect(s).connect(hallOf(ac, kit.out));
    const zoom = ac.createGain();
    zoom.gain.value = level;
    zoom.connect(g);
    const d: Drone = { ac, g, zoom, s: null };
    drone = d;
    if (!bed || bed.ac !== ac) bed = { ac, b: renderBed(ac, ROOT) };
    void bed.b.then(b => {
      // Mute, a hidden tab or a newer start won the race.
      if (drone !== d || kit.live() !== ac) return;
      const src = ac.createBufferSource();
      src.buffer = b;
      src.loop = true;
      const a = ac.createGain();
      a.gain.value = BED;
      src.connect(a).connect(zoom);
      src.start(ac.currentTime + 0.02, Math.random() * LOOP);
      d.s = src;
    });
    tune();
  }
  function quiet() {
    clearTimeout(timer);
    timer = 0;
    if (!drone) return;
    try { drone.s?.stop(); } catch { /* not started */ }
    try { radio?.s?.stop(); } catch { /* not started */ }
    radio = null;
    drone.g.disconnect();
    drone = null;
  }
  // Fades to silence over dur seconds; input before the end brings it back.
  function fade(dur: number) {
    if (!drone) return;
    const p = drone.g.gain, t = drone.ac.currentTime;
    p.cancelScheduledValues(t);
    p.setValueAtTime(p.value, t);
    p.linearRampToValueAtTime(0, t + dur);
  }
  function tick() {
    timer = 0;
    const idle = (performance.now() - heardAt) / 1000;
    if (idle >= CUT_AT) { quiet(); kit.rest(() => true); return; }
    if (idle >= CUT_AT - CUT_FADE) { fade(CUT_AT - idle); timer = window.setTimeout(tick, (CUT_AT - idle) * 1000 + 20); return; }
    timer = window.setTimeout(tick, (CUT_AT - CUT_FADE - idle) * 1000 + 20);
  }
  // Input wakes it; a fading drone comes back to full.
  function hear() {
    heardAt = performance.now();
    if (!sound.on || !shown) return;
    // After a cut the context rests; a page with a past gesture may resume it.
    if (kit.ac?.state === 'suspended' && navigator.userActivation?.hasBeenActive !== false) kit.wake();
    if (drone) {
      const p = drone.g.gain, t = drone.ac.currentTime;
      p.cancelScheduledValues(t);
      p.setValueAtTime(p.value, t);
      p.setTargetAtTime(1, t, 0.7);
    } else start();
    if (!timer) timer = window.setTimeout(tick, (CUT_AT - CUT_FADE) * 1000);
  }

  for (const ev of ['pointerdown', 'wheel'] as const) stage.addEventListener(ev, hear, { passive: true });
  addEventListener('keydown', hear);
  sound.onChange((on: boolean) => { if (on) hear(); else quiet(); });
  whenVisible(stage, (on: boolean) => { shown = on; if (on) hear(); else quiet(); });
  return {
    kit,
    get playing() { return !!drone?.s; },
    // The zoom's level and the world's voice, once a frame; both ease.
    mix(z: number, id: string) {
      if (id !== world) { world = id; tune(); }
      const r = rumbleAt(z);
      if (Math.abs(r - level) < 0.01) return;
      level = r;
      if (drone) drone.zoom.gain.setTargetAtTime(r, drone.ac.currentTime, 0.4);
    },
  };
}
