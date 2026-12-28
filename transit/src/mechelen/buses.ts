// The buses: they come in from both ends, take a free stop, stand there, and leave. Pure: no three.js here.
// How many run, where they go and how long they stand are guesses.
import { bendTop, block, chance, follow, TRAFFIC } from '../../../shared/trafficsim.js';
import type { Ahead, Driver } from '../../../shared/trafficsim.js';
import { LONG } from '../../../shared/vehicles/sizes.js';
import { MOVES } from '../moves.ts';
import { ROUTES } from './lanes.ts';
import type { Give, Route } from './lanes.ts';
import { BUSES } from './dims.ts';
import { clear, look } from '../sight.ts';
import { heed, partsOf } from '../crossings.ts';
import type { Part, Walk } from '../crossings.ts';
import { ZEBRAS } from './zebras.ts';

export type Kind = 'bus' | 'bendy';
/** The buses that this place has. */
export const FLEET: Kind[] = Array.from({ length: 13 }, (_, i) => i % 4 === 3 ? 'bendy' : 'bus');
/** Top speed here, the seconds at a stop, away, for the doors to move, and with shut doors before a bus leaves. */
const TOP = 8, STAND = 46, AWAY = 14, DOOR = 1.6, SHUT = 2.6;
// A bus looks this far ahead. Two buses on one way are nearer than NEAR; two lanes lie farther apart.
const PART = 2.4, EYES = { sight: 34, near: 2.3, step: PART };
// Who joins waits for a bus that comes in this many seconds, and looks from this many metres before the line.
const COMES = { join: 8, stop: 6, loop: 6.5 }, LOOK = 5;
// After this many seconds the others let a bus out of its stop, as the law asks here. They stop for it with ease.
const LONG_WAIT = 8, ease = (v: number, wait: number) => Math.max(7, 10 - (wait - LONG_WAIT) / 10) + v * v / 2.6;
// One that waited long needs this much free lane. One that joins claims CLAIM metres, so the others stop before it.
// A bendy bus needs its length plus 4 m.
const ROOM = { join: 14, stop: LONG.bendy + 4 }, CLAIM = 16;
/** How far a bus gets in t seconds when it speeds up. */
const far = (v: number, t: number) => Math.min(TOP * t, v * t + t * t / 2);
// This share of the buses leaves to the city side, and so takes the loop.
const CITY = 0.35;

/** One bus. s is its front on the way. passed counts the lines that it no longer waits at, and held the seconds that it stands before the next one. claim is where the lane that it takes ends. wait counts down at the stop or away. door is 0 shut to 1 open.
 * leaves: with shut doors at its stop it waits for a free lane, or it starts. said is true once it told the people so. */
export interface Bus extends Driver { kind: Kind; route: Route; out: boolean; served: boolean; passed: number; wait: number; door: number; held: number; parts: Part[]; still: boolean; leaves: 'waits' | 'starts' | null; said: boolean; claim: number }
/** The crossings on each way. */
const PARTS = new Map(ROUTES.map(r => [r, partsOf(ZEBRAS, r.spots)]));

export function makeBuses(seed = 5, walks: Walk[] = []) {
  const next = chance(seed), about = (s: number) => s * (0.65 + 0.7 * next()), ahead: Ahead = { gap: 0, v: 0 };
  const all = FLEET.map((kind): Bus => ({ kind, route: ROUTES[0], s: 0, v: 0, a: 0, keen: 0.92 + 0.14 * next(), think: 0, long: LONG[kind], out: true, served: false, passed: 0, wait: about(AWAY), door: 0, held: 0, parts: [], still: false, leaves: null, said: false, claim: 0 }));
  /** True when a may join. One that joined here before a drives on ahead, so a follows it. */
  function free(a: Bus, give: Give): boolean {
    const { key, s } = give, long = key === 'stop' ? -a.wait : a.held, pressed = long > LONG_WAIT;
    return clear(a, pressed && key !== 'loop' ? { ...give, clear: ROOM[key] } : give, all, PART, b => pressed ? ease(b.v, long) : far(b.v, COMES[key]),
      b => key !== 'stop' && b.route.gives.some((g, i) => g.key === key && i < b.passed) && b.route.gives[0].key === a.route.gives[0].key && b.s > s);
  }
  /** Sends a bus in on a way with a free stop, when its end of the road is free. */
  function enter(a: Bus): boolean {
    const taken = new Set(all.filter(b => !b.out && b.s - b.long < b.route.past).map(b => b.route.stop)), to = next() < CITY ? 'west' : 'east', open = ROUTES.filter(r => !taken.has(r.stop) && r.to === to), route = open[Math.floor(next() * open.length)];
    if (!route || all.some(b => !b.out && b.route.from === route.from && b.s - b.long < 16)) return false;
    Object.assign(a, { route, parts: PARTS.get(route), s: 0, v: TOP, a: 0, out: false, served: false, passed: 0, claim: 0, door: 0, wait: about(STAND) });
    return true;
  }
  /** True when a bus leaves its stop now. When its way is free it says so first, and the people before it let it go. */
  function leave(a: Bus, give: Give): boolean {
    const said = a.said;
    a.said = a.leaves === 'waits' && free(a, give);
    if (a.said) a.leaves = 'starts';
    return said && a.said && !a.parts.some(p => p.at > a.s && p.at < a.s + 4 && walks[p.i]?.on);
  }
  function move(a: Bus, dt: number) {
    if (a.out) {
      a.wait -= dt;
      if (a.wait <= 0 && (all.indexOf(a) >= Math.max(2, api.busy * all.length) || !enter(a))) a.wait = 1;
      return;
    }
    // A driver can brake to rest just short of the mark.
    const { route } = a, k = MOVES[a.kind], stands = !a.served && a.v === 0 && route.halt - a.s < 0.5, give = a.route.gives[a.passed] as Give | undefined;
    if (stands) a.wait -= dt;
    a.still = stands && a.wait > SHUT;
    a.door = Math.min(1, Math.max(0, a.door + (stands && a.wait > SHUT ? dt : -dt) / DOOR));
    a.leaves = stands && a.wait <= 0 ? 'waits' : null;
    const joins = give && (give.key === 'stop' ? leave(a, give) : give.s - a.s < LOOK && free(a, give));
    if (stands && !joins) {
      // Hold the brakes at the actual stop until departure.
      ahead.gap = TRAFFIC.gap;
      ahead.v = 0;
    } else {
      look(a, all, ahead, EYES);
      if (!stands) heed(a, walks, ahead);
    }
    if (give) {
      const d = give.s - a.s;
      // At its stop a bus waits first. Then it leaves when the way out is free.
      if (joins) {
        a.passed++;
        a.claim = give.s + (give.key === 'join' ? CLAIM : give.clear);
        if (give.key === 'stop') a.served = true;
      } else block(ahead, Math.max(0.05, d + (give.key === 'stop' ? TRAFFIC.gap : 0)));
    }
    const top = bendTop(a, route.line.segs, k, TOP * a.keen);
    follow(a, ahead, k, top, dt, next);
    a.held = give && !stands && a.v < 0.05 && give.s - a.s < LOOK ? a.held + dt : 0;
    if (!a.served && a.s >= route.halt - 0.05) { a.s = Math.min(a.s, route.halt); a.v = a.a = 0; }
    if (a.s - a.long > route.line.long) { a.out = true; a.wait = about(AWAY); }
  }
  // The place opens with eight buses at their stops, one on the slanted road, and one that comes in from the right.
  all.forEach((a, i) => {
    if (i > 9) return;
    const stop = i * 7 % BUSES.count, west = i % 2 === 0;
    a.route = ROUTES.find(r => r.stop === stop && r.from === (west ? 'west' : 'east') && r.to === (i % 3 ? 'east' : 'west'))!;
    a.parts = PARTS.get(a.route)!;
    a.out = false;
    if (i > 7) { a.s = west ? 78 : 40; a.v = 5; return; }
    a.s = a.route.halt;
    a.passed = a.route.gives.findIndex(g => g.key === 'stop');
    a.wait = 6 + STAND * next();
    a.door = a.wait > SHUT ? 1 : 0;
  });
  const api = { all, /** The share of the buses that run, 0 to 1. */ busy: 1, step(dt: number) { for (const a of all) move(a, dt); } };
  return api;
}
