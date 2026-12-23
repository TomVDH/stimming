// Load order: view/size runs first.
import '../view/size.ts';
import { audioKit } from '../../../shared/stim.js';
import { TOY, qs } from '../setup.ts';
import { ROUTE } from '../route/load.ts';
import { S, target } from '../ride/ride.ts';

/* ---------- sound ---------- */
// A real cabin recording carries the ride (freesound community, inside-train-start-cruise-and-stop).
// trainride/dev/sonograph.png marks each clip's source and the peaks cut out.
// bed: a clean cruise stretch, looped. An EQ that follows the speed turns it into the sound at any speed.
// away and stop: only their ends play, as events: the air and doors before a start, the squeal, jolt and air at a stop.
// points and joints: one-shots on the switches and the rail joints.
// whoosh: a trackside pass-by (freesound community, train-passing), muffled as if through the glass.
// thump: the cabin's own pressure knock as a train meets it (the cabin recording at 2:26).
// idle: the cabin at a stand, looped: the hum while the train waits at a platform.
const CLIPS = ['bed', 'away', 'stop', 'points', 'joints', 'whoosh', 'thump', 'horn', 'idle'];
const cabinTrial = TOY === 'trainride' && qs.has('cabin');
if (cabinTrial) CLIPS.push('cabin');
const SEAM = 1.5;
// The decoded clips, by name.
export type Clips = Record<'bed' | 'away' | 'stop' | 'points' | 'joints' | 'whoosh' | 'thump' | 'horn' | 'idle', AudioBuffer> & { cabin?: AudioBuffer };
// A clip that plays: its source, its gain and its end time.
export interface Play { src: AudioBufferSourceNode; g: GainNode; end: number }
export let clipLoad: Promise<void> | null = null, clips: Clips | null = null;
function seamless(buf: AudioBuffer, ac: AudioContext) {
  // MP3 frames pad both ends; trim 60 ms from each.
  const trim = Math.round(0.06 * buf.sampleRate), F = Math.round(SEAM * buf.sampleRate);
  const L = buf.length - 2 * trim - F, out = ac.createBuffer(buf.numberOfChannels, L, buf.sampleRate);
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const src = buf.getChannelData(ch), dst = out.getChannelData(ch);
    dst.set(src.subarray(trim, trim + L));
    // The tail fades out over the head as it fades in: equal power.
    for (let i = 0; i < F; i++) { const a = (i + 0.5) / F; dst[i] = src[trim + i] * Math.sin(a * Math.PI / 2) + src[trim + L + i] * Math.cos(a * Math.PI / 2); }
  }
  return out;
}
function loadClips(ac: AudioContext) {
  clipLoad ||= Promise.all(CLIPS.map(async n => {
    try {
      const r = await fetch(`${ROUTE.ride.sound ?? 'sound/'}${n}.mp3`);
      return await ac.decodeAudioData(await r.arrayBuffer());
    } catch (error) {
      if (n !== 'cabin') throw error;
      return undefined;
    }
  }))
    .then(bs => {
      clips = Object.fromEntries(CLIPS.map((n, i) => [n, bs[i]])) as Clips;
      clips.bed = seamless(clips.bed, ac);
      if (clips.cabin) clips.cabin = seamless(clips.cabin, ac);
      clips.idle = seamless(clips.idle, ac);
    }).catch(() => { clipLoad = null; });
  return clipLoad;
}
// The recording bus: background level and a warm tilt.
// Last comes the compartment door: shut, the ride sits low, muffled and narrow.
// Open, the sound clears, lifts and spreads wide.
const DOOR_SHUT = 1800, DOOR_OPEN = 16000;
// The bus level: a little under the first mix.
const BUS = 0.32;
let recBus: GainNode | null = null, doorF: BiquadFilterNode | null = null, doorG: GainNode | null = null, subBus: GainNode | null = null, sideG: GainNode | null = null;
// The mix: each layer's level as a multiple of its set level; 1 leaves it as set.
// door is the muffle's depth: 0 leaves the sound open, 1 is the full muffle.
export const MIX: Record<string, number> = { master: 1, bed: 1, idle: 1, whine: 1, depart: 1, arrive: 1, points: 1, joints: 1, pass: 1, horn: 1, knock: 1, thud: 1, latch: 1, door: 1 };
if (cabinTrial) MIX.cabin = 1;
// Dev (?dev): the mixer saves its levels here, and may mute or solo a layer.
export const MIXKEY = `stimming.${TOY}.mix`, MUTE = new Set<string>(), SOLO = new Set<string>();
if (qs.has('dev')) try { for (const [k, v] of Object.entries(JSON.parse(localStorage.getItem(MIXKEY) || '{}') as Record<string, number>)) if (k in MIX && v === +v) MIX[k] = v; } catch { /* storage is optional */ }
const mixOf = (n: string) => (MUTE.has(n) || (SOLO.size && !SOLO.has(n)) ? 0 : MIX[n]);
// Each layer plays through its own channel gain; the thud's channel feeds the sub bus.
const chans: Record<string, GainNode> = {};
function chan(ac: AudioContext, name: string) {
  if (!chans[name]) {
    bus(ac);
    const g = ac.createGain();
    g.gain.value = mixOf(name);
    g.connect(name === 'thud' ? subBus! : recBus!);
    chans[name] = g;
  }
  return chans[name];
}
// The door filter's place for its state and the muffle's depth.
function doorSet(ac: AudioContext, tau: number) {
  if (!doorF) return;
  const now = ac.currentTime, shut = DOOR_OPEN * (DOOR_SHUT / DOOR_OPEN) ** MIX.door;
  // The open hopper lets in part of what the open door does.
  const h = DOOR.open ? 1 : S.hopOpen ? 0.6 : 0;
  doorF.frequency.setTargetAtTime(shut * (DOOR_OPEN / shut) ** h, now, tau);
  doorG!.gain.setTargetAtTime(1 - 0.3 * MIX.door + 0.55 * MIX.door * h, now, 0.4);
  sideG!.gain.setTargetAtTime(0.55 * MIX.door * h, now, 0.4);
}
// Dev: push the mix to the live nodes.
export function applyMix() {
  const ac = kit.ac;
  if (!ac) return;
  for (const [n, g] of Object.entries(chans)) g.gain.setTargetAtTime(mixOf(n), ac.currentTime, 0.05);
  if (recBus) recBus.gain.setTargetAtTime(BUS * MIX.master, ac.currentTime, 0.05);
  doorSet(ac, 0.1);
}
function bus(ac: AudioContext) {
  if (recBus) return recBus;
  // More body, less edge: the lows come up, the thin band near 3 kHz comes down, the top rolls off.
  const lo = ac.createBiquadFilter(); lo.type = 'lowshelf'; lo.frequency.value = 180; lo.gain.value = 4;
  const hi = ac.createBiquadFilter(); hi.type = 'highshelf'; hi.frequency.value = 4200; hi.gain.value = -4;
  const air = ac.createBiquadFilter(); air.type = 'peaking'; air.frequency.value = 2800; air.Q.value = 0.9; air.gain.value = -3;
  doorF = ac.createBiquadFilter(); doorF.type = 'lowpass'; doorF.frequency.value = DOOR_OPEN * (DOOR_SHUT / DOOR_OPEN) ** MIX.door; doorF.Q.value = 0.6;
  doorG = ac.createGain(); doorG.gain.value = 1 - 0.3 * MIX.door;
  recBus = ac.createGain(); recBus.gain.value = BUS * MIX.master;
  recBus.connect(lo).connect(hi).connect(air).connect(doorF).connect(doorG).connect(kit.out!);
  // The open door's width: a 15 ms copy, above 300 Hz, added to the left and taken from the right.
  // This adds width to the mono recordings. The cabin trial already has stereo.
  const sHP = ac.createBiquadFilter(); sHP.type = 'highpass'; sHP.frequency.value = 300;
  const sD = ac.createDelay(0.05); sD.delayTime.value = 0.015;
  const inv = ac.createGain(); inv.gain.value = -1;
  const lr = ac.createChannelMerger(2);
  sideG = ac.createGain(); sideG.gain.value = 0;
  doorG.connect(sHP).connect(sD).connect(sideG);
  sideG.connect(lr, 0, 0);
  sideG.connect(inv).connect(lr, 0, 1);
  lr.connect(kit.out!);
  // The sub bus carries only the low thud of a passing train.
  const sub = ac.createBiquadFilter(); sub.type = 'lowpass'; sub.frequency.value = 130; sub.Q.value = 0.7;
  subBus = ac.createGain(); subBus.gain.value = 0.9;
  subBus.connect(sub).connect(kit.out!);
  return recBus;
}
// The door slides open or shut; a soft knock marks the latch.
// hold is the dev mixer's: it keeps the door as set by hand.
export const DOOR = { open: false, next: 0, until: 0, hold: false };
export function door(ac: AudioContext, open: boolean) {
  if (DOOR.open === open || !doorF) return;
  DOOR.open = open;
  doorSet(ac, open ? 0.3 : 0.45);
  if (clips) shot(ac, clips.thump, 0.14, 0, 0.005, 1.8, 'latch');
}
// A one-shot from offset, with short fades; g fades it, m sets its place in the mix.
export function shot(ac: AudioContext, buf: AudioBuffer, level: number, offset = 0, fadeIn = 0.03, rate = 1, ch = 'points') {
  const src = ac.createBufferSource(), g = ac.createGain(), m = ac.createGain(), now = ac.currentTime;
  src.buffer = buf; src.playbackRate.value = rate;
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(level, now + fadeIn);
  src.connect(g).connect(m).connect(chan(ac, ch));
  src.start(now, Math.min(offset, buf.duration - 0.1));
  return { src, g, m, end: now + (buf.duration - offset) / rate };
}
// Delayed hits wait here, so hush() can stop them.
let timed: AudioBufferSourceNode[] = [];
// A one-shot on the audio clock, delay seconds from now.
function later(ac: AudioContext, buf: AudioBuffer, delay: number, level: number, rate: number, ch: string) {
  const src = ac.createBufferSource(), g = ac.createGain(), at = ac.currentTime + delay;
  src.buffer = buf; src.playbackRate.value = rate;
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(level, at + 0.03);
  src.connect(g).connect(chan(ac, ch));
  src.onended = () => { timed = timed.filter(t => t !== src); };
  src.start(at);
  timed.push(src);
}
function fadeOut(ac: AudioContext, s: Play | null, tau = 0.6) {
  if (!s) return;
  // Ramps set for later would bring the sound back; they go first.
  s.g.gain.cancelScheduledValues(ac.currentTime);
  s.g.gain.setTargetAtTime(0, ac.currentTime, tau);
  s.src.stop(ac.currentTime + tau * 6);
}
// Recordings only: no synth voices.
export const kit = audioKit({ gain: 0.6, noiseSeconds: 0 });
// The speed EQ (tools/sound-fit.py): for each share u of 30 m/s, and for brake, coast and power,
// the gain, low-shelf gain, peak gain and sub-shelf gain in dB that match the recording at that speed.
const EQ = {"u":[0,0.02,0.05,0.1,0.15,0.2,0.3,0.45,0.62,0.8,1.0,1.3],"fls":230.0,"fpk":430.0,"qpk":1.1,"brake":[[-25.4,14.0,6.3,-0.0],[-25.7,17.5,9.2,-2.9],[-26.6,21.3,17.7,-5.7],[-26.8,21.6,19.3,-5.4],[-26.9,21.9,19.9,-5.1],[-26.3,21.5,19.9,-4.8],[-19.4,14.9,13.8,-4.2],[-12.7,8.9,8.2,-3.3],[-7.6,4.4,4.4,-2.3],[-3.5,1.1,1.9,-1.2],[-0.0,-1.6,0.1,-0.0],[4.3,-4.5,-4.6,-0.0]],"coast":[[-25.4,14.0,6.3,-0.0],[-25.7,18.3,9.0,-2.9],[-26.5,23.0,17.3,-5.7],[-26.8,23.3,18.9,-5.4],[-26.8,23.6,19.5,-5.1],[-26.3,23.2,19.5,-4.8],[-19.4,16.6,13.6,-4.2],[-12.7,10.5,8.1,-3.3],[-7.6,6.0,4.3,-2.3],[-3.5,2.7,1.8,-1.2],[0.0,0.0,0.0,-0.0],[4.3,-2.9,-4.6,-0.0]],"power":[[-25.4,14.0,6.3,-0.0],[-25.6,19.1,8.9,-2.9],[-26.6,24.8,17.8,-5.7],[-27.4,25.2,23.2,-5.4],[-27.8,25.5,25.7,-5.1],[-27.2,25.1,25.3,-4.8],[-20.0,18.4,18.5,-4.2],[-13.1,12.2,11.8,-3.3],[-7.7,7.6,6.8,-2.3],[-3.6,4.3,3.0,-1.2],[0.0,1.6,-0.1,-0.0],[4.3,-1.3,-4.7,-0.0]]};
const UREF = 30;
// The EQ at speed share u and drive a: -1 full brake, 0 coast, 1 full power.
function eqAt(u: number, a: number) {
  const U = EQ.u;
  let i = 0;
  while (i < U.length - 2 && u > U[i + 1]) i++;
  const f = Math.min(1, Math.max(0, (u - U[i]) / (U[i + 1] - U[i])));
  const row = (k: 'brake' | 'coast' | 'power') => EQ[k][i].map((v, j) => v + (EQ[k][i + 1][j] - v) * f);
  const c = row('coast'), o = row(a > 0 ? 'power' : 'brake'), w = Math.abs(a);
  return c.map((v, j) => v + (o[j] - v) * w);
}
// The standstill low-pass on the cruise loop, in Hz: under the motors' whine tones at 735, 797 and 1600 Hz.
const LP_REST = 450;
// The running voices: the cruise loop and its motor band.
interface Voices {
  cabin?: GainNode;
  bed: { src: AudioBufferSourceNode; g: GainNode; sub: BiquadFilterNode; ls: BiquadFilterNode; pk: BiquadFilterNode; lp: BiquadFilterNode };
  whine: { f: BiquadFilterNode; g: GainNode };
  idle: { g: GainNode };
}
// Both voices stay empty until the clips load.
let V: Partial<Voices> | null = null;
function voices() {
  const ac = kit.live();
  if (!ac) return null;
  V ||= {};
  if (!clips) loadClips(ac);
  else if (!V.bed) {
    // The running sound: the cruise loop through a gain and three filters that the speed drives.
    const src = ac.createBufferSource(), g = ac.createGain();
    const sub = ac.createBiquadFilter(), ls = ac.createBiquadFilter(), pk = ac.createBiquadFilter(), lp = ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = LP_REST; lp.Q.value = 0.5;
    sub.type = 'lowshelf'; sub.frequency.value = 75;
    ls.type = 'lowshelf'; ls.frequency.value = EQ.fls;
    pk.type = 'peaking'; pk.frequency.value = EQ.fpk; pk.Q.value = EQ.qpk;
    src.buffer = clips.bed; src.loop = true; g.gain.value = 0;
    src.connect(g).connect(lp).connect(sub).connect(ls).connect(pk).connect(chan(ac, 'bed'));
    src.start(0, Math.random() * clips.bed.duration);
    V.bed = { src, g, sub, ls, pk, lp };
    if (clips.cabin) {
      // Keep the passenger room at natural pitch while the wheels change speed.
      const room = ac.createBufferSource();
      room.buffer = clips.cabin; room.loop = true;
      V.cabin = ac.createGain();
      V.cabin.gain.value = 0;
      room.connect(V.cabin).connect(chan(ac, 'cabin'));
      room.start(0, Math.random() * clips.cabin.duration);
    }
    // The motor band: a low, wide band of the same loop that climbs with the speed, heard under power or brake.
    const wf = ac.createBiquadFilter(), wg = ac.createGain();
    wf.type = 'bandpass'; wf.frequency.value = 140; wf.Q.value = 3.5; wg.gain.value = 0;
    src.connect(wf).connect(wg).connect(chan(ac, 'whine'));
    V.whine = { f: wf, g: wg };
    // The stand hum: its own loop, silent until the train slows to a stand.
    const is = ac.createBufferSource(), ig = ac.createGain();
    is.buffer = clips.idle; is.loop = true; ig.gain.value = 0;
    is.connect(ig).connect(chan(ac, 'idle'));
    is.start(0, Math.random() * clips.idle.duration);
    V.idle = { g: ig };
  }
  return V;
}
// The drive, from full brake at -1 to full power at 1, smoothed over about half a second.
let drive = 0;
export function voice(dt: number) {
  const v = voices();
  if (!v || !v.bed) return;
  const ac = kit.ac!, sp = S.speed;
  if (dt > 0) drive += (Math.max(-1, Math.min(1, (sp - REC.prevSp) / dt / 1.1)) - drive) * (1 - Math.exp(-dt / 0.6));
  recorded(v as Voices, ac, ac.currentTime, sp, Math.min(1, sp / 30));
}
// Part of a clip, from t0 to t1 seconds, with soft ends; returns its gain to stop it early.
export function cut(ac: AudioContext, buf: AudioBuffer, t0: number, t1: number, level: number, ch: string, fadeIn = 0.3, fadeOut = 0.4): Play {
  const src = ac.createBufferSource(), g = ac.createGain(), now = ac.currentTime, dur = Math.min(t1, buf.duration) - t0;
  src.buffer = buf;
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(level, now + fadeIn);
  g.gain.setValueAtTime(level, now + dur - fadeOut);
  g.gain.linearRampToValueAtTime(0, now + dur);
  src.connect(g).connect(chan(ac, ch));
  src.start(now, t0, dur);
  return { src, g, end: now + dur };
}
// The pass-by: the whoosh's loud stretch (2.5 s in) is held for the train's length, then let go.
export function passBy(ac: AudioContext, tMeet: number, dur: number) {
  const now = ac.currentTime, meet = now + tMeet, end = meet + dur;
  const src = ac.createBufferSource(), g = ac.createGain();
  src.buffer = clips!.whoosh;
  // Past its loud stretch the clip loops back into it, for a long train at low speed.
  src.loop = true; src.loopStart = 3.0; src.loopEnd = 9.5;
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(0.12, meet - 0.05);
  g.gain.linearRampToValueAtTime(0.5, meet + 0.08);
  g.gain.setValueAtTime(0.5, end - 0.1);
  g.gain.linearRampToValueAtTime(0.14, end + 0.12);
  g.gain.setTargetAtTime(0, end + 0.12, 0.45);
  src.connect(g).connect(chan(ac, 'pass'));
  src.start(now, Math.max(0, 2.5 - tMeet));
  src.stop(end + 3);
  const knock = (at: number, level: number, rate: number, to = chan(ac, 'knock')) => {
    const s = ac.createBufferSource(), k = ac.createGain();
    s.buffer = clips!.thump; s.playbackRate.value = rate;
    k.gain.value = level;
    s.connect(k).connect(to);
    s.start(at);
  };
  knock(meet, 0.9, 1);
  knock(end, 0.55, 1.12);
  // The bow wave lands as a low thud: the same knock, slowed, through the sub bus.
  knock(meet, 2.4, 0.5, chan(ac, 'thud'));
  knock(end, 1.1, 0.6, chan(ac, 'thud'));
}
// The horn (sound/horn.mp3: a two-tone Makrofon, CREDITS.md).
// The oncoming train's: rate carries the Doppler shift; it nears, so it swells; our pane dulls its top.
// Our own (own): it comes from our cab ahead, steady, softer and duller through the carriage.
export function horn(ac: AudioContext, rate: number, own = false) {
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), now = ac.currentTime;
  const dur = clips!.horn.duration / rate;
  src.buffer = clips!.horn; src.playbackRate.value = rate;
  f.type = 'lowpass'; f.frequency.value = own ? 2400 : 3200; f.Q.value = 0.5;
  g.gain.setValueAtTime(own ? 0.45 : 0.35, now);
  g.gain.linearRampToValueAtTime(own ? 0.45 : 0.75, now + dur);
  src.connect(f).connect(g).connect(chan(ac, 'horn'));
  src.start(now);
}
// The running sound follows the speed at every instant; the events hang on what the train does.
// The event state between frames.
interface Rec {
  // The departure and arrival cuts while they play.
  dep: Play | null;
  arr: Play | null;
  depDone: boolean;
  prevSp: number;
  // Metres to the nearest station on the last frame.
  stn: number;
  nextJoint: number;
  opp: boolean;
  horn: boolean;
  // The station that our own horn last sounded for.
  own: string | null;
  hop: boolean;
  tun: number;
}
const REC: Rec = { dep: null, arr: null, depDone: false, prevSp: 0, stn: Infinity, nextJoint: 20, opp: false, horn: false, own: null, hop: false, tun: 0 };
// In the arrival clip the last jolt falls 40.5 s in; the cut starts 5 s before it.
export const ARR0 = 35.5, ARR_JOLT = 40.5;
function recorded(v: Voices, ac: AudioContext, now: number, sp: number, k: number) {
  // The cruise loop, shaped to the speed: a low hum at rest, the motors' band under power, the full rush at speed.
  const [g, ls, pk, sub] = eqAt(sp / UREF, sp > 0.3 ? drive : 0);
  // A tunnel throws the roar back: louder, with more low end.
  const tk = S.tunnel * Math.min(1, sp / 8);
  // A bridge rings hollow and a little louder; a road deck overhead throws back a short rush.
  const bk = S.bridge * Math.min(1, sp / 8), ok = S.under * Math.min(1, sp / 8);
  // Slow drift with position, up to 1.2 dB, so long stretches do not sound flat.
  const x = S.camX * 2 * Math.PI;
  const drift = 1.2 * (0.45 * Math.sin(x / 1310) + 0.35 * Math.sin(x / 710 + 1.3) + 0.2 * Math.sin(x / 340 + 2.9)) * Math.min(1, sp / 8);
  // Give the cabin most of the cruise, then let the original low-speed EQ take over.
  const level = 1.1 * 10 ** ((g + 6 * tk + 2.5 * bk + 4 * ok + drift) / 20);
  const blend = v.cabin ? Math.min(1, Math.max(0, (sp - 6) / 16)) : 0;
  const tau = ok > 0 ? 0.06 : 0.25;
  v.bed.g.gain.setTargetAtTime(level * Math.cos(blend * 0.93), now, tau);
  // Match the mono bed's power when it feeds both speakers.
  v.cabin?.gain.setTargetAtTime(level * Math.SQRT2 * Math.sin(blend * 0.93), now, tau);
  // At rest the loop keeps only its low hum: the motors' whine and the rush close off below 8 m/s.
  const op = Math.min(1, Math.max(0, (sp - 0.5) / 7.5)), opk = op * op * (3 - 2 * op);
  v.bed.lp.frequency.setTargetAtTime(LP_REST * (20000 / LP_REST) ** opk, now, 0.3);
  v.bed.ls.gain.setTargetAtTime(ls + 4 * tk + 3 * bk, now, 0.25);
  v.bed.pk.gain.setTargetAtTime(pk, now, 0.25);
  // The stand hum rises as the train slows below 6 m/s and holds at a stand.
  const st = Math.min(1, Math.max(0, (6 - sp) / 5.5));
  v.idle.g.gain.setTargetAtTime(1.2 * st * st * (3 - 2 * st), now, 0.8);
  v.bed.sub.gain.setTargetAtTime(sub, now, 0.25);
  v.bed.src.playbackRate.setTargetAtTime(0.88 + 0.14 * Math.min(1, sp / UREF), now, 1.0);
  v.whine.f.frequency.setTargetAtTime(120 + 14 * sp, now, 0.3);
  // The whine sings only at or near top speed, louder under power.
  const nt = Math.min(1, Math.max(0, (sp / Math.max(target, 1) - 0.8) / 0.15)), top = nt * nt * (3 - 2 * nt);
  // The band comes through plainly only with the compartment door open; shut, it is a trace.
  const motor = TOY === 'trainride' ? 0.45 : 1.8;
  v.whine.g.gain.setTargetAtTime(motor * (DOOR.open ? 1 : 0.15) * top * (0.6 + 0.4 * Math.min(1, Math.abs(drive) / 0.7)), now, 0.6);
  // Before a start: the air and the doors, the clip's first 3.4 s, timed to end as the train moves.
  const left = S.dwellLeft;
  if (left > 0 && left < 3.3 && !REC.depDone) { REC.dep = cut(ac, clips!.away, 0, 3.4, 1.0, 'depart', 0.2, 0.5); REC.depDone = true; }
  if (left === 0 && sp > 3) REC.depDone = false;
  // Into a stop: the squeal, the last jolt on the mark, then the air let go.
  if (!REC.arr && sp > 1 && S.toStop < 300 && S.eta < ARR_JOLT - ARR0) REC.arr = cut(ac, clips!.stop, ARR0, 48.0, 0.8, 'arrive', 0.6, 0.6);
  if (REC.arr && now > REC.arr.end) REC.arr = null;
  // The compartment door: open while the train stands at a platform, and now and then on the way.
  if (DOOR.hold) { /* the dev mixer holds the door */ }
  else if (left > 0) door(ac, left < 15.5 && left > 4);
  else if (DOOR.open && now > DOOR.until) { door(ac, false); DOOR.next = now + 50 + Math.random() * 90; }
  else if (!DOOR.open && sp > 10 && S.toStop > 900) {
    if (!DOOR.next) DOOR.next = now + 35 + Math.random() * 60;
    if (now > DOOR.next) { door(ac, true); DOOR.until = now + 3.5 + Math.random() * 4.5; }
  }
  // Points: a clatter through each station's throat at speed.
  const d = Math.abs(S.stationNear(S.camX)[1]);
  if (sp > 8 && d < 140 && REC.stn >= 140 && S.toStop > 300) {
    const rate = 0.92 + 0.16 * Math.random(), lv = 0.8 * k * (0.85 + 0.3 * Math.random());
    shot(ac, clips!.points, lv, 0, 0.03, rate, 'points');
    // A crossover: a second clatter follows the first.
    if (Math.random() < 0.4) later(ac, clips!.points, 0.35 + 0.25 * Math.random(), 0.7 * lv, rate, 'points');
  }
  REC.stn = d;
  // A worn joint now and then, louder at speed.
  if (sp > 12 && S.camX > REC.nextJoint) {
    // Four hits: two axles of each of our two bogies cross the gap.
    const rate = 0.94 + 0.12 * Math.random();
    [[0, 1], [2.5, 0.85], [19, 0.9], [21.5, 0.75]].forEach(([m, l]) => later(ac, clips!.joints, m / sp, 0.55 * k * l, rate, 'joints'));
    REC.nextJoint = S.camX + 600 + Math.random() * 1400; }
  if (REC.nextJoint > S.camX + 3000 || REC.nextJoint < S.camX - 3000) REC.nextJoint = S.camX + 800;
  // The oncoming train: a thump as the fronts meet, the roar for exactly its length, a softer thump as the tail goes.
  const o = S.oppAt, vr = sp + S.oppV;
  if (vr > 0 && o > -S.oppLen && o < vr * 0.8 && !REC.opp) {
    passBy(ac, Math.max(0, o / vr), (S.oppLen + Math.min(0, o)) / vr);
    REC.opp = true;
  }
  // Its driver sounds the horn, timed to end just before the fronts meet.
  // Doppler: it comes on at its speed, we go to meet it at ours; sound runs at 343 m/s.
  const dop = (343 + sp) / (343 - S.oppV);
  // Train Ride keeps the long two-tone horn for manual auditions only.
  const autoHorn = TOY !== 'trainride';
  if (autoHorn && o > 0 && vr > 5 && o < vr * (clips!.horn.duration / dop + 0.4) && !REC.horn) { horn(ac, dop); REC.horn = true; }
  if (o !== o) { REC.opp = false; REC.horn = false; }
  // The hopper opens or shuts: the ride's sound follows.
  if (REC.hop !== S.hopOpen) { REC.hop = S.hopOpen; doorSet(ac, 0.3); }
  // Our driver sounds the horn some 4 s before a station we run through without stopping.
  if (autoHorn && sp > 12) {
    const L = S.length, xm = ((S.camX % L) + L) % L;
    let dA = Infinity, nA = null;
    for (const [n, sv] of S.stations) { const d = (((sv - xm) % L) + L) % L; if (d < dA) { dA = d; nA = n; } }
    if (dA < sp * 4 && Math.abs(S.toStop - dA) > 60 && REC.own !== nA) { horn(ac, 1, true); REC.own = nA; }
  }
  // The air in the cabin knocks as the train enters a tunnel at speed, and softer as it leaves.
  if (sp > 12 && (REC.tun > 0) !== (S.tunnel > 0)) {
    const into = S.tunnel > 0, lv = (into ? 0.7 : 0.4) * k;
    shot(ac, clips!.thump, lv, 0, 0.005, into ? 0.9 : 1.05, 'knock');
    shot(ac, clips!.thump, lv * 2, 0, 0.005, 0.5, 'thud');
  }
  REC.tun = S.tunnel;
  REC.prevSp = sp;
  // Dev: the layer state, for QA.
  if (window.__train) window.__rec = `${Math.round(sp * 3.6)} km/h · drive ${drive.toFixed(2)} · EQ ${g.toFixed(0)} / ${ls.toFixed(0)} / ${pk.toFixed(0)} dB · low-pass ${Math.round(v.bed.lp.frequency.value)} Hz · whine ${v.whine.g.gain.value.toFixed(1)}${REC.dep && now < REC.dep.end ? ' · departure' : ''}${REC.arr ? ' · arrival' : ''} · door ${DOOR.open ? 'open' : 'shut'}`;
}
export function hush() {
  if (!V || !kit.ac) return;
  const now = kit.ac.currentTime;
  V.bed?.g.gain.setTargetAtTime(0, now, 0.15);
  V.cabin?.gain.setTargetAtTime(0, now, 0.15);
  V.whine?.g.gain.setTargetAtTime(0, now, 0.15);
  V.idle?.g.gain.setTargetAtTime(0, now, 0.15);
  fadeOut(kit.ac, REC.dep, 0.15); fadeOut(kit.ac, REC.arr, 0.15);
  REC.dep = REC.arr = null;
  for (const t of timed) try { t.stop(); } catch { /* it already ended */ }
  timed = [];
}
