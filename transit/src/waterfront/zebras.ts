// The three crossings at Cordova Street and Seymour Street, as on the map: who walks where, and which lanes lie on them. Pure: no three.js here.
import { BEHIND } from '../../../shared/diorama/crowd.js';
import type { Crossing } from '../../../shared/diorama/routes.js';
import { partsOf } from '../crossings.ts';
import type { Part } from '../crossings.ts';
import { nearest, path } from '../lines.ts';
import type { Point } from '../lines.ts';
import { CORDOVA, HALF, IDS, LANES, OVER, SEYMOUR, ZEBRA } from './lanes.ts';
import type { LaneId } from './lanes.ts';

/** The pavements: before the station, and across Cordova Street on both sides of Seymour Street. */
export type Side = 'station' | 'towers' | 'corner';
/** The kerbs are round there, so the pavement begins a little later. */
const ROUNDS = 0.3;
/** Each crossing, from its first floor to its second one. */
const ENDS: [Side, Side][] = [['station', 'towers'], ['station', 'corner'], ['towers', 'corner']];
export const ZEBRAS: Crossing<Side>[] = OVER.map(({ at, street }, i) => {
  // It lies square to its street. Cordova Street runs to the east, and Seymour Street to the station.
  const line = street === 'cordova' ? CORDOVA : SEYMOUR, { turn } = path(line).at(nearest(line, at).s), far = HALF[street] + BEHIND + ROUNDS, end = (s: number): Point => [at[0] - Math.sin(turn) * s, at[1] + Math.cos(turn) * s];
  return { a: end(-far), b: end(far), half: ZEBRA, ends: ENDS[i], dip: -0.08 };
});
/** The crossings on each lane, the first one first. */
export const PARTS = Object.fromEntries(IDS.map(id => [id, partsOf(ZEBRAS, LANES[id].spots, 1)])) as Record<LaneId, Part[]>;
