// The traffic of the Drive. Each lane is a ring, so who leaves at one end comes in at the other. Cars turn off, turn in and cross, and all wait at the lights. Pure: no three.js here.
import { bendTop, block, chance, follow } from '../../../shared/trafficsim.js';
import type { Ahead, Driver, Pose } from '../../../shared/trafficsim.js';
import type { BusKind, CarKind } from '../../../shared/vehicles/sizes.js';
import { LONG } from '../../../shared/vehicles/sizes.js';
import { MOVES } from '../moves.ts';
import { HALT, lamp, LIT, metres, onLane, poseOn, ROUND, SIDES, WAYS } from './turns.ts';
import type { Corner, Side } from './turns.ts';

/** Each kind of car, the common ones more than once. */
const MIX = ['sedan', 'hatch', 'small', 'suv', 'suv', 'estate', 'van', 'pickup', 'evhatch', 'sedan', 'small'] as const satisfies readonly CarKind[];
export const KINDS = [...new Set(MIX)];
/** One on the road. s is its front bumper, along its lane or along its side way. side is its way off, onto or over the Drive, and plan the way that it will take.
 * tail is the way that its rear still stands on after it came in, and join the metres there. path tells the indicators the way: they read Right in it.
 * stop is the number of a bus's next stop, and rest its seconds left there. halted is true once it stood at its line. ok is true when it may go on past its line. */
export interface Vehicle extends Driver { kind: CarKind | BusKind; lane: number; side: Side | null; plan: Side | null; tail: Side | null; join: number; asked: Side | null; path: string; paint: number; stop: number; rest: number; halted: boolean; ok: boolean; runs: boolean; out: boolean }

const TOP = 11.5, REST = 11;
/** Before a way off, a driver decides this far ahead. */
const SEE = 60;
// The rear of a car that turns off is out of its lane after this many metres.
const CLEAR = 4.5;
// Two cars keep this far apart in a bend, from middle to middle.
const SWING = 1.95;
// The shares of the ways off count this many times, so that as many leave as come in.
const LEAVE = 1.8;
const mod = (v: number) => (v % ROUND + ROUND) % ROUND;
/** Makes the traffic. cars is how many drive in all, and some of them wait out of sight to turn in. */
export function makeTraffic(seed: number, cars: number) {
  const rnd = chance(seed), all: Vehicle[] = [], ahead: Ahead = { gap: 0, v: 0 };
  let t = 0;
  const add = (kind: Vehicle['kind'], lane: number, s: number) => { all.push({ kind, lane, s, v: 8, a: 0, keen: 0.9 + 0.2 * rnd(), think: 0, long: LONG[kind], paint: rnd(), side: null, plan: null, tail: null, join: 0, asked: null, path: '', stop: 0, rest: 0, halted: false, ok: false, runs: false, out: lane < 0 }); };
  // Two trolleybuses each way, in the outer lanes.
  for (const lane of [1, 3]) for (const k of [0.2, 0.7]) add('trolleyBendy', lane, ROUND * k);
  for (const lane of [0, 1, 2, 3]) {
    const n = Math.round(cars / 4), free = ROUND / n;
    for (let i = 0; i < n; i++) {
      const s = (i + 0.2 + 0.6 * rnd()) * free;
      if (all.every(b => b.lane !== lane || Math.min(mod(b.s - s), mod(s - b.s)) > 26)) add(MIX[Math.floor(rnd() * MIX.length)], lane, s);
    }
  }
  // These wait out of sight.
  for (let i = 0; i < 22; i++) add(MIX[i % MIX.length], -1, 0);
  const halts = (lane: number) => lane === 1 ? HALT.north : HALT.south;
  for (const a of all) if (a.kind === 'trolleyBendy') a.stop = Math.max(0, halts(a.lane).findIndex(s => s > a.s));

  /** Something in the way on the Drive: its rear and its front in metres along the lane, and its speed. */
  const near = (gap: number, v: number) => { if (gap < ahead.gap) { ahead.gap = Math.max(0.01, gap); ahead.v = v; } };
  /** How far a on lane a.lane may go: the free space up to the next one. */
  function look(a: Vehicle) {
    ahead.gap = 1e3;
    ahead.v = a.v;
    for (const b of all) {
      if (b === a || b.out) continue;
      if (!b.side) { if (b.lane === a.lane) { const d = mod(b.s - a.s); if (d < ROUND / 2) near(d - b.long, b.v); } continue; }
      if (b.side.lane !== a.lane) continue;
      const { kind, at, chain, line } = b.side;
      if (kind === 'out') { // Its rear is in the lane until most of it has turned.
        if (b.s - b.long < CLEAR) { const d = mod(at + b.s - b.long - a.s); if (d < ROUND / 2) near(d, b.v); }
      } else if (b.s > line + 3) { const d = mod(at - (chain.long - b.s) - a.s); if (d < ROUND / 2) near(d - Math.min(b.long, b.s - line), b.v); }
    }
  }
  /** The same on a side way: those on the same road follow each other. */
  function lookSide(a: Vehicle, w: Side) {
    ahead.gap = 1e3;
    ahead.v = a.v;
    const left = w.chain.long - a.s;
    for (const b of all) {
      if (b === a || b.out) continue;
      const u = b.side;
      if (u === w) { if (b.s > a.s) near(b.s - b.long - a.s, b.v); continue; }
      if (u && w.a && u.a === w.a && a.s < w.line + 2 && b.s > a.s && b.s - b.long < u.line + 4) near(b.s - b.long - a.s, b.v);
      if (u && w.b && u.b === w.b) { const d = left - (u.chain.long - b.s); if (d > 0 && u.chain.long - b.s < 64) near(d - b.long, b.v); }
      // Who comes in follows those on the Drive.
      if (w.kind === 'in' && a.s > w.line + 3) {
        if (!u && b.lane === w.lane) { const d = mod(b.s - w.at); if (d < 60) near(left + d - b.long, b.v); }
        if (u?.kind === 'out' && u.lane === w.lane && b.s - b.long < CLEAR) { const d = mod(u.at + b.s - b.long - w.at); if (d < 60) near(left + d, b.v); }
      }
    }
  }
  /** The front line of a corner in a lane, and its far side, in metres along the lane. */
  const LINES = LIT.map(corner => ({ corner, line: [1, 1, -1, -1].map(dir => metres(dir as 1 | -1, dir > 0 ? corner.north : corner.south)), clear: [1, 1, -1, -1].map(dir => metres(dir as 1 | -1, dir > 0 ? corner.to : corner.from)) }));
  const inside = (c: Corner, side: boolean) => all.some(b => {
    if (b.out) return false;
    if (b.side) return side && b.side.corner === c && b.side.kind !== 'out' && b.s > b.side.line + 1 && b.s - b.long < b.side.line + 28;
    if (side) return false;
    const l = LINES.find(q => q.corner === c)!, d = b.s - l.line[b.lane];
    return d > 1 && b.s - b.long < l.clear[b.lane];
  });
  /** True when the place where a way comes in is free, and nobody on the Drive must brake hard for it. */
  function free(w: Side): boolean {
    const l = w.corner && LINES.find(q => q.corner === w.corner), red = l && lamp(l.corner, 'drive', t) === 'red' ? l.line[w.lane] : -1;
    return !all.some(b => {
      if (b.out || (b.side ? b.side.lane !== w.lane || b.side === w && b.s < w.line + 1 : b.lane !== w.lane)) return false;
      if (b.side) return b.side.kind === 'in' ? b.s > b.side.line + 1 && Math.abs(b.side.at - w.at) < 40 : false;
      const d = mod(w.at - b.s), past = mod(b.s - b.long - w.at);
      // One that waits at the red light does not count.
      if (red >= 0 && b.s < red + 1 && d < ROUND / 2) return false;
      if (d < ROUND / 2) return d < (b.v > 0.5 ? 9 + 5 * b.v : 8);
      return past > ROUND / 2 || past < 4;
    });
  }
  function driveLane(a: Vehicle, dt: number) {
    const bus = a.kind === 'trolleyBendy', k = MOVES[a.kind as keyof typeof MOVES];
    look(a);
    for (const { corner, line, clear } of LINES) {
      const d = line[a.lane] - a.s;
      if (d <= 0 || d > 90) continue;
      const go = lamp(corner, 'drive', t) === 'green', late = inside(corner, true) && a.v * a.v < 10 * d;
      // A driver who can no longer stop with ease goes through on yellow.
      a.runs = go ? a.v * a.v > 5 * d : a.runs && a.v > 2 && !(a.v * a.v < 7 * d && lamp(corner, 'drive', t) === 'red');
      // Nobody drives in who could not drive out.
      const full = ahead.v < 2 && a.s + ahead.gap < clear[a.lane] + a.long + 2 && a.s + ahead.gap > line[a.lane] && !(a.plan && a.plan.at < clear[a.lane]);
      if (!go && !a.runs || full && !a.runs || late) block(ahead, d + 1);
    }
    if (bus) {
      const all = halts(a.lane), d = mod(all[a.stop] - a.s);
      if (a.rest > 0) { a.rest -= dt; a.v = a.a = 0; if (a.rest <= 0) a.stop = (a.stop + 1) % all.length; return; }
      if (d < 0.6 || d > ROUND - 2) { if (a.v < 0.4) { a.rest = REST; a.v = a.a = 0; return; } }
      if (d < ROUND / 2) block(ahead, d + 1.5);
    } else if (a.lane % 2 && !a.plan) {
      const w = SIDES.find(q => q.kind === 'out' && q.lane === a.lane && q !== a.asked && q.at - a.s > 20 && q.at - a.s < SEE);
      if (w) { a.asked = w; if (rnd() < w.share * LEAVE) { a.plan = w; a.path = w.id; } }
    }
    // Who turns off waits while one that stands in the lane would be in its bend.
    if (a.plan) {
      const { at, lane, chain } = a.plan, r = chain.segs[0].r, room = Math.sqrt((r + SWING) ** 2 - r * r);
      if (all.some(b => { if (b === a || b.out || b.side || b.lane !== lane) return false; const d = mod(b.s - b.long - at); return d < room && b.v < 3; })) block(ahead, at - a.s + 1);
    }
    let top = TOP * a.keen;
    // It slows for its bend.
    if (a.plan) top = Math.min(top, Math.sqrt(k.side * a.keen * a.plan.chain.segs[0].r + 1.6 * k.b * Math.max(0, a.plan.at - a.s)));
    follow(a, ahead, k, top, dt, rnd);
    if (a.plan && a.s >= a.plan.at) { a.s -= a.plan.at; a.side = a.plan; a.plan = null; a.lane = -1; a.tail = null; return; }
    if (a.tail && mod(a.s - a.join) > a.long + 2 && mod(a.s - a.join) < ROUND / 2) a.tail = null;
    if (a.s >= ROUND) { a.s -= ROUND; a.asked = null; a.runs = false; }
  }
  function driveSide(a: Vehicle, w: Side, dt: number) {
    const k = MOVES[a.kind as keyof typeof MOVES], d = w.line - a.s;
    lookSide(a, w);
    if (d > 0) {
      const c = w.corner, green = c && lamp(c, 'side', t) === 'green' && !inside(c, false);
      if (d < 2.6 && a.v < 0.3) a.halted = true;
      a.ok = w.kind === 'over' ? !!green : !!((green || a.halted) && free(w));
      if (!a.ok) block(ahead, d + 1);
    }
    follow(a, ahead, k, bendTop(a, w.chain.segs, k, 9 * a.keen), dt, rnd);
    if (w.kind === 'in' && a.s >= w.chain.long) { a.s = mod(w.at + a.s - w.chain.long); a.lane = w.lane; a.tail = w; a.join = w.at; a.side = null; a.path = ''; a.asked = null; }
    else if (w.kind !== 'in' && a.s - a.long > w.chain.long) { a.out = true; a.side = null; a.lane = -1; a.path = ''; a.v = a.a = 0; }
  }
  // The seconds until the next car comes along each way in or over.
  const comes = SIDES.filter(w => w.kind !== 'out').map(w => ({ w, in: 25 * rnd() })), out = () => all.filter(b => b.out);
  /** Moves all on by dt seconds, at most 0.1. */
  function step(dt: number) {
    t += dt;
    // Who waits longest comes first.
    for (const c of [...comes].sort((p, q) => p.in - q.in)) {
      if ((c.in -= dt) > 0) continue;
      const a = out()[Math.floor(rnd() * out().length)];
      if (!a || all.some(b => !b.out && b.side?.a === c.w.a && b.s - b.long < 6)) continue;
      c.in = 14 + 22 * rnd();
      Object.assign(a, { side: c.w, s: 0, v: 7, a: 0, out: false, halted: false, ok: false, tail: null, plan: null, path: c.w.id });
    }
    for (const a of all) if (!a.out) { if (a.side) driveSide(a, a.side, dt); else driveLane(a, dt); }
  }
  // The scene opens with cars on the side streets too.
  for (let i = 0; i < 900; i++) step(0.1);
  return { all, step, get t() { return t; } };
}
/** Where a point of a vehicle lies, behind metres back from its front bumper. */
export function spot(a: Pick<Vehicle, 'lane' | 's' | 'side' | 'tail' | 'join'>, behind: number, out: Pose): Pose {
  if (a.side) {
    const s = a.s - behind;
    // Who turns off still has its rear on the lane.
    return a.side.kind === 'out' && s < 0 ? onLane(a.side.lane, a.side.at + s, out) : poseOn(a.side.chain, s, out);
  }
  const since = mod(a.s - a.join) - behind;
  return a.tail && since < 0 && since > -40 ? poseOn(a.tail.chain, a.tail.chain.long + since, out) : onLane(a.lane, a.s - behind, out);
}
export { ROUND, WAYS };
