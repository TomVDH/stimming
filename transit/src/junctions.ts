// The junctions of any place on a map: who may drive through now. A place gives the outlines. Pure: no three.js here.
// A driver asks for the whole way through a junction, and holds it until the rear is out. Nobody else gets a way that still crosses or joins it.
// Who asks first goes first, so that everybody gets a turn.
import type { Part } from './crossings.ts';
import type { Point } from './lines.ts';
import { within } from './lines.ts';
import type { Body, Way } from './sight.ts';

/** The outline of each junction, by its name. A way waits where it comes in, and is through where it goes out. */
export type Areas = Record<string, readonly (readonly [number, number])[]>;
/** A way through a junction: from where the front waits, up to where the rear is out. n is its number, and wide half the width of those who take it. */
export interface Pass { id: string; from: number; upTo: number; n: number; way: Way; wide: number }
/** Two pass each other with this much space, in metres. */
const SPACE = 0.35;
/** Metres in which two ways part. */
const PART = 14;
const PASSES: Pass[] = [];
/** The junctions on a way, in turn. wide is half the width of those who take it. */
export function passesIn(areas: Areas, way: Way, wide: number): Pass[] {
  const last = way.spots.length / 2 - 1;
  return Object.keys(areas).flatMap((id): Pass[] => {
    const inside = (s: number) => within([way.spots[2 * s], way.spots[2 * s + 1]], areas[id] as unknown as Point[]);
    // A way may come back to a junction: then it asks once more.
    const runs: { from: number; upTo: number }[] = [];
    for (let s = 0; s <= last; s++) if (inside(s)) { const run = runs[runs.length - 1]; if (run && s - run.upTo < 6) run.upTo = s; else runs.push({ from: s, upTo: s }); }
    return runs.filter(q => q.upTo > q.from + 3).map(q => { const pass = { ...q, id, n: PASSES.length, way, wide }; PASSES.push(pass); return pass; });
  }).sort((a, b) => a.from - b.from);
}
const at = ({ way: { spots } }: Pass, s: number): Point => [spots[2 * s], spots[2 * s + 1]];
/** The last place on b where it crosses or joins a, or -1 where the two never meet. Two that come in on one lane follow each other until they part. */
function meets(a: Pass, b: Pass): number {
  if (a.id !== b.id || a === b) return -1;
  const room = a.wide + b.wide + SPACE, far = (s: number, u: number) => { const p = at(a, s), q = at(b, u); return Math.hypot(p[0] - q[0], p[1] - q[1]); };
  let s = a.from, u = b.from, last = -1;
  // The shared lane from the lines on.
  while (s < a.upTo && u < b.upTo && far(s, u) < 1.2) { s++; u++; }
  // Where they part, both are still near for a while. Two that stay side by side for longer are in each other's way.
  if (s > a.from) for (let n = 0; n < PART && s < a.upTo && u < b.upTo && far(s, u) < room; n++) { s++; u++; }
  for (; s <= a.upTo; s++) for (let v = Math.max(u, last + 1); v <= b.upTo; v++) if (far(s, v) < room) last = v;
  return last;
}
const LAST = new Map<number, number>();
const last = (a: Pass, b: Pass) => { const key = a.n * 4096 + b.n; let v = LAST.get(key); if (v === undefined) LAST.set(key, v = meets(a, b)); return v; };
/** True when two ways may not be used at the same time. */
export const foul = (a: Pass, b: Pass) => last(a, b) >= 0;

/** One who drives through junctions. next is the number of the next pass, and holds those that it has now. asked is when it asked for the next one, or -1. */
export interface Passer extends Body { route: Way & { passes: Pass[]; parts: Part[] }; next: number; holds: Pass[]; asked: number }
export const passer = () => ({ next: 0, holds: [] as Pass[], asked: -1 });
/** The next junction's line, in metres from the front, or Infinity where it need not wait. */
export function lineOf(a: Passer): number {
  const p = a.route.passes[a.next];
  return p ? p.from - a.s : Infinity;
}
/** Seconds: a tram's ask counts as this much earlier, and a bus's by a third of it. */
const EARLY = 6;
/** Metres that stay free behind a junction, besides the driver's own length, before one drives in. */
const EXIT = 3;
/** Gives the ways through the junctions, once a step. */
export function grant(all: readonly Passer[]) {
  const rank = (a: Passer) => a.asked - (a.long > 20 ? EARLY : a.long > 10 ? EARLY / 3 : 0), waits: Passer[] = [];
  for (const a of all) {
    if (a.out) { if (a.holds.length) a.holds = []; continue; }
    if (a.holds.length && a.s - a.long > a.holds[0].upTo) a.holds = a.holds.slice(1);
    if (a.asked >= 0) waits.push(a);
  }
  waits.sort((a, b) => rank(a) - rank(b));
  const first: Pass[] = [];
  for (const a of waits) {
    const p = a.route.passes[a.next];
    // Nobody drives in who could not drive out.
    if (!leaves(a, p, all)) continue;
    if (first.some(q => foul(p, q)) || all.some(b => b !== a && b.holds.some(q => last(p, q) >= b.s - b.long))) { first.push(p); continue; }
    a.holds = [...a.holds, p];
    a.next++;
    a.asked = -1;
  }
}
/** True when nobody stands where a comes out of a junction. */
function leaves(a: Passer, p: Pass, all: readonly Passer[]): boolean {
  // Two bicycles need less space than two cars.
  const room = Math.min(2, 2 * p.wide + 0.5) ** 2, { spots } = a.route, last = spots.length / 2 - 1, end = Math.min(last, Math.ceil(p.upTo + a.long + EXIT));
  return !all.some(b => {
    if (b === a || b.out || b.v > 2) return false;
    for (let u = b.s - b.long; ; u += 1.6) {
      const k = 2 * Math.min(b.route.spots.length / 2 - 1, Math.max(0, Math.round(Math.min(u, b.s)))), x = b.route.spots[k], z = b.route.spots[k + 1];
      for (let s = p.upTo; s <= end; s += 1.5) { const i = 2 * Math.round(s); if (i + 1 < spots.length && (spots[i] - x) ** 2 + (spots[i + 1] - z) ** 2 < room) return true; }
      if (u >= b.s) return false;
    }
  });
}
