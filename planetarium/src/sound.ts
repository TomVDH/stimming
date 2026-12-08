// The space rumble, ported from Star Chart: a deep surround drone.
// Over it, each world's voice on Star Chart's choir engine; presets in voices.ts.
// Muted by default; the shell's sound button turns it on.
// Left alone 90 s, it fades over 4 s and stops; input brings it back.
import { audioKit, sound, whenVisible } from '../../shared/stim.js';
// The engine runs from Star Chart's build; its types come from the source.
import * as engine from '../../starchart/dist/choir.js';
import type * as Engine from '../../starchart/src/choir.ts';
import type { ChoirEvent, ChoirVoice } from '../../starchart/src/choir.ts';
import type { ScoreEvent } from './score.ts';
import { singOf, type Sing } from './voices.ts';
import { score } from './score.ts';
import type { WorldId } from './world/bodies.ts';

const { choir, zoomAt } = engine as unknown as typeof Engine;

// Star Chart's Sun sits in A sharp; the rumble takes its root, an octave down.
const ROOT = 233.08 / 2;
// The loop's length and the fold that hides its seam, in seconds.
export const LOOP = 24;
const FADE = 3;
// Star Chart's levels: the bed, the echo send, the kit.
const BED = 0.12, SEND = 0.8;
// Star Chart's choir level, and the rumble it feeds into the choir's reverb.
const CHOIR = 0.85, GLUE = 0.6;
// A world switch: the old voice leaves over XOUT s, the new one rises over XIN s.
const XOUT = 5, XIN = 6;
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

// What plays a world: Star Chart's choir, or the score engine. Both queue ahead, take the zoom's layers, and feed a room.
export type Singer = Pick<ChoirVoice, 'until' | 'sing' | 'setLayers' | 'voices'> & { cv: AudioNode; chordAt?: (t: number) => unknown; mix?: (m: Record<string, number>) => void };
export type Voice = { id: WorldId; v: Singer; sing: Sing; x: GainNode; glue: GainNode; os: AudioScheduledSourceNode[]; ahead: number; timer: number };
export interface PlayOptions { live?: boolean; fadeIn?: number; fadeOut?: number; from?: number; onEvent?: (e: ChoirEvent | ScoreEvent) => void }
// The Planetarium's zoom stops, as the lab names them.
export const STOPS: [number, string][] = [[0, 'nearest stop'], [1, 'middle'], [2, 'full view'], [3.6, '×4'], [6, '×32']];
export const nearAt = (z: number) => at(NEAR, z);

// The sound chain, shared by the toy and the synth lab: the rumble, its hall, and the world's voice over it.
// Everything runs through g, so a rise, the idle cut and mute take it all.
export function mixOf(ac: AudioContext, out: AudioNode, z = 2) {
  const dB = (x: number) => 10 ** (x / 20);
  let level = rumbleAt(z), near = nearAt(z), voice: Voice | null = null, bedSrc: AudioBufferSourceNode | null = null, stopped = false;
  const g = ac.createGain();
  g.connect(out);
  const hall = hallOf(ac, g), send = ac.createGain();
  send.gain.value = SEND;
  // zoom: the rumble's level by zoom. rum: on or off, for the lab.
  const zoom = ac.createGain(), rum = ac.createGain();
  zoom.gain.value = level;
  zoom.connect(rum).connect(g);
  rum.connect(send).connect(hall);
  // The choir skips the echo hall: its own reverb carries it.
  const hum = ac.createGain();
  hum.gain.value = CHOIR * dB(zoomAt(near).choir);
  hum.connect(g);
  void bedOf(ac).then(b => {
    if (stopped) return;
    const src = ac.createBufferSource();
    src.buffer = b;
    src.loop = true;
    const a = ac.createGain();
    a.gain.value = BED;
    src.connect(a).connect(zoom);
    src.start(ac.currentTime + 0.02, Math.random() * LOOP);
    bedSrc = src;
  });
  function leave(old: Voice, t: number, dur: number) {
    clearInterval(old.timer);
    old.x.gain.cancelScheduledValues(t);
    old.x.gain.setValueAtTime(old.x.gain.value, t);
    old.x.gain.linearRampToValueAtTime(0, t + dur);
    for (const o of old.os) { try { o.stop(t + dur + 0.1); } catch { /* stopped */ } }
    setTimeout(() => { old.x.disconnect(); old.glue.disconnect(); }, (dur + 1) * 1000);
  }
  return {
    g,
    get voice() { return voice; },
    get playing() { return !!bedSrc; },
    // A world's voice; one already playing crossfades out.
    play(id: WorldId, sing: Sing, o: PlayOptions = {}) {
      const t = ac.currentTime + 0.02;
      if (voice) leave(voice, t, o.fadeOut ?? XOUT);
      const x = ac.createGain();
      x.gain.setValueAtTime(0, t);
      x.gain.linearRampToValueAtTime(1, t + (o.fadeIn ?? (voice ? XIN : 0.1)));
      x.connect(hum);
      const os: AudioScheduledSourceNode[] = [];
      const v: Singer = sing.kind === 'score'
        ? score(ac, { t, key: sing.key, s: sing.s, out: x, os, from: o.from, onEvent: o.onEvent, all: o.live })
        : choir(ac, { t, base: sing.key * 2, p: sing.p, out: x, hall, os, live: o.live, onEvent: o.onEvent });
      v.setLayers(zoomAt(near));
      // The choir queues 240 s at once. The score queues 20 s, as each note is its own nodes,
      // and a 4 s timer keeps it ahead, so the toy's idle frames need not.
      const ahead = sing.kind === 'score' ? 20 : o.live ? 8 : 240;
      v.sing(t + ahead);
      const glue = ac.createGain();
      glue.gain.value = GLUE;
      rum.connect(glue).connect(v.cv);
      const me: Voice = { id, v, sing, x, glue, os, ahead, timer: 0 };
      if (sing.kind === 'score') me.timer = window.setInterval(() => { if (ac.currentTime > v.until - ahead / 2) v.sing(ac.currentTime + ahead); }, 4000);
      voice = me;
      return voice;
    },
    // Keeps the voice's queue ahead of the clock by `ahead` s.
    top(ahead = voice?.ahead ?? 240) { if (voice && ac.currentTime > voice.v.until - ahead / 6) voice.v.sing(ac.currentTime + ahead); },
    // The zoom: the rumble and the voice ease to it.
    zoom(zz: number) {
      const r = rumbleAt(zz), nr = nearAt(zz);
      if (Math.abs(r - level) < 0.01 && Math.abs(nr - near) < 0.01) return;
      level = r;
      near = nr;
      const t = ac.currentTime, zm = zoomAt(near);
      zoom.gain.setTargetAtTime(r, t, 0.4);
      hum.gain.setTargetAtTime(CHOIR * dB(zm.choir), t, 0.4);
      voice?.v.setLayers(zm);
    },
    rumble(on: boolean) { rum.gain.setTargetAtTime(on ? 1 : 0, ac.currentTime, 0.2); },
    // Fades the voice out, as a stop in the lab.
    hush(dur = 1.2) { if (voice) { leave(voice, ac.currentTime, dur); voice = null; } },
    stop() {
      if (voice) clearInterval(voice.timer);
      stopped = true;
      try { bedSrc?.stop(); } catch { /* not started */ }
      for (const o of voice?.os || []) { try { o.stop(); } catch { /* not started */ } }
      g.disconnect();
      voice = null;
    },
  };
}
export type Mix = ReturnType<typeof mixOf>;
// The rumble's loop, rendered once per audio context.
const beds = new WeakMap<BaseAudioContext, Promise<AudioBuffer>>();
const bedOf = (ac: BaseAudioContext) => { let b = beds.get(ac); if (!b) beds.set(ac, b = renderBed(ac, ROOT)); return b; };

export function bindRumble(stage: HTMLElement) {
  const kit = audioKit({ gain: 0.385, sleepMs: 3000, noiseSeconds: 0 });
  let mix: Mix | null = null, mixAc: AudioContext | null = null;
  let heardAt = performance.now(), timer = 0, shown = true, z = 2, world: WorldId = 'earth';

  function start() {
    const ac = kit.live() as AudioContext | null;
    if (!ac || mix || !kit.out) return;
    mix = mixOf(ac, kit.out, z);
    mixAc = ac;
    const t = ac.currentTime;
    mix.g.gain.setValueAtTime(0, t);
    mix.g.gain.setTargetAtTime(1, t, RISE / 3);
    const sg = singOf(world);
    if (sg) mix.play(world, sg);
  }
  function quiet() {
    clearTimeout(timer);
    timer = 0;
    mix?.stop();
    mix = null;
  }
  // Fades to silence over dur seconds; input before the end brings it back.
  function fade(dur: number) {
    if (!mix || !mixAc) return;
    const p = mix.g.gain, t = mixAc.currentTime;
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
  // Input wakes it; a fading mix comes back to full.
  function hear() {
    heardAt = performance.now();
    if (!sound.on || !shown) return;
    // After a cut the context rests; a page with a past gesture may resume it.
    if (kit.ac?.state === 'suspended' && navigator.userActivation?.hasBeenActive !== false) kit.wake();
    if (mix && mixAc) {
      const p = mix.g.gain, t = mixAc.currentTime;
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
    get playing() { return !!mix?.playing; },
    get world() { return world; },
    // The zoom and the world, once a frame: levels ease, a new world crossfades, the voice's queue stays full.
    mix(zz: number, w: WorldId) {
      z = zz;
      const sg = w !== world ? singOf(w) : null;
      if (!mix) { if (sg) world = w; return; }
      if (sg) { world = w; mix.play(w, sg); } else mix.top();
      mix.zoom(zz);
    },
  };
}
