// The trams in the street: through the covered street, round the bend to avenue Fonsny, and to the second street, where one turns back. Pure: no three.js here.
// The ways are those of lines 51, 81 and 82 on the map. How often they come is a guess.
import { block, canStop, chance, follow, TRAFFIC } from '../../../shared/trafficsim.js';
import type { Ahead, Moves } from '../../../shared/trafficsim.js';
import { path } from '../lines.ts';
import type { Point } from '../lines.ts';
import { look } from '../sight.ts';
import type { Body, Stop } from '../sight.ts';
import { paceAt, spotsOn } from '../ways.ts';
import type { Spots } from '../ways.ts';
import { STREET } from './dims.ts';
import { TRAM_WAYS } from './map.ts';
import { nearestOn } from './streets.ts';
import { STOCK } from './trains.ts';
import type { Train } from './trains.ts';

export type LineId = keyof typeof TRAM_WAYS;
export const LONG = STOCK.tram.long;
/** One way. halt is where the front stops. The bend by avenue Fonsny lies between from and upTo: the front enters it, and the rear leaves it. fouls holds the ways that cross or join it there. */
export interface TramLine extends Spots { id: LineId; track: Pick<Train['track'], 'way' | 'y'>; halt: number; from: number; upTo: number; fouls: Set<LineId>; gives: Stop[] }
/** The stops, where the front of a tram stands: at the platforms' ends by the map, and the place in the second street where a tram turns back. */
const STOPS: Record<LineId, Point> = { in: [-9, -39.7], home: [-9, -39.7], out: [-12.5, 13], loop: [144.9, -160] };
/** The bend, by the points where a way enters and leaves it. */
const BEND: Record<LineId, [Point, Point]> = { in: [[-61.3, 66.9], [-9.8, 14]], out: [[-12.6, 17.4], [-65.6, 64]], loop: [[-12.6, 17.4], [30, 50.2]], home: [[34, 47.4], [-9.8, 14]] };
const HALT: Point = STOPS.out, NEAR = 2.6;
export const LINES = Object.fromEntries((Object.keys(TRAM_WAYS) as LineId[]).map((id): [LineId, TramLine] => {
  const line = TRAM_WAYS[id], way = spotsOn(line), at = (p: Point) => nearestOn(way, p).s;
  return [id, { ...way, id, track: { way: path(line), y: STREET.road }, halt: at(STOPS[id]), from: at(BEND[id][0]), upTo: at(BEND[id][1]), fouls: new Set(), gives: [] }];
})) as Record<LineId, TramLine>;
const ALL = Object.values(LINES);
for (const a of ALL) for (const b of ALL) {
  // Two that start at the same stop follow each other.
  if (a === b || a.id === 'out' && b.id === 'loop' || a.id === 'loop' && b.id === 'out') continue;
  for (let s = a.from; s <= a.upTo; s++) if (nearestOn({ spots: b.spots.subarray(2 * b.from, 2 * b.upTo + 2), long: b.upTo - b.from }, [a.spots[2 * s], a.spots[2 * s + 1]]).d < NEAR) { a.fouls.add(b.id); break; }
}

/** How a tram moves here: 30 km/h at most, and slow in a bend. */
export const MOVES: Moves = { top: 30 / 3.6, a: 1, b: 1.1, side: 0.9 };
const EYES = { sight: 45, near: 2.4, step: 1.2 };
/** Seconds: at the stop, at the end where the driver changes ends, for the doors to move, and with shut doors before it leaves. */
const STAND = 22, TURN = 55, DOOR = 2.5, SHUT = 5;
/** Seconds between two trams from the west, and between two out of the tunnel. */
const EVERY = { west: 78, tunnel: 62 };
export const POOL = 8;

/** True while the whole of part i of a tram is on its way. */
export function seen({ out, s, track }: Tram, i: number): boolean {
  const { mids, cars } = STOCK.tram, half = cars[i].long / 2, at = s - mids[i];
  return !out && at > half && at < track.way.long - half;
}
/** One tram. calls are the places where it still stops. still is true while it stands there. rests is true while it stands and has no way through the bend yet. held: the bend is its own, and it keeps the way free for keeps metres. track and kind say where its parts stand (place() in trains.ts). */
export interface Tram extends Body { kind: 'tram'; route: TramLine; track: TramLine['track']; calls: number[]; wait: number; door: number; still: boolean; rests: boolean; held: boolean; keeps: number; path: LineId }
export function makeTrams(seed = 5) {
  const next = chance(seed), ahead: Ahead = { gap: 0, v: 0 }, about = (s: number) => s * (0.8 + 0.4 * next());
  const all: Tram[] = Array.from({ length: POOL }, () => ({ kind: 'tram', route: LINES.in, track: LINES.in.track, path: 'in', calls: [], s: 0, v: 0, a: 0, keen: 1, think: 0, long: LONG, out: true, passed: 0, wait: 0, door: 0, still: false, rests: false, held: false, keeps: 0 }));
  // The first tram out of the tunnel goes to the second street, so that the scene opens with one on the avenue.
  let west = 4, tunnel = 12, turn = 2;
  function put(a: Tram, id: LineId, s = 0) {
    const route = LINES[id];
    // The tram that turns back stops in the covered street first.
    const calls = id === 'loop' ? [nearestOn(route, HALT).s, route.halt] : [route.halt];
    Object.assign(a, { route, track: route.track, path: id, calls, s, v: 0, a: 0, out: false, passed: 0, wait: 0, door: 0, still: false, rests: false, held: false, keeps: 0 });
  }
  /** Sends a tram in when its way is free. */
  function enter(id: LineId, others: readonly Body[]): boolean {
    const a = all.find(b => b.out);
    if (!a) return false;
    put(a, id);
    look(a, [...all, ...others], ahead, EYES);
    // The whole tram stands in the dark until its rear is on the way.
    if (ahead.gap < LONG) { a.out = true; return false; }
    a.v = MOVES.top * 0.7;
    return true;
  }
  /** True when nobody holds a way through the bend that crosses this one. */
  const free = ({ route }: Tram) => !all.some(b => !b.out && b.held && route.fouls.has(b.route.id));
  /** True for a car on the tracks of the bend. */
  const crosses = ({ route: { gives }, passed, s, long, out }: Body) => !out && gives.some((g, i) => g.key === 'avenue' && i < passed && s - long < g.s + g.clear);
  function move(a: Tram, others: readonly Body[], dt: number) {
    const { route } = a, open = a.still && a.wait > SHUT, line = route.from - a.s;
    a.door = Math.min(1, Math.max(0, a.door + (open ? dt : -dt) / DOOR));
    if (a.held && a.s - a.long > route.upTo) a.held = false;
    // A tram asks for the bend before it must brake for it. One at the stop asks before it shuts its doors.
    if (!a.held && line > -1 && a.s - a.long < route.upTo && (a.still ? a.wait <= SHUT && line < 6 : !a.calls.some(c => c > a.s && c < route.from) && (line < 6 || !canStop(a.v, line, MOVES.b, 3))) && free(a)) a.held = true;
    a.rests = a.v < 0.3 && !a.held;
    a.keeps = a.held ? route.upTo - a.s : 0;
    if (a.still) {
      if (a.wait > SHUT || !(line > -1 && line < 6) || a.held) a.wait -= dt;
      if (a.wait > 0) return;
      a.still = false;
      if (a.path === 'loop' && !a.calls.length) {
        // The driver walks to the other end: the rear is now the front.
        const p: Point = [route.spots[2 * Math.round(a.s - a.long)], route.spots[2 * Math.round(a.s - a.long) + 1]];
        put(a, 'home', nearestOn(LINES.home, p).s);
        return;
      }
    }
    // The two ways to the west cross the cars' lane, and such a tram lets the cars drive off its tracks first.
    const goes = a.held && !(line > -1 && (a.path === 'in' || a.path === 'out') && others.some(b => crosses(b)));
    look(a, others, ahead, EYES);
    for (const b of all) if (b !== a) { const { gap, v } = ahead; look(a, [b], ahead, EYES); if (gap < ahead.gap) { ahead.gap = gap; ahead.v = v; } }
    if (!goes && line > -1) block(ahead, Math.max(0.05, line + 0.6));
    const [call] = a.calls;
    if (call !== undefined) {
      const to = call - a.s;
      if (to < 0.6 && a.v < 0.3) { Object.assign(a, { still: true, v: 0, a: 0, calls: a.calls.slice(1), wait: a.path === 'loop' && a.calls.length === 1 ? about(TURN) : about(STAND) }); return; }
      block(ahead, to + TRAFFIC.gap);
    }
    follow(a, ahead, MOVES, paceAt(route, a.s, MOVES.top, MOVES, 1), dt, next);
    if (a.s - a.long > route.long) a.out = true;
  }
  return {
    all,
    /** Moves the trams on by dt seconds. others are the cars that they may meet. */
    step(dt: number, others: readonly Body[] = []) {
      west -= dt;
      tunnel -= dt;
      if (west < 0) west = enter('in', others) ? about(EVERY.west) : 2;
      if (tunnel < 0) {
        // Every third tram out of the tunnel turns back in the second street, if the one before it is home.
        const id = turn % 3 === 2 && !all.some(b => !b.out && (b.path === 'loop' || b.path === 'home' && b.s < b.route.upTo)) ? 'loop' : 'out';
        if (enter(id, others)) { turn++; tunnel = about(EVERY.tunnel); } else tunnel = 2;
      }
      for (const a of all) if (!a.out) move(a, others, dt);
    },
  };
}
