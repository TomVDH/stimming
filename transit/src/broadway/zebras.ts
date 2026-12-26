// The four crossings at the corner: who walks where, and which ways of the cars lie on them. Pure: no three.js here.
import { BEHIND } from '../../../shared/diorama/crowd.js';
import type { Crossing } from '../../../shared/diorama/routes.js';
import { HALF, IDS, KERB, pose, square, WAYS, ZEBRA } from './lanes.ts';
import type { Group, WayId } from './lanes.ts';

/** The four corners of the street. The station has the one between the Drive and the trench, to the north-east on the real map. */
export type Corner = 'station' | 'shops' | 'south' | 'market';
/** The part of a way on a crossing. A front stops before at; a rear is clear at past. */
export interface Part { id: WayId; at: number; past: number }
/** A crossing. People walk while group has green: the cars of that group drive beside them. */
export interface Zebra extends Crossing<Corner> { group: Group; parts: Part[] }

const { drive, broadway, bend } = KERB;
/** The kerb is round at a corner: how far it lies past the straight kerb, at d metres past the other street's kerb. */
const past = (d: number) => d >= bend ? 0 : bend - Math.sqrt(bend * bend - (bend - d) ** 2);
function zebra(arm: keyof typeof ZEBRA, ends: [Corner, Corner]): Zebra {
  // Over Broadway for the west and the east arm, and over the Drive for the other two. m is its middle on the arm.
  const wide = arm === 'west' || arm === 'east', m = ZEBRA[arm] * (arm === 'west' || arm === 'north' ? -1 : 1);
  const kerb = wide ? broadway + past(ZEBRA[arm] - drive) : drive + past(ZEBRA[arm] - broadway), at = (d: number) => wide ? square(m, d) : square(d, m);
  const [p, q] = [at(-1), at(1)], u = [(q[0] - p[0]) / 2, (q[1] - p[1]) / 2], mid = at(0), pt = { x: 0, z: 0, dx: 1, dz: 0 };
  const parts = IDS.flatMap((id): Part[] => {
    let from = Infinity, upTo = 0;
    for (let s = WAYS[id].line - 2; s < WAYS[id].clear + 4; s += 0.1) {
      pose(id, s, pt);
      const x = pt.x - mid[0], z = pt.z - mid[1], along = x * u[0] + z * u[1], over = x * u[1] - z * u[0];
      if (Math.abs(over) < HALF && Math.abs(along) < kerb) { from = Math.min(from, s); upTo = s; }
    }
    return upTo ? [{ id, at: from, past: upTo }] : [];
  });
  return { a: at(-kerb - BEHIND), b: at(kerb + BEHIND), half: HALF, ends, dip: -0.05, group: wide ? 'drive' : 'broadway', parts };
}
export const ZEBRAS: Zebra[] = [zebra('west', ['shops', 'south']), zebra('east', ['station', 'market']), zebra('north', ['shops', 'station']), zebra('south', ['south', 'market'])];
/** The crossings on each way, the first one first. beside is true where the people have green together with the cars. */
export const OVER = Object.fromEntries(IDS.map(id => [id, ZEBRAS.flatMap((c, i) => c.parts.filter(p => p.id === id).map(p => ({ i, at: p.at, past: p.past, beside: c.group === WAYS[id].group }))).sort((a, b) => a.at - b.at)])) as Record<WayId, { i: number; at: number; past: number; beside: boolean }[]>;
