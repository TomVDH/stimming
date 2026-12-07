// @ts-nocheck: audioKit, sound and whenVisible are plain JS in shared/stim.js.
// The space rumble: a constant, dense, deep surround drone, a seamless loop.
// It plays only with sound on; the shell's sound button sets that, off by default.
// K: starchart/choir.js LOOP, FADE, seal, renderBed and the rumble's ZOOM levels.
// K: starchart/sound.js hallOf, ease, unfade and the rumble's chain.
// K: starchart/main.js hear and soundTick: the idle fade and cut.
import { audioKit, sound, whenVisible } from '../../shared/stim.js';

// It renders once into a stereo loop whose end crossfades into its start.
export const LOOP = 24;
const FADE = 3;
// Folds the tail past LOOP back over the head with an equal-power fade, so the loop has no seam.
function seal(buf, ac) {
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
// Two independent deep noise beds, one per side, and a cluster of low sines spread wide.
export async function renderBed(ac, root) {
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
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 140; lp.Q.value = 0.7;
    const lp2 = c.createBiquadFilter();
    lp2.type = 'lowpass'; lp2.frequency.value = 140; lp2.Q.value = 0.7;
    s.connect(lp).connect(lp2).connect(merge, 0, ch);
    s.start(0);
  }
  // The tonal floor: twelve low sines round the root two octaves down, each placed in the field.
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

// Gargantua's root in Hz.
const ROOT = 69.3;
// choir.js ZOOM: the rumble's level in dB, by nearness.
// Nearness is 1 on the long lens, 0 on the full view, -1.75 at x32.
const ZOOM: [number, number][] = [[-1.75, -9], [-0.7, 0], [0, 0], [0.69, 1], [1, 2.3]];
// Deep Field's zoom to nearness: long lens, wide, full, x4, x32.
const NEAR: [number, number][] = [[0, 1], [1, 0.69], [2, 0], [4, -0.7], [7, -1.75]];
// A table's value at x, straight between rows, held past each end.
const at = (tab: [number, number][], x: number) => {
  if (x <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) {
    const [x1, y1] = tab[i], [x0, y0] = tab[i - 1];
    if (x <= x1) return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
  }
  return tab[tab.length - 1][1];
};
// The rumble's gain at Deep Field's zoom z; past x32 it holds.
export const rumbleAt = (z: number) => 10 ** (at(ZOOM, at(NEAR, z)) / 20);

// The voice eases in over XIN s after XWAIT s; the loop plays at 0.12; the hall takes 0.8.
const XIN = 6, XWAIT = 0.4, BED = 0.12, HALL = 0.8;
// Left alone, the sound fades from 86 s and stops at 90 s; ?idle=0.1 scales both for checks.
const IDLE_K = Number(new URLSearchParams(location.search).get('idle')) || 1;
const CUT_AT = 90 * IDLE_K, CUT_FADE = 4 * IDLE_K;

export function createSound(stage: HTMLElement) {
  const kit = audioKit({ gain: 0.385, sleepMs: 3000 });
  // An equal-power curve on a gain, up from 0 or down from where it is.
  function ease(prm, at0, dur, up, ac) {
    const n = 96, c = new Float32Array(n), from = up ? 0 : prm.value;
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * Math.PI / 2; c[i] = up ? Math.sin(x) : from * Math.cos(x); }
    const now = ac ? ac.currentTime : 0;
    const a0 = Math.max(now + 0.002, at0 - 0.005);
    const a1 = Math.max(a0 + 0.004, at0);
    // A new gain starts at 1; it must hold silent until its curve begins.
    if (up) { prm.value = 0; prm.setValueAtTime(0, a0); }
    else if (prm.cancelAndHoldAtTime) prm.cancelAndHoldAtTime(a0);
    else { prm.cancelScheduledValues(a0); prm.setValueAtTime(from, a0); }
    prm.setValueCurveAtTime(c, a1, dur);
  }
  // A wide hall: three long echoes, low passed.
  let hall = null;
  function hallOf(ac) {
    if (hall && hall.ac === ac) return hall.in;
    const inp = ac.createGain();
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 3200; lp.Q.value = 0.7;
    inp.connect(lp);
    for (const [d, g, p] of [[0.11, 0.3, -0.6], [0.23, 0.22, 0.6], [0.41, 0.15, 0]]) {
      const dl = ac.createDelay(1);
      dl.delayTime.value = d;
      const gn = ac.createGain();
      gn.gain.value = g;
      const pn = ac.createStereoPanner();
      pn.pan.value = p;
      lp.connect(dl).connect(gn).connect(pn).connect(kit.out);
    }
    hall = { ac, in: inp };
    return inp;
  }

  let bed = null, drone = null, level = rumbleAt(2);
  // The voice: the loop, its zoom level, then the eased gain into the out and the hall.
  function start() {
    const ac = kit.live();
    if (!ac || (drone && drone.ac === ac)) return;
    const t = ac.currentTime + 0.02;
    const g = ac.createGain();
    ease(g.gain, t + XWAIT, XIN, true, ac);
    g.connect(kit.out);
    const send = ac.createGain();
    send.gain.value = HALL;
    g.connect(send).connect(hallOf(ac));
    const rumOn = ac.createGain();
    rumOn.gain.value = level;
    rumOn.connect(g);
    const me = { ac, g, rumOn, src: null };
    drone = me;
    const bedP = bed && bed.ac === ac ? Promise.resolve(bed.b) : renderBed(ac, ROOT).then(b => (bed = { ac, b }).b);
    bedP.then(b => {
      // A mute or a hidden tab won the race: drop this one.
      if (drone !== me || kit.live() !== ac) return;
      const s = ac.createBufferSource();
      s.buffer = b;
      s.loop = true;
      const a = ac.createGain();
      a.gain.value = BED;
      s.connect(a).connect(rumOn);
      s.start(ac.currentTime + 0.02, Math.random() * LOOP);
      me.src = s;
    });
  }
  function quiet() {
    if (!drone) return;
    try { drone.src?.stop(); } catch { /* Not started. */ }
    drone.g.disconnect();
    drone = null;
  }
  // Fades the voice out over dur s, before the cut.
  function fade(dur) {
    if (drone) ease(drone.g.gain, drone.ac.currentTime, dur, false, drone.ac);
  }
  // Stops a fade and brings the voice back over about 2 s.
  function unfade() {
    if (!drone) return;
    const t = drone.ac.currentTime, p = drone.g.gain;
    if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else { p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); }
    p.setTargetAtTime(1, t, 0.7);
  }

  // The stage: awake, fade or cut.
  let heardAt = performance.now(), timer = 0, state = 'awake', visible = true;
  // Input brings the sound back from where it is.
  function hear() {
    heardAt = performance.now();
    if (!visible) return;
    const was = state;
    state = 'awake';
    if (was === 'fade') unfade();
    // The page has had a gesture, so the context may resume without a new one.
    if (was === 'cut' && sound.on && kit.ac?.state === 'suspended' && navigator.userActivation?.hasBeenActive !== false) kit.wake();
    if (sound.on) start();
    if (!timer) timer = setTimeout(tick, (CUT_AT - CUT_FADE) * 1000);
  }
  // One timer: it checks the idle time and arms itself for the next stage.
  function tick() {
    timer = 0;
    if (!visible || !sound.on || state === 'cut') return;
    const idle = (performance.now() - heardAt) / 1000;
    if (idle >= CUT_AT) {
      state = 'cut';
      quiet();
      kit.rest(() => state === 'cut');
      return;
    }
    let next = CUT_AT - CUT_FADE;
    if (idle >= CUT_AT - CUT_FADE) {
      if (state !== 'fade') { fade(CUT_AT - idle); state = 'fade'; }
      next = CUT_AT;
    }
    timer = setTimeout(tick, (next - idle) * 1000 + 20);
  }
  // Plain mouse moves do not wake it; presses, wheels and keys do.
  // The shell's unlock runs first, in the capture phase, so the context is asked to resume.
  for (const t of ['pointerdown', 'wheel', 'keydown']) addEventListener(t, hear, { passive: true });
  whenVisible(stage, on => {
    visible = on;
    if (on) hear();
    else { quiet(); clearTimeout(timer); timer = 0; }
  });
  sound.onChange(on => {
    if (on) { state = 'cut'; hear(); }
    else { quiet(); clearTimeout(timer); timer = 0; }
  });

  const api = {
    // The zoom mix, once a frame while the loop runs.
    mix(z: number) {
      const r = rumbleAt(z);
      if (Math.abs(r - level) < 0.01) return;
      level = r;
      if (drone) drone.rumOn.gain.setTargetAtTime(r, drone.ac.currentTime, 0.4);
    },
    // For checks under ?dev.
    get state() { return { state, on: sound.on, ac: kit.ac?.state ?? null, playing: !!drone?.src, level }; },
  };
  if (new URLSearchParams(location.search).has('dev')) Object.assign(globalThis, { deepfieldSound: api });
  return api;
}
