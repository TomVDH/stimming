// The ground: the soil with the metro station cut out of it, and the streets by their surface, with kerbs and lane lines.
import { beside, fine, nearest, within } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import type { Tone } from '../../../../shared/diorama/parts.js';
import { BASE, BLOCK, HALL, HALLS, holeOver, METRO_WAYS, railOf, ROOM, STAIRS, STREET, TUNNEL } from '../dims.ts';
import { ROADS, STREETS } from '../map.ts';
import type { Surface } from '../map.ts';
import { ZEBRAS } from '../zebras.ts';
import { rgb } from './front.ts';
import { band, body, PARTS } from './grey.ts';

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
/** The pavements have grey tiles, the squares warmer ones, and the trams run in worn concrete. */
const GREY = rgb(0.86, 0.93, 1.05);
/** The tone, the height and the tint of each surface. */
export const LOOK: Record<Surface, [tone: Tone, high: number, tint?: ReturnType<typeof rgb>]> = { road: ['road', STREET.road], tram: ['road', STREET.road, rgb(1.6, 1.52, 1.42)], walk: ['floor', STREET.walk, GREY], square: ['floor', STREET.walk], island: ['floor', STREET.walk, GREY] };
const DRIVEN = STREETS.filter(s => s.kind === 'road' || s.kind === 'tram'), onRoad = (p: Point) => DRIVEN.some(s => within(p, s.line));
/** Lays a kerb of stone where a pavement meets a road. */
function kerbs(line: readonly Point[]) {
  line.forEach((b, i) => {
    const a = line[(i || line.length) - 1], m: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (long > 0.15 && [0.35, -0.35].some(d => onRoad(beside([a, b], d).reduce((s, p): Point => [s[0] + p[0] / 2, s[1] + p[1] / 2], [0, 0] as Point))) && m[0] > x0 && m[0] < x1 && m[1] > back && m[1] < front) band('curb', [a, b], -0.09, 0.09, -0.02, STREET.walk + 0.012, false);
  });
}
/** Paints the lines between two lanes: strokes of 2 m where the road has room for a lane on each side. */
function lanes() {
  const high = STREET.road + 0.03;
  for (const { line, both } of ROADS) for (const off of both ? [0] : [-1.75, 1.75]) {
    const way = fine(beside(line, off), 1);
    for (let i = 0; i + 2 < way.length; i += 5) {
      const [a, b] = [way[i], way[i + 2]], free = [a, b].every(p => p[0] > x0 && p[0] < x1 && p[1] > back && p[1] < front && ZEBRAS.every(z => nearest([[...z.a], [...z.b]], p).d > z.half + 2));
      // No line runs over a junction, where another street comes near or leaves.
      if (ROADS.some(r => r.line !== line && Math.min(nearest(r.line, a).d, nearest(r.line, b).d) < 7 && Math.abs(nearest(r.line, a).d - nearest(r.line, b).d) > 0.4)) continue;
      if (free && beside([a, b], 2.6).concat(beside([a, b], -2.6)).every(onRoad)) band('paint', [a, b], -0.07, 0.07, high - 0.05, high, false);
    }
  }
}
/** Builds the streets. The roads run on past the block. */
export function streets() {
  const { a, b, c, d } = STAIR, hole: Point[] = [[a, c], [b, c], [b, d], [a, d]];
  for (const { kind, line, holes = [] } of STREETS) {
    const [tone, high, tint] = LOOK[kind], cut = hole.every(p => within(p, line)) ? [...holes, hole] : holes;
    body(tone, line, kind === 'road' || kind === 'tram' ? -0.5 : -0.02, high, [], cut, tint);
    if (kind !== 'road' && kind !== 'tram') for (const l of [line, ...holes]) kerbs(l);
  }
  lanes();
}
