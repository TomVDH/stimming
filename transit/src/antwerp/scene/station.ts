// The station's floors under the train hall: the deck with six tracks, the street floor with its shops, and the two floors with tracks below.
import type { Point } from '../../lines.ts';
import { fine } from '../../lines.ts';
import { strips } from '../../shapes.ts';
import { ARCHES, BLOCK, clear, FLIGHTS, FLOOR, HALFWAY, HALL, holesAt, LANDING, LEVELS, LIFTS, ROOMS, SHOPS, STREET, VOID } from '../dims.ts';
import type { Hole } from '../../../../shared/diorama/flights.js';
import { CROSSING, PLATFORMS, TRACKS } from '../map.ts';
import { band, body, column, PARTS } from './grey.ts';
import { rails as lay } from './metro.ts';

const { x1 } = BLOCK, { up, low, deep } = LEVELS;
/** A rail with glass round an opening. */
function guard({ a, b, c, d }: Hole, y: number) {
  PARTS.into('pane', () => { for (const [p, q] of [[[a, c], [b, c]], [[a, d], [b, d]], [[a, c], [a, d]], [[b, c], [b, d]]] as [Point, Point][]) band('glass', [p, q], -0.03, 0.03, y, y + 1.1, false); });
}
/** Builds each floor with its opening. */
export function floors() {
  const deck: Point[] = [[HALL.x0, 24.4], [178, 25.3], [212, 22.2], [x1, 19.7], [x1, -43], [212, -43.8], [HALL.x0, -45]], under = up.bed - up.slab;
  const holes = [VOID.up, ...holesAt(FLOOR[1], VOID.up)], loop = ({ a, b, c, d }: Hole): Point[] => [[a, c], [b, c], [b, d], [a, d]];
  // The field knows the deck as boxes round its openings.
  type Box = ReturnType<typeof strips>[number];
  const boxes = strips(deck, under, up.bed, 4).flatMap(({ lo, hi }): Box[] => {
    const m = (lo[0] + hi[0]) / 2, out: Box[] = [];
    let z = lo[2];
    for (const h of holes.filter(h => h.a < m && h.b > m).sort((p, q) => p.c - q.c)) { out.push({ lo: [lo[0], lo[1], z], hi: [hi[0], hi[1], h.c] }); z = h.d; }
    return [...out, { lo: [lo[0], lo[1], z], hi }];
  });
  body('floor', deck, under, up.bed, boxes, holes.map(loop));
  body('bed', deck, up.bed, up.bed + 0.03, [], holes.map(loop));
  // The wide floor before the heads of the tracks lies as high as the platforms.
  PARTS.slab('floor', HALL.x0, 64.6, up.bed, up.platform, -44.9, 24.3, [VOID.up, ...holesAt(FLOOR[1], VOID.up)]);
  // The street floor. It is new only over the rooms below; past them the street's own slab goes on.
  PARTS.slab('floor', ROOMS.low.a, x1, -0.9, 0, ROOMS.low.c, ROOMS.low.d, [VOID.street, ...holesAt(0, VOID.street)]);
  PARTS.slab('floor', HALL.x0, x1, 0, STREET.walk / 2, -41.5, 17, [VOID.street, ...holesAt(0, VOID.street)]);
  // One floor down, with the lowest tracks in its opening.
  const own = holesAt(FLOOR['-1'], VOID.low);
  PARTS.slab('floor', ROOMS.low.a, x1, low.bed - low.slab, low.bed, ROOMS.low.c, ROOMS.low.d, [VOID.low, ...own]);
  PARTS.slab('floor', ROOMS.low.a, 84, low.bed, low.platform, ROOMS.low.c, ROOMS.low.d, []);
  PARTS.slab('floor', 84, VOID.low.a, low.bed, low.platform, -20, 0.6, own);
  PARTS.box('floor', ROOMS.throat.a, x1, deep.bed - deep.slab, deep.bed, ROOMS.throat.c, ROOMS.throat.d);
  PARTS.box('floor', ROOMS.deep.a, x1, deep.bed - deep.slab, deep.bed, ROOMS.deep.c, ROOMS.deep.d);
  PARTS.box('floor', ROOMS.tunnel.a + 1, ROOMS.tunnel.b, deep.bed - deep.slab, deep.bed, ROOMS.tunnel.c, ROOMS.tunnel.d);
  // The two half floors.
  PARTS.box('floor', LANDING.a, LANDING.b, FLOOR['-0.5'] - 0.4, FLOOR['-0.5'], LANDING.c, LANDING.d);
  PARTS.slab('floor', HALFWAY.a, HALFWAY.b, FLOOR['-1.5'] - 0.5, FLOOR['-1.5'], HALFWAY.c, HALFWAY.d, holesAt(FLOOR['-1.5'], { a: 0, b: 0, c: 0, d: 0 }));
  guard(VOID.up, up.bed); guard(VOID.street, 0); guard(VOID.low, low.platform);
  // Brick walls close the lower tracks off from the opening. They have a tall window every 6 m on both floors.
  // They stand on the opening's side of its edge, clear of the trains.
  for (const z of [VOID.low.c + 0.3, VOID.low.d - 0.3]) {
    for (let x = VOID.low.a; x < VOID.low.b; x += 6) PARTS.box('brick', x, x + 2.6, deep.bed, -0.9, z - 0.3, z + 0.3);
    for (const [a, b] of [[-2.6, -0.9], [-10.6, low.platform + 0.2]]) PARTS.box('brick', VOID.low.a, VOID.low.b, a, b, z - 0.3, z + 0.3);
  }
}
/** Lays the rails of all three levels. */
export function rails() {
  for (const { level, line } of TRACKS) {
    lay(fine(line, 12), LEVELS[level].rail);
    if (level === 'deep') continue;
    // Buffers stand at the head of each track that ends here: a beam on two posts, with two round pads.
    const [x, z] = line[0], y = LEVELS[level].rail;
    PARTS.box('steel', x + 0.2, x + 0.6, y + 0.75, y + 1.3, z - 1.25, z + 1.25);
    for (const s of [-1, 1]) {
      PARTS.prism('steel', [[x - 0.9, y - 0.2], [x + 1, y - 0.2], [x + 0.5, y + 0.8], [x + 0.3, y + 0.8]], 'z', z + s * 0.75 - 0.1, z + s * 0.75 + 0.1);
      PARTS.box('black', x + 0.6, x + 1, y + 0.85, y + 1.2, z + s * 0.87 - 0.2, z + s * 0.87 + 0.2);
    }
  }
  for (const line of CROSSING) lay(fine(line, 12), deep.rail);
  // A wall parts the two tracks of the tunnel, north of the crossing.
  const [a, b] = [22, 23].map(n => TRACKS.find(t => t.track === n)!.line), mid = a.filter(p => p[0] <= CROSSING[0][0][0]).map((p): Point => { const q = b.reduce((m, r) => Math.abs(r[0] - p[0]) < Math.abs(m[0] - p[0]) ? r : m); return [p[0], (p[1] + q[1]) / 2]; });
  band('wall', mid, -0.4, 0.4, deep.bed, ROOMS.tunnel.high);
}
/** Builds the platforms, each with a pale edge along its tracks. */
export function platforms() {
  for (const { level, line } of PLATFORMS) {
    const { bed, platform } = LEVELS[level], loop = holesAt(platform, level === 'low' ? VOID.low : VOID.up).filter(h => line.some(p => p[1] < h.d) && line.some(p => p[1] > h.c)).map(({ a, b, c, d }): Point[] => [[a, c], [b, c], [b, d], [a, d]]);
    body('floor', line, bed, platform, strips(line, bed, platform, 6), loop);
    band('pale', [...line, line[0]], -0.02, 0.02, platform - 0.25, platform + 0.02, false);
  }
}
/** Builds the lifts: a glass shaft in an iron frame, with a solid wall on one side. */
export function lifts() {
  for (const [x, z, low, high] of LIFTS) {
    PARTS.into('pane', () => PARTS.box('glass', x - 1.5, x + 1.5, low, high, z - 1.5, z + 1.5));
    for (const a of [-1.5, 1.5]) for (const c of [-1.5, 1.5]) PARTS.box('steel', x + a - 0.12, x + a + 0.12, low, high, z + c - 0.12, z + c + 0.12);
    const s = z > HALL.mid ? -1 : 1;
    PARTS.box('slab', x - 2, x + 2, low, high + 0.6, z + s * 1.75, z + s * 2.15);
    PARTS.box('steel', x - 1.7, x + 1.7, high, high + 0.4, z - 1.7, z + 1.7);
  }
}
/** Builds the stairs and escalators, the shops, and the columns on every floor. */
export function stairs() {
  for (const f of FLIGHTS) PARTS.escalator(f);
  const top = up.bed - up.slab;
  for (const [a, b, c, d] of SHOPS) PARTS.box('wall', a, b, 0, top, c, d);
  // The wall of the station on the zoo's side, and the round columns that carry the deck over Pelikaanstraat's cycle path.
  PARTS.box('wall', HALL.x0, HALL.x1, 0, top, -44.8, -41.4);
  for (const x of ARCHES.slice(1, -1)) column('red', x, 23.4, 0.35, 0, top);
  // Columns stand in rows under each floor, clear of every track.
  const free = (level: 'low' | 'deep', p: Point) => TRACKS.every(t => t.level !== level || clear(t.line, p, 2));
  for (const x of ARCHES.slice(3)) {
    for (const z of [-24.5, 1.8]) if (x < 212) column('pale', x, z, 0.4, 0, top);
    for (const z of [-28, 8.4]) if (free('low', [x + 4, z])) column('pale', x + 4, z, 0.35, low.platform, -0.9);
    for (const z of [-22, 0.6]) if (free('deep', [x + 4, z])) column('pale', x + 4, z, 0.45, deep.platform, low.bed - low.slab);
  }
}
