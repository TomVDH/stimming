// The crossings: over the slanted road, over the lanes of the bus station, and over two streets. Buses and cars let people go. Pure: no three.js here.
// Where they lie is a guess, but for the four over the streets, which are on the map.
import { block } from '../../../shared/trafficsim.js';
import type { Ahead } from '../../../shared/trafficsim.js';
import { BEHIND } from '../../../shared/diorama/crowd.js';
import type { Way } from '../../../shared/diorama/crowd.js';
import { lengthOver } from '../../../shared/diorama/routes.js';
import type { Crossing } from '../../../shared/diorama/routes.js';
import { nearest } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BUSES, SLANT_AT, stops, STREET } from './dims.ts';

/** The floors that people walk on. hall holds the square too, and yard the ground from the slanted road round to the front of the bus station.
 * A platform is p and its number from the city side, and a stop of a bus is s and its number from the left. */
export type FloorId = 'hall' | 'yard' | 'bikes' | 'isle' | 'town' | 'west' | `p${number}` | `s${number}`;
const { x: PX, z: PZ, dx: DX, dz: DZ } = SLANT_AT, HALF = 1.3;
/** A point beside the slanted road at height z, off metres to the right of the way down. */
const beside = (z: number, off: number): Point => { const t = (z - PZ) / DZ; return [PX + t * DX - off * DZ, z + off * DX]; };
/** The point of a stop at s metres from its middle to its upper end. */
const onStop = (i: number, s: number): Point => { const [x, z] = stops()[i]; return [x + s * Math.cos(BUSES.turn), z + s * Math.sin(BUSES.turn)]; };
const [TOP, FRONT] = BUSES.lane, END = 6.7;
type Zebra = Crossing<FloorId>;
/** The stops with a crossing to the station. Before the ones between them buses turn, so people reach those along the front. */
export const NEAR = [0, 1, 2, 3, 4, 5, 6, 7, 15, 16], ROUND = [7, 8, 9, 10, 11, 12, 13, 14];
export const ZEBRAS: Zebra[] = [
  // Over the slanted road and the cycle path beside it.
  ...[-6, 34].map((z): Zebra => ({ a: beside(z, -3.5 - BEHIND), b: beside(z, 5.5 + BEHIND), half: HALF, ends: ['hall', 'yard'] })),
  ...NEAR.map((i): Zebra => { const b = onStop(i, END); return { a: [b[0], TOP - BEHIND - 0.1], b, half: 1, ends: [i > 9 ? 'hall' : 'yard', `s${i}`] }; }),
  ...ROUND.map((i): Zebra => { const a = onStop(i, -END); return { a, b: [a[0], FRONT + BEHIND], half: 1, ends: [`s${i}`, 'yard'] }; }),
  // Over the station street, and on over the street to the town. These four are on the map.
  { a: [-28, -84.1], b: [-28, -93.2], half: 1.6, ends: ['hall', 'isle'] },
  { a: [-25.9, -104.8], b: [-32.1, -110.6], half: 1.6, ends: ['isle', 'town'] },
  // Over the two streets by the monument.
  { a: [-83.4, -78.1], b: [-83.4, -86.9], half: 1.6, ends: ['hall', 'town'] },
  { a: [-84.3, -91.8], b: [-89, -99], half: 1.6, ends: ['town', 'west'] },
];
/** A part of a way that lies on crossing i. A front stops before at, and a rear is clear at past. */
export interface Part { i: number; at: number; past: number }
/** The crossings on a way, the first one first. spots has a point for each metre, and wide is half the vehicle's width. */
export function partsOf(spots: Float32Array, wide = 1.3): Part[] {
  return ZEBRAS.flatMap(({ a, b, half }, i): Part[] => {
    // The ends of the line lie behind the kerbs.
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), k = BEHIND / long, line: Point[] = [[a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], [b[0] + (a[0] - b[0]) * k, b[1] + (a[1] - b[1]) * k]], out: Part[] = [];
    for (let s = 0; 2 * s < spots.length; s++) {
      if (nearest(line, [spots[2 * s], spots[2 * s + 1]]).d > half + wide) continue;
      const last = out[out.length - 1];
      // A way that comes back crosses twice.
      if (last && s - last.past < 4) last.past = s + 1; else out.push({ i, at: s - 0.6, past: s + 1 });
    }
    return out;
  }).sort((p, q) => p.at - q.at);
}

/** One who drives over crossings. */
export interface Rolls { s: number; v: number; long: number; out: boolean; parts: readonly Part[]; still?: boolean }
/** A crossing now. since counts the seconds that somebody asks, kept those that a vehicle waits for the people, and rest those until the vehicles let people go again.
 * full is true while a vehicle stands or drives on it, and halts while the vehicles let people go. */
export interface Walk extends Way { since: number; kept: number; rest: number; full: boolean; halts: boolean }
/** People look for a gap of GAP seconds. After PATIENCE seconds the vehicles that can stop let them go, and after KEPT seconds the people let a vehicle go.
 * Then the vehicles have REST seconds. */
const GAP = 3, PATIENCE = 25, KEPT = 12, REST = 30, BRAKE = 2;
/** Metres that a vehicle needs to stop with ease. */
const ease = (v: number) => v * v / (2 * BRAKE) + 1.5;
export const makeWalks = (): Walk[] => ZEBRAS.map(() => ({ on: 0, asks: false, go: false, tram: Infinity, since: 0, kept: 0, rest: 0, full: false, halts: false }));
/** Says for each crossing whether people may go. all are those who drive there. */
export function lookOut(walks: Walk[], all: readonly Rolls[], dt: number) {
  for (const w of walks) {
    w.since = w.asks ? w.since + dt : 0;
    w.rest -= dt;
    if (w.halts && (w.kept > KEPT || !w.asks && !w.on)) w.rest = REST;
    w.halts = w.rest <= 0 && !w.full && w.since > PATIENCE || w.halts && w.rest <= 0;
    w.go = true;
    w.full = false;
  }
  const kept = new Set<number>();
  for (const a of all) {
    if (a.out) continue;
    for (const { i, at, past } of a.parts) {
      const d = at - a.s, w = walks[i];
      if (d > 45 || a.s - a.long > past) continue;
      if (d < 0.2) { w.go = false; w.full = true; continue; }
      // One that stands at its stop goes nowhere yet.
      if (a.still) continue;
      if (a.v < 0.3 && d < 4) kept.add(i);
      if (d < (w.halts ? ease(a.v) : Math.max(ease(a.v), a.v * GAP, a.v < 0.3 ? 0 : 6))) w.go = false;
    }
  }
  walks.forEach((w, i) => { w.kept = kept.has(i) && (w.on > 0 || w.halts) ? w.kept + dt : 0; if (w.kept > KEPT) w.go = false; });
}
/** A driver stops before a crossing with people on it, and for those who wait long. */
export function heed({ s, v, parts }: Rolls, walks: readonly Walk[], ahead: Ahead) {
  for (const { i, at } of parts) {
    const d = at - s, w = walks[i];
    if (!w || d < 0 || d > 40) continue;
    if (w.on > 0 || w.halts && d > ease(v) - 1) block(ahead, d + 0.6);
  }
}
/** The height of the paint on a road. */
export const PAINT = STREET.road + 0.03;
/** The two ends of the paint on a crossing: from kerb to kerb, and not on a cycle path. */
export function paintOf(i: number): [Point, Point] {
  const { a, b } = ZEBRAS[i], long = lengthOver(ZEBRAS[i]), at = (s: number): Point => [a[0] + (b[0] - a[0]) * s / long, a[1] + (b[1] - a[1]) * s / long];
  return [at(BEHIND + 0.2), at(i < 2 ? BEHIND + 6.8 : long - BEHIND - 0.2)];
}
