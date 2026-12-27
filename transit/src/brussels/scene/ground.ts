// The ground: the soil with the metro station cut out of it, the streets by their surface, and the buildings.
import { within } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { strips } from '../../shapes.ts';
import type { Tone } from '../../../../shared/diorama/parts.js';
import { BASE, BLOCK, HALL, HALLS, holeOver, METRO_WAYS, railOf, ROOM, STAIRS, STREET, TUNNEL } from '../dims.ts';
import { BUILDINGS, STREETS } from '../map.ts';
import type { Surface } from '../map.ts';
import { body, PARTS } from './grey.ts';

const { x0, x1, back, front } = BLOCK, STAIR = holeOver(STAIRS.street);
/** Builds the soil in layers: the street's slab, the ticket hall's depth, the station's room, and what lies under it. */
export function soil() {
  const pit = railOf('lower') - 0.5, room = { a: ROOM.x0, b: ROOM.x1, c: ROOM.north, d: front + 1 };
  PARTS.slab('slab', x0, x1, STREET.under, 0, back, front, [STAIR]);
  PARTS.slab('soil', x0, x1, HALL - ROOM.slab, STREET.under, back, front, HALLS);
  // The four tunnels go into the soil behind the station, two and two over each other.
  const { upperMetro: a, lowerTram: b, upperTram: c, lowerMetro: d } = METRO_WAYS, tunnels = [[a, b], [c, d]].map(pair => { const xs = pair.map(line => line[1][0]); return { a: Math.min(...xs) - 2.2, b: Math.max(...xs) + 2.2, c: TUNNEL + 4, d: ROOM.north }; });
  PARTS.slab('soil', x0, x1, pit, HALL - ROOM.slab, back, front, [room, ...tunnels]);
  PARTS.box('soil', x0, x1, BASE, pit, back, front);
}
const LOOK: Record<Surface, [tone: Tone, high: number]> = { road: ['road', STREET.road], tram: ['bed', STREET.road], walk: ['pale', STREET.walk], square: ['floor', STREET.walk], island: ['floor', STREET.walk] };
/** Builds the streets. The roads run on past the block. */
export function streets() {
  const { a, b, c, d } = STAIR, hole: Point[] = [[a, c], [b, c], [b, d], [a, d]];
  for (const { kind, line, holes = [] } of STREETS) {
    const [tone, high] = LOOK[kind], cut = hole.every(p => within(p, line)) ? [...holes, hole] : holes;
    body(tone, line, kind === 'road' || kind === 'tram' ? -0.5 : -0.02, high, [], cut);
  }
}
/** Builds the buildings: each roof with its walls down to the street. What stands at the back sinks when it is in the way, and so do the houses on the right. */
export function buildings() {
  for (const { part, top: [a, b, c], line } of BUILDINGS) {
    const high = (x: number, z: number) => a + b * x + c * z, stays = part === 'station';
    // A building that sinks stays out of the distance field, or it leaves a black shade where it stood.
    const add = () => body(part === 'tower' && a > 100 ? 'zinc' : 'pale', line, -0.05, high, stays ? strips(line, 0, Math.min(...line.map(p => high(...p))) - 0.3, 4) : []);
    if (stays) add(); else PARTS.into(part === 'house' && line[0][0] > 150 ? 'right' : 'back', add);
  }
}
