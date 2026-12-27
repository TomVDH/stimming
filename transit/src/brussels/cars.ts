// The cars: they drive through the block on the ways of streets.ts, and some stand in the bays along avenue Fonsny. Pure: no three.js here.
// How many there are, and where they go, is a guess.
import { block, chance, comeIn, follow } from '../../../shared/trafficsim.js';
import type { Ahead, Driver } from '../../../shared/trafficsim.js';
import { LONG } from '../../../shared/vehicles/sizes.js';
import { within } from '../lines.ts';
import { MOVES } from '../moves.ts';
import { clear, look } from '../sight.ts';
import { paceAt } from '../ways.ts';
import { BLOCK, STREETS } from './map.ts';
import { ROUTES } from './streets.ts';
import type { Route } from './streets.ts';

/** The share of each kind, of a hundred. */
const MIX = { hatch: 28, suv: 18, estate: 16, small: 14, van: 11, sedan: 8, evhatch: 5 } as const;
export type Kind = keyof typeof MIX;
export const KINDS = Object.keys(MIX) as Kind[];
/** The cars that drive, and the limit in the whole city, which is 30 km/h. */
export const COUNT = 34, LIMIT = 30 / 3.6;
const TOTAL = ROUTES.reduce((sum, r) => sum + r.share, 0), EYES = { sight: 40, near: 2.1, step: 1.6 };
/** A driver looks for a gap from LOOK metres before the line. Whoever comes there within COMES seconds goes first, and so does one that is nearer than LEAST metres. */
const LOOK = 4, COMES = 5.5, LEAST = 14;
/** Picks a kind for a number from 0 to 99, so that each kind gets its share. */
const kindOf = (n: number): Kind => KINDS.find(k => (n -= MIX[k]) < 0)!;

/** One car. paint is its colour, 0 to 1. path is the name of its way. out is true while it waits in the dark. */
export interface Car extends Driver { kind: Kind; paint: number; route: Route; path: string; out: boolean; passed: number; wait: number }
export function makeCars(seed = 7) {
  const next = chance(seed), ahead: Ahead = { gap: 0, v: 0 };
  const all: Car[] = Array.from({ length: COUNT }, (_, i) => {
    const kind = kindOf((i * 37 + 11) % 100);
    return { kind, paint: next(), route: ROUTES[0], path: '', s: 0, v: 0, a: 0, keen: 0.88 + 0.17 * next(), think: 0, long: LONG[kind], out: true, passed: 0, wait: 1.2 * i };
  });
  /** Sends a car in on a way at random, when its start is free. */
  function enter(a: Car): boolean {
    let n = next() * TOTAL;
    a.route = ROUTES.find(r => (n -= r.share) < 0) ?? ROUTES[0];
    a.path = a.route.id;
    a.s = 0;
    look(a, all, ahead, EYES);
    if (ahead.gap < 13) return false;
    Object.assign(a, { v: comeIn(ahead, MOVES[a.kind], LIMIT), a: 0, out: false, passed: 0 });
    return true;
  }
  function move(a: Car, dt: number) {
    if (a.out) {
      a.wait -= dt;
      if (a.wait <= 0 && !enter(a)) a.wait = 1;
      return;
    }
    const { route } = a, k = MOVES[a.kind], give = route.gives[a.passed];
    look(a, all, ahead, EYES);
    if (give) {
      const d = give.s - a.s;
      if (d < LOOK && clear(a, give, all, 1.6, b => Math.max(LEAST, b.v * COMES), b => b.route === route, 2.4)) a.passed++; else block(ahead, Math.max(0.05, d + 0.6));
    }
    follow(a, ahead, k, paceAt(route, a.s, LIMIT, k, a.keen), dt, next);
    if (a.s - a.long > route.long) { a.out = true; a.wait = 1 + 5 * next(); }
  }
  const step = (dt: number) => { for (const a of all) move(a, dt); };
  // The scene opens on streets in use.
  for (let i = 0; i < 30 * 60; i++) step(1 / 30);
  return { all, step };
}

/** A car that stands in a bay. Its nose points along avenue Fonsny. */
export interface Parked { kind: Kind; paint: number; x: number; z: number }
const part = (i: number, k: number) => { const s = Math.sin(i * 12.99 + k * 78.23) * 43758.5; return s - Math.floor(s); };
/** The bays lie between the trees on the far side of avenue Fonsny. The middle of a car stands at z, and BAY is its length of kerb. */
const Z = 74.55, BAY = 5.2, ROADS = STREETS.filter(s => s.kind === 'road'), road = (x: number, z: number) => ROADS.some(r => within([x, z], r.line));
export const PARKED: Parked[] = (() => {
  // A bay ends at a kerb. Where the road goes on past it, a side street begins.
  const bay = (x: number) => road(x, Z + 1.05) && !road(x, Z + 2.6), out: Parked[] = [];
  for (let x = BLOCK.x0; x < BLOCK.x1; x += 0.2) {
    if (!bay(x)) continue;
    const from = x;
    while (bay(x + 0.2) && x < BLOCK.x1) x += 0.2;
    const n = Math.floor((x - from) / BAY);
    for (let k = 0; k < n; k++) {
      const i = Math.round(from * 7) + k, at = from + (x - from) * (k + 0.5) / n;
      if (part(i, 1) < 0.8) out.push({ kind: kindOf(Math.floor(part(i, 2) * 100)), paint: part(i, 3), x: at, z: Z });
    }
  }
  return out;
})();
