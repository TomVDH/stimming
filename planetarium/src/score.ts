import type { Mode } from './theory.ts';

// The Planetarium's own score engine: up to five chords per world, played by clean instruments.
// Tom (2026-12-08): 'the warbles and saw ... needs to go away -- they are too similar to star choir'.
// No saw wave, no vibrato, no pitch drift, no chorus. A filter may open on each chord; a lead may glide.
// Each chord schedules its own notes; the next chord's attack overlaps the last one's release.

export type PadTone = 'warm' | 'glass' | 'organ' | 'hollow' | 'air';
export type LeadTone = 'epiano' | 'bell' | 'flute' | 'horn' | 'glock';
export type ArpTone = 'pluck' | 'bell' | 'marimba' | 'harp' | 'kalimba';
export type ArpPattern = 'up' | 'down' | 'updown' | 'rise' | 'cascade' | 'alberti' | 'octave' | 'pulse';
export type BassPattern = 'hold' | 'pulse' | 'octave' | 'walk';
export type BeatPattern = 'motorik' | 'four' | 'half' | 'heart';
// The parts of a song; a chord may leave some out, for a build or a breakdown.
export type Part = 'pad' | 'bass' | 'arp' | 'lead' | 'chime' | 'beat';
export const PARTS: Part[] = ['pad', 'bass', 'arp', 'lead', 'chime', 'beat'];

// A chord: its name, its length in beats, the pad's notes and the bass note in semitones over the key,
// and the lead's notes, spread evenly over the chord; null rests.
// roman and colour: how the lab built it (theory.ts); the engine plays pad and bass alone.
// off: the parts this chord leaves out.
export interface Chord { name: string; beats: number; pad: number[]; bass: number; lead?: (number | null)[]; roman?: string; colour?: string; off?: Part[] }
export interface Score {
  // Beats a minute, four beats a bar; mode: how the lab reads its numerals.
  bpm: number;
  mode?: Mode;
  chords: Chord[];
  pad: { tone: PadTone; level: number; attack: number; release: number; bright: number; swell: number; width: number };
  bass: { level: number; pattern?: BassPattern };
  // A soft drum machine: kick, snare and hats, made in code.
  beat?: { level: number; pattern: BeatPattern };
  // per: notes a beat: 1 quarters, 2 eighths, 3 triplets, 4 sixteenths.
  arp: { level: number; tone: ArpTone; pattern: ArpPattern; per: number; oct: number; decay: number; echo: number };
  lead: { level: number; tone: LeadTone; oct: number; glide: number };
  chime: { level: number };
  room: { size: number; wet: number };
  gain: number;
  norm: number;
}
// Up to 24 bars of four beats (Tom, 2026-12-08: 'Up to 24 bars -- more variation'), in up to sixteen chord steps:
// up to five chords (Tom: 'up to 5 chords'), repeated in sections that bring parts in and out.
export const MAX_CHORDS = 16;
export const MAX_DISTINCT = 5;
export const MAX_BEATS = 96;
// The engine's base level: Earth sits at the older voices' loudness over the rumble, measured K-weighted.
const LEVEL = 0.09;
export const PAD_TONES: Record<PadTone, string> = { warm: 'Warm: round and soft', glass: 'Glass: a clear shimmer', organ: 'Organ: pipes, steady', hollow: 'Hollow: a woody clarinet tone', air: 'Air: breath over a soft tone' };
export const LEAD_TONES: Record<LeadTone, string> = { epiano: 'Electric piano: a struck tine', bell: 'Bell: bright, it rings away', flute: 'Flute: breathy and pure', horn: 'Horn: a soft brass swell', glock: 'Glockenspiel: small metal bars' };
export const ARP_TONES: Record<ArpTone, string> = { pluck: 'Pluck: a short string', bell: 'Bell: glassy', marimba: 'Marimba: wooden bars', harp: 'Harp: long, warm strings', kalimba: 'Kalimba: thumb piano' };
export const ARP_SPEEDS: Record<number, string> = { 1: 'Quarter notes: one a beat', 2: 'Eighth notes: two a beat', 3: 'Triplets: three a beat', 4: 'Sixteenth notes: four a beat' };
export const ARP_PATTERNS: Record<ArpPattern, string> = {
  up: 'Up', down: 'Down', updown: 'Up and down', rise: 'Rise over two octaves',
  cascade: 'Cascade: up two octaves and back, a Vangelis piano run', alberti: 'Alberti: low, high, middle, high, as Mozart\'s left hand',
  octave: 'Octave: root and octave, the sequencer bounce of Kraftwerk', pulse: 'Pulse: the top note repeated, a Mass Effect sequencer',
};
export const BASS_PATTERNS: Record<BassPattern, string> = { hold: 'Hold: one long note', pulse: 'Pulse: eighth notes on the root, motorik', octave: 'Octave: root and octave in eighths, as Kraftwerk', walk: 'Walk: root and fifth on the beats' };
export const BEAT_PATTERNS: Record<BeatPattern, string> = { motorik: 'Motorik: the steady Krautrock drive', four: 'Four on the floor: a kick on every beat, hats between', half: 'Half time: big and slow, a film score drum', heart: 'Heartbeat: two soft kicks a bar' };

// The zoom's layer gains, as Star Chart's zoom mix gives them.
export interface Layers { low: number; mid: number; high: number; melody: number }
export interface ScoreEvent { t: number; chord?: string; index?: number; len?: number; lead?: number }
export interface ScoreOptions {
  t: number; key: number; s: Score; out: AudioNode;
  os?: AudioScheduledSourceNode[]; from?: number; onEvent?: (e: ScoreEvent) => void; rand?: () => number;
  // all: plays every part, even one at level 0, so the lab's faders can bring it up live.
  all?: boolean;
}

const st = (key: number, n: number) => key * 2 ** (n / 12);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

// Waves and rooms, made once per audio context.
const kits = new WeakMap<BaseAudioContext, { organ: PeriodicWave; hollow: PeriodicWave; horn: PeriodicWave; rooms: Map<number, AudioBuffer>; noise: AudioBuffer }>();
function kitOf(ac: BaseAudioContext) {
  let k = kits.get(ac);
  if (k) return k;
  const wave = (N: number, f: (h: number) => number) => {
    const re = new Float32Array(N + 1), im = new Float32Array(N + 1);
    for (let h = 1; h <= N; h++) im[h] = f(h);
    return ac.createPeriodicWave(re, im);
  };
  // Organ drawbars: the octave, the twelfth, two octaves, and soft upper pipes.
  const BARS: Record<number, number> = { 1: 1, 2: 0.55, 3: 0.32, 4: 0.26, 6: 0.1, 8: 0.08 };
  const noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  noise.getChannelData(0).forEach((_, i, a) => { a[i] = Math.random() * 2 - 1; });
  k = {
    organ: wave(16, h => BARS[h] || 0),
    // Odd harmonics, falling fast: a clarinet's hollow.
    hollow: wave(24, h => h % 2 ? 1 / (h * h) : 0),
    // Every harmonic, falling as the square: round, with no buzz.
    horn: wave(24, h => 1 / (h * h)),
    rooms: new Map(), noise,
  };
  kits.set(ac, k);
  return k;
}
// A room: stereo noise that decays and darkens over `size` s.
function roomOf(ac: BaseAudioContext, size: number, rand: () => number) {
  const k = kitOf(ac), key = Math.round(size * 2) / 2;
  if (k.rooms.has(key)) return k.rooms.get(key)!;
  const sr = ac.sampleRate, n = Math.floor(sr * (key + 0.5)), b = ac.createBuffer(2, n, sr), tau = key / 4;
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    let y = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, x = (rand() * 2 - 1) * Math.exp(-t / tau) * Math.min(1, t / 0.03);
      y += (x - y) * (0.55 - 0.4 * Math.min(1, t / key));
      d[i] = y;
    }
  }
  k.rooms.set(key, b);
  return b;
}

export function score(ac: BaseAudioContext, { t, key, s, out, os = [], from = 0, onEvent = () => {}, rand = Math.random, all = false }: ScoreOptions) {
  const on = (lvl: number) => all || lvl > 0;
  const k = kitOf(ac), beat = 60 / clamp(s.bpm || 60, 20, 240);
  const G = (v: number) => { const g = ac.createGain(); g.gain.value = v; return g; };
  // Every source joins os until it ends, so a stop can reach the ones still sounding.
  const src = <T extends AudioScheduledSourceNode>(o: T, a: number, b: number) => {
    o.start(a); o.stop(b); os.push(o);
    o.onended = () => { const i = os.indexOf(o); if (i >= 0) os.splice(i, 1); };
    return o;
  };
  const osc = (type: OscillatorType | PeriodicWave, f: number, a: number, b: number) => {
    const o = ac.createOscillator();
    if (type instanceof PeriodicWave) o.setPeriodicWave(type); else o.type = type;
    o.frequency.value = f;
    return src(o, a, b);
  };
  const lp = (f: number, q = 0.5) => { const b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; b.Q.value = q; return b; };
  const pan = (x: number, to: AudioNode) => { const p = ac.createStereoPanner(); p.pan.value = clamp(x, -1, 1); p.connect(to); return p; };

  // Output: the dry mix and the room, with the level the measurement sets.
  const g = G(LEVEL * s.gain * s.norm);
  g.connect(out);
  const cv = ac.createConvolver();
  cv.buffer = roomOf(ac, s.room.size, rand);
  const wet = G(s.room.wet);
  cv.connect(wet).connect(g);
  const bus = G(1);
  bus.connect(g);
  bus.connect(cv);
  // The layers, each with its own level and its zoom gain.
  const layer = (lvl: number) => { const z = G(1), l = G(lvl); l.connect(z).connect(bus); return { z, l }; };
  const padL = layer(s.pad.level), bassL = layer(s.bass.level), arpL = layer(s.arp.level), leadL = layer(s.lead.level), chimeL = layer(s.chime.level), beatL = layer(s.beat?.level ?? 0);
  // The arpeggio's echo: two cross-fed taps, a dotted step apart, darkening each pass.
  if (s.arp.echo > 0 && (all || s.arp.level > 0)) {
    // A dotted eighth: three quarters of a beat.
    const d = Math.min(2.9, beat * 0.75), dl = ac.createDelay(3), dr = ac.createDelay(3), fl = G(s.arp.echo), fr = G(s.arp.echo), dk = lp(2600);
    dl.delayTime.value = dr.delayTime.value = d;
    arpL.l.connect(dk).connect(dl);
    dl.connect(pan(-0.7, bus)); dl.connect(fl).connect(dr);
    dr.connect(pan(0.7, bus)); dr.connect(fr).connect(dl);
  }

  // One pad note: a slow rise, a hold, a long release; the filter may open from dark as the chord lands.
  function padNote(f: number, a: number, b: number, x: number) {
    const P = s.pad, end = b + P.release, env = G(0);
    env.gain.setValueAtTime(0, a);
    env.gain.linearRampToValueAtTime(0.16, a + P.attack);
    env.gain.setValueAtTime(0.16, b);
    env.gain.setTargetAtTime(0, b, P.release / 4);
    const cut = clamp(f * 2 + 1800 * P.bright, 300, 12000), fl = lp(cut, 0.6);
    if (P.swell > 0) { fl.frequency.setValueAtTime(cut * (1 - 0.85 * P.swell), a); fl.frequency.setTargetAtTime(cut, a, P.attack / 2); }
    fl.connect(env).connect(pan(x * P.width, padL.l));
    if (P.tone === 'warm') {
      osc('triangle', f, a, end + 0.1).connect(fl);
      osc('sine', f * 2, a, end + 0.1).connect(G(0.25)).connect(fl);
    } else if (P.tone === 'glass') {
      // Soft FM at the octave: a glassy onset that settles, then holds still.
      const c = osc('sine', f, a, end + 0.1), m = osc('sine', f * 2, a, end + 0.1), ix = G(f * 1.6);
      ix.gain.setValueAtTime(f * 1.6, a);
      ix.gain.setTargetAtTime(f * 0.5, a, P.attack);
      m.connect(ix).connect(c.frequency);
      c.connect(fl);
    } else if (P.tone === 'air') {
      // Breath: noise in a narrow band at the note, over a quiet sine.
      osc('sine', f, a, end + 0.1).connect(G(0.6)).connect(fl);
      const n = ac.createBufferSource(), bp = ac.createBiquadFilter();
      n.buffer = k.noise; n.loop = true;
      bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 18;
      src(n, a, end + 0.1).connect(bp).connect(G(2.2)).connect(fl);
    } else osc(P.tone === 'organ' ? k.organ : k.hollow, f, a, end + 0.1).connect(fl);
  }
  // The bass: a sine with a soft second partial, so small speakers hear it.
  function bassNote(f: number, a: number, b: number) {
    const env = G(0), end = b + 1.5;
    env.gain.setValueAtTime(0, a);
    env.gain.linearRampToValueAtTime(0.22, a + 1.2);
    env.gain.setValueAtTime(0.22, b);
    env.gain.setTargetAtTime(0, b, 0.4);
    const fl = lp(420);
    fl.connect(env).connect(bassL.l);
    osc('sine', f, a, end).connect(fl);
    osc('triangle', f * 2, a, end).connect(G(0.12)).connect(fl);
  }
  // A short bass note, for the bass patterns.
  function bassHit(f: number, a: number, len: number) {
    const env = G(0), end = a + len + 0.3;
    env.gain.setValueAtTime(0, a);
    env.gain.linearRampToValueAtTime(0.24, a + 0.01);
    env.gain.setTargetAtTime(0, a + len * 0.7, 0.06);
    const fl = lp(600, 0.8);
    fl.frequency.setValueAtTime(900, a);
    fl.frequency.setTargetAtTime(300, a, 0.12);
    fl.connect(env).connect(bassL.l);
    osc('sine', f, a, end).connect(fl);
    osc('triangle', f * 2, a, end).connect(G(0.2)).connect(fl);
  }
  // The drum machine: a sine kick that drops, a snare of noise and a tone, a hat of high noise.
  function drum(kind: 'kick' | 'snare' | 'hat', a: number, vel: number) {
    const env = G(0);
    env.connect(beatL.l);
    if (kind === 'kick') {
      const o = osc('sine', 120, a, a + 0.5);
      o.frequency.setValueAtTime(120, a);
      o.frequency.exponentialRampToValueAtTime(42, a + 0.12);
      o.connect(env);
      env.gain.setValueAtTime(0.5 * vel, a);
      env.gain.setTargetAtTime(0, a + 0.02, 0.09);
      return;
    }
    const n = ac.createBufferSource(), f = ac.createBiquadFilter();
    n.buffer = k.noise; n.loop = true;
    f.type = kind === 'hat' ? 'highpass' : 'bandpass';
    f.frequency.value = kind === 'hat' ? 7000 : 1800;
    f.Q.value = kind === 'hat' ? 0.7 : 0.8;
    src(n, a, a + 0.3).connect(f).connect(env);
    env.gain.setValueAtTime((kind === 'hat' ? 0.09 : 0.22) * vel, a);
    env.gain.setTargetAtTime(0, a + 0.005, kind === 'hat' ? 0.02 : 0.06);
    if (kind === 'snare') { osc('triangle', 190, a, a + 0.2).connect(G(0.6)).connect(env); }
  }
  // Each pattern as a bar of hits: the beat in the bar (0 to 4), the drum, the strength.
  const BEATS: Record<BeatPattern, [number, 'kick' | 'snare' | 'hat', number][]> = {
    motorik: [[0, 'kick', 1], [1, 'snare', 0.8], [2, 'kick', 1], [2.5, 'kick', 0.6], [3, 'snare', 0.8], ...[0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].map(x => [x, 'hat', x % 1 ? 0.6 : 1] as [number, 'hat', number])],
    four: [[0, 'kick', 1], [1, 'kick', 1], [2, 'kick', 1], [3, 'kick', 1], ...[0.5, 1.5, 2.5, 3.5].map(x => [x, 'hat', 1] as [number, 'hat', number])],
    half: [[0, 'kick', 1], [2, 'snare', 1], [3.5, 'kick', 0.5], ...[0, 1, 2, 3].map(x => [x, 'hat', 0.5] as [number, 'hat', number])],
    heart: [[0, 'kick', 0.9], [0.35, 'kick', 0.6], [2, 'kick', 0.9], [2.35, 'kick', 0.6]],
  };

  // A plucked note: a quick attack, a decay, a filter that closes.
  function pluck(f: number, a: number, x: number) {
    const A = s.arp, dec = A.decay, end = a + dec * 4, env = G(0);
    env.gain.setValueAtTime(0, a);
    env.gain.linearRampToValueAtTime(0.14, a + 0.005);
    env.gain.setTargetAtTime(0, a + 0.005, dec);
    env.connect(pan(x, arpL.l));
    if (A.tone === 'pluck') {
      const fl = lp(4200, 2);
      fl.frequency.setValueAtTime(4200, a);
      fl.frequency.setTargetAtTime(500, a, dec / 2);
      osc('triangle', f, a, end).connect(fl).connect(env);
    } else if (A.tone === 'bell') {
      const c = osc('sine', f, a, end), m = osc('sine', f * 3, a, end), ix = G(f * 2);
      ix.gain.setTargetAtTime(0, a, dec / 2);
      m.connect(ix).connect(c.frequency);
      c.connect(env);
    } else if (A.tone === 'harp') {
      const fl = lp(3000, 0.7);
      fl.frequency.setTargetAtTime(900, a, dec * 1.5);
      osc('triangle', f, a, end).connect(fl).connect(env);
      osc('sine', f * 2, a, end).connect(G(0.3)).connect(fl);
    } else if (A.tone === 'kalimba') {
      // A tine: the note, and a bright partial near the sixth harmonic that dies at once.
      osc('sine', f, a, end).connect(env);
      const hi = G(0.5);
      hi.gain.setTargetAtTime(0, a, 0.03);
      osc('sine', f * 5.4, a, end).connect(hi).connect(env);
    } else {
      osc('sine', f, a, end).connect(env);
      const hi = G(0.3);
      hi.gain.setTargetAtTime(0, a, dec / 5);
      osc('sine', f * 4, a, end).connect(hi).connect(env);
    }
  }
  // A lead note; from: the last note's pitch, for a glide.
  function leadNote(f: number, a: number, len: number, from: number | null) {
    const L = s.lead, end = a + len + 2.5, env = G(0);
    const o = (type: OscillatorType | PeriodicWave, mul = 1) => {
      const x = osc(type, f * mul, a, end);
      if (from && L.glide > 0) { x.frequency.setValueAtTime(from * mul, a); x.frequency.exponentialRampToValueAtTime(f * mul, a + L.glide); }
      return x;
    };
    env.connect(pan(0, leadL.l));
    if (L.tone === 'epiano') {
      // A tine: FM at one to one, bright on the strike, mellow as it rings.
      const c = o('sine'), m = o('sine'), ix = G(f * 2.5);
      ix.gain.setTargetAtTime(f * 0.3, a, 0.35);
      m.connect(ix).connect(c.frequency);
      c.connect(env);
      env.gain.setValueAtTime(0, a);
      env.gain.linearRampToValueAtTime(0.2, a + 0.008);
      env.gain.setTargetAtTime(0.06, a + 0.01, 1.2);
      env.gain.setTargetAtTime(0, a + len, 0.6);
    } else if (L.tone === 'bell') {
      const c = o('sine'), m = o('sine', 3.5), ix = G(f * 3);
      ix.gain.setTargetAtTime(0, a, 1.2);
      m.connect(ix).connect(c.frequency);
      c.connect(env);
      env.gain.setValueAtTime(0, a);
      env.gain.linearRampToValueAtTime(0.16, a + 0.004);
      env.gain.setTargetAtTime(0, a + 0.004, Math.max(0.8, len * 0.6));
    } else if (L.tone === 'flute') {
      o('sine').connect(env);
      o('sine', 2).connect(G(0.08)).connect(env);
      // A breath on the attack.
      const n = ac.createBufferSource(), bp = ac.createBiquadFilter(), bg = G(0);
      n.buffer = k.noise; n.loop = true;
      bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 3;
      bg.gain.setValueAtTime(0, a); bg.gain.linearRampToValueAtTime(0.25, a + 0.06); bg.gain.setTargetAtTime(0.03, a + 0.06, 0.2);
      src(n, a, end).connect(bp).connect(bg).connect(env);
      env.gain.setValueAtTime(0, a);
      env.gain.linearRampToValueAtTime(0.15, a + 0.12);
      env.gain.setValueAtTime(0.15, a + len);
      env.gain.setTargetAtTime(0, a + len, 0.3);
    } else if (L.tone === 'glock') {
      // Small metal bars: the note and two high partials, a quick fall.
      o('sine').connect(env);
      for (const [m, lv] of [[2.76, 0.35], [5.4, 0.15]]) { const h = G(lv); h.gain.setTargetAtTime(0, a, 0.25); o('sine', m).connect(h).connect(env); }
      env.gain.setValueAtTime(0, a);
      env.gain.linearRampToValueAtTime(0.18, a + 0.003);
      env.gain.setTargetAtTime(0, a + 0.003, Math.max(0.5, len * 0.4));
    } else {
      // The horn: a round wave behind a filter that blooms open, as brass does.
      const fl = lp(f * 1.5, 1.2);
      fl.frequency.setValueAtTime(f * 1.5, a);
      fl.frequency.setTargetAtTime(f * 6, a, 0.25);
      o(k.horn).connect(fl).connect(env);
      env.gain.setValueAtTime(0, a);
      env.gain.linearRampToValueAtTime(0.2, a + 0.18);
      env.gain.setValueAtTime(0.2, a + len);
      env.gain.setTargetAtTime(0, a + len, 0.5);
    }
  }
  // A chime as each chord lands: a high bell on its top note.
  function chime(f: number, a: number) {
    const env = G(0), end = a + 7;
    env.gain.setValueAtTime(0, a);
    env.gain.linearRampToValueAtTime(0.1, a + 0.004);
    env.gain.setTargetAtTime(0, a + 0.004, 1.8);
    env.connect(pan(0.3, chimeL.l));
    const c = osc('sine', f, a, end), m = osc('sine', f * 3.5, a, end), ix = G(f * 1.2);
    ix.gain.setTargetAtTime(0, a, 2);
    m.connect(ix).connect(c.frequency);
    c.connect(env);
  }

  // The arpeggio's notes over a chord, in order.
  function arpNotes(pad: number[]) {
    const up = [...pad].sort((x, y) => x - y).map(n => n + 12 * s.arp.oct);
    if (s.arp.pattern === 'down') return [...up].reverse();
    if (s.arp.pattern === 'updown') return [...up, ...up.slice(1, -1).reverse()];
    if (s.arp.pattern === 'rise') return [...up, ...up.map(n => n + 12)];
    if (s.arp.pattern === 'cascade') { const two = [...up, ...up.map(n => n + 12)]; return [...two, ...two.slice(1, -1).reverse()]; }
    if (s.arp.pattern === 'alberti') return up.length > 2 ? [up[0], up[up.length - 1], up[1], up[up.length - 1]] : up;
    if (s.arp.pattern === 'octave') return [up[0], up[0] + 12];
    if (s.arp.pattern === 'pulse') return [up[up.length - 1]];
    return up;
  }

  const chords = s.chords.length ? s.chords.slice(0, MAX_CHORDS) : [{ name: 'I', beats: 8, pad: [0, 4, 7], bass: -12 }];
  const lenOf = (c: Chord) => Math.max(1, c.beats) * beat;
  let ci = ((from % chords.length) + chords.length) % chords.length, next = t, lastLead: number | null = null;
  const tl: { t: number; index: number; name: string; len: number }[] = [];
  function play(c: Chord, a: number, index: number) {
    const len = lenOf(c), b = a + len;
    tl.push({ t: a, index, name: c.name, len });
    if (tl.length > 32) tl.shift();
    onEvent({ t: a, chord: c.name, index, len });
    const has = (p: Part, lvl: number) => on(lvl) && !c.off?.includes(p);
    if (has('pad', s.pad.level)) c.pad.forEach((n, i) => padNote(st(key, n), a, b, c.pad.length > 1 ? i / (c.pad.length - 1) * 2 - 1 : 0));
    if (has('bass', s.bass.level)) {
      const bp = s.bass.pattern || 'hold', f = st(key, c.bass);
      if (bp === 'hold') bassNote(f, a, b);
      else {
        // Eighths for pulse and octave; quarters for the walk, root then fifth.
        const step = bp === 'walk' ? beat : beat / 2;
        for (let i = 0, at = a; at < b - 0.05; i++, at += step) {
          const m = bp === 'octave' && i % 2 ? 2 : bp === 'walk' && i % 2 ? 1.4983 : 1;
          bassHit(f * m, at, step * 0.8);
        }
      }
    }
    if (s.beat && has('beat', s.beat.level)) {
      const hits = BEATS[s.beat.pattern] || [];
      for (let bar = a; bar < b - 0.05; bar += 4 * beat) for (const [x, kind, vel] of hits) { const at = bar + x * beat; if (at < b - 0.01) drum(kind, at, vel); }
    }
    if (has('chime', s.chime.level) && c.pad.length) chime(st(key, Math.max(...c.pad) + 12), a + 0.05);
    if (has('arp', s.arp.level) && s.arp.per > 0) {
      // The arpeggio waits a beat, then runs on the grid.
      const ns = arpNotes(c.pad), step = beat / s.arp.per, start = a + beat;
      for (let i = 0, at = start; at < b - 0.1; i++, at += step) pluck(st(key, ns[i % ns.length]), at, ((i % ns.length) / Math.max(1, ns.length - 1)) * 1.2 - 0.6);
    }
    if (has('lead', s.lead.level) && c.lead?.length) {
      const per = len / c.lead.length;
      c.lead.forEach((n, i) => {
        if (n === null) { lastLead = null; return; }
        const f = st(key, n + 12 * s.lead.oct), at = a + i * per;
        leadNote(f, at, per * 0.92, lastLead);
        lastLead = f;
        onEvent({ t: at, lead: f });
      });
    }
  }

  const v = {
    cv: cv as AudioNode,
    until: t,
    // Queues chords up to `until` on the audio clock.
    sing(until: number) {
      while (next < until) { const c = chords[ci]; play(c, next, ci); next += lenOf(c); ci = (ci + 1) % chords.length; }
      v.until = until;
      return until;
    },
    setLayers(z: Partial<Layers>) {
      const at = ac.currentTime, set = (n: GainNode, x: number | undefined) => { if (x !== undefined) n.gain.setTargetAtTime(x, at, 0.3); };
      set(bassL.z, z.low); set(beatL.z, z.low); set(padL.z, z.mid); set(arpL.z, z.high); set(chimeL.z, z.high); set(leadL.z, z.melody);
    },
    // The mix, live: each part's level and the room's, as faders.
    mix(m: Partial<Record<Part | 'room', number>>) {
      const at = ac.currentTime, set = (n: GainNode, x: number | undefined) => { if (x !== undefined) n.gain.setTargetAtTime(x, at, 0.05); };
      set(padL.l, m.pad); set(bassL.l, m.bass); set(arpL.l, m.arp); set(leadL.l, m.lead); set(chimeL.l, m.chime); set(beatL.l, m.beat); set(wet, m.room);
    },
    // The chord sounding at a time.
    chordAt(at: number) { let c = tl[0]; for (const e of tl) if (e.t <= at) c = e; return c; },
    voices() { return os.length; },
  };
  return v;
}
export type ScoreVoice = ReturnType<typeof score>;
