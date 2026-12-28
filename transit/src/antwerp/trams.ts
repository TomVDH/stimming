// The trams: three ways in the street, and four tracks in the tunnels below. Pure: no three.js here.
// The ways are the map's. How often they come, and how long they stand, are guesses. They have doors on the right only, as the real ones do.
import { block, chance, follow, TRAFFIC } from '../../../shared/trafficsim.js';
import type { Ahead, Moves } from '../../../shared/trafficsim.js';
import { TRAINS } from '../../../shared/vehicles/sizes.js';
import { path } from '../lines.ts';
import type { Point } from '../lines.ts';
import { look } from '../sight.ts';
import type { Body, Way } from '../sight.ts';
import { paceAt, spotsOn } from '../ways.ts';
import type { Spots } from '../ways.ts';
import { BLOCK, EAST, STREET, tubeY } from './dims.ts';
import { ACROSS, TRAM_WAYS, TUBES } from './map.ts';

const { cars, gap } = TRAINS.tram;
let end = -gap;
/** The parts of a tram: the middle of each one from the front, and the whole length. */
export const MIDS = cars.map(c => (end += gap + c.long) - c.long / 2), LONG = end;
/** Half the width of a tram, and how high its wire hangs over the rails. */
export const HALF = 1.325, REACH = 3.85;

/** east, west and loop run in the street. north and south are the two tunnels that lie one over the other, and out and home the tunnel across them, to the east and to the west. */
export type LineId = 'east' | 'west' | 'loop' | 'north' | 'south' | 'out' | 'home';
/** The time for one part of a way that only the trams of one line may be in. */
interface Zone { key: 'cross' | 'join'; from: number; upTo: number }
/** One line. stops are the places of its front, each with its seconds. y is the height of its rails. every is the time between two trams. */
export interface Line extends Way, Spots { id: LineId; way: ReturnType<typeof path>; stops: { s: number; wait: number }[]; y: (x: number) => number; every: number; first: number; zones: Zone[]; top: number }

/** A line that runs straight on past both ends, so that a tram comes out of the dark. */
function longer(line: readonly Point[], by = 45): Point[] {
  const on = (a: Point, b: Point): Point => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [b[0] + (b[0] - a[0]) / d * by, b[1] + (b[1] - a[1]) / d * by]; };
  return [on(line[1], line[0]), ...line, on(line[line.length - 2], line[line.length - 1])];
}
/** The length along a way where it comes nearest to a point. */
export function nearestS({ spots }: Pick<Spots, 'spots'>, [x, z]: Point): number {
  let s = 0, d = Infinity;
  for (let i = 0; i < spots.length / 2; i++) { const e = Math.hypot(spots[2 * i] - x, spots[2 * i + 1] - z); if (e < d) { d = e; s = i; } }
  return s;
}
const back = (l: readonly Point[]) => [...l].reverse(), street = () => STREET.road + 0.02, across = () => EAST.rail;
/** Where the front of a tram stands, and its seconds there. The map has the places in the street. Those below lie on the part of each platform that the block shows. */
const PLAN: Record<LineId, { line: readonly Point[]; at: [Point, number][]; y: (x: number) => number; every: number; first: number; top: number }> = {
  east: { line: TRAM_WAYS.east, at: [[[-187.9, -24.8], 22]], y: street, every: 125, first: 70, top: 8.3 },
  west: { line: TRAM_WAYS.west, at: [[[-197.9, 11.8], 22]], y: street, every: 125, first: 30, top: 8.3 },
  loop: { line: TRAM_WAYS.loop, at: [[[-160.5, -32.6], 75]], y: street, every: 210, first: 120, top: 7 },
  north: { line: back(TUBES[0]), at: [[[110, 32.9], 24], [[-211, 29.7], 24]], y: x => tubeY(0, x), every: 100, first: 40, top: 11 },
  south: { line: TUBES[1], at: [[[-163, 28], 24], [[190, 26.5], 24]], y: x => tubeY(1, x), every: 100, first: 55, top: 11 },
  out: { line: ACROSS[0], at: [[[-188.6, -19], 24]], y: across, every: 150, first: 20, top: 11 },
  home: { line: ACROSS[1][0][1] < ACROSS[1][1][1] ? ACROSS[1] : back(ACROSS[1]), at: [[[-196.8, 13], 24]], y: across, every: 150, first: 95, top: 11 },
};
const make = (id: LineId): Line => {
  const { line, at, y, every, first, top } = PLAN[id], on = longer(line, id === 'loop' || id === 'east' || id === 'west' ? 1 : 45), way = path(on), spots = spotsOn(on);
  return { id, way, ...spots, gives: [], stops: at.map(([p, wait]) => ({ s: nearestS(spots, p), wait })), y, every, first, top, zones: [] };
};
export const LINES = Object.fromEntries((Object.keys(PLAN) as LineId[]).map(id => [id, make(id)])) as Record<LineId, Line>;
/** Two ways this near are in each other's way, in metres. */
export const NEAR = 2 * HALF + 0.25;
// The loop crosses the way to the east where it leaves the street, and joins it where it comes back.
{
  const { loop, east } = LINES, far = (s: number) => { const p = nearestS(east, [loop.spots[2 * s], loop.spots[2 * s + 1]]); return { u: p, d: Math.hypot(east.spots[2 * p] - loop.spots[2 * s], east.spots[2 * p + 1] - loop.spots[2 * s + 1]) }; };
  const parts: { from: number; upTo: number }[] = [];
  // Only where the two do not just lie side by side: there they come nearer than this.
  for (let s = 0; s < loop.long; s++) if (far(s).d < 1.6) { const l = parts[parts.length - 1]; if (l && s - l.upTo < 8) l.upTo = s; else parts.push({ from: s, upTo: s }); }
  parts.forEach((p, i) => {
    const key = i ? 'join' : 'cross', upTo = i ? p.from + 14 : p.upTo + 7;
    loop.zones.push({ key, from: p.from - 9, upTo });
    const us = Array.from({ length: Math.min(p.upTo, upTo) - p.from + 1 }, (_, k) => far(p.from + k).u);
    east.zones.push({ key, from: Math.min(...us) - 9, upTo: Math.max(...us) + 7 });
  });
}
/** How a tram moves: slow in a bend. */
const MOVES: Moves = { top: 11, a: 1, b: 1.1, side: 0.9 };
/** Seconds: for the doors to move, and with shut doors before it leaves. */
const DOOR = 2.5, SHUT = 5;
export const POOL = 14;
/** One tram. call counts the stops behind it. next counts its zones behind it. */
export interface Tram extends Body { route: Line; call: number; wait: number; door: number; still: boolean; holds: Zone[]; next: number }

/** Where a point of a tram's middle line stands: at metres behind the front, with its height and the way to the front. */
export interface Spot { x: number; y: number; z: number; dx: number; dy: number; dz: number }
/** Reads a spot between two points of the way that lie half apart. */
function between({ route: { way, y }, s }: Pick<Tram, 'route' | 's'>, mid: number, half: number): Spot {
  const a = way.at(s - mid + half), b = way.at(s - mid - half), ya = y(a.x), yb = y(b.x), d = Math.hypot(a.x - b.x, ya - yb, a.z - b.z) || 1;
  return { x: (a.x + b.x) / 2, y: (ya + yb) / 2, z: (a.z + b.z) / 2, dx: (a.x - b.x) / d, dy: (ya - yb) / d, dz: (a.z - b.z) / d };
}
/** Where part i stands. */
export const placeOf = (a: Pick<Tram, 'route' | 's'>, i: number) => between(a, MIDS[i], cars[i].long * 0.3);
/** Where the joint behind part i stands. */
export const joint = (a: Pick<Tram, 'route' | 's'>, i: number) => between(a, MIDS[i] + cars[i].long / 2 + gap / 2, 1);
/** True while a piece of part i is on the block. */
export function shown(a: Tram, i: number): boolean {
  if (a.out) return false;
  const { x, z } = placeOf(a, i), h = cars[i].long / 2 + 0.5;
  return x > BLOCK.x0 - h && x < BLOCK.x1 + h && z > BLOCK.back - h && z < BLOCK.front + h;
}
export function makeTrams(seed = 23) {
  const next = chance(seed), about = (s: number) => s * (0.8 + 0.4 * next()), ahead: Ahead = { gap: 0, v: 0 }, ids = Object.keys(LINES) as LineId[];
  const all: Tram[] = Array.from({ length: POOL }, () => ({ route: LINES.east, s: 0, v: 0, a: 0, keen: 1, think: 0, long: LONG, out: true, passed: 0, call: 0, wait: 0, door: 0, still: false, holds: [], next: 0 }));
  const due = Object.fromEntries(ids.map(id => [id, LINES[id].first])) as Record<LineId, number>;
  /** All that a tram of this line may meet: those in the street, or those in its own tunnel. */
  const met = (id: LineId) => all.filter(b => !b.out && (LINES[id].y === street ? b.route.y === street : b.route.id === id));
  function put(id: LineId, s: number, v: number): Tram | null {
    const a = all.find(b => b.out);
    if (!a) return null;
    Object.assign(a, { route: LINES[id], s, v, a: 0, out: false, call: 0, wait: 0, door: 0, still: false, holds: [], next: 0 });
    return a;
  }
  /** Sends a tram in when its way is free. Its rear is then still in the dark. */
  function enter(id: LineId): boolean {
    const a = put(id, 0, LINES[id].top * 0.6);
    if (!a) return false;
    look(a, met(id), ahead, { sight: 60, near: NEAR, step: 1.4 });
    a.out = ahead.gap < LONG + 10;
    return !a.out;
  }
  function move(a: Tram, dt: number) {
    const { route } = a, stop = route.stops[a.call];
    a.door = Math.min(1, Math.max(0, a.door + (a.still && a.wait > SHUT ? dt : -dt) / DOOR));
    if (a.holds.length && a.s - LONG > a.holds[0].upTo) a.holds = a.holds.slice(1);
    // A tram asks for the next zone when it comes near. Trams of one line may be in it together.
    const zone = route.zones[a.next], free = !zone || !all.some(b => b !== a && !b.out && b.route !== route && b.holds.some(h => h.key === zone.key));
    if (a.still) {
      // One that stands before a zone keeps its doors open until the zone is free.
      if (a.wait > SHUT || !zone || zone.from - a.s > 6 || free) a.wait -= dt;
      if (a.wait > 0) return;
      a.still = false;
      a.call++;
    }
    if (zone && free && zone.from - a.s < 12 + a.v * a.v && !(stop && !a.still && a.call < route.stops.length && route.stops[a.call].s < zone.from)) { a.holds = [...a.holds, zone]; a.next++; }
    look(a, met(route.id), ahead, { sight: 55, near: NEAR, step: 1.4 });
    const wants = route.zones[a.next], call = route.stops[a.call];
    if (wants) block(ahead, Math.max(0.05, wants.from - a.s + 0.6));
    if (call) block(ahead, Math.max(0.05, call.s + TRAFFIC.gap - a.s));
    if (call && call.s - a.s < 0.6 && a.v < 0.3) { Object.assign(a, { still: true, v: 0, a: 0, wait: about(call.wait) }); return; }
    follow(a, ahead, MOVES, paceAt(route, a.s, route.top, MOVES, a.keen), dt, next);
    if (a.s - LONG > route.long) { a.out = true; a.holds = []; }
  }
  // The place opens with a tram at five of the stops.
  for (const [id, call, wait] of [['loop', 0, 40], ['west', 0, 14], ['north', 0, 18], ['south', 0, 10], ['home', 0, 20]] as const) { const a = put(id, LINES[id].stops[call].s, 0)!; a.call = call; a.still = true; a.wait = wait; a.door = 1; a.next = a.route.zones.filter(z => z.upTo < a.s).length; }
  const api = {
    all,
    /** How often the trams come, 0 to 1. */
    busy: 1,
    /** Moves the trams on by dt seconds. */
    step(dt: number) {
      for (const id of ids) if ((due[id] -= dt * Math.max(0.2, api.busy)) < 0) due[id] = enter(id) ? about(LINES[id].every) : 3;
      for (const a of all) if (!a.out) move(a, dt);
    },
  };
  return api;
}
