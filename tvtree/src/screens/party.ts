import { rnd } from '../util.ts';
import { BIG_OF, SNOW } from '../lib.ts';
import { reduce } from '../setup.ts';
import { clunk, hiss, matchTone, syncSound } from '../sound/voices.ts';
import { KY } from '../models/tree.ts';
import { sets, type TvSet } from '../world/sets.ts';
import { panOf, sway } from '../world/physics.ts';
import { fxClock } from '../loop.ts';
import { held } from '../input.ts';
import { state } from '../state.ts';
import { startWatch, watch } from './watch.ts';
import { changeChannel } from './channels.ts';

/* ---------- the big picture: every lit set shows one image ---------- */
// The first big picture comes soon, so a new visitor sees it.
export const party: { phase: 'idle' | 'gather' | 'show' | 'scatter'; t: number; wait: number; kind: number; clock: number; ch: number; order: [TvSet, number][]; prev: Map<TvSet, number> } = { phase: 'idle', t: 0, wait: 8, kind: 0, clock: 0, ch: -1, order: [], prev: new Map() };
// Each hard jolt of the trunk drops a few signals to snow.
let shakeAt = -9, shakeHi = false;
export function shakeLoss() {
  const e = Math.hypot(sway.v[0], sway.v[1]);
  if (e < 0.7) { shakeHi = false; return; }
  if (shakeHi || fxClock - shakeAt < 0.5) return;
  shakeHi = true;
  shakeAt = fxClock;
  for (const s of sets) {
    if (!s.power || s.lost > 0 || Math.random() > 0.06 + 0.05 * Math.min(2, e)) continue;
    s.lost = rnd(0.8, 1.8);
    s.syncOn = false;
    if (!state.quiet) hiss(panOf(s), 0.22, 0.45);
  }
}
// Every lit set tunes to one big picture in a wave from the trunk.
// A channel of -1 is a big picture; any other value is that programme.
export function startParty(kind: number, ch = -1) {
  party.phase = 'gather';
  party.t = 0;
  party.kind = kind;
  party.ch = ch;
  party.clock = 0;
  party.order = sets.filter(s => s.power).map(s => [s, Math.hypot(s.c[0], s.c[1] - 1.6 * KY) * 0.22 + Math.random() * 0.08]);
  syncSound(6.4);
  hiss(0, 0.5, 0.7);
}
// Four sets tuned by hand to one channel start the big picture at once.
// Two or three ring a rising tone, so the goal shows itself.
export function matchCheck(s: TvSet) {
  if (s.ch === SNOW || party.phase !== 'idle' || watch.on) return;
  const n = sets.filter(o => o.power && o.ch === s.ch && o.next < 0 && o.lost === 0).length;
  if (n >= 4) startParty(BIG_OF[s.ch], s.ch);
  else if (n >= 2) matchTone(panOf(s), n);
}
// Now and then every set tunes to one big picture.
export function stepParty(dt: number) {
  if (reduce && party.phase === 'idle') return false;
  party.t += dt;
  party.clock += dt;
  const lit = sets.filter(s => s.power);
  if (party.phase === 'idle') {
    if (held || lit.length < 4 || party.t < party.wait || watch.on) return false;
    // Now and then the sets turn into eyes instead.
    if (Math.random() < 0.3) { party.t = 0; party.wait = rnd(30, 48); startWatch(); return false; }
    // Most parties keep the programme: every set tunes to one live channel.
    const pool = lit.filter(s => s.ch !== SNOW && s.lost === 0);
    if (pool.length && Math.random() < 0.7) {
      const ch = pool[Math.floor(Math.random() * pool.length)].ch;
      // Each retuned set remembers its own channel for the scatter.
      party.prev.clear();
      for (const o of lit) if (o.ch !== ch) { party.prev.set(o, o.ch); changeChannel(o, ch, false); }
      startParty(BIG_OF[ch], ch);
    } else startParty((party.kind + 1 + Math.floor(Math.random() * 3)) % 4);
  }
  if (party.phase === 'gather') {
    for (const [s, at] of party.order) if (!s.syncOn && party.t >= at && s.power && s.lost === 0) {
      s.syncOn = true;
      s.burst = s.burstLen = 0.22;
      s.rollV = rnd(0.3, 0.6);
    }
    if (party.t > 0.9) { party.phase = 'show'; party.t = 0; }
  } else if (party.phase === 'show') {
    if (party.t > 4.6 || !sets.some(s => s.syncOn)) {
      party.phase = 'scatter';
      party.t = 0;
      party.order = sets.filter(s => s.syncOn).map(s => [s, Math.random() * 1.2]);
    }
  } else if (party.phase === 'scatter') {
    for (const [s, at] of party.order) if (s.syncOn && party.t >= at) {
      s.syncOn = false;
      s.burst = s.burstLen = 0.2;
      s.rollV = (Math.random() < 0.5 ? -1 : 1) * rnd(0.3, 0.6);
      clunk(panOf(s));
      // A set the party retuned goes back to its own channel.
      const was = party.prev.get(s);
      if (was !== undefined && s.ch === party.ch) changeChannel(s, was, false);
    }
    if (party.t > 1.4) { party.phase = 'idle'; party.t = 0; party.ch = -1; party.prev.clear(); party.wait = rnd(30, 48); }
  }
  return party.phase !== 'idle';
}
