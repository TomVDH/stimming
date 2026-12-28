// The trams in the street: through the covered street, round the bend to avenue Fonsny, and to the second street, where one turns back. Pure: no three.js here.
// The ways are those of lines 51, 81 and 82 on the map. How often they come is a guess.
import { chance, TRAFFIC } from '../../../shared/trafficsim.js';
import type { Ahead, Moves } from '../../../shared/trafficsim.js';
import { partsOf } from '../crossings.ts';
import type { Part, Walk } from '../crossings.ts';
import { path } from '../lines.ts';
import type { Point } from '../lines.ts';
import { look } from '../sight.ts';
import type { Stop } from '../sight.ts';
import { spotsOn } from '../ways.ts';
import type { Spots } from '../ways.ts';
import { STREET } from './dims.ts';
import { drive } from './drive.ts';
import type { Drives } from './drive.ts';
import { lineOf, passer, passesOf } from './junctions.ts';
import type { Pass, Passer } from './junctions.ts';
import { TRAM_WAYS } from './map.ts';
import { nearestOn } from './streets.ts';
import { STOCK } from './trains.ts';
import { ZEBRAS } from './zebras.ts';
import type { Train } from './trains.ts';

export type LineId = keyof typeof TRAM_WAYS;
export const LONG = STOCK.tram.long;
/** One way. halt is where the front stops. */
export interface TramLine extends Spots { id: LineId; track: Pick<Train['track'], 'way' | 'y'>; halt: number; gives: Stop[]; passes: Pass[]; parts: Part[] }
/** The stops, where the front of a tram stands: at the platforms' ends by the map, and the place in the second street where a tram turns back. */
const STOPS: Record<LineId, Point> = { in: [-9, -39.7], home: [-9, -39.7], out: [-12.5, 13], loop: [144.9, -160] };
/** Half the width of a tram. */
const HALT: Point = STOPS.out, WIDE = 1.15;
/** Where the bend begins, two trams side by side would touch on the map's lines. Each keeps this much farther out there, in metres. */
const APART = 0.09;
export const LINES = Object.fromEntries((Object.keys(TRAM_WAYS) as LineId[]).map((id): [LineId, TramLine] => {
  const line = TRAM_WAYS[id].map(([x, z]): Point => z > 16 && z < 19 ? [x + (id === 'in' || id === 'home' ? APART : -APART), z] : [x, z]), way = spotsOn(line);
  return [id, { ...way, id, track: { way: path(line), y: STREET.road }, halt: nearestOn(way, STOPS[id]).s, gives: [], passes: passesOf({ ...way, gives: [] }, WIDE), parts: partsOf(ZEBRAS, way.spots) }];
})) as Record<LineId, TramLine>;

/** How a tram moves here: 30 km/h at most, and slow in a bend. */
export const MOVES: Moves = { top: 30 / 3.6, a: 1, b: 1.1, side: 0.9 };
/** Another one this near to a tram's way is in the way, in metres. */
const NEAR = 2.65;
/** Seconds: at the stop, at the end where the driver changes ends, for the doors to move, and with shut doors before it leaves. */
const STAND = 22, TURN = 55, DOOR = 2.5, SHUT = 5;
/** A stop this near to a junction's line, in metres, lies at the line. */
const CLOSE = 6;
/** Seconds between two trams from the west, and between two out of the tunnel. */
const EVERY = { west: 90, tunnel: 72 };
export const POOL = 8;

/** True while the whole of part i of a tram is on its way. */
export function seen({ out, s, track }: Tram, i: number): boolean {
  const { mids, cars } = STOCK.tram, half = cars[i].long / 2, at = s - mids[i];
  return !out && at > half && at < track.way.long - half;
}
/** One tram. calls are the places where it still stops. still is true while it stands there. track and kind say where its parts stand (place() in trains.ts). */
export interface Tram extends Drives { kind: 'tram'; route: TramLine; track: TramLine['track']; calls: number[]; wait: number; door: number; still: boolean; path: LineId }
export function makeTrams(seed = 5, walks: readonly Walk[] = []) {
  const next = chance(seed), ahead: Ahead = { gap: 0, v: 0 }, about = (s: number) => s * (0.8 + 0.4 * next());
  const all: Tram[] = Array.from({ length: POOL }, () => ({ kind: 'tram', route: LINES.in, track: LINES.in.track, path: 'in', calls: [], s: 0, v: 0, a: 0, keen: 1, think: 0, long: LONG, out: true, passed: 0, wait: 0, door: 0, still: false, ...passer() }));
  // The first tram out of the tunnel goes to the second street, so that the scene opens with one on the avenue.
  let west = 4, tunnel = 12, turn = 2;
  function put(a: Tram, id: LineId, s = 0) {
    const route = LINES[id];
    // The tram that turns back stops in the covered street first.
    const calls = id === 'loop' ? [nearestOn(route, HALT).s, route.halt] : [route.halt];
    Object.assign(a, { route, track: route.track, path: id, calls, s, v: 0, a: 0, out: false, passed: 0, wait: 0, door: 0, still: false, ...passer() });
  }
  /** Sends a tram in when its way is free. */
  function enter(id: LineId, met: readonly Passer[]): boolean {
    const a = all.find(b => b.out);
    if (!a) return false;
    put(a, id);
    look(a, met, ahead, { sight: 45, near: NEAR, step: 1.4 });
    // The whole tram stands in the dark until its rear is on the way.
    if (ahead.gap < LONG) { a.out = true; return false; }
    a.v = MOVES.top * 0.7;
    return true;
  }
  function move(a: Tram, met: readonly Passer[], t: number, dt: number) {
    const { route } = a;
    a.door = Math.min(1, Math.max(0, a.door + (a.still && a.wait > SHUT ? dt : -dt) / DOOR));
    if (a.still) {
      // Close before a junction it asks for its way first, and keeps its doors open until it has it.
      const line = lineOf(a), waits = line < CLOSE && a.wait <= SHUT;
      if (waits && a.asked < 0) a.asked = t;
      if (!waits) a.wait = Math.max(line < CLOSE ? SHUT : 0, a.wait - dt);
      else return;
      if (a.wait > 0) return;
      a.still = false;
      if (a.path === 'loop' && !a.calls.length) {
        // The driver walks to the other end: the rear is now the front.
        const p: Point = [route.spots[2 * Math.round(a.s - a.long)], route.spots[2 * Math.round(a.s - a.long) + 1]];
        put(a, 'home', nearestOn(LINES.home, p).s);
        return;
      }
    }
    const [call] = a.calls;
    if (call !== undefined && call - a.s < 0.6 && a.v < 0.3) { Object.assign(a, { still: true, v: 0, a: 0, calls: a.calls.slice(1), wait: a.path === 'loop' && a.calls.length === 1 ? about(TURN) : about(STAND) }); return; }
    drive(a, met, ahead, MOVES, NEAR, t, dt, next, walks, call === undefined ? Infinity : call + TRAFFIC.gap);
    if (a.s - a.long > route.long) a.out = true;
  }
  const api = {
    all,
    /** How often the trams come, 0 to 1. */
    busy: 1,
    /** Moves the trams on by dt seconds at the time t. met are all in the streets, the trams too. */
    step(t: number, dt: number, met: readonly Passer[]) {
      west -= dt * api.busy;
      tunnel -= dt * api.busy;
      if (west < 0) west = enter('in', met) ? about(EVERY.west) : 2;
      if (tunnel < 0) {
        // Every third tram out of the tunnel turns back in the second street, if the one before it is home.
        const id = turn % 3 === 2 && !all.some(b => !b.out && (b.path === 'loop' || b.path === 'home' && b.s < b.route.halt - LONG)) ? 'loop' : 'out';
        if (enter(id, met)) { turn++; tunnel = about(EVERY.tunnel); } else tunnel = 2;
      }
      for (const a of all) if (!a.out) move(a, met, t, dt);
    },
  };
  return api;
}
