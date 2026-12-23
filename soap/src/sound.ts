/* ---------- sound: synthesised, started by the first gesture ---------- */
import { sound } from '../../shared/stim.js';
import { clamp, lerp, rnd } from './util.ts';
import { game } from './state.ts';
import { GUST_DUR, reduce } from './main.ts';
import { SOAPS } from './colour.ts';
export const MAXV = 16, LEAD = 0.004;
export const jit = (x: number) => 1 + (Math.random() * 2 - 1) * x;
export const GESTURE_KEYS = new Set([' ', 'n', 'N', 'b', 'B', 'Enter', '1', '2', '3', '4', '5', '6']);

// Busy moments soften each voice; the compressor catches the rest.
export const level = () => 1 / (1 + 0.08 * game.voices);
export function audio() {
  if (!game.ac) {
    const AC = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try { game.ac = new AC(); } catch (err) { return; }
    const comp = game.ac.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 6; comp.ratio.value = 4;
    comp.attack.value = 0.002; comp.release.value = 0.12;
    game.out = game.ac.createGain();
    game.out.gain.value = 0.6;
    game.out.connect(comp);
    comp.connect(game.ac.destination);
    // One second of white noise feeds every burst.
    game.noise = game.ac.createBuffer(1, game.ac.sampleRate, game.ac.sampleRate);
    const d = game.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // The scrape loops underneath, silent until the blade moves.
    const src = game.ac.createBufferSource(), body = game.ac.createBiquadFilter(), edge = game.ac.createBiquadFilter();
    src.buffer = game.noise;
    src.loop = true;
    body.type = 'bandpass';
    body.frequency.value = 1800;
    body.Q.value = 0.8;
    edge.type = 'bandpass';
    edge.frequency.value = 6400;
    edge.Q.value = 1.3;
    game.scrapeLo = game.ac.createGain();
    game.scrapeHi = game.ac.createGain();
    game.scrapeLo.gain.value = game.scrapeHi.gain.value = 0;
    src.connect(body).connect(game.scrapeLo).connect(game.out);
    src.connect(edge).connect(game.scrapeHi).connect(game.out);
    src.start();
    game.scrapeF = body.frequency;
  }
  if (game.ac.state !== 'running') { game.askedAt = performance.now(); game.ac.resume()?.catch(() => {}); }
}
// A context still waking queues sounds for a moment.
export function live() {
  if (!sound.on || !game.ac || game.ac.state === 'closed') return null;
  return game.ac.state === 'running' || performance.now() - game.askedAt < 250 ? game.ac : null;
}
export function track(src: AudioScheduledSourceNode, ...tails: AudioNode[]) {
  game.voices++;
  src.onended = () => { game.voices--; tails.forEach(n => n.disconnect()); };
}
// Once the board settles, the context sleeps until the next gesture.
export function rest() {
  clearTimeout(game.restT);
  if (!game.ac || game.ac.state !== 'running') return;
  game.restT = setTimeout(() => {
    if (!game.raf && !game.stroke && game.ac!.state === 'running') game.ac!.suspend()?.catch(() => {});
  }, 1500);
}
export function unlock(e: Event) {
  if (!sound.on || (e.type === 'keydown' && !GESTURE_KEYS.has((e as KeyboardEvent).key))) return;
  // A touch counts as a gesture only once the finger lifts.
  if (!game.ac && e.type === 'pointerdown' && (e as PointerEvent).pointerType !== 'mouse') return;
  audio();
}
// The blade's scrape: bandpassed noise that follows its speed.
export function scrape(v: number) {
  if (!game.scrapeLo) return;
  const s = live() ? clamp(v / 42) : 0;
  if (Math.abs(s - game.scrapeAt) < 0.01) return;
  game.scrapeAt = s;
  const t = game.ac!.currentTime, hd = hardness();
  game.scrapeLo.gain.setTargetAtTime(0.2 * s ** 0.8, t, 0.03);
  // Soft soap hums low; hard soap hisses bright.
  game.scrapeHi!.gain.setTargetAtTime(lerp(0.015, 0.09, hd) * s, t, 0.02);
  game.scrapeF!.setTargetAtTime(lerp(800, 1600, hd) + 1700 * s, t, 0.05);
}
// Crumbs: a tiny bandpassed tick, thinned when they pile up.
export function crumb(amp: number, at = 0, pitch = 1) {
  const a = live();
  if (!a || game.voices >= MAXV) return;
  const t0 = a.currentTime + LEAD;
  let t = t0 + at;
  if (!at) {
    t = Math.max(t0, game.tickNext);
    if (t - t0 > 0.06) return;
    game.tickNext = t + 0.011 + Math.random() * 0.014;
  }
  const f = pitch * jit(0.25), g = level() * amp * jit(0.2);
  const src = a.createBufferSource(), bp = a.createBiquadFilter(), ng = a.createGain();
  src.buffer = game.noise;
  bp.type = 'bandpass';
  bp.frequency.value = 2900 * f;
  bp.Q.value = 1.8;
  ng.gain.setValueAtTime(0, t);
  ng.gain.linearRampToValueAtTime(0.9 * g, t + 0.0005);
  ng.gain.setTargetAtTime(0, t + 0.0005, 0.0035 + Math.random() * 0.003);
  src.connect(bp).connect(ng).connect(game.out!);
  src.start(t, Math.random() * 0.9, 0.04);
  track(src, ng, bp);
}
// Cubes breaking off: a short crumbly patter.
export function crumble(n: number) {
  const a = live();
  if (!a) return;
  let at = 0.004;
  for (let k = 0; k < n; k++) {
    crumb(0.85 - k * 0.05, at, rnd(0.8, 1.3));
    at += rnd(0.008, 0.03);
  }
  game.tickNext = a.currentTime + LEAD + at;
}
// The soap's own hardness, 0 wet to 1 dry.
export const hardness = () => SOAPS[Math.max(0, game.barSoap)].hard;
// A cube cracking free: one noise burst, then grit.
// Hard soaps snap bright and gritty; soft soaps squelch low.
export function crunch(amp: number, at = 0) {
  const a = live();
  if (!a || game.voices >= MAXV) return;
  const hd = hardness(), t = a.currentTime + LEAD + at, g = level() * amp * jit(0.15);
  const f = lerp(620, 2300, hd) * jit(0.15);
  const src = a.createBufferSource(), bp = a.createBiquadFilter(), ng = a.createGain();
  src.buffer = game.noise;
  bp.type = 'bandpass';
  bp.Q.value = lerp(0.9, 1.5, hd);
  // A soft soap's pitch falls, so it sounds wet.
  bp.frequency.setValueAtTime(f * lerp(1.9, 1, hd), t);
  bp.frequency.exponentialRampToValueAtTime(f * lerp(0.5, 0.9, hd), t + 0.07);
  ng.gain.setValueAtTime(0, t);
  ng.gain.linearRampToValueAtTime(0.75 * g, t + 0.0015);
  ng.gain.setTargetAtTime(0, t + 0.0015, lerp(0.035, 0.011, hd));
  src.connect(bp).connect(ng).connect(game.out!);
  src.start(t, Math.random() * 0.8, 0.2);
  track(src, ng, bp);
  const n = Math.round(1 + 5 * hd);
  let dt = 0.004;
  for (let k = 0; k < n; k++) {
    crumb(amp * (0.6 - k * 0.06), at + dt, rnd(0.8, 1.35));
    dt += rnd(0.004, 0.016);
  }
}
// Pressure on the grid: fine high ticks as the scores give.
export function creak(n: number) {
  const hd = hardness();
  let at = 0.002;
  for (let k = 0; k < n; k++) {
    crumb(lerp(0.12, 0.38, hd), at, rnd(1.2, 1.8) * lerp(0.6, 1, hd));
    at += rnd(0.006, 0.02);
  }
}
// Landing: a soft low knock and a dull slap on the mat.
export function thunk(s: number, big: boolean) {
  const a = live();
  if (!a || game.voices >= MAXV) return;
  const t0 = a.currentTime + LEAD, t = Math.max(t0, game.thunkNext);
  if (t - t0 > 0.08) return;
  game.thunkNext = t + 0.05;
  const f = jit(0.06) * (big ? 1 : 1.45), g = level() * (0.3 + 0.7 * clamp(s)) * jit(0.1);
  const o = a.createOscillator(), og = a.createGain();
  o.frequency.setValueAtTime(170 * f, t);
  o.frequency.exponentialRampToValueAtTime(78 * f, t + 0.09);
  og.gain.setValueAtTime(0, t);
  og.gain.linearRampToValueAtTime(0.55 * g, t + 0.004);
  og.gain.setTargetAtTime(0, t + 0.004, big ? 0.05 : 0.03);
  o.connect(og).connect(game.out!);
  o.start(t);
  o.stop(t + 0.32);
  const src = a.createBufferSource(), lp = a.createBiquadFilter(), ng = a.createGain();
  src.buffer = game.noise;
  lp.type = 'lowpass';
  lp.frequency.value = 680 * f;
  lp.Q.value = 0.7;
  ng.gain.setValueAtTime(0, t);
  ng.gain.linearRampToValueAtTime(0.5 * g, t + 0.002);
  ng.gain.setTargetAtTime(0, t + 0.002, 0.016);
  src.connect(lp).connect(ng).connect(game.out!);
  src.start(t, Math.random() * 0.8, 0.12);
  track(o, og, ng, lp);
}
// The gust: breathy noise that swells, sweeps left to right, then fades.
export function gustSound() {
  const a = live();
  if (!a || game.voices >= MAXV) return;
  const t = a.currentTime + LEAD, d = reduce ? 0.5 : GUST_DUR;
  const src = a.createBufferSource(), bp = a.createBiquadFilter(), hp = a.createBiquadFilter(), ng = a.createGain(), air = a.createGain();
  const pan = a.createStereoPanner ? a.createStereoPanner() : null;
  src.buffer = game.noise;
  src.loop = true;
  bp.type = 'bandpass';
  bp.Q.value = 0.7;
  bp.frequency.setValueAtTime(320, t);
  bp.frequency.exponentialRampToValueAtTime(1300, t + d * 0.35);
  bp.frequency.exponentialRampToValueAtTime(420, t + d);
  hp.type = 'highpass';
  hp.frequency.value = 3200;
  air.gain.value = 0.25;
  ng.gain.setValueAtTime(0, t);
  ng.gain.linearRampToValueAtTime(0.32, t + d * 0.3);
  ng.gain.setTargetAtTime(0, t + d * 0.45, d * 0.2);
  src.connect(bp).connect(ng);
  src.connect(hp).connect(air).connect(ng);
  if (pan) {
    pan.pan.setValueAtTime(-0.7, t);
    pan.pan.linearRampToValueAtTime(0.7, t + d);
    ng.connect(pan).connect(game.out!);
  } else ng.connect(game.out!);
  src.start(t, Math.random() * 0.5);
  src.stop(t + d * 1.6);
  track(src, ng, bp, hp, air, ...(pan ? [pan] : []));
}
// The sweep: a soft brush of filtered noise.
export function whoosh() {
  const a = live();
  if (!a || game.voices >= MAXV) return;
  const t = a.currentTime + LEAD, src = a.createBufferSource(), lp = a.createBiquadFilter(), ng = a.createGain();
  src.buffer = game.noise;
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(500, t);
  lp.frequency.exponentialRampToValueAtTime(1600, t + 0.35);
  ng.gain.setValueAtTime(0, t);
  ng.gain.linearRampToValueAtTime(0.12, t + 0.22);
  ng.gain.setTargetAtTime(0, t + 0.3, 0.08);
  src.connect(lp).connect(ng).connect(game.out!);
  src.start(t, 0, 0.8);
  track(src, ng, lp);
}
