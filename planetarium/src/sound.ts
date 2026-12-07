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
  }
  function quiet() {
    clearTimeout(timer);
    timer = 0;
    if (!drone) return;
    try { drone.s?.stop(); } catch { /* not started */ }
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
    // The zoom's level, once a frame; it eases.
    mix(z: number) {
      const r = rumbleAt(z);
      if (Math.abs(r - level) < 0.01) return;
      level = r;
      if (drone) drone.zoom.gain.setTargetAtTime(r, drone.ac.currentTime, 0.4);
    },
  };
}
