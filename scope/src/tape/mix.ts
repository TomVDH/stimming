/* ---------- the full mix: every track of the MIDI, on proper instruments ---------- */
// O fades between the scope voice and this mix; both run on one clock.
// Chunks render offline, each from the start of any note still held at its edge.
import { sound, reduced } from '../../../shared/stim.js';
import { type SampleKit } from '../values.ts';
import { type FullChunk, type FullSpec, type LoadedSong, type SampleFullSpec } from '../types.ts';
import { CH, level, MAIN_START, meanSq, playChunk, tapeIn } from './tape.ts';
import { game } from '../state.ts';
import { ensureChain } from '../sound/sound.ts';
import { HZ } from '../main.ts';
import { paintHud } from '../hud.ts';
export const FULL_GAIN = 0.3, FULL_FADE = 0.8, BASS_DB = 6;
// Each track: an instrument and a pan. The Proton wobble is left out.
// A sampled track plays the sequencer's own recordings: [kind, pan, kit id, detune in semitones].
// The Synthesizer tracks are the sequencer's live synth; they play on page synths.
export const FULL: Record<string, FullSpec> = {
  'Synthesizer MAIN SAW CHORDS': ['saws', -0.2], 'Synthesizer SOLO BIT': ['bit', 0.1],
  'Synthesizer SQUARE LICKS': ['square', -0.25], 'Synthesizer MAIN TRI HIG NOTES': ['tri', 0.25],
  'Synthesizer BASS SLINE': ['bass', 0], 'Synthesizer VOCAL WAW SAW': ['wah', -0.1],
  'Smooth Synth MAIN CHORDS': ['sample', 0.2, 52, 0], 'Rhodes MAIN CHORDS': ['sample', -0.3, 62, 0], 'Scifi MAIN': ['sample', 0.3, 7, 0],
  'Bass Guitar MAIN FART BASS': ['sample', 0, 54, -12], 'Strings MAIN VOCALS': ['sample', 0, 47, 0],
  'Vibraphone MAIN SHORTS': ['sample', 0.35, 34, 0], 'Xylophone MAIN': ['sample', -0.35, 19, 0], 'Steel Drums MAIN': ['sample', 0.3, 21, 0],
  'Electric Drum Kit KICKS': ['sample', 0, 31, 0], 'Electric Drum Kit TOMS': ['sample', -0.3, 31, 0], '2023 Drum Kit TOMS': ['sample', 0.3, 53, 0],
  'Electric Drum Kit EXTRAS': ['sample', 0.1, 31, 0], '909 Drum Kit HI': ['sample', 0.3, 42, 0], '909 Drum Kit OPEN': ['sample', 0.3, 42, 0],
  '909 Drum Kit SNS': ['sample', 0, 42, 1],
  'Synth Bass (Classic)': ['sample', 0, 27, 0], 'Smooth Synth (Classic)': ['sample', 0.2, 3, 0], 'Muted E-Guitar': ['sample', -0.25, 35, 0],
  'Electric Drum Kit': ['sample', 0, 31, 0], '8-Bit Triangle': ['tri', 0], 'Koto': ['sample', 0.3, 33, 0],
  'Flute (Classic)': ['sample', -0.1, 23, 0], 'Trombone (Classic)': ['sample', 0.1, 10, 0],
  'Harpsichord': ['sample', -0.2, 17, 0], 'Synth Pluck (Classic)': ['sample', 0.1, 6, 0], 'Slap Bass': ['sample', 0, 29, 0],
  'Grand Piano (Classic)': ['sample', 0.15, 8, 0], 'Elec. Piano (Classic)': ['sample', -0.15, 0, 0], 'Ragtime Piano': ['sample', 0.25, 25, 0],
  'Bass Guitar MAIN': ['sample', 0, 54, 0], 'Synth Bass MAIN': ['sample', 0, 56, 0], 'Pop Synth BASS': ['sample', 0, 57, 0],
  '909 Drum Kit H': ['sample', 0.3, 42, 0], 'Electric Drum Kit H': ['sample', 0.3, 31, 0], 'Electric Drum Kit TAM': ['sample', 0.25, 31, 0],
  'Flute VOCAL': ['sample', -0.1, 23, 0], '8-Bit Sine VOCAL': ['sine8', 0.1], 'Synth Pluck VOCAL': ['sample', 0, 6, 0],
  '909 Drum Kit SNARE': ['sample', 0, 42, 0], '2013 Drum Kit SNARE': ['sample', 0, 40, 0], 'Electric Drum Kit SNARE': ['sample', 0, 31, 0],
  '909 Drum Kit KICK': ['sample', 0, 42, 0], 'Electric Drum Kit KICK': ['sample', 0, 31, 0], 'Electric Drum Kit TOM': ['sample', -0.3, 31, 0],
  'Smooth Synth MAIN': ['sample', 0.2, 52, 0], 'Clean Guitar M': ['sample', -0.2, 49, 0], 'Pop Synth M': ['sample', 0.15, 57, 0],
  'Violin L': ['sample', -0.4, 46, 0],
};
// Each song's sample kit: one bundle of the notes it uses, and its index.
// The index gives, per kit and note: bundle start, length, semitone shift, weight.
export const sampleKits = new Map<string, Promise<SampleKit | null>>();
export function loadKit(name?: string): Promise<SampleKit | null> {
  if (!name) return Promise.resolve(null);
  if (!sampleKits.has(name)) sampleKits.set(name, Promise.all([
    fetch(`${name}.json`).then(r => r.json()),
    fetch(`${name}.mp3`).then(r => r.arrayBuffer()).then(b => new OfflineAudioContext(2, 1, 44100).decodeAudioData(b)),
  ]).then(([index, buf]) => ({ index, buf })).catch(() => null));
  return sampleKits.get(name)!;
}
// The song file holds key + 24 below the sequencer's note numbers, less the track's detune.
// The sequencer's MIDI velocity scale is 76, so v * 127 / 76 is its note volume.
export function sampleNote(c: OfflineAudioContext, out: AudioNode, K: SampleKit, ins: SampleFullSpec, k: number, v: number, t: number, d: number, base = 36) {
  // The fifth field moves the note base for files whose drums sit elsewhere.
  // The sixth field maps GM drum notes back to kit notes for a kit with its own drum map.
  // The seventh field lifts single drum notes: { GM note: gain }.
  const [, , kid, det, off = base, map, lift] = ins, kit = K.index[kid], e = kit?.notes[map?.[k] ?? k - off - det];
  if (!e) return;
  const [start, len, shift, wgt] = e, src = c.createBufferSource(), g = c.createGain();
  src.buffer = K.buf; src.detune.value = (shift + det) * 100;
  g.gain.value = Math.min(4, v * 127 / 76 * kit.volume * (wgt || 1) * (lift?.[k] ?? 1));
  if (kit.sustained) g.gain.setTargetAtTime(0, t + d, kit.fade || 0.1);
  src.connect(g); g.connect(out); src.start(t, start, len);
}
export function fosc(c: OfflineAudioContext, type: OscillatorType, f: number, t: number, end: number, dest: AudioNode, detune = 0) {
  const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune;
  o.connect(dest); o.start(t); o.stop(end); return o;
}
// A hit decays from its peak; a held note ramps in, holds, and releases.
export function fhit(c: OfflineAudioContext, dest: AudioNode, t: number, peak: number, dec: number) {
  const g = c.createGain(); g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dec);
  g.connect(dest); return g;
}
export function fheld(c: OfflineAudioContext, dest: AudioNode, t: number, a: number, peak: number, d: number, rel: number): [GainNode, number] {
  const g = c.createGain(), h = Math.max(a, d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.setValueAtTime(peak, t + h); g.gain.linearRampToValueAtTime(0, t + h + rel);
  g.connect(dest); return [g, t + h + rel + 0.01];
}
export function ffilt(c: OfflineAudioContext, type: BiquadFilterType, f: number, q: number, dest: AudioNode) {
  const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(dest); return b;
}
// The hiss offset comes from the start time, so every chunk renders the same hiss.
export function fhiss(c: OfflineAudioContext, noise: AudioBuffer, t: number, end: number, dest: AudioNode) {
  const s = c.createBufferSource(); s.buffer = noise; s.loop = true;
  s.connect(dest); s.start(t, (t * 7.13 + 0.37) % 0.9); s.stop(end);
}
// Renders full chunk j: the notes of the window, kept from j*CH.
// A song with its own render plays slices of it in place of the page mix.
export const renders = new Map<string, Promise<AudioBuffer | null>>();
export function loadRender(url: string): Promise<AudioBuffer | null> {
  if (!renders.has(url)) renders.set(url, fetch(url).then(r => r.arrayBuffer()).then(b => new OfflineAudioContext(2, 1, 44100).decodeAudioData(b)).catch(() => null));
  return renders.get(url)!;
}

// One note of one instrument, at time t for d seconds, at level v.
export function fullNote(c: OfflineAudioContext, out: AudioNode, noise: AudioBuffer, kind: string, k: number, v: number, t: number, d: number) {
  const f = HZ[k];
  switch (kind) {
    case 'saws': { const [g, e] = fheld(c, ffilt(c, 'lowpass', 2400, 0.7, out), t, 0.01, v * 0.5, d, 0.12); fosc(c, 'sawtooth', f, t, e, g, -7); fosc(c, 'sawtooth', f, t, e, g, 7); return; }
    case 'smooth': { const [g, e] = fheld(c, ffilt(c, 'lowpass', 2000, 0.5, out), t, 0.03, v * 0.6, d, 0.2); fosc(c, 'triangle', f, t, e, g); fosc(c, 'sine', f * 2, t, e, g); return; }
    case 'rhodes': { fosc(c, 'sine', f, t, t + 1.5, fhit(c, out, t, v * 0.7, 1.4)); fosc(c, 'sine', f * 2, t, t + 0.5, fhit(c, out, t, v * 0.25, 0.4)); return; }
    case 'scifi': {
      const [g, e] = fheld(c, out, t, 0.05, v * 0.5, d, 0.3), o = fosc(c, 'sine', f, t, e, g);
      const lfo = c.createOscillator(), dep = c.createGain(); lfo.frequency.value = 5.5; dep.gain.value = 8;
      lfo.connect(dep); dep.connect(o.detune); lfo.start(t); lfo.stop(e); return;
    }
    case 'bit': { const [g, e] = fheld(c, ffilt(c, 'lowpass', 3500, 0.5, out), t, 0.005, v * 0.35, d, 0.08); fosc(c, 'square', f, t, e, g); return; }
    case 'square': { const [g, e] = fheld(c, ffilt(c, 'lowpass', 2800, 0.5, out), t, 0.005, v * 0.35, d, 0.1); fosc(c, 'square', f, t, e, g); return; }
    // The site's 8-bit voices: a hard 2 ms start and a 30 ms tail, so short notes stay short.
    case 'saw8': { const [g, e] = fheld(c, ffilt(c, 'lowpass', 3200, 0.5, out), t, 0.002, v * 0.3, d, 0.03); fosc(c, 'sawtooth', f, t, e, g); return; }
    case 'sine8': { const [g, e] = fheld(c, out, t, 0.002, v * 0.35, d, 0.03); fosc(c, 'sine', f, t, e, g); return; }
    case 'tri': { const [g, e] = fheld(c, out, t, 0.005, v * 0.6, d, 0.15); fosc(c, 'triangle', f, t, e, g); return; }
    case 'fart': {
      const lp = ffilt(c, 'lowpass', 300, 4, out), [g, e] = fheld(c, lp, t, 0.005, v * 0.7, d, 0.06);
      lp.frequency.setValueAtTime(1400, t); lp.frequency.exponentialRampToValueAtTime(400, t + 0.2);
      fosc(c, 'sawtooth', f, t, e, g); return;
    }
    case 'bass': { const [g, e] = fheld(c, ffilt(c, 'lowpass', 900, 0.8, out), t, 0.005, v * 0.8, d, 0.06); fosc(c, 'sawtooth', f, t, e, g); fosc(c, 'sine', f / 2, t, e, g); return; }
    case 'strings': { const [g, e] = fheld(c, ffilt(c, 'lowpass', 3200, 0.5, out), t, 0.08, v * 0.45, d, 0.35); fosc(c, 'sawtooth', f, t, e, g, -6); fosc(c, 'sawtooth', f, t, e, g, 6); return; }
    case 'wah': {
      const bp = ffilt(c, 'bandpass', 500, 4, out), [g, e] = fheld(c, bp, t, 0.02, v * 0.9, d, 0.1);
      bp.frequency.setValueAtTime(500, t); bp.frequency.linearRampToValueAtTime(1800, t + Math.max(0.05, d));
      fosc(c, 'sawtooth', f, t, e, g); return;
    }
    case 'vibe': { fosc(c, 'sine', f, t, t + 1.3, fhit(c, out, t, v * 0.6, 1.2)); fosc(c, 'sine', f * 4, t, t + 0.4, fhit(c, out, t, v * 0.12, 0.3)); return; }
    case 'xylo': { fosc(c, 'sine', f, t, t + 0.4, fhit(c, out, t, v * 0.6, 0.35)); fosc(c, 'sine', f * 3.93, t, t + 0.15, fhit(c, out, t, v * 0.15, 0.1)); return; }
    case 'steel': { fosc(c, 'sine', f, t, t + 0.7, fhit(c, out, t, v * 0.6, 0.6)); fosc(c, 'sine', f * 2, t, t + 0.3, fhit(c, out, t, v * 0.2, 0.25)); fosc(c, 'sine', f * 3.01, t, t + 0.2, fhit(c, out, t, v * 0.1, 0.15)); return; }
    case 'kick': { const o = fosc(c, 'sine', 150, t, t + 0.45, fhit(c, out, t, v * 1.2, 0.4)); o.frequency.exponentialRampToValueAtTime(45, t + 0.12); return; }
    case 'tom': { const o = fosc(c, 'sine', f * 2, t, t + 0.35, fhit(c, out, t, v * 0.7, 0.3)); o.frequency.exponentialRampToValueAtTime(f * 0.8, t + 0.2); return; }
    case 'clap': { for (const dt of [0, 0.012, 0.024]) fhiss(c, noise, t + dt, t + dt + 0.1, ffilt(c, 'bandpass', 1200, 1.5, fhit(c, out, t + dt, v * 0.5, 0.08))); return; }
    case 'hat': { fhiss(c, noise, t, t + 0.06, ffilt(c, 'highpass', 7000, 0.7, fhit(c, out, t, v * 0.25, 0.05))); return; }
    case 'open': { fhiss(c, noise, t, t + 0.4, ffilt(c, 'highpass', 7000, 0.7, fhit(c, out, t, v * 0.25, 0.35))); return; }
    case 'snare': { fhiss(c, noise, t, t + 0.2, ffilt(c, 'bandpass', 1800, 0.8, fhit(c, out, t, v * 0.6, 0.18))); fosc(c, 'triangle', 185, t, t + 0.1, fhit(c, out, t, v * 0.4, 0.08)); return; }
  }
}
export async function renderFull(song: LoadedSong, j: number, rate: number): Promise<FullChunk> {
  if (song.mp3) {
    const buf = await loadRender(song.mp3);
    if (!buf) return {};
    const sr = buf.sampleRate, a = Math.min(buf.length, Math.round(j * CH * sr)), b = Math.min(buf.length, Math.round((j + 1) * CH * sr));
    const L = new Float32Array(Math.round(CH * sr)), R = new Float32Array(L.length);
    L.set(buf.getChannelData(0).subarray(a, b)); R.set(buf.getChannelData(buf.numberOfChannels > 1 ? 1 : 0).subarray(a, b));
    return { AL: L, AR: R, rate: sr };
  }
  const from = j * CH, all = song.all, K = await loadKit(song.kit);
  let pre = 1.5;
  for (const n of all) { if (n.t >= from) break; if (n.e > from) pre = Math.max(pre, from - n.t + 0.1); }
  pre = Math.min(pre, 15);
  const t0 = from - pre, c = new OfflineAudioContext(2, Math.ceil((CH + pre) * rate), rate);
  const noise = c.createBuffer(1, rate, rate), nd = noise.getChannelData(0);
  for (let i = 0, x = 1; i < nd.length; i++) { x = (x * 16807) % 2147483647; nd[i] = x / 1073741823.5 - 1; }
  const master = c.createGain(); master.gain.value = FULL_GAIN; master.connect(c.destination);
  const buses = new Map<string, StereoPannerNode>();
  let lo = 0, hi = all.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (all[m].t < t0) lo = m + 1; else hi = m; }
  for (let i = lo; i < all.length && all[i].t < from + CH; i++) {
    const n = all[i], ins = song.full?.[n.tr] || FULL[n.tr];
    if (!ins) continue;
    if (!buses.has(n.tr)) {
      // A track takes the volume set on its mini; the change reaches the full mix within a chunk or two.
      const p = c.createStereoPanner(), v = c.createGain(), m = song.trackPart?.[n.tr];
      p.pan.value = ins[1]; v.gain.value = m === -1 ? game.tape?.mainVol ?? MAIN_START : m == null ? 1 : game.tape?.vol[m] ?? 1;
      p.connect(v); v.connect(master); buses.set(n.tr, p);
    }
    if (ins[0] === 'sample') { if (K) sampleNote(c, buses.get(n.tr)!, K, ins, n.k, n.v, n.t - t0, n.e - n.t, song.off ?? 36); }
    else fullNote(c, buses.get(n.tr)!, noise, ins[0], n.k, n.v, n.t - t0, n.e - n.t);
  }
  const buf = await c.startRendering(), a = Math.round(pre * rate);
  return { AL: buf.getChannelData(0).slice(a), AR: buf.getChannelData(1).slice(a), rate };
}
// The full mix keeps two chunks ahead while sound is on.
export function feedFull(j: number) {
  const me = game.tape!;
  if (!sound.on) return;
  for (let i = j; i <= j + 2 && i * CH < me.song!.dur; i++) {
    if (me.full.has(i)) continue;
    me.full.set(i, {});
    renderFull(me.song!, i, me.rate).then(ch => { if (game.tape !== me) return; me.full.set(i, ch); if (ch.AL) level(me, 'm', Math.sqrt(meanSq(ch.AL, ch.AR!))); playChunk(i, true); });
  }
  for (const i of me.full.keys()) if (i < j - 1) me.full.delete(i);
}
// Two buses: the scope voice and the full mix; O crossfades their gains.
export function tapeBus(ac: AudioContext, full: boolean) {
  if (game.tape!.bus?.ac !== ac) {
    const scope = ac.createGain(), mix = ac.createGain();
    scope.gain.value = game.tape!.fullOn ? 0 : 1; mix.gain.value = game.tape!.fullOn ? 1 : 0;
    // A low shelf lifts the bass of both, BASS_DB below about 150 Hz.
    const shelf = (to: AudioNode) => { const f = ac.createBiquadFilter(); f.type = 'lowshelf'; f.frequency.value = 150; f.gain.value = BASS_DB; f.connect(to); return f; };
    // Each path has a level gain that evens loudness across songs.
    const sNorm = ac.createGain(), mNorm = ac.createGain();
    sNorm.gain.value = game.tape!.norm?.s ?? 1; mNorm.gain.value = game.tape!.norm?.m ?? 1;
    scope.connect(sNorm); mix.connect(mNorm);
    sNorm.connect(shelf(tapeIn(ac))); mNorm.connect(shelf(ensureChain(ac).in));
    game.tape!.bus = { ac, scope, mix, sNorm, mNorm };
  }
  return full ? game.tape!.bus.mix : game.tape!.bus.scope;
}
export function toggleFull() {
  if (!game.tape?.t0) return;
  game.tape.fullOn = !game.tape.fullOn;
  paintHud();
  const B = game.tape.bus, ac = B?.ac;
  if (!ac) return;
  const at = ac.currentTime, T = reduced() ? 0.05 : FULL_FADE;
  for (const [g, to] of [[B.scope.gain, game.tape.fullOn ? 0 : 1], [B.mix.gain, game.tape.fullOn ? 1 : 0]] as [AudioParam, number][]) {
    g.cancelScheduledValues(at); g.setValueAtTime(g.value, at); g.linearRampToValueAtTime(to, at + T);
  }
}
