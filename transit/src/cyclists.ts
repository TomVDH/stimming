// The cyclists on the red path: they ride through, wait at the avenue, and push their bicycles down the ramp and up again. Pure: no three.js here.
import { block, chance, follow } from '../../shared/trafficsim.js';
import type { Ahead, Moves } from '../../shared/trafficsim.js';
import { AVENUE, BIKE_RAMP, cycleZ, FAR, FLOOR, PARKING } from './dims.ts';
import { pose, WAYS } from './lanes.ts';
import { lamp } from './traffic.ts';
import type { Road } from './traffic.ts';
import { CYCLING } from './zebras.ts';

const [K0, K1] = AVENUE.kerb, Y = FLOOR.pavement + 0.012, DEEP = FLOOR.concourse + 0.012, AISLE = (PARKING.aisles[1][0] + PARKING.aisles[1][1]) / 2, END = FAR - 2;
type Spot = [x: number, y: number, z: number];
/** A way as a line of points. from and upTo are the lengths between which the rider walks, ramp those between which the ramp lies, and turn the one where it leaves or joins the path.
 * lane gives the lane that it shares at a length, or null in the park. */
interface Way { points: Spot[]; at: number[]; long: number; from: number; upTo: number; ramp: [number, number]; turn: number; lane: (s: number) => 'east' | 'west' | null }
/** The middle of a lane at x. Riders keep to the right: side is 1 for those who go to the right. */
export const laneZ = (x: number, side: 1 | -1) => { const [a, b] = cycleZ(x); return (a + b) / 2 + side * ((b - a) / 2 - 0.28); };
/** The path's height: it dips to the road over the avenue. */
const high = (x: number) => { const over = Math.min(x - K0, K1 - x); return over <= 0 ? Y : Math.max(0.013, Y * (1 - over / 0.42)); };
const lane = (x0: number, x1: number, side: 1 | -1): Spot[] => {
  const n = Math.ceil(Math.abs(x1 - x0) / 0.4);
  return Array.from({ length: n + 1 }, (_, i) => { const x = x0 + (x1 - x0) * i / n; return [x, high(x), laneZ(x, side)]; });
};
// The branch to the ramp, the ramp, and the way through the front rack to the aisle.
const { x1: TOP, x2: FOOT, z: MID } = BIKE_RAMP, TURN = TOP - 4.8, GAP = FOOT + 1.2;
// Those who go in use the left side of the ramp and the left half of the aisle, and those who come out the right one. So they meet at the top only.
function down(out: boolean): Spot[] {
  const side = out ? 1 : -1, x = GAP + side * 0.35, rail = MID + side * 0.35, end = out ? 56 : 31;
  return [[TOP - 2.8, Y, MID + 0.4 + side * 0.35], [TOP - 1.4, Y, rail], [TOP, Y, rail], [FOOT, DEEP, rail], [x, DEEP, rail - 0.4], [x, DEEP, AISLE + 0.8], [x + side * 0.8, DEEP, AISLE], [end, DEEP, AISLE]];
}
function way(points: Spot[], walks: [Spot, Spot] | null, on: (x: number, y: number, s: number) => 'east' | 'west' | null): Way {
  const at = [0];
  for (let i = 1; i < points.length; i++) at.push(at[i - 1] + Math.hypot(...points[i].map((v, k) => v - points[i - 1][k])));
  const of = (p: Spot) => at[points.findIndex(q => q.every((v, k) => Math.abs(v - p[k]) < 1e-9))];
  const where = (x: number) => { const i = points.findIndex(q => Math.abs(q[0] - x) < 1e-9); return i < 0 ? Infinity : at[i]; }, ends = [where(TOP), where(FOOT)].sort((a, b) => a - b) as [number, number];
  const w: Way = { points, at, long: at[at.length - 1], from: walks ? of(walks[0]) : Infinity, upTo: walks ? of(walks[1]) : -Infinity, ramp: ends, turn: where(TURN), lane: () => null };
  w.lane = s => { const p = place(w, s); return on(p[0], p[1], s); };
  return w;
}
function place(w: Way, s: number): Spot {
  let i = 1;
  // The points of a lane lie close together, so a guess gets near and a few steps finish it.
  if (w.points.length > 60) i = Math.max(1, Math.min(w.points.length - 1, Math.floor(s / w.long * w.points.length) - 12));
  while (i > 1 && w.at[i - 1] > s) i--;
  while (i < w.points.length - 1 && w.at[i] < s) i++;
  const k = (s - w.at[i - 1]) / (w.at[i] - w.at[i - 1]), [a, b] = [w.points[i - 1], w.points[i]];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}
const goDown = down(false), comeUp = down(true).reverse();
export const ROUTES = {
  east: way(lane(-END, END, 1), null, () => 'east'), west: way(lane(END, -END, -1), null, () => 'west'),
  in: way([...lane(-END, TURN, 1), ...goDown], [goDown[1], goDown[goDown.length - 1]], (x, y) => x < TURN && y > 0 ? 'east' : null),
  out: way([...comeUp, ...lane(TURN, -END, -1)], [comeUp[0], comeUp[comeUp.length - 2]], (x, y) => x < TURN && y > 0 ? 'west' : null),
};
export type RouteId = keyof typeof ROUTES;

/** One cyclist. s is the middle of the bicycle along the route. ph turns the pedals, or moves the legs of one who walks. seen fades in and out. */
export interface Cyclist { route: RouteId; long: number; s: number; v: number; a: number; keen: number; think: number; ph: number; walks: boolean; seen: number; out: boolean; waits: number; tone: number; build: number; goes: boolean }
/** Half a bicycle, front to back. */
export const HALF = 0.9;
/** The point at s on a rider's route. */
export const spotOf = (route: RouteId, s: number): Spot => place(ROUTES[route], s);
const MOVES: Moves = { a: 1, b: 1.8, side: 1.6, top: 5 }, WALK = 1.15;
// The parts of the vehicles' ways that lie on the crossing.
const BANDS = Object.keys(WAYS).flatMap(id => {
  let at = Infinity, past = 0;
  for (let s = 0; s < WAYS[id as keyof typeof WAYS].long; s += 0.25) { const { x, z } = pose(id as keyof typeof WAYS, s); if (x > K0 && x < K1 && z > cycleZ(x)[0] - 0.5 && z < cycleZ(x)[1] + 0.5) { at = Math.min(at, s); past = s; } }
  return past ? [{ id, at, past }] : [];
});
const BAND = new Map(BANDS.map(b => [b.id, b]));
// A rider gets over the avenue in this many seconds.
const OVER = 7;
/** True while a rider may set off over the avenue: the people's green holds, and no vehicle comes or stands on the crossing. */
export function mayCross(road: Road): boolean {
  const { t } = road;
  if (lamp('main', t) !== 'green' || lamp('main', t + OVER) !== 'green') return false;
  const comes = (path: string, s: number, v: number, long: number) => {
    const b = BAND.get(path);
    if (!b || s - long > b.past + 0.5) return false;
    const w = WAYS[path as keyof typeof WAYS], held = s < w.line && lamp(w.group, t) === 'red';
    // A car that has stopped for the riders lets them go.
    return !held && b.at - s < (v < 0.3 ? 0 : Math.max(4, v * 2));
  };
  return !road.all.some(a => !a.out && comes(a.path, a.s, a.v, a.long)) && !Object.values(road.trams).some(g => !g.out && comes(g.path, g.s, g.v, g.long));
}
/** Someone on foot who may stand in a rider's way. */
export interface Walker { x: number; y: number; z: number; seen: number; state: string }

/** Makes at most count cyclists. want is how many are out now. */
export function makeCyclists(count: number, want: number, seed = 17) {
  const next = chance(seed), ahead: Ahead = { gap: Infinity, v: 0 };
  const pick = (): RouteId => { const k = next(); return k < 0.3 ? 'east' : k < 0.6 ? 'west' : k < 0.8 ? 'in' : 'out'; };
  const all: Cyclist[] = Array.from({ length: count }, () => ({ route: 'east', long: 2 * HALF, s: 0, v: 0, a: 0, keen: 0.82 + next() * 0.36, think: 0, ph: next() * 6, walks: false, seen: 0, out: true, waits: 0, tone: Math.floor(next() * 100), build: 0, goes: false }));
  let pause = 0;
  const laneOf = (c: Cyclist) => ROUTES[c.route].lane(c.s), xOf = (c: Cyclist) => spotOf(c.route, c.s)[0];
  function start(c: Cyclist, route: RouteId, s: number) {
    Object.assign(c, { route, s, out: false, seen: s ? 1 : 0, walks: false, waits: 0, goes: false, v: route === 'out' && !s ? 0 : 4 });
  }
  // The ones who are out when the hub opens ride on the two lanes, well apart and off the avenue.
  for (let i = 0; i < Math.min(want, count); i++) start(all[i], i % 2 ? 'east' : 'west', 8 + (i * 23.7) % 56 + (i % 4 > 1 ? 96 : 0));
  const riders = { all, want, step };
  // True when nobody on the lane that goes to the left comes to x from the right.
  const free = (x: number) => !all.some(b => !b.out && laneOf(b) === 'west' && xOf(b) > x - 2.5 && xOf(b) < x + 18);
  function drive(c: Cyclist, dt: number, road: Road, people: Walker[]) {
    const w = ROUTES[c.route], on = w.lane(c.s), [x, , z] = place(w, c.s), way = on === 'east' ? 1 : -1;
    ahead.gap = Infinity;
    ahead.v = 0;
    const goesIn = c.route === 'in';
    for (const b of all) {
      if (b === c || b.out) continue;
      const theirs = laneOf(b);
      // In the park, those who go in follow each other, and so do those who come out.
      if (on ? theirs !== on : theirs || b.route !== c.route) continue;
      const d = on ? (xOf(b) - x) * way : b.s - c.s;
      if (d > 0 && d - 2 * HALF < ahead.gap) { ahead.gap = d - 2 * HALF; ahead.v = b.v; }
    }
    c.walks = c.s > w.from && c.s < w.upTo;
    if (on) {
      // The line at the avenue.
      const line = (on === 'east' ? K0 - 0.3 - x : x - K1 - 0.3) - HALF;
      if (line > 0) { if (line < 12 && !(c.goes && line < 4 && c.v > 1)) c.goes = mayCross(road); if (line < 25 && !c.goes) block(ahead, line + 1.5); }
      // One who goes into the park crosses the other lane.
      if (on === 'east' && goesIn) { const d = TURN - x - 0.6; if (d > -0.5 && !free(TURN)) block(ahead, Math.max(0, d) + 1); }
      // People on foot cross the path near the avenue. After a while a rider goes round them.
      if (c.waits < 4) for (const p of people) { const d = (p.x - x) * way; if (d > 0 && d < 9 && Math.abs(p.z - z) < 0.65) block(ahead, Math.max(0.2, d - HALF)); }
    } else {
      // One who comes up waits at the top for a gap in the lane, and for those who go in.
      const top = w.ramp[1] + 0.4 - c.s;
      if (c.route === 'out' && top > 0 && top < 6 && !(free(TURN) && !all.some(b => !b.out && b.route === 'in' && b.s > ROUTES.in.turn - 9 && b.s < ROUTES.in.ramp[0] + 1.5))) block(ahead, top + 1);
    }
    const slow = !on ? 2.4 : goesIn && TURN - x < 8 ? 3 : MOVES.top * c.keen;
    follow(c, ahead, MOVES, c.walks ? WALK : slow, dt, next);
    c.waits = c.v < 0.2 ? c.waits + dt : c.v > 1.5 ? 0 : c.waits;
    c.ph += dt * (c.walks ? c.v * 4.3 : c.v * 1.5);
    const left = w.long - c.s;
    c.seen = Math.min(1, Math.max(0, Math.min(c.seen + dt * 1.5, w.lane(w.long) ? 1 : left / 0.8)));
    if (left < 0.05) c.out = true;
  }
  /** Moves them all on by dt seconds. people are those on foot. */
  function step(dt: number, road: Road, people: Walker[]) {
    const near = people.filter(p => p.y > 0 && p.y < 1 && p.seen > 0.5 && p.state !== 'away' && p.z > 17.9 && p.z < 20.6 && p.x > K0 - 10 && p.x < K1 + 10);
    for (const c of all) if (!c.out) drive(c, dt, road, near);
    // The cars that turn right wait while riders are on the avenue, or stand at it with a green light.
    const asks = lamp('main', road.t) === 'green' && lamp('main', road.t + OVER) === 'green';
    road.walks[CYCLING].on = all.filter(c => {
      const on = c.out ? null : laneOf(c), x = on ? xOf(c) : 0, to = on === 'east' ? K0 - x : x - K1;
      return on && x > K0 - 7 && x < K1 + 7 && (to < HALF && AVENUE.kerb[1] - AVENUE.kerb[0] + to > -HALF || asks && to > 0);
    }).length;
    pause -= dt;
    const idle = all.filter(c => c.out);
    if (pause < 0 && all.length - idle.length < riders.want && idle.length) {
      const route = pick(), [x, , z] = spotOf(route, 0);
      if (!all.some(b => { if (b.out) return false; const [bx, , bz] = spotOf(b.route, b.s); return Math.hypot(bx - x, bz - z) < 6; })) start(idle[Math.floor(next() * idle.length)], route, 0);
      pause = 0.6 + next() * 2;
    }
  }
  return riders;
}
