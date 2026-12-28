// The traffic on the whole street: each lane is a ring, so who leaves at one end comes in at the other. Pure: no three.js here.
import { chance, follow } from '../../../shared/trafficsim.js';
import type { Ahead, Driver } from '../../../shared/trafficsim.js';
import type { BusKind, CarKind } from '../../../shared/vehicles/sizes.js';
import { LONG } from '../../../shared/vehicles/sizes.js';
import { MOVES } from '../moves.ts';
import { BLOCK, LANES, MORE } from './dims.ts';

/** Each kind of car, the common ones more than once. */
const MIX = ['sedan', 'hatch', 'small', 'suv', 'suv', 'estate', 'van', 'pickup', 'evhatch', 'sedan', 'small'] as const satisfies readonly CarKind[];
export const KINDS = [...new Set(MIX)];
/** The lanes: their z, and 1 to the north or -1 to the south. */
export const WAYS = [{ z: LANES.inner, dir: 1 }, { z: LANES.outer, dir: 1 }, { z: -LANES.inner, dir: -1 }, { z: -LANES.outer, dir: -1 }] as const;
/** The way round one lane. Its two ends lie past the block, where the traffic has faded out. */
export const ROUND = BLOCK.x1 - BLOCK.x0 + 2 * MORE;
/** The bus stops, as metres along a lane. */
export const STOPS = [0.12, 0.33, 0.55, 0.76, 0.93].map(k => MORE + k * (BLOCK.x1 - BLOCK.x0));
/** One on the road. s is its front bumper, along its lane. */
export interface Vehicle extends Driver { kind: CarKind | BusKind; lane: number; paint: number; path: string; stop: number; rest: number; out: boolean }

const TOP = 11.5, REST = 11;
/** Makes the traffic. cars is how many drive on the whole street. */
export function makeTraffic(seed: number, cars: number) {
  const rnd = chance(seed), all: Vehicle[] = [], ahead: Ahead = { gap: 0, v: 0 };
  const add = (kind: Vehicle['kind'], lane: number, s: number) => all.push({ kind, lane, s, v: 8, a: 0, keen: 0.9 + 0.2 * rnd(), think: 0, long: LONG[kind], paint: rnd(), path: '', stop: 0, rest: 0, out: false });
  // One trolleybus each way, in the outer lanes.
  add('trolleyBendy', 1, ROUND * 0.13);
  add('trolleyBendy', 3, ROUND * 0.6);
  for (const lane of [0, 1, 2, 3]) {
    const n = Math.round(cars / 4), free = ROUND / n;
    for (let i = 0; i < n; i++) {
      const s = (i + 0.2 + 0.6 * rnd()) * free;
      if (all.every(b => b.lane !== lane || Math.abs(b.s - s) > 26)) add(MIX[Math.floor(rnd() * MIX.length)], lane, s);
    }
  }
  const lanes = WAYS.map((_, k) => all.filter(a => a.lane === k).sort((a, b) => a.s - b.s));
  for (const l of lanes) for (const a of l) a.stop = Math.max(0, STOPS.findIndex(s => s > a.s));
  /** Moves all on by dt seconds. */
  function step(dt: number) {
    for (const l of lanes) l.forEach((a, i) => {
      const b = l[(i + 1) % l.length], bus = a.kind === 'trolleyBendy';
      ahead.gap = a === b ? 1e3 : (b.s - b.long - a.s + 2 * ROUND) % ROUND;
      ahead.v = b.v;
      if (bus) {
        const d = (STOPS[a.stop] - a.s + ROUND) % ROUND;
        if (a.rest > 0) { a.rest -= dt; ahead.gap = 0.1; ahead.v = 0; if (a.rest <= 0) a.stop = (a.stop + 1) % STOPS.length; }
        else if (d < 0.6 || d > ROUND - 2 || a.v < 0.05 && d < 4) a.rest = REST;
        else if (d + 2 < ahead.gap) { ahead.gap = d + 2; ahead.v = 0; }
      }
      follow(a, ahead, MOVES[a.kind as keyof typeof MOVES], TOP * a.keen, dt, rnd);
      if (a.s >= ROUND) a.s -= ROUND;
    });
  }
  return { all, lanes, step };
}
/** Where a point of a vehicle lies, behind metres back from its front bumper. */
export function spot(a: Pick<Vehicle, 'lane' | 's'>, behind: number): { x: number; z: number; dir: 1 | -1 } {
  const { z, dir } = WAYS[a.lane], s = a.s - behind - MORE;
  return { x: dir > 0 ? BLOCK.x0 + s : BLOCK.x1 - s, z, dir };
}
