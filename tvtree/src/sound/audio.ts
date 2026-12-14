// Load order: setup runs first, so the shell and its sound switch are up.
import '../setup.ts';
import { sound } from '../../../shared/stim.js';
import { clamp } from '../util.ts';
import { state } from '../state.ts';
import { raf } from '../loop.ts';
import { held } from '../input.ts';

/* ---------- sound: synthesised, started by the first gesture ---------- */
export const MAXV = 24, LEAD = 0.004;
let ac: AudioContext | null = null, out: GainNode | null = null, fx: GainNode | null = null, noise: AudioBuffer | null = null, askedAt = -1e9, restT = 0;
export let voices = 0;
let hum: { hg: GainNode; sg: GainNode; wg: GainNode; wl: BiquadFilterNode } | null = null;
let humAt = 0;
export const gap = { clunk: 0, hiss: 0, zip: 0, on: 0, bonk: 0, sync: 0, thunk: 0 };
export const jit = (x: number) => 1 + (Math.random() * 2 - 1) * x;
// Busy moments soften each voice; the compressor catches the rest.
export const level = () => 1 / (1 + 0.07 * voices);
// The loop forgets the last hum level when it stops.
export const resetHum = () => { humAt = -1e9; };

export function audio() {
  if (!ac) {
    const AC = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try { ac = new AC(); } catch { return; }
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 6; comp.ratio.value = 4;
    comp.attack.value = 0.002; comp.release.value = 0.12;
    out = ac.createGain();
    out.gain.value = 0.55;
    out.connect(comp);
    // Voices sit far below the hum bed.
    fx = ac.createGain();
    fx.gain.value = 0.3;
    fx.connect(out);
    comp.connect(ac.destination);
    // One second of white noise feeds every burst.
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    buildHum(ac, out, noise);
  }
  // Off screen, the tree stays silent until it returns.
  if (!state.visible) { ac.suspend()?.catch(() => {}); return; }
  if (ac.state !== 'running') { askedAt = performance.now(); ac.resume()?.catch(() => {}); }
}
// A context still waking queues sounds for a moment.
export function live() {
  if (!sound.on || !ac || ac.state === 'closed') return null;
  return ac.state === 'running' || performance.now() - askedAt < 250 ? ac : null;
}
export function track(src: AudioScheduledSourceNode, ...tails: AudioNode[]) {
  voices++;
  src.onended = () => { voices--; tails.forEach(n => n.disconnect()); };
}
// Once the tree rests, the context sleeps until the next gesture.
export function rest() {
  clearTimeout(restT);
  if (!ac || ac.state !== 'running') return;
  const a = ac;
  restT = setTimeout(() => {
    if (!raf && !held && a.state === 'running') a.suspend()?.catch(() => {});
  }, 1500);
}
// Hidden or switched off, the context sleeps.
export function suspend() { if (ac && ac.state === 'running') ac.suspend()?.catch(() => {}); }
// A shown page wakes a context the sound switch left on.
export function resumeIfOn() { if (sound.on && ac && ac.state !== 'running') audio(); }
// Every key the toy acts on counts as a gesture.
const GESTURE_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Enter', 's', 'S', 't', 'T', 'e', 'E', 'o', 'O', 'l', 'L', 'c', 'C', '+', '=', '-', '_']);
function unlock(e: Event) {
  if (!sound.on || (e.type === 'keydown' && !GESTURE_KEYS.has((e as KeyboardEvent).key))) return;
  // A touch counts as a gesture only once the finger lifts.
  if (!ac && e.type === 'pointerdown' && (e as PointerEvent).pointerType !== 'mouse') return;
  audio();
}
// Touchend is the gesture iOS needs.
['pointerdown', 'pointerup', 'keydown', 'touchend'].forEach(t => addEventListener(t, unlock, { capture: true, passive: true }));

// The mains hum stacks 50 Hz harmonics under a low-pass.
// Static and swishing branches ride on looped noise.
function buildHum(ac: AudioContext, out: GainNode, noise: AudioBuffer) {
  const N = 12, re = new Float32Array(N), im = new Float32Array(N);
  [0, 1, 0.35, 0.12, 0.05, 0.02, 0, 0, 0, 0, 0, 0].forEach((v, i) => { im[i] = v; });
  const wave = ac.createPeriodicWave(re, im);
  const gain = (v: number) => { const g = ac.createGain(); g.gain.value = v; return g; };
  const o1 = ac.createOscillator(), o2 = ac.createOscillator();
  o1.setPeriodicWave(wave);
  o2.setPeriodicWave(wave);
  o1.frequency.value = 50;
  // A slightly detuned twin makes the hum beat slowly.
  o2.frequency.value = 50.23;
  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 190;
  lp.Q.value = 0.7;
  const hg = gain(0);
  o1.connect(lp);
  o2.connect(gain(0.5)).connect(lp);
  lp.connect(hg).connect(out);
  const ns = ac.createBufferSource();
  ns.buffer = noise;
  ns.loop = true;
  const bp = ac.createBiquadFilter();
  bp.type = 'lowpass';
  bp.frequency.value = 1800;
  bp.Q.value = 0.5;
  const sg = gain(0);
  ns.connect(bp).connect(sg).connect(out);
  const ws = ac.createBufferSource();
  ws.buffer = noise;
  ws.loop = true;
  ws.playbackRate.value = 0.61;
  const wl = ac.createBiquadFilter();
  wl.type = 'lowpass';
  wl.frequency.value = 400;
  wl.Q.value = 0.6;
  const wg = gain(0);
  ws.connect(wl).connect(wg).connect(out);
  [o1, o2, ns, ws].forEach(n => n.start());
  hum = { hg, sg, wg, wl };
}
// The bed follows lit sets, lost signals and the swaying tree.
export function humLevel(on: number, snow: number, sway: number, now: number) {
  const a = live();
  if (!a || !hum || now - humAt < 80) return;
  humAt = now;
  const t = a.currentTime;
  hum.hg.gain.setTargetAtTime(0.018 * Math.sqrt(on), t, 0.25);
  hum.sg.gain.setTargetAtTime(0.014 * Math.min(1, snow), t, 0.07);
  hum.wg.gain.setTargetAtTime(Math.min(0.14, sway * 0.09), t, 0.08);
  hum.wl.frequency.setTargetAtTime(260 + Math.min(1, sway) * 700, t, 0.08);
}
// Each voice pans with its place on the stage.
export function bus(a: AudioContext, x: number) {
  const p = a.createStereoPanner ? a.createStereoPanner() : a.createGain();
  if ('pan' in p) p.pan.value = clamp(x, -1, 1) * 0.7;
  // The bus exists only after the first gesture builds the output.
  if (fx) p.connect(fx);
  return p;
}
// A noise burst through one filter; it tidies itself up.
export function burst(a: AudioContext, dst: AudioNode, t: number, type: BiquadFilterType, f: number, q: number, g: number, tau: number, len: number) {
  const src = a.createBufferSource(), fl = a.createBiquadFilter(), ng = a.createGain();
  src.buffer = noise;
  fl.type = type;
  fl.frequency.value = f;
  fl.Q.value = q;
  ng.gain.setValueAtTime(0, t);
  ng.gain.linearRampToValueAtTime(g, t + 0.0008);
  ng.gain.setTargetAtTime(0, t + 0.0008, tau);
  src.connect(fl).connect(ng).connect(dst);
  src.onended = () => ng.disconnect();
  src.start(t, Math.random() * 0.7, len);
}
// A pitched blip glides from f0 to f1.
export function tone(a: AudioContext, dst: AudioNode, t: number, f0: number, f1: number, dur: number, g: number, type: OscillatorType = 'sine'): [OscillatorNode, GainNode] {
  const o = a.createOscillator(), og = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  og.gain.setValueAtTime(0, t);
  og.gain.linearRampToValueAtTime(g, t + 0.004);
  og.gain.setTargetAtTime(0, t + 0.004, dur / 3);
  o.connect(og).connect(dst);
  o.start(t);
  o.stop(t + dur * 2.2 + 0.05);
  return [o, og];
}
// A noise source on the shared buffer, for voices that build their own chain.
export function noiseSource(a: AudioContext) {
  const src = a.createBufferSource();
  src.buffer = noise;
  return src;
}

sound.onChange(on => {
  if (on) audio();
  else if (ac) ac.suspend()?.catch(() => {});
});
