import { KY } from '../models/tree.ts';
import { EYE } from '../lib.ts';
import { hiss } from '../sound/voices.ts';
import { sets, type TvSet } from '../world/sets.ts';
import { wake } from '../loop.ts';
import { changeChannel } from './channels.ts';
import { party } from './party.ts';

// The watchers: every lit set becomes an eye that follows the pointer.
// A wave from the trunk turns them; a later wave turns them back.
export const watch: { on: boolean; t: number; order: { s: TvSet; at: number; was: number; in: boolean; out: boolean }[] } = { on: false, t: 0, order: [] };
export function startWatch() {
  if (watch.on || party.phase !== 'idle') return;
  const lit = sets.filter(s => s.power && s.lost === 0);
  if (lit.length < 3) return;
  watch.on = true;
  watch.t = 0;
  watch.order = lit.map(s => ({ s, at: Math.hypot(s.c[0], s.c[1] - 1.6 * KY) * 0.2 + Math.random() * 0.06, was: s.ch, in: false, out: false }));
  hiss(0, 0.45, 0.6);
  wake();
}
export function stepWatch(dt: number) {
  if (!watch.on) return false;
  watch.t += dt;
  for (const e of watch.order) {
    if (!e.in && watch.t >= e.at) { e.in = true; if (e.s.power) changeChannel(e.s, EYE, false); }
    // A set the user retuned keeps its new channel.
    if (!e.out && watch.t >= 6.5 + e.at) { e.out = true; if (e.s.power && (e.s.ch === EYE || e.s.next === EYE)) changeChannel(e.s, e.was, false); }
  }
  if (watch.order.every(e => e.out)) watch.on = false;
  return watch.on;
}
