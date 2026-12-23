import * as THREE from 'three';
import { sound } from '../../../shared/stim.js';
import { type Pending, type PendingNode } from '../values.ts';
import { type Vec, type ZzFxModule } from '../types.ts';
import { game } from '../state.ts';
import { camera, kit } from '../main.ts';
export const pend = new Set<Pending>();
export const jit = (a = 0.1) => 1 + (Math.random() * 2 - 1) * a;
export const dB = (v: number) => Math.pow(10, v / 20);
// ZzFX (MIT, Tom's pick) renders the voices into buffers on this kit's context.
// Until it loads, the synth voices below play instead.
// Measured in the browser: boom body near 500 Hz over 2 s; whistle 1.35 to 2.7 kHz.
// Crackle stays on the click bank: the ZzFX take was a hiss, not pops.
export const ZZ_URL = 'https://cdn.jsdelivr.net/npm/zzfx@1.3.2/ZzFX.js';
// volume, randomness, frequency, attack, sustain, release, shape, curve, slide, deltaSlide,
// pitchJump, jumpTime, repeat, noise, modulation, bitCrush, delay, sustainVol, decay, tremolo, filter
export const ZZ: Record<string, number[]> = {
  boom: [1, .2, 30, .005, .15, 1.6, 4, .6, -.2, 0, 0, 0, 0, 1.2, 0, 0, 0, .7, .25, 0, -250],
  crack: [1, .3, 900, 0, .01, .06, 4, 1, 0, 0, 0, 0, 0, 4, 0, 0, 0, 1, .02, 0, 2500],
  thump: [1, .1, 85, .002, .02, .25, 0, 1, -8, 0, 0, 0, 0, .3, 0, 0, 0, 1, .05, 0, 0],
  whistle: [.6, .05, 1250, .08, 1.3, .3, 0, 1, 1.9, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
  sizzle: [.5, .2, 3000, .2, 1.8, .8, 4, 1, 0, 0, 0, 0, 0, 6, 0, 0, 0, .6, .5, .3, 3500],
};
// Recorded takes, cut from Tom's picks; until they load, ZzFX and the synth play.
// Cuts placed by spectrogram: clean booms, crackling shells, whistles, pops.
export const SFX: Record<string, string[]> = { boom: ['boom-1', 'boom-2', 'boom-3', 'boom-4', 'boom-5'], crackshell: ['crackshell-1', 'crackshell-2'], whistle: ['whistle-1', 'whistle-2', 'whistle-3'] };
// Gain per take: the first half second of each sits near -16 dB.
export const SFX_GAIN: Record<string, number> = {
  'boom-1': 0.59, 'boom-2': 0.72, 'boom-3': 1.39, 'boom-4': 1.55, 'boom-5': 1.46, 'crackshell-1': 1.55, 'crackshell-2': 1.46,
  crackle: 2.0, pops: 1.34, sparkle: 1.29, 'whistle-1': 0.56, 'whistle-2': 0.7, 'whistle-3': 0.6, report: 0.85, cake: 0.61,
};
// The synth's distance cut runs 6 kHz to 900 Hz; recordings get 12 kHz to 2.5 kHz.
export const recLp = (lp: number) => 12000 * Math.pow(lp / 6000, 0.55);
export function track(end: number, kind: string, ...nodes: PendingNode[]) { pend.add({ end, kind, nodes }); }
export const count = (kind: string) => { let n = 0; for (const h of pend) if (h.kind === kind) n++; return n; };
export function stopAll() {
  for (const h of pend) for (const n of h.nodes) { try { n.stop?.(); } catch { /* not started */ } try { n.disconnect(); } catch { /* gone */ } }
  pend.clear();
}
export function filt(ac: AudioContext, type: BiquadFilterType, f: number, q = 0.7) { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
// A gain that opens at t over a, then decays to silence over d.
export function env(ac: AudioContext, t: number, peak: number, a: number, d: number) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  return g;
}
export const CRACKLY = new Set(['strobe', 'crackle', 'crossette', 'supernova']), SIZZLY = new Set(['willow', 'kamuro', 'palm', 'jelly', 'swarm']);

export function loadZz(ac: AudioContext) {
  game.zzLoad ||= import(ZZ_URL).then(({ ZZFX }: ZzFxModule) => {
    // The module opens its own context; this toy plays on the kit's.
    ZZFX.audioContext?.close?.().catch(() => {});
    const bufs: Record<string, AudioBuffer[]> = {};
    for (const [k, p] of Object.entries(ZZ)) {
      // Three takes per voice, each normalised; ZzFX randomises every build.
      bufs[k] = [0, 1, 2].map(() => {
        const smp = ZZFX.buildSamples(...p);
        let pk = 1e-6;
        for (const v of smp) pk = Math.max(pk, Math.abs(v));
        const b = ac.createBuffer(1, smp.length, ZZFX.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < smp.length; i++) d[i] = smp[i] / pk;
        return b;
      });
    }
    game.zzBufs = bufs;
  }).catch(() => {});
}
// One take of a ZzFX voice at time t, through out, at a jittered rate.
export function zz(ac: AudioContext, name: string, t: number, out: AudioNode, gain: number, rate = jit(0.08)) {
  if (!game.zzBufs) throw new Error('ZzFX buffers are not ready');
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = game.zzBufs[name][Math.floor(Math.random() * 3)];
  s.playbackRate.value = rate;
  g.gain.value = gain;
  s.connect(g).connect(out);
  s.start(t);
  return [s, g];
}
// Each take loads on its own, four at a time, with two retries.
// They decode on an offline context, so the first shell is recorded.
// A failed take is skipped; the synth covers its role.
export function loadSfx() {
  if (game.sfxLoad) return;
  const OAC = window.OfflineAudioContext || (window as Window & typeof globalThis & { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext;
  if (!OAC) return;
  const dec = new OAC(1, 1, 44100), got: Record<string, AudioBuffer> = {}, names = Object.keys(SFX_GAIN);
  const one = (n: string, tries = 3): Promise<void | false> => fetch(`sfx/${n}.mp3`)
    .then(r => { if (!r.ok) throw new Error(r.status as unknown as string); return r.arrayBuffer(); })
    .then(b => dec.decodeAudioData(b))
    .then(buf => { got[n] = buf; game.sfx = got; })
    .catch(() => tries > 1 && new Promise(r => setTimeout(r, 500)).then(() => one(n, tries - 1)));
  let i = 0;
  const next = (): Promise<void | false | null> | null => (i < names.length ? one(names[i++]).then(next) : null);
  game.sfxLoad = Promise.all([next(), next(), next(), next()]);
}
export const has = (n: string) => !!game.sfx?.[n];
// A loaded take from a set, or null.
export const take = (k: string) => { const l = SFX[k].filter(has); return l.length ? l[Math.floor(Math.random() * l.length)] : null; };
export function smp(ac: AudioContext, name: string, t: number, out: AudioNode, gain: number, rate = 1) {
  if (!game.sfx) throw new Error('Sound samples are not ready');
  game.lastTake = name;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = game.sfx[name];
  s.playbackRate.value = rate;
  g.gain.value = gain * SFX_GAIN[name];
  s.connect(g).connect(out);
  s.start(t);
  return [s, g];
}
export function prune() { const now = kit.ac?.currentTime ?? 0; for (const h of pend) if (h.end < now) pend.delete(h); }
export const pending = () => { prune(); return pend.size > 0; };
// Shared bus: a 3.5 s reverb, a crackle bank, and the water bed.
export function bus(ac: AudioContext) {
  loadZz(ac);
  if (game.rvb) return;
  if (!kit.out) return;
  const len = Math.round(ac.sampleRate * 3.5), ir = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  }
  const conv = ac.createConvolver(), back = ac.createGain();
  conv.buffer = ir;
  back.gain.value = 0.55;
  conv.connect(back).connect(kit.out);
  game.rvb = conv;
  // Three crackle takes: 30 to 80 clicks of 2 ms over 1.2 s.
  game.crackBufs = [0, 1, 2].map(() => {
    const b = ac.createBuffer(1, Math.round(ac.sampleRate * 1.4), ac.sampleRate), d = b.getChannelData(0);
    const n = 30 + Math.floor(Math.random() * 50), cl = Math.round(ac.sampleRate * 0.002);
    for (let k = 0; k < n; k++) {
      const at = Math.floor(Math.random() * ac.sampleRate * 1.2), amp = 0.3 + Math.random() * 0.7;
      for (let i = 0; i < cl && at + i < d.length; i++) d[at + i] += (Math.random() * 2 - 1) * amp * (1 - i / cl);
    }
    return b;
  });
  // The bed: low noise under 300 Hz with a slow swell, the water lapping.
  const src = ac.createBufferSource(), lp = ac.createBiquadFilter(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
  src.buffer = kit.noise; src.loop = true; src.playbackRate.value = 0.35;
  lp.type = 'lowpass'; lp.frequency.value = 300;
  g.gain.value = 0;
  lfo.frequency.value = 0.13; lg.gain.value = dB(-40);
  lfo.connect(lg).connect(g.gain);
  src.connect(lp).connect(g).connect(kit.out);
  src.start(); lfo.start();
  game.bed = g;
}
export function hiss(ac: AudioContext, t: number, dur: number, rate = 1) {
  const s = ac.createBufferSource();
  s.buffer = kit.noise; s.loop = true; s.playbackRate.value = rate;
  s.start(t, Math.random() * 0.9); s.stop(t + dur);
  return s;
}
// The lift: a mortar thump, a rising whoosh, and one shell in six whistles.
export function lift(ac: AudioContext, t: number, T: number, out: AudioNode, lvl: number) {
  if (has('report')) {
    // The mortar: the report slowed to a deep thud, cut short.
    const lp = filt(ac, 'lowpass', 520), g = env(ac, t, 1, 0.003, 0.65);
    g.connect(lp).connect(out);
    const nodes = [smp(ac, 'report', t, g, lvl * 1.1, 0.42 * jit(0.06))[0]];
    // One launch in three whistles on a recorded take, stretched to the climb.
    // Long climbs always whistle; the rest whistle one time in three.
    const sw = (T > 4.5 || Math.random() < 1 / 3) && count('whistle') < 2 ? take('whistle') : null;
    if (sw && game.sfx) nodes.push(smp(ac, sw, t + 0.05, out, lvl * 0.55, Math.min(1.25, Math.max(0.5, game.sfx[sw].duration / (T * 0.95))))[0]);
    track(t + T, sw ? 'whistle' : 'lift', ...nodes);
    return;
  }
  const sw = null;
  if (game.zzBufs) {
    const [th] = zz(ac, 'thump', t, out, lvl * 0.7);
    const nodes = [th];
    if (!sw && Math.random() < 1 / 6) nodes.push(zz(ac, 'whistle', t + 0.05, out, lvl * 0.08, jit(0.04) * Math.min(1.4, T / 1.6))[0]);
    track(t + T, 'lift', ...nodes);
    return;
  }
  const o = ac.createOscillator();
  o.frequency.setValueAtTime(75 * jit(), t); o.frequency.exponentialRampToValueAtTime(38, t + 0.16);
  const og = env(ac, t, lvl * 0.7, 0.004, 0.22);
  o.connect(og).connect(out); o.start(t); o.stop(t + 0.3);
  const n = hiss(ac, t, T * 0.7), bp = filt(ac, 'bandpass', 300, 1.4), ng = env(ac, t, lvl * 0.12, T * 0.25, T * 0.4);
  bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(1800, t + T * 0.6);
  n.connect(bp).connect(ng).connect(out);
  const nodes = [o, n];
  if (!sw && Math.random() < 1 / 6) {
    const w = ac.createOscillator(), vib = ac.createOscillator(), vg = ac.createGain();
    w.frequency.setValueAtTime(1200 * jit(0.05), t + 0.05); w.frequency.exponentialRampToValueAtTime(2600 * jit(0.05), t + T * 0.85);
    vib.frequency.value = 7; vg.gain.value = 40;
    vib.connect(vg).connect(w.frequency);
    const wg = env(ac, t + 0.05, lvl * 0.06, 0.1, T * 0.75);
    w.connect(wg).connect(out); w.start(t + 0.05); vib.start(t + 0.05); w.stop(t + T * 0.9); vib.stop(t + T * 0.9);
    nodes.push(w, vib);
  }
  track(t + T, 'lift', ...nodes);
}
// The boom: a crack, a body through the distance low-pass, a sub, reverb and a slap off the shore.
export function boom(ac: AudioContext, t: number, out: AudioNode, lvl: number, lp: number, cal: number, set = 'boom') {
  if (count('boom') >= 6 || !game.rvb) return;
  const nm = game.sfx && (take(set) || take('boom'));
  if (nm) {
    // A recorded boom; big shells play slower and deeper.
    // Recordings carry their own distance, so the filter only trims far ones.
    const bl = filt(ac, 'lowpass', recLp(lp));
    bl.connect(out);
    const [b, bg] = smp(ac, nm, t, bl, lvl * 2.1, jit(0.06) * (1.08 - 0.08 * cal));
    const send = ac.createGain(); send.gain.value = 0.25;
    bg.connect(send).connect(game.rvb);
    const dl = ac.createDelay(1), dlp = filt(ac, 'lowpass', 1400), dg = ac.createGain();
    dl.delayTime.value = 0.45 * jit(0.08); dg.gain.value = 0.15;
    bg.connect(dl).connect(dlp).connect(dg).connect(out);
    track(t + 3.5, 'boom', b, send, dl);
    return;
  }
  if (game.zzBufs) {
    const bl = filt(ac, 'lowpass', lp * jit(0.15));
    bl.connect(out);
    const [c] = zz(ac, 'crack', t, bl, lvl * 0.8, jit(0.15));
    const [b, bg] = zz(ac, 'boom', t, bl, lvl * (0.8 + 0.2 * cal), jit(0.1) * (1.1 - 0.1 * cal));
    // The synth sub keeps the weight under the ZzFX body.
    const s = ac.createOscillator();
    s.frequency.setValueAtTime(58 * jit(0.08), t); s.frequency.exponentialRampToValueAtTime(31, t + 0.5);
    const sg = env(ac, t, lvl * (0.5 + 0.2 * cal), 0.008, 0.9);
    s.connect(sg).connect(out); s.start(t); s.stop(t + 1.1);
    const send = ac.createGain(); send.gain.value = 0.5;
    bg.connect(send).connect(game.rvb);
    const dl = ac.createDelay(1), dlp = filt(ac, 'lowpass', 1400), dg = ac.createGain();
    dl.delayTime.value = 0.45 * jit(0.08); dg.gain.value = 0.28;
    bg.connect(dl).connect(dlp).connect(dg).connect(out);
    track(t + 3, 'boom', c, b, s, send, dl);
    return;
  }
  const c = hiss(ac, t, 0.03), ch = filt(ac, 'highpass', 2000), cg = env(ac, t, lvl * 0.8, 0.001, 0.012);
  c.connect(ch).connect(cg).connect(out);
  const b = hiss(ac, t, 2.4, 0.5 * jit()), bl = filt(ac, 'lowpass', lp * jit(0.15)), bg = env(ac, t, lvl, 0.006, 1.1 + 0.35 * cal);
  b.connect(bl).connect(bg).connect(out);
  const s = ac.createOscillator();
  s.frequency.setValueAtTime(58 * jit(0.08), t); s.frequency.exponentialRampToValueAtTime(31, t + 0.5);
  const sg = env(ac, t, lvl * (0.7 + 0.25 * cal), 0.008, 0.9);
  s.connect(sg).connect(out); s.start(t); s.stop(t + 1.1);
  const send = ac.createGain(); send.gain.value = 0.5;
  bg.connect(send).connect(game.rvb);
  const dl = ac.createDelay(1), dlp = filt(ac, 'lowpass', 1400), dg = ac.createGain();
  dl.delayTime.value = 0.45 * jit(0.08); dg.gain.value = 0.28;
  bg.connect(dl).connect(dlp).connect(dg).connect(out);
  track(t + 3, 'boom', c, b, s, send, dl);
}
export function crackle(ac: AudioContext, t: number, out: AudioNode, lvl: number) {
  if (count('crackle') >= 2 || !game.rvb) return;
  if (has('crackle')) {
    // A recorded crackle, with its low thump cut away.
    const hp = filt(ac, 'highpass', 900);
    hp.connect(out);
    const [s, g] = smp(ac, 'crackle', t, hp, lvl * 0.9, jit(0.1));
    const send = ac.createGain(); send.gain.value = 0.2; g.connect(send).connect(game.rvb);
    track(t + 4.2, 'crackle', s, send);
    return;
  }
  if (!game.crackBufs) return;
  const s = ac.createBufferSource(), bp = filt(ac, 'bandpass', 4500 * jit(0.2), 1.1), g = ac.createGain();
  s.buffer = game.crackBufs[Math.floor(Math.random() * 3)]; s.playbackRate.value = jit(0.15);
  g.gain.value = lvl * 0.9;
  s.connect(bp).connect(g).connect(out);
  const send = ac.createGain(); send.gain.value = 0.25; g.connect(send).connect(game.rvb);
  s.start(t);
  track(t + 1.5, 'crackle', s, send);
}
export function sizzle(ac: AudioContext, t: number, out: AudioNode, lvl: number, dur: number) {
  if (has('sparkle')) { track(t + 1.6, 'sizzle', smp(ac, 'sparkle', t, out, lvl * 0.45, jit(0.08))[0]); return; }
  if (game.zzBufs) { track(t + 3, 'sizzle', zz(ac, 'sizzle', t, out, lvl * 0.16, jit(0.1))[0]); return; }
  const n = hiss(ac, t, dur + 0.3), hp = filt(ac, 'highpass', 4000), g = env(ac, t, lvl * 0.14, 0.25, dur);
  n.connect(hp).connect(g).connect(out);
  track(t + dur + 0.3, 'sizzle', n);
}
// Called by fire(): wait is the launch delay, T the climb, on the sim clock.
export function soundShell(pos: Vec, wait: number, T: number, type: string, style: string, cal: number) {
  const ac = kit.live();
  if (!ac || !kit.out) return;
  bus(ac);
  prune();
  const d = pos.distanceTo(camera.position), delay = d / 343, far = (d - 300) / 1200;
  const t0 = ac.currentTime + 0.02 + wait + delay, tb = t0 + T;
  const pan = ac.createStereoPanner();
  pan.pan.value = THREE.MathUtils.clamp(pos.x / (d * 0.55), -0.9, 0.9);
  pan.connect(kit.out);
  // Far shells are quieter and duller: -6 to -20 dB, 6 kHz to 900 Hz.
  const f = THREE.MathUtils.clamp(far, 0, 1), lvl = dB(-6 - 14 * f) * jit(0.12), lp = 6000 * Math.pow(900 / 6000, f);
  lift(ac, t0, T, pan, lvl);
  const crackly = CRACKLY.has(type) || style === 'crackle';
  // Crackling shells play a recorded boom that rattles into pops.
  boom(ac, tb, pan, lvl * (type === 'supernova' ? 1.4 : 1), lp, cal, game.sfx && crackly ? 'crackshell' : 'boom');
  if (game.sfx) {
    const bl = filt(ac, 'lowpass', recLp(lp));
    bl.connect(pan);
    // A supernova cracks deep; one other shell in five cracks sharp.
    if (type === 'supernova' && has('report') && count('report') < 2) track(tb + 3, 'report', smp(ac, 'report', tb, bl, lvl * 0.8, 0.6)[0]);
    else if (has('report') && Math.random() < 0.2 && count('report') < 2) track(tb + 1.9, 'report', smp(ac, 'report', tb, bl, lvl * 0.45, jit(0.1) * 0.8)[0]);
    // Splitting stars pop a moment after the burst.
    if (type === 'crossette' && has('pops') && count('pops') < 2) track(tb + 1.6, 'pops', smp(ac, 'pops', tb + 0.35, bl, lvl * 0.8, jit(0.06))[0]);
    if (type === 'crackle') crackle(ac, tb + 0.5 + Math.random() * 0.3, pan, lvl * 0.7);
  } else if (crackly) crackle(ac, tb + 0.6 + Math.random() * 0.4, pan, lvl);
  if (SIZZLY.has(type)) sizzle(ac, tb + 0.2, pan, lvl, 2.5);
}
// The bed swells while a show runs and falls away after.
export function soundBed(lively: boolean) {
  const ac = kit.ac;
  if (!game.bed || !ac || ac.state !== 'running') return;
  game.bed.gain.setTargetAtTime(lively && sound.on ? dB(-32) : 0, ac.currentTime, 0.8);
}
