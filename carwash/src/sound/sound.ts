// Load order: draw runs first.
import '../draw.ts';
import { audioKit } from '../../../shared/stim.js';
import { state } from '../state.ts';
import { clamp, smooth } from '../util.ts';
import { A } from '../place.ts';
import { car } from '../run/car.ts';
import { AU } from '../run/stations.ts';
import { wip } from '../run/wipers.ts';
import { odd } from '../run/strange.ts';
import { lamps } from '../run/lights.ts';

// Inside the car everything reaches the ear through its body: low, boxy and close.
export const kit = audioKit({ keys: new Set([' ', 'Enter']), noiseSeconds: 2 });
const jit = (x: number) => 1 + (Math.random() * 2 - 1) * x;
// The live sound graph: beds, drones and the last time of each cue.
type Snd = {
  ac: AudioContext; cabin: BiquadFilterNode; duck: GainNode; outF: BiquadFilterNode; outG: GainNode;
  hum: GainNode; roof: GainNode; glass: GainNode; hiss: GainNode; cloth: GainNode; roar: GainNode;
  wind: GainNode; buzz: GainNode; lamp: GainNode; motor: GainNode; idle: GainNode; flutter: GainNode;
  last: { slap: number; chunk: number; wipe: number; dir: number; cricket: number; drain: number; rattle: number; belt: number; crackle: number };
};
let snd: Snd | null = null;
// Water on a steel roof: thousands of short ticks, baked once into a loop.
function drumBuffer(ac: AudioContext) {
  const n = Math.round(ac.sampleRate * 2.5), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
  for (let k = 0; k < 2600; k++) {
    const at = Math.floor(Math.random() * n), amp = (0.15 + Math.random() * 0.85) * (Math.random() < 0.08 ? 2 : 1);
    const tau = ac.sampleRate * (0.001 + Math.random() * 0.004);
    for (let i = 0; i < tau * 6; i++) d[(at + i) % n] += (Math.random() * 2 - 1) * amp * Math.exp(-i / tau);
  }
  let m = 1e-6;
  for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(d[i]));
  for (let i = 0; i < n; i++) d[i] /= m;
  return buf;
}
// A looped source through a chain of nodes, at gain 0 until a step raises it.
function bed(ac: AudioContext, buffer: AudioBuffer, chain: AudioNode[], to: AudioNode) {
  const src = ac.createBufferSource(), g = ac.createGain();
  src.buffer = buffer;
  src.loop = true;
  g.gain.value = 0;
  let node: AudioNode = src;
  for (const n of chain) node = node.connect(n);
  node.connect(g).connect(to);
  src.start(0, Math.random() * buffer.duration);
  return g;
}
// Steady tones summed through a chain, at gain 0 until a step raises it.
function drone(ac: AudioContext, parts: [number, OscillatorType, number][], chain: AudioNode[], to: AudioNode) {
  const sum = ac.createGain(), g = ac.createGain();
  g.gain.value = 0;
  for (const [f, type, k] of parts) {
    const o = ac.createOscillator(), og = ac.createGain();
    o.type = type;
    o.frequency.value = f;
    og.gain.value = k;
    o.connect(og).connect(sum);
    o.start();
  }
  let node: AudioNode = sum;
  for (const n of chain) node = node.connect(n);
  node.connect(g).connect(to);
  return g;
}
const filter = (ac: AudioContext, type: BiquadFilterType, f: number, q = 0.7, gain = 0) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = gain; return b; };
function startSound() {
  const ac = kit.live();
  if (!ac || snd || !kit.noise || !kit.out) return;
  // The world's sound runs through one gain, so a strange moment can take it away.
  const duck = ac.createGain();
  duck.connect(kit.out);
  const cabin = filter(ac, 'lowpass', 900, 0.6), boom = filter(ac, 'peaking', 125, 1.1, 6);
  cabin.connect(boom).connect(duck);
  // The night outside: through the glass in the car, open on the lot.
  const outF = filter(ac, 'lowpass', 2200, 0.5), outG = ac.createGain();
  outG.gain.value = 0;
  outF.connect(outG).connect(duck);
  // Gusts: two slow wobbles on the wind.
  const gust = ac.createGain();
  gust.gain.value = 0.6;
  for (const [f, d] of [[0.07, 0.35], [0.17, 0.2]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.value = d; o.connect(g).connect(gust.gain); o.start(); }
  const drum = drumBuffer(ac);
  const s = {
    ac, cabin, duck, outF, outG,
    // The engine idles: two low tones and a little rumble.
    hum: drone(ac, [[31, 'sine', 1], [47, 'triangle', 0.5], [62, 'sine', 0.25]], [filter(ac, 'lowpass', 140)], duck),
    // Water drums the roof; a duller copy is the glass right by the ear.
    roof: bed(ac, drum, [filter(ac, 'lowpass', 1500, 0.5)], cabin),
    glass: bed(ac, drum, [filter(ac, 'bandpass', 700, 0.6)], duck),
    hiss: bed(ac, kit.noise, [filter(ac, 'bandpass', 1300, 0.6)], cabin),
    // The brushes: a low flutter of cloth and a motor under it.
    cloth: bed(ac, kit.noise, [filter(ac, 'lowpass', 380, 1.2)], cabin),
    // The blower: a broad roar and a turbine's whine.
    roar: bed(ac, kit.noise, [filter(ac, 'lowpass', 1600, 0.5), filter(ac, 'peaking', 420, 2, 8)], duck),
    // The desert: wind, the sign's transformer buzz, the lamp's hum.
    wind: bed(ac, kit.noise, [filter(ac, 'bandpass', 420, 0.45), gust], outF),
    buzz: drone(ac, [[120, 'sawtooth', 1], [240, 'square', 0.15]], [filter(ac, 'bandpass', 480, 2.5)], outF),
    lamp: drone(ac, [[120, 'sine', 1], [240, 'sine', 0.4], [360, 'sine', 0.15]], [], outF),
    // The plant: two old motors, out of step with each other.
    motor: drone(ac, [[59, 'sawtooth', 1], [88.5, 'sawtooth', 0.6], [118, 'triangle', 0.3]], [filter(ac, 'lowpass', 300, 0.9)], cabin),
    // Strange: a car idles far behind.
    idle: drone(ac, [[27, 'sine', 1], [40.5, 'triangle', 0.4]], [filter(ac, 'lowpass', 110)], kit.out),
    last: { slap: 0, chunk: 0, wipe: 0, dir: 0, cricket: 0, drain: 0, rattle: 0, belt: 0, crackle: 0 },
  };
  // The cloth flutters at the rate strips hit the car.
  const lfo = ac.createOscillator(), depth = ac.createGain();
  lfo.frequency.value = 9;
  depth.gain.value = 0;
  lfo.connect(depth).connect(s.cloth.gain);
  lfo.start();
  snd = { ...s, flutter: depth };
}
// A short filtered noise burst: splashes, slaps and the chain's clunk.
type Burst = { f: number; q?: number; dur: number; level: number; type?: BiquadFilterType; to?: AudioNode; pan?: number };
function burst(at: number, { f, q = 1, dur, level, type = 'bandpass', to, pan = 0 }: Burst) {
  if (!snd || !kit.noise) return;
  const ac = snd.ac, src = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner();
  src.buffer = kit.noise;
  const b = filter(ac, type, f * jit(0.1), q);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(level * jit(0.15), at + Math.min(0.012, dur * 0.2));
  g.gain.exponentialRampToValueAtTime(1e-4, at + dur);
  p.pan.value = pan;
  src.connect(b).connect(g).connect(p).connect(to ?? snd.cabin);
  src.start(at, Math.random() * (kit.noise.duration - dur - 0.05), dur + 0.05);
}
// A low sine knock: the body of a slap or a thump.
function knock(at: number, { f, dur, level, to, drop = 0.7 }: { f: number; dur: number; level: number; to?: AudioNode; drop?: number }) {
  if (!snd) return;
  const ac = snd.ac, o = ac.createOscillator(), g = ac.createGain();
  o.frequency.setValueAtTime(f * jit(0.08), at);
  o.frequency.exponentialRampToValueAtTime(f * drop, at + dur);
  g.gain.setValueAtTime(level * jit(0.15), at);
  g.gain.exponentialRampToValueAtTime(1e-4, at + dur);
  o.connect(g).connect(to ?? snd.cabin);
  o.start(at);
  o.stop(at + dur + 0.02);
}
// A cricket: three quick pulses of a high tone, somewhere in the dark.
function chirp(at: number, k: number) {
  if (!snd) return;
  const ac = snd.ac, o = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner();
  o.frequency.value = 4100 + Math.random() * 600;
  g.gain.value = 0;
  for (let i = 0; i < 3; i++) { const t = at + i * 0.045; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.03 * k, t + 0.005); g.gain.linearRampToValueAtTime(0, t + 0.02); }
  p.pan.value = (Math.random() - 0.5) * 1.4;
  o.connect(g).connect(p).connect(snd.outF);
  o.start(at);
  o.stop(at + 0.2);
}
// The drain: a few low bubbles, each a short rising tone.
function gurgle(at: number, k: number) {
  if (!snd) return;
  for (let i = 0, n = 2 + Math.floor(Math.random() * 4); i < n; i++) {
    const t = at + i * (0.06 + Math.random() * 0.12), o = snd.ac.createOscillator(), g = snd.ac.createGain(), f = 140 + Math.random() * 160;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 1.8, t + 0.05);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.05 * k, t + 0.01);
    g.gain.exponentialRampToValueAtTime(1e-4, t + 0.07);
    o.connect(g).connect(snd.cabin);
    o.start(t);
    o.stop(t + 0.09);
  }
}
// A loose panel: a quick run of tinny knocks.
function rattle(at: number, k: number) {
  if (!snd) return;
  for (let i = 0, n = 3 + Math.floor(Math.random() * 4); i < n; i++) burst(at + i * (0.03 + Math.random() * 0.02), { f: 1800, q: 4, dur: 0.025, level: 0.06 * k, to: snd.duck, pan: 0.4 });
}
// A drive belt slips: a thin squeal that bends and fades.
function squeal(at: number) {
  if (!snd) return;
  const ac = snd.ac, o = ac.createOscillator(), g = ac.createGain(), b = filter(ac, 'bandpass', 2400, 8);
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(1150, at);
  o.frequency.linearRampToValueAtTime(1050 + Math.random() * 200, at + 0.7);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(0.012, at + 0.15);
  g.gain.linearRampToValueAtTime(0, at + 0.8);
  o.connect(b).connect(g).connect(snd.duck);
  o.start(at);
  o.stop(at + 0.85);
}
export function soundStep(dt: number) {
  const ac = kit.live();
  if (!ac) { AU.events.length = 0; odd.cues.length = 0; return; }
  if (!snd) startSound();
  if (!snd) return;
  const now = ac.currentTime, L = snd.last;
  const set = (g: GainNode, v: number, tc = 0.2) => g.gain.setTargetAtTime(v, now, tc);
  // Strange moments: the world's sound falls away under each one's own cue.
  snd.duck.gain.setTargetAtTime(odd.duck, now, odd.duck < 1 ? 0.35 : 0.8);
  for (const c of odd.cues) strangeCue(c, now);
  odd.cues.length = 0;
  set(snd.idle, 0.02 * odd.mirror, 0.8);
  const shotOn = state.phase === 'shot', rolling = car.mode === 'rolling';
  // How far outside the car is: 1 on the lot or in the desert, 0 deep in the tunnel.
  const outside = shotOn ? 1 : clamp(smooth(1.5, -1.5, car.s) + smooth(A.end - 1, A.end + 2.5, car.s));
  const inside = 1 - outside;
  // The shot hears the lot in the open; the car hears it through glass.
  snd.outF.frequency.setTargetAtTime(shotOn ? 7000 : 2200, now, 0.3);
  set(snd.outG, outside, 0.5);
  set(snd.wind, 0.16);
  // The sign buzzes near the road; the lamp hums over the lot.
  const lot = shotOn ? 1 : smooth(1, -3, car.s);
  set(snd.buzz, 0.01 * lot * lamps.neon[0], 0.03);
  set(snd.lamp, 0.006 * lot);
  set(snd.hum, shotOn ? 0.015 : 0.05);
  set(snd.motor, shotOn ? 0.006 : 0.012 + 0.04 * inside, 0.6);
  set(snd.roof, AU.roof * 1.6 + AU.foam * 0.3);
  set(snd.glass, AU.water * 0.7);
  set(snd.hiss, AU.water * 0.25 + AU.air * 0.08);
  set(snd.cloth, (AU.top + AU.wrap * 0.6) * 0.5);
  set(snd.flutter, (AU.top + AU.wrap * 0.6) * 0.35);
  set(snd.roar, AU.air * 1.1, 0.5);
  // A curtain reaching the glass lands with a heavy splash.
  for (const e of AU.events) {
    if (e === 'soak') {
      knock(now, { f: 112, dur: 0.22, level: 0.23, drop: 0.48 });
      burst(now, { f: 510, q: 0.55, dur: 0.48, level: 0.63, pan: -0.22 });
      burst(now + 0.035, { f: 1450, q: 0.6, dur: 0.82, level: 0.4, pan: 0.32 });
      burst(now + 0.11, { f: 2850, dur: 0.58, level: 0.13, type: 'highpass', to: snd.duck });
    }
    else if (e === 'foam') { burst(now, { f: 260, dur: 0.9, level: 0.5, type: 'lowpass', q: 0.5 }); knock(now, { f: 70, dur: 0.4, level: 0.3 }); }
    else { burst(now, { f: 900, dur: 1.1, level: e === 'rinse' ? 0.6 : 0.4, q: 0.5 }); burst(now + 0.02, { f: 2500, dur: 0.5, level: 0.15, type: 'highpass', to: snd.duck }); }
  }
  AU.events.length = 0;
  // Cloth slaps the roof and glass in bursts while a brush or the mitters are on the car.
  const slapRate = AU.top * 11 + AU.wrap * 5 + AU.mitt * 3;
  if (slapRate > 0.2 && now - L.slap > 1 / slapRate * jit(0.5)) {
    L.slap = now;
    const k = Math.min(1, AU.top + AU.wrap * 0.5 + AU.mitt * 0.7);
    burst(now, { f: 500, dur: 0.07, level: 0.2 * k, q: 0.9, pan: (Math.random() - 0.5) * 0.8 });
    knock(now, { f: 95, dur: 0.12, level: 0.22 * k });
  }
  // The chain knocks under the floor.
  if (rolling && car.s < 18.7 && now - L.chunk > 2.3) { L.chunk = now; knock(now, { f: 58, dur: 0.18, level: 0.16, to: snd.duck, drop: 0.85 }); burst(now, { f: 180, dur: 0.12, level: 0.08, type: 'lowpass', to: snd.duck }); }
  // Crickets out in the dark; the neon crackles when its tubes drop out.
  if (outside > 0.1 && now - L.cricket > 0.45 + Math.random() * 0.9) { L.cricket = now; chirp(now, outside); }
  if (lot > 0.2 && lamps.neon[0] < 1 && now - L.crackle > 0.12) { L.crackle = now; burst(now, { f: 3000, q: 1.5, dur: 0.04, level: 0.05 * lot, to: snd.outF }); }
  // Inside: a drain gurgles, a loose panel rattles under the brushes and the blower, a belt slips.
  if (!shotOn && inside > 0.3 && now - L.drain > 2.5 + Math.random() * 4) { L.drain = now; gurgle(now, inside); }
  const shake = AU.top + AU.wrap * 0.6 + AU.air;
  if (!shotOn && shake > 0.2 && now - L.rattle > 1.2 + Math.random() * 3) { L.rattle = now; rattle(now, Math.min(1, shake)); }
  if (!shotOn && inside > 0.5 && rolling && now - L.belt > 9 + Math.random() * 12) { L.belt = now; squeal(now); }
  // The wipers: a motor while they move, a rubber knock as they turn.
  const da = wip.a - wip.prev, dir = Math.sign(da);
  if (Math.abs(da) > 1e-4) {
    if (now - L.wipe > 0.09) { L.wipe = now; burst(now, { f: 140, dur: 0.11, level: 0.05, type: 'lowpass', to: snd.duck }); }
    if (L.dir && dir !== L.dir) { knock(now, { f: 420, dur: 0.06, level: 0.12, to: snd.duck, drop: 0.6 }); burst(now, { f: 3200, dur: 0.05, level: 0.04, to: snd.duck }); }
    L.dir = dir;
  } else if (L.dir) { knock(now, { f: 300, dur: 0.07, level: 0.1, to: snd.duck }); L.dir = 0; }
}
// Each strange moment's own sound, played past the duck.
function strangeCue(c: string, now: number) {
  if (!snd || !kit.out) return;
  const ac = snd.ac, o = kit.out;
  const tone = (f: number, f2: number, dur: number, level: number, type: OscillatorType = 'sine') => {
    const x = ac.createOscillator(), g = ac.createGain();
    x.type = type;
    x.frequency.setValueAtTime(f, now);
    x.frequency.exponentialRampToValueAtTime(f2, now + dur);
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(level, now + Math.min(0.6, dur * 0.3));
    g.gain.linearRampToValueAtTime(0, now + dur);
    x.connect(g).connect(o);
    x.start(now);
    x.stop(now + dur + 0.05);
  };
  const sweep = (f0: number, f1: number, dur: number, level: number, q = 4, am = 0) => {
    const src = ac.createBufferSource(), b = filter(ac, 'bandpass', f0, q), g = ac.createGain(), m = ac.createGain();
    src.buffer = kit.noise;
    src.loop = true;
    b.frequency.exponentialRampToValueAtTime(f1, now + dur);
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(level, now + dur * 0.3);
    g.gain.linearRampToValueAtTime(0, now + dur);
    // An optional fast wobble, for insects.
    if (am) { const l = ac.createOscillator(), d = ac.createGain(); l.frequency.value = am; d.gain.value = 0.5; m.gain.value = 0.5; l.connect(d).connect(m.gain); l.start(now); l.stop(now + dur + 0.05); }
    src.connect(b).connect(m).connect(g).connect(o);
    src.start(now);
    src.stop(now + dur + 0.05);
  };
  if (c === 'lights') { knock(now, { f: 55, dur: 0.6, level: 0.5, to: o, drop: 0.5 }); tone(120, 35, 1.4, 0.05); }
  else if (c === 'lightson') { burst(now, { f: 4200, q: 2, dur: 0.03, level: 0.08, to: o }); tone(120, 118, 0.35, 0.03, 'sawtooth'); }
  else if (c === 'hand') { knock(now, { f: 90, dur: 0.25, level: 0.3, to: o }); tone(950, 1300, 0.3, 0.012); }
  else if (c === 'slide') tone(700, 1050, 1.8, 0.012);
  else if (c === 'figure') { tone(41, 40, 4.5, 0.12); tone(61.5, 60, 4.5, 0.05); }
  else if (c === 'climb') sweep(220, 900, 2.8, 0.05, 6);
  else if (c === 'taps') sweep(1600, 180, 0.8, 0.12, 0.7);
  else if (c === 'tap' || c === 'tap2') { knock(now, { f: 1500, dur: 0.05, level: 0.25, to: o, drop: 0.8 }); burst(now, { f: 3500, q: 2, dur: 0.03, level: 0.1, to: o, pan: 0.5 }); }
  else if (c === 'airon') sweep(180, 1400, 0.9, 0.1, 0.7);
  else if (c === 'extra') { tone(55, 52, 5, 0.08); sweep(2000, 1200, 5, 0.015, 1); }
  else if (c === 'snow') sweep(300, 200, 7, 0.04, 0.6);
  else if (c === 'noon') sweep(5200, 5000, 9, 0.05, 3, 38);
  else if (c === 'hills') { tone(98, 98, 9, 0.02); tone(147, 147, 9, 0.014); tone(196, 196, 9, 0.01); }
  else if (c === 'loop') tone(120, 120, 6, 0.012, 'sawtooth');
}
export function soundGo() {
  const ac = kit.live();
  if (!ac) return;
  if (!snd) startSound();
  if (!snd) return;
  // The chain takes the wheel with a clunk.
  const now = ac.currentTime;
  knock(now, { f: 80, dur: 0.3, level: 0.4, to: snd.duck, drop: 0.6 });
  burst(now, { f: 300, dur: 0.2, level: 0.18, type: 'lowpass', to: snd.duck });
}
// The sound fades out when the loop sleeps.
export function soundRest() {
  if (!snd) return;
  const now = snd.ac.currentTime;
  for (const g of [snd.hum, snd.roof, snd.glass, snd.hiss, snd.cloth, snd.roar, snd.wind, snd.buzz, snd.lamp, snd.motor, snd.outG, snd.idle]) g.gain.setTargetAtTime(0, now, 0.4);
}
