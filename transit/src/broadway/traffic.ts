// The cars on Broadway and the Drive: the corner's lights, and who drives where. Pure: no three.js here.
import { bendTop, block, chance, comeIn, follow, lampAt } from '../../../shared/trafficsim.js';
import type { Ahead, Driver, Lamp } from '../../../shared/trafficsim.js';
import { LONG } from '../../../shared/vehicles/sizes.js';
import type { CarKind } from '../../../shared/vehicles/sizes.js';
import { MOVES } from '../moves.ts';
import { IDS, ON, WAYS } from './lanes.ts';
import type { Group, WayId } from './lanes.ts';

/** The lights: seconds of green for each group in turn, then yellow, then red for all. */
export const LIGHTS = { turns: ['broadway', 'left', 'drive'] as const, green: { broadway: 26, left: 9, drive: 20 } as Record<Group, number>, yellow: 3.5, clear: 2 };
export const lamp = (group: Group, t: number): Lamp => lampAt(LIGHTS, group, t);

/** The share of each kind, of a hundred. Large cars and pickups are common here. */
const MIX = { suv: 28, sedan: 20, pickup: 13, hatch: 12, evsedan: 9, van: 7, small: 5, evhatch: 4, covered: 2 } as const;
export type Rare = 'compact';
export type Kind = keyof typeof MIX | Rare;
export const KINDS = Object.keys(MIX) as (keyof typeof MIX)[];
/** One car. paint is its colour, 0 to 1. runs is true when it is too near to stop at the lights. out is true while it waits in the dark. */
export interface Vehicle extends Driver { kind: Kind; paint: number; path: WayId; runs: boolean; out: boolean }

const TOTAL = IDS.reduce((sum, id) => sum + WAYS[id].share, 0);
/** want is the number of cars on the roads. The rest wait in the dark. rare: the kind that one early car takes, or null. */
export function makeTraffic(seed = 5, want = 44, rare: Rare | null = null) {
  const next = chance(seed), pool = Math.round(want * 1.25), all: Vehicle[] = [];
  let t = 0;
  // Each kind gets its share of the pool, one at least.
  const kinds: Kind[] = KINDS.flatMap(k => Array.from({ length: Math.max(1, Math.round(pool * MIX[k] / 100)) }, () => k));
  if (rare) kinds.push(rare);
  for (const kind of kinds) all.push({ kind, paint: next(), path: 'eastInner', s: -1e3, v: 0, a: 0, keen: 0.86 + next() * 0.2, think: 0, runs: false, long: LONG[kind], out: true });
  // The cars in the dark, first come first.
  let queue = all.map(a => ({ a, at: a.kind === rare ? -1 : next() })).sort((p, q) => p.at - q.at).map(q => q.a);
  // The groups with a car in the corner.
  const inside = new Set<Group>(), busy = (g: Group) => inside.size > (inside.has(g) ? 1 : 0);

  const ahead: Ahead = { gap: 0, v: 0 };
  // The free space ahead of a, and the speed of what drives there.
  function look(a: Vehicle) {
    ahead.gap = 1e3;
    ahead.v = a.v;
    for (const b of all) {
      if (b === a || b.out) continue;
      const on = ON[a.path][b.path];
      // Any part of b in a's lane counts, so a car that comes in from the side does too.
      for (const u of [b.s - b.long, b.s - b.long / 2, b.s]) {
        const i = Math.round(u), s = u < 0 ? on[0] + u : on[Math.min(i, on.length - 1)] + u - Math.min(i, on.length - 1);
        if (!(s > a.s)) continue;
        if (s - a.s < ahead.gap) { ahead.gap = s - a.s; ahead.v = b.v; }
        break;
      }
    }
  }
  function drive(a: Vehicle, dt: number) {
    const w = WAYS[a.path], k = MOVES[a.kind], line = w.line - a.s, go = line > 0 && lamp(w.group, t) === 'green' && !busy(w.group);
    look(a);
    // A car that can no longer stop with ease goes through on yellow.
    a.runs = go ? a.v * a.v > 5 * line : a.runs && a.v > 2;
    if (line > 0 && !go && !a.runs) block(ahead, line + 1);
    follow(a, ahead, k, bendTop(a, w.segs, k, k.top * a.keen), dt, next);
  }
  // A car that waits in the dark takes a way at random, and comes in when its lane has room.
  function enter(a: Vehicle) {
    let n = next() * TOTAL;
    a.path = IDS.find(id => (n -= WAYS[id].share) < 0) ?? IDS[0];
    // Just behind the start, so that one that came in this step counts as ahead.
    a.s = -0.01;
    look(a);
    if (ahead.gap < 11) return false;
    a.v = comeIn(ahead, MOVES[a.kind], 12);
    a.a = a.s = 0;
    a.out = a.runs = false;
    return true;
  }
  let pause = 0;
  /** Moves the traffic on by dt seconds, at most 0.1. */
  function step(dt: number) {
    t += dt;
    inside.clear();
    for (const a of all) if (!a.out && a.s > WAYS[a.path].line && a.s - a.long < WAYS[a.path].clear) inside.add(WAYS[a.path].group);
    let on = 0;
    for (const a of all) if (!a.out) {
      drive(a, dt);
      if (a.s - a.long > WAYS[a.path].long) { a.out = true; a.v = a.a = 0; a.s = -1e3; queue.push(a); } else on++;
    }
    // They come in one by one, and not in a pack.
    if (on < want && queue.length && (pause -= dt) < 0) { pause = 0.3 + 1.2 * next(); if (enter(queue[0])) queue = queue.slice(1); }
  }
  // The scene opens on full roads.
  for (let i = 0; i < 1500; i++) step(0.1);
  return { all, step, get t() { return t; } };
}
export type Road = ReturnType<typeof makeTraffic>;
