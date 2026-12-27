// The buses: they come in from both ends, take a free stop, stand there, and leave. Pure: no three.js here.
// How many run, where they go and how long they stand are guesses.
import { bendTop, block, chance, follow } from '../../../shared/trafficsim.js';
import type { Ahead, Driver } from '../../../shared/trafficsim.js';
import { LONG } from '../../../shared/vehicles/sizes.js';
import { MOVES } from '../moves.ts';
import { ROUTES } from './lanes.ts';
import type { Give, Route } from './lanes.ts';
import { BUSES } from './dims.ts';

export type Kind = 'bus' | 'bendy';
/** The buses that this place has. */
export const FLEET: Kind[] = Array.from({ length: 13 }, (_, i) => i % 4 === 3 ? 'bendy' : 'bus');
/** Top speed here, the seconds at a stop, away, for the doors to move, and with shut doors before a bus leaves. */
const TOP = 8, STAND = 46, AWAY = 14, DOOR = 1.6, SHUT = 2.6;
// A bus looks this far ahead. Two buses on one way are nearer than NEAR; two lanes lie farther apart.
const SIGHT = 34, NEAR = 2.3, PART = 2.4;
// Who joins waits for a bus that comes in this many seconds, and looks from this many metres before the line.
const COMES = { join: 8, stop: 6, loop: 6.5 }, LOOK = 5, SHORT = 4;
// After this many seconds the others let a bus out of its stop, as the law asks here. They stop for it with ease.
const LONG_WAIT = 8, ease = (v: number, wait: number) => Math.max(7, 10 - (wait - LONG_WAIT) / 10) + v * v / 2.6;
/** How far a bus gets in t seconds when it speeds up. */
const far = (v: number, t: number) => Math.min(TOP * t, v * t + t * t / 2);
// This share of the buses leaves to the city side, and so takes the loop.
const CITY = 0.35;

/** One bus. s is its front on the way. passed counts the lines that it no longer waits at. wait counts down at the stop or away. door is 0 shut to 1 open. */
export interface Bus extends Driver { kind: Kind; route: Route; out: boolean; served: boolean; passed: number; wait: number; door: number }

export function makeBuses(seed = 5) {
  const next = chance(seed), about = (s: number) => s * (0.65 + 0.7 * next()), ahead: Ahead = { gap: 0, v: 0 };
  const all = FLEET.map((kind): Bus => ({ kind, route: ROUTES[0], s: 0, v: 0, a: 0, keen: 0.92 + 0.14 * next(), think: 0, long: LONG[kind], out: true, served: false, passed: 0, wait: about(AWAY), door: 0 }));
  /** Calls see for each point of b between two lengths on its way, and stops when see is true. */
  function points(b: Bus, from: number, upTo: number, step: number, see: (x: number, z: number) => boolean): boolean {
    const { spots } = b.route, last = spots.length / 2 - 1;
    for (let s = from; ; s += step) {
      const k = 2 * Math.min(last, Math.max(0, Math.round(Math.min(s, upTo))));
      if (see(spots[k], spots[k + 1])) return true;
      if (s >= upTo) return false;
    }
  }
  /** The next line where b waits, or none. */
  const line = (b: Bus): Give | undefined => b.route.gives[b.passed];
  /** What drives or stands on the way ahead of a. */
  function look(a: Bus) {
    ahead.gap = 1e3;
    ahead.v = a.v;
    const { spots } = a.route, k0 = Math.round(a.s);
    for (const b of all) {
      if (b === a || b.out) continue;
      for (let d = 1; d < Math.min(SIGHT, ahead.gap); d++) {
        const k = 2 * (k0 + d);
        if (k + 1 >= spots.length) break;
        const x = spots[k], z = spots[k + 1];
        if (!points(b, b.s - b.long, b.s, PART, (u, v) => (u - x) ** 2 + (v - z) ** 2 < NEAR * NEAR)) continue;
        ahead.gap = Math.max(0.1, d - 0.4);
        ahead.v = b.v;
        break;
      }
    }
  }
  /** True when nobody drives where a wants to join, and nobody comes there soon. */
  function clear(a: Bus, { key, s, clear: long }: Give): boolean {
    const { spots } = a.route, pressed = key === 'stop' && a.wait < -LONG_WAIT;
    return !all.some(b => {
      if (b === a || b.out) return false;
      // One that joined here before a drives on ahead, so a follows it.
      if (key !== 'stop' && b.route.gives.some((g, i) => g.key === key && i < b.passed) && b.route.gives[0].key === a.route.gives[0].key && b.s > s) return false;
      // A bus that waits at its own line comes no farther than that.
      const own = line(b), upTo = Math.min(own ? own.s - SHORT : Infinity, b.s + (pressed ? ease(b.v, -a.wait) : far(b.v, COMES[key])));
      return points(b, b.s - b.long, upTo, PART, (x, z) => {
        for (let d = 2; d < long; d += 2) { const k = 2 * Math.round(s + d); if (k + 1 < spots.length && (spots[k] - x) ** 2 + (spots[k + 1] - z) ** 2 < 9) return true; }
        return false;
      });
    });
  }
  /** Sends a bus in on a way with a free stop, when its end of the road is free. */
  function enter(a: Bus): boolean {
    const taken = new Set(all.filter(b => !b.out && b.s - b.long < b.route.past).map(b => b.route.stop)), to = next() < CITY ? 'west' : 'east', free = ROUTES.filter(r => !taken.has(r.stop) && r.to === to), route = free[Math.floor(next() * free.length)];
    if (!route || all.some(b => !b.out && b.route.from === route.from && b.s - b.long < 16)) return false;
    Object.assign(a, { route, s: 0, v: TOP, a: 0, out: false, served: false, passed: 0, door: 0 });
    return true;
  }
  function move(a: Bus, dt: number) {
    if (a.out) {
      a.wait -= dt;
      if (a.wait <= 0 && !enter(a)) a.wait = 1;
      return;
    }
    const { route } = a, k = MOVES[a.kind], stands = !a.served && a.v === 0 && route.halt - a.s < 0.5, give = line(a);
    if (stands) a.wait -= dt;
    a.door = Math.min(1, Math.max(0, a.door + (stands && a.wait > SHUT ? dt : -dt) / DOOR));
    look(a);
    if (give) {
      const d = give.s - a.s;
      // At its stop a bus waits first. Then it leaves when the way out is free.
      if (give.key === 'stop' ? stands && a.wait <= 0 && clear(a, give) : d < LOOK && clear(a, give)) { a.passed++; if (give.key === 'stop') a.served = true; } else block(ahead, Math.max(0.05, d + (give.key === 'stop' ? 1.6 : 0)));
    }
    const top = bendTop(a, route.line.segs, k, TOP * a.keen);
    follow(a, ahead, k, top, dt, next);
    if (!a.served && a.s >= route.halt - 0.05) { a.s = Math.min(a.s, route.halt); a.v = a.a = 0; }
    if (a.s - a.long > route.line.long) { a.out = true; a.wait = about(AWAY); }
  }
  // The place opens with eight buses at their stops, one on the slanted road, and one that comes in from the right.
  all.forEach((a, i) => {
    if (i > 9) return;
    const stop = i * 7 % BUSES.count, west = i % 2 === 0;
    a.route = ROUTES.find(r => r.stop === stop && r.from === (west ? 'west' : 'east') && r.to === (i % 3 ? 'east' : 'west'))!;
    a.out = false;
    if (i > 7) { a.s = west ? 78 : 40; a.v = 5; return; }
    a.s = a.route.halt;
    a.passed = a.route.gives.findIndex(g => g.key === 'stop');
    a.wait = 6 + STAND * next();
    a.door = a.wait > SHUT ? 1 : 0;
  });
  return { all, step(dt: number) { for (const a of all) move(a, dt); } };
}
