// Who may go first where two ways in the street meet. Pure: no three.js here.
// Each way knows the parts of it that cross or join another way. One who drives asks for such a part before it comes there, and keeps it until its rear is out.
// Two on one lane follow each other, so a lane that two ways share is no such part.
import type { Point } from '../lines.ts';
import type { Body, Way } from '../sight.ts';
import type { Spots } from '../ways.ts';

/** A place where two ways meet: a part of this way, and the part of the other one. */
export interface Meet { other: string; from: number; upTo: number; theirs: { from: number; upTo: number } }
/** The meets in a row that one asks for at once. from is where the front waits. */
export interface Pass { from: number; upTo: number; meets: Meet[] }
/** A way in the street. halts are the places where the front stops. */
export interface Lane extends Way, Spots { id: string; halts: readonly number[]; passes: Pass[] }
/** One who drives there. holds are the parts that it has, next is the number of its next one, and asked is when it asked for that, or -1. */
export interface Mover extends Body { route: Lane; holds: Pass[]; next: number; asked: number }

/** Two middles this near are in each other's way, in metres. On one lane they lie nearer than SAME. */
export const NEAR = 2.9, SAME = 1.1;
/** A driver waits this far before the place where the other one comes near. */
const LINE = 1.5;
/** The nearest point of b to a's point s, and whether both go the same way there. */
function beside(a: Lane, s: number, b: Lane) {
  const x = a.spots[2 * s], z = a.spots[2 * s + 1];
  let u = 0, d = Infinity;
  for (let i = 0; i <= b.long; i++) { const e = (b.spots[2 * i] - x) ** 2 + (b.spots[2 * i + 1] - z) ** 2; if (e < d) { d = e; u = i; } }
  const way = (l: Lane, i: number) => { const p = 2 * Math.max(0, i - 1), q = 2 * Math.min(l.long, i + 1), v = l.spots[q] - l.spots[p], w = l.spots[q + 1] - l.spots[p + 1], n = Math.hypot(v, w) || 1; return [v / n, w / n]; };
  const [p, q] = [way(a, s), way(b, u)];
  return { u, d: Math.sqrt(d), along: p[0] * q[0] + p[1] * q[1] > 0.9 };
}
/** The meets of a with b. */
function meetsOf(a: Lane, b: Lane): Meet[] {
  type Run = { from: number; upTo: number; us: number[]; kind: 'near' | 'one' };
  const runs: Run[] = [];
  for (let s = 0; s <= a.long; s++) {
    const { u, d, along } = beside(a, s, b), kind = d < SAME && along ? 'one' : d < NEAR ? 'near' : null, l = runs[runs.length - 1];
    if (!kind) continue;
    if (l && l.kind === kind && s - l.upTo < 3) { l.upTo = s; l.us.push(u); } else runs.push({ from: s, upTo: s, us: [u], kind });
  }
  return runs.flatMap((r, i) => {
    const before = runs[i - 1];
    // Where two part after one lane, the one behind follows the one ahead.
    if (r.kind === 'one' || before?.kind === 'one' && r.from - before.upTo < 3) return [];
    return [{ other: b.id, from: r.from - LINE, upTo: r.upTo + 1, theirs: { from: Math.min(...r.us) - LINE, upTo: Math.max(...r.us) + 1 } }];
  });
}
/** Finds all parts where these ways meet, and gives each way its own. long is the length of the longest that uses it. */
export function plan(lanes: readonly Lane[], long: (l: Lane) => number) {
  for (const a of lanes) {
    const meets = lanes.flatMap(b => b === a ? [] : meetsOf(a, b)).sort((p, q) => p.from - q.from);
    a.passes = [];
    for (const m of meets) {
      const l = a.passes[a.passes.length - 1];
      // Nobody may stand in one part and wait for the next. Only at a stop it may: there it stands for a while in any case.
      if (l && m.from - l.upTo < long(a) + 3 && !a.halts.some(h => h > l.meets[0].from && h < m.from)) { l.upTo = Math.max(l.upTo, m.upTo); l.meets.push(m); } else a.passes.push({ from: m.from, upTo: m.upTo, meets: [m] });
    }
  }
}
/** Metres from the front to the line where it must have its next part, or Infinity. */
export const lineOf = (a: Mover) => (a.route.passes[a.next]?.from ?? Infinity) - a.s;
/** True when p and q may not be used at one time. rear is where the rear of the one with q stands. */
const foul = (route: Lane, p: Pass, other: Lane, q: Pass, rear = -Infinity) => p.meets.some(m => m.other === other.id && q.meets.some(n => n.other === route.id && n.from <= m.theirs.upTo && n.upTo >= m.theirs.from && n.upTo > rear));
/** Gives the parts to those who asked, the first one first. */
export function grant(all: readonly Mover[]) {
  const waits: Mover[] = [], first: { route: Lane; pass: Pass }[] = [];
  for (const a of all) {
    if (a.out) { a.holds = []; a.asked = -1; continue; }
    if (a.holds.length && a.s - a.long > a.holds[0].upTo) a.holds = a.holds.slice(1);
    if (a.asked >= 0) waits.push(a);
  }
  for (const a of waits.sort((p, q) => p.asked - q.asked)) {
    const pass = a.route.passes[a.next], held = all.some(b => b !== a && !b.out && b.route !== a.route && b.holds.some(q => foul(a.route, pass, b.route, q, b.s - b.long)));
    if (held || first.some(f => f.route !== a.route && foul(a.route, pass, f.route, f.pass))) { first.push({ route: a.route, pass }); continue; }
    a.holds = [...a.holds, pass];
    a.next++;
    a.asked = -1;
  }
}
/** Gives one that is put on its way the parts that it stands in. */
export function settle(a: Mover) {
  const { passes } = a.route;
  a.next = passes.filter(p => p.from <= a.s).length;
  a.holds = passes.filter(p => p.from <= a.s && p.upTo > a.s - a.long);
  a.asked = -1;
}
/** The length along a way where it comes nearest to a point. */
export function nearestS({ spots }: Pick<Spots, 'spots'>, [x, z]: Point): number {
  let s = 0, d = Infinity;
  for (let i = 0; i < spots.length / 2; i++) { const e = Math.hypot(spots[2 * i] - x, spots[2 * i + 1] - z); if (e < d) { d = e; s = i; } }
  return s;
}
/** A line with its corners cut, so that a long vehicle can take them. */
export function round(line: readonly Point[], times = 3): Point[] {
  let l = [...line];
  for (let k = 0; k < times; k++) l = [l[0], ...l.slice(1).flatMap((q, i): Point[] => { const p = l[i]; return [[p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]]; }), l[l.length - 1]];
  return l;
}
