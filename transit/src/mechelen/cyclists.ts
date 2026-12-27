// The cyclists: they ride through on the paths, or push the bicycle down the ramp to the racks and up again. Pure: no three.js here.
// How many there are is a guess.
import { block, chance, follow } from '../../../shared/trafficsim.js';
import type { Ahead, Driver, Moves } from '../../../shared/trafficsim.js';
import { RIDES } from './paths.ts';
import type { Ride } from './paths.ts';
import { clear, look } from '../sight.ts';

export const COUNT = 18;
const MOVES: Moves = { a: 1, b: 1.8, side: 1.6, top: 5 }, WALK = 1.15, EYES = { sight: 16, near: 0.7, step: 0.6 }, LONG = 1.8;

/** One cyclist. s is the front of the bicycle. ph turns the pedals, or moves the legs of one who walks. seen fades in and out by the racks. */
export interface Cyclist extends Driver { route: Ride; out: boolean; passed: number; walks: boolean; ph: number; seen: number; wait: number; tone: number; stood: number }

/** Someone on foot who may stand in a rider's way. */
export interface Walker { x: number; y: number; z: number; seen: number; state: string }
/** After this many seconds a rider goes round the people. */
const ROUNDS = 4;

export function makeCyclists(seed = 23) {
  const next = chance(seed), ahead: Ahead = { gap: 0, v: 0 }, sum = RIDES.reduce((n, r) => n + r.share, 0);
  const all = Array.from({ length: COUNT }, (_, i): Cyclist => ({ route: RIDES[0], long: LONG, s: 0, v: 0, a: 0, keen: 0.8 + 0.36 * next(), think: 0, out: true, passed: 0, walks: false, ph: 6 * next(), seen: 0, wait: 3 * i, tone: Math.floor(100 * next()), stood: 0 }));
  /** The top speed at a place: slow in a bend, and on foot by the ramp. */
  function top({ route: { bend, top, walk }, s, keen }: Cyclist) {
    const at = Math.max(0, Math.floor(s));
    let v = top * keen;
    for (let d = 0; d < 10; d++) { const b = bend[at + d]; if (b > 0.01) v = Math.min(v, Math.sqrt(MOVES.side / b + 2 * d)); }
    if (s < walk[1]) v = Math.min(v, Math.sqrt(WALK * WALK + 1.6 * Math.max(0, walk[0] - s)));
    return v;
  }
  function enter(a: Cyclist): boolean {
    let n = next() * sum;
    a.route = RIDES.find(r => (n -= r.share) < 0) ?? RIDES[0];
    a.s = LONG;
    look(a, all, ahead, EYES);
    const first = a.route.spots;
    // Nobody starts where another one is.
    if (ahead.gap < 8 || all.some(b => { if (b === a || b.out) return false; const k = 2 * Math.round(b.s); return Math.hypot(b.route.spots[k] - first[0], b.route.spots[k + 1] - first[1]) < 4; })) return false;
    const inside = a.route.inside === 'start';
    Object.assign(a, { v: inside ? 0 : 4 * a.keen, a: 0, out: false, passed: 0, walks: inside, seen: inside ? 0 : 1 });
    return true;
  }
  /** Brakes for people on the way ahead. */
  function yields({ route: { spots, ys }, s }: Cyclist, people: readonly Walker[]) {
    const at = Math.floor(s), last = spots.length / 2 - 1, x = spots[2 * Math.min(at, last)], z = spots[2 * Math.min(at, last) + 1], y = ys[Math.min(at, last)];
    for (const p of people) {
      if (p.state === 'away' || p.seen < 0.5 || Math.abs(p.x - x) > 9 || Math.abs(p.z - z) > 9 || Math.abs(p.y - y) > 1) continue;
      for (let d = 1; d < 9 && at + d <= last; d++) if ((spots[2 * (at + d)] - p.x) ** 2 + (spots[2 * (at + d) + 1] - p.z) ** 2 < 0.65) { block(ahead, Math.max(0.2, d - 0.4)); break; }
    }
  }
  function move(a: Cyclist, dt: number, people: readonly Walker[]) {
    if (a.out) {
      a.wait -= dt;
      if (a.wait <= 0 && (all.indexOf(a) >= Math.max(1, api.busy * COUNT) || !enter(a))) a.wait = 1;
      return;
    }
    const { route } = a, give = route.gives[a.passed];
    a.walks = a.s > route.walk[0] && a.s - a.long < route.walk[1];
    look(a, all, ahead, EYES);
    if (give) { const d = give.s - a.s; if (d < 2 && clear(a, give, all, 0.6, b => Math.max(2, 3 * b.v), b => b.route === route, 1.1)) a.passed++; else block(ahead, Math.max(0.05, d + 0.6)); }
    if (a.stood < ROUNDS) yields(a, people);
    follow(a, ahead, MOVES, top(a), dt, next);
    a.stood = a.v < 0.2 ? a.stood + dt : a.v > 1.5 ? 0 : a.stood;
    a.ph += dt * a.v * (a.walks ? 4.3 : 1.5);
    const left = route.long - a.s;
    a.seen = Math.min(1, a.seen + 1.5 * dt, route.inside === 'end' ? Math.max(0, left / 0.8) : 1);
    if (left < 0.05) Object.assign(a, { out: true, v: 0, wait: 3 + 14 * next() });
  }
  const api = { all, /** The share of the cyclists who ride, 0 to 1. */ busy: 1, step(dt: number, people: readonly Walker[] = []) { for (const a of all) move(a, dt, people); } };
  // The place opens with riders on every way, well apart.
  all.slice(0, COUNT - 3).forEach((a, i) => {
    a.route = RIDES[i % RIDES.length];
    a.s = LONG + (a.route.long - 2 * LONG) * ((i * 0.618 + (i < RIDES.length ? 0.1 : 0.55)) % 1);
    Object.assign(a, { v: a.s > a.route.walk[0] && a.s < a.route.walk[1] ? WALK : 4 * a.keen, out: false, seen: 1, passed: a.route.gives.filter(g => g.s < a.s).length });
  });
  return api;
}
