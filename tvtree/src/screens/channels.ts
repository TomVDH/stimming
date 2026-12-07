// Load order: the sound unlock listens before the first deal.
import '../sound/audio.ts';
import { clamp, lerp, rnd } from '../util.ts';
import { SNOW } from '../lib.ts';
import { reduce } from '../setup.ts';
import { clunk, hiss, powerOn, zip } from '../sound/voices.ts';
import { sets, type TvSet } from '../world/sets.ts';
import { panOf } from '../world/physics.ts';
import { wake } from '../loop.ts';
import { syncActs } from '../acts.ts';
import { matchCheck } from './party.ts';

/* ---------- screens: channels, static and power ---------- */
// The tree tunes to a lineup of 14 channels; Shuffle deals a new lineup.
// A shuffled deck deals every channel once before any repeats.
const LINEUP = 14, deck: number[] = [];
let lineup: number[] = [];
function dealOne() {
  if (!deck.length) {
    deck.push(...Array(SNOW).keys());
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  }
  // The deck refills above, so pop always deals a channel.
  return deck.pop() ?? 0;
}
export function dealLineup() {
  const next: number[] = [];
  while (next.length < LINEUP) { const ch = dealOne(); if (!next.includes(ch)) next.push(ch); }
  lineup = next;
}
dealLineup();
// A set takes a lineup channel that no other set shows, if one is free.
export function fresh() {
  const free = lineup.filter(ch => !sets.some(s => s.ch === ch || s.next === ch));
  const from = free.length ? free : lineup;
  return from[Math.floor(Math.random() * from.length)];
}
// A tap steps through the lineup in order, so sets can be lined up.
// Now and then a channel is only snow; snow clears to a lineup channel.
function nextChannel(ch: number) {
  if (ch !== SNOW && Math.random() < 0.1) return SNOW;
  if (ch === SNOW) return fresh();
  return lineup[(lineup.indexOf(ch) + 1) % lineup.length];
}
export function changeChannel(s: TvSet, to = -1, hand = true): void {
  if (!s.power) return powerSet(s, true);
  s.hand = hand;
  s.next = to >= 0 ? to : nextChannel(s.next >= 0 ? s.next : s.ch);
  s.burstLen = reduce ? 0.12 : rnd(0.26, 0.36);
  s.burst = s.burstLen;
  s.syncOn = false;
  s.rollV = (Math.random() < 0.5 ? -1 : 1) * rnd(1.5, 3);
  // A knock on the set nudges it, like thumping a real one.
  s.twv += (Math.random() < 0.5 ? -1 : 1) * 1.4;
  if (s.hang) s.v[2] -= 0.35;
  else s.ov[1] += 0.9;
  clunk(panOf(s));
  hiss(panOf(s), s.burstLen + 0.08, 0.9);
  wake();
}
export function powerSet(s: TvSet, on: boolean) {
  if (s.power === on) return;
  s.power = on;
  syncActs();
  s.syncOn = false;
  if (on) {
    s.flash = 1;
    // The tube degausses with a brief wobble.
    s.jolt = 0.9;
    s.burst = s.burstLen = reduce ? 0.1 : 0.32;
    s.rollV = rnd(2, 3.5);
    powerOn(panOf(s));
  } else zip(panOf(s));
  wake();
}
// The picture slips, rolls and locks back into place.
export function stepScreen(s: TvSet, dt: number) {
  const was = s.burst;
  if (s.burst > 0) s.burst = Math.max(0, s.burst - dt);
  if (s.next >= 0 && s.burst <= s.burstLen * 0.45) {
    s.ch = s.next;
    s.next = -1;
    if (s.hand) { s.hand = false; matchCheck(s); }
  }
  if (was > 0 && s.burst === 0) s.burstLen = 0;
  s.roll += s.rollV * dt;
  s.rollV *= Math.exp(-dt * 5);
  if (Math.abs(s.rollV) < 0.25) { s.rollV = 0; s.roll -= (s.roll - Math.round(s.roll)) * Math.min(1, dt * 10); }
  if (s.lost > 0) s.lost = Math.max(0, s.lost - dt);
  s.jolt = Math.max(0, s.jolt - dt * 2.5);
  s.flash = Math.max(0, s.flash - dt * 2.2);
  const speed = Math.hypot(s.v[0], s.v[1], s.v[2]);
  s.interf = lerp(s.interf, clamp((speed - 0.6) * 0.5) + clamp((Math.abs(s.twv) - 1) * 0.15), Math.min(1, dt * 6));
  const bk = s.burstLen > 0 ? Math.sin((1 - s.burst / s.burstLen) * Math.PI) ** 0.6 : 0;
  s.stat = Math.max(bk, clamp(s.lost * 1.5), s.interf * 0.45, s.jolt * 0.35);
  const goal = s.power ? 0 : 1, rate = s.power ? (reduce ? 4 : 3.2) : reduce ? 3.5 : 1.55;
  s.off = goal > s.off ? Math.min(goal, s.off + dt * rate) : Math.max(goal, s.off - dt * rate);
  s.sync = lerp(s.sync, s.syncOn && s.power ? 1 : 0, Math.min(1, dt * (reduce ? 20 : 7)));
  return s.burst > 0 || s.next >= 0 || s.rollV !== 0 || Math.abs(s.roll - Math.round(s.roll)) > 1e-3 || s.lost > 0 || s.jolt > 0 || s.flash > 0 ||
    Math.abs(s.off - goal) > 1e-4 || Math.abs(s.sync - (s.syncOn && s.power ? 1 : 0)) > 1e-3;
}
export const shown = (s: TvSet) => (s.next >= 0 ? s.next : s.ch);
