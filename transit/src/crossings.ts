// Zebra crossings for any place on a map: which ways of vehicles lie on them, who may go now, and where the paint lies. Pure: no three.js here.
import { block } from '../../shared/trafficsim.js';
import type { Ahead } from '../../shared/trafficsim.js';
import { BEHIND } from '../../shared/diorama/crowd.js';
import type { Way } from '../../shared/diorama/crowd.js';
import { lengthOver } from '../../shared/diorama/routes.js';
import type { Crossing } from '../../shared/diorama/routes.js';
import { nearest } from './lines.ts';
import type { Point } from './lines.ts';

/** A part of a way that lies on crossing i. A front stops before at, and a rear is clear at past. */
export interface Part { i: number; at: number; past: number }
/** People walk behind a vehicle that is this far past the edge of the crossing. */
const REAR = 1;
/** The crossings on a way, the first one first. spots has a point for each metre, and wide is half the vehicle's width. */
export function partsOf(zebras: readonly Crossing[], spots: Float32Array, wide = 1.3): Part[] {
  return zebras.flatMap(({ a, b, half }, i): Part[] => {
    // The ends of the line lie behind the kerbs.
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), k = BEHIND / long, line: Point[] = [[a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], [b[0] + (a[0] - b[0]) * k, b[1] + (a[1] - b[1]) * k]], out: Part[] = [];
    for (let s = 0; 2 * s < spots.length; s++) {
      const { d } = nearest(line, [spots[2 * s], spots[2 * s + 1]]);
      if (d > half + wide) continue;
      const last = out[out.length - 1];
      // A way that comes back crosses twice.
      if (!last || s - last.past > 5) out.push({ i, at: s - 0.6, past: s }); else if (d < half + REAR) last.past = s;
    }
    return out;
  }).sort((p, q) => p.at - q.at);
}

/** One who drives over crossings. still is true at a stop. rail: a tram, which goes first, but not while people walk on its tracks.
 * leaves: a bus with shut doors at its stop waits for a free lane, or starts. People let it start. */
export interface Rolls { s: number; v: number; long: number; out: boolean; parts: readonly Part[]; still?: boolean; rail?: boolean; leaves?: 'waits' | 'starts' | null }
/** A crossing now. since counts the seconds that somebody asks, kept those that a vehicle waits for the people, and rest those until the vehicles let people go again.
 * full is true while a vehicle stands or drives on it, and halts while the vehicles let people go. turn counts down the seconds that a vehicle has to start, once the people let it go. */
export interface Walk extends Way { since: number; kept: number; rest: number; turn: number; full: boolean; halts: boolean }
/** People look for a gap of gap seconds. After patience seconds the vehicles that can stop let them go, and after kept seconds the people let a vehicle go.
 * Then the vehicles have rest seconds. */
export interface Times { gap: number; patience: number; kept: number; rest: number }
export const TIMES: Times = { gap: 3, patience: 25, kept: 8, rest: 30 };
const BRAKE = 2, SLOW = 3;
/** One slower than this stands. People walk before it, from this many metres before the line on: heed() keeps it there. */
const STANDS = 0.3, LINE = 0.5;
/** The seconds that a vehicle has to start. One that still stands then is held by others, so people go again. */
const START = 4;
/** Metres that a vehicle needs to stop with ease. */
const ease = (v: number) => v * v / (2 * BRAKE) + 1.5;
export const makeWalks = (count: number): Walk[] => Array.from({ length: count }, () => ({ on: 0, asks: false, go: false, tram: Infinity, since: 0, kept: 0, rest: 0, turn: 0, full: false, halts: false }));
/** Says for each crossing whether people may go. all are those who drive there. */
export function lookOut(walks: readonly Walk[], all: readonly Rolls[], dt: number, { gap, patience, kept: most, rest }: Times = TIMES) {
  for (const w of walks) {
    w.since = w.asks ? w.since + dt : 0;
    w.rest -= dt;
    if (!w.on) w.turn -= dt;
    if (w.halts && (w.kept > most || !w.asks && !w.on)) w.rest = rest;
    w.halts = w.rest <= 0 && !w.full && w.since > patience || w.halts && w.rest <= 0;
    w.go = true;
    w.full = false;
    w.tram = Infinity;
  }
  const kept = new Set<number>();
  for (const a of all) {
    if (a.out) continue;
    for (const { i, at, past } of a.parts) {
      const d = at - a.s, w = walks[i];
      if (d > (a.rail ? 120 : 45) || a.s - a.long > past) continue;
      if (d < 0.2) { w.go = false; w.full = true; continue; }
      // One that stands at its stop goes nowhere yet.
      if (a.still || a.leaves === 'waits') continue;
      if (a.leaves === 'starts') { if (d < 4) { w.go = w.halts = false; } continue; }
      // A tram that starts gains 1 m/s each second.
      if (a.rail) { w.tram = Math.min(w.tram, a.v > SLOW ? d / a.v : Math.sqrt(2 * d)); continue; }
      if (a.v < STANDS) { if (d < 4) kept.add(i); if (d < LINE || d < 4 && w.turn > 0) w.go = false; continue; }
      if (d < (w.halts ? ease(a.v) : Math.max(ease(a.v), a.v * gap, 6))) w.go = false;
    }
  }
  walks.forEach((w, i) => { w.kept = kept.has(i) && (w.on > 0 || w.halts) ? w.kept + dt : 0; if (w.kept > most) { w.go = false; w.turn = START; } });
}
/** A driver stops before a crossing with people on it, and for those who wait long. Nobody stops on a crossing in a queue. A tram stops only for people on its tracks. */
export function heed({ s, v, long, parts, rail }: Rolls, walks: readonly Walk[], ahead: Ahead) {
  const { gap, v: pace } = ahead;
  for (const { i, at, past } of parts) {
    const d = at - s, w = walks[i];
    if (!w || d < 0 || d > 40) continue;
    if (w.on > 0 || !rail && pace < 1 && gap > d && gap < past - s + long + 1.5 || !rail && w.halts && d > ease(v) - 1) block(ahead, d + 0.6);
  }
}
/** The two ends of the paint on a crossing, from kerb to kerb. */
export function paintOf(zebra: Crossing): [Point, Point] {
  const { a, b } = zebra, long = lengthOver(zebra), at = (s: number): Point => [a[0] + (b[0] - a[0]) * s / long, a[1] + (b[1] - a[1]) * s / long];
  return [at(BEHIND + 0.2), at(long - BEHIND - 0.2)];
}
