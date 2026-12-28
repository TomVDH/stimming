// The ground: the soil with the hollows of the Stadtbahn, the quay, the streets, the terrace round the cathedral and its stairs.
import { beside, fine, nearest, within } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { strips } from '../../shapes.ts';
import { BASE, BLOCK, CITY, hollow, QUAY, ROAD, STEPS, TERRACE } from '../dims.ts';
import { BANK, LAWNS, LOTS, ROADS, TERRACE as TERRACES } from '../map.ts';
import { band, body, PARTS, post, shut } from './grey.ts';
import type { Tone } from './grey.ts';

const { x0, x1, back, front } = BLOCK;
/** Builds the soil. Its middle layer leaves out the station and the tunnels of the Stadtbahn, column by column. */
export function soil() {
  const { floor, ceiling } = CITY, WIDE = 2;
  PARTS.box('soil', QUAY.x, x1, BASE, floor, back, front);
  let from = QUAY.x, was = '', spans: [number, number][] = [];
  const close = (to: number) => { for (const [a, b] of spans) PARTS.box('soil', from, to, floor, ceiling, a, b); };
  for (let x = QUAY.x; x < x1 - 0.01; x += WIDE) {
    const now: [number, number][] = [];
    let a = back;
    for (let z = back; z < front; z++) if (hollow([x + WIDE / 2, z + 0.5], 0.3)) { if (z > a) now.push([a, z]); a = z + 1; }
    if (front > a) now.push([a, front]);
    const key = now.join();
    if (key === was) continue;
    close(x);
    [from, was, spans] = [x, key, now];
  }
  close(x1);
  PARTS.box('soil', QUAY.x, x1, ceiling, -0.5, back, front);
  PARTS.box('floor', QUAY.x, x1, -0.5, 0, back, front);
  // The quay lies lower, up to the river's edge.
  const quay: Point[] = [[QUAY.x, back], ...BANK, [QUAY.x, front]];
  body('slab', quay, BASE, QUAY.y, strips(quay, BASE, QUAY.y, 3));
  band('pale', [[QUAY.x, back], [QUAY.x, -112]], -0.2, 0.2, 0, 1.05, false);
  band('pale', [[QUAY.x, -60], [QUAY.x, front]], -0.2, 0.2, 0, 1.05, false);
}
/** The part of an outline on one side of the quay's wall: 1 is the city, and -1 the quay. */
function cutAt(line: readonly Point[], side: 1 | -1): Point[] {
  return line.flatMap((b, i) => {
    const a = line[(i || line.length) - 1], u = (a[0] - QUAY.x) * side, v = (b[0] - QUAY.x) * side;
    return [...(u > 0 !== v > 0 ? [[QUAY.x, a[1] + (b[1] - a[1]) * u / (u - v)] as Point] : []), ...(v > 0 ? [b] : [])];
  });
}
/** Lays the roads, the car parks and the grass on the ground. */
export function streets() {
  for (const { wide, line } of ROADS) band('road', line, -wide / 2, wide / 2, -0.3, ROAD, false);
  for (const l of LOTS) body('road', l, -0.3, ROAD - 0.02);
  for (const l of LAWNS) for (const [part, y] of [[cutAt(l, 1), 0], [cutAt(l, -1), QUAY.y]] as const) if (part.length > 2) body('grass', part, y - 0.3, y + 0.1);
}
/** A deck over the ground: a slab with free edges, walls under its edges, and walls beside each road that runs under it. */
export function raised(line: readonly Point[], top: number, thick: number, tone: Tone) {
  const low = top - thick, GAP = 1.2, near = (p: Point, not?: (typeof ROADS)[number]) => ROADS.some(r => r !== not && nearest(r.line, p).d < r.wide / 2 + GAP - 0.1);
  /** Builds the parts of a line whose middles pass the test. */
  const walls = (l: readonly Point[], keep: (p: Point) => boolean) => {
    let now: Point[] = [];
    const end = () => { if (now.length > 1) band('wall', now, -0.2, 0.2, 0, low); now = []; };
    l.slice(1).forEach((b, i) => { const a = l[i]; if (!keep([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])) return end(); if (!now.length) now.push(a); now.push(b); });
    end();
  };
  body(tone, line, low, top, strips(line, low, top, 4));
  walls(fine(shut(line), 1.5), p => !near(p));
  for (const r of ROADS) for (const s of [-1, 1]) walls(beside(fine(r.line, 1.5), s * (r.wide / 2 + GAP)), p => within(p, line) && !near(p, r));
}
/** Builds the terrace round the cathedral, and the squares at its height. */
export function terrace() {
  for (const l of TERRACES) raised(l, TERRACE.top, TERRACE.thick, 'floor');
  // The map's terrace leaves small gaps beside the cathedral.
  PARTS.box('floor', 35, 134, TERRACE.top - 0.9, TERRACE.top - 0.03, back, -66);
}
/** Builds the wide stairs from the square to the terrace. */
export function stairs() {
  const { a, b, long, deep, treads, up } = STEPS, turn = Math.atan2(b[1] - a[1], b[0] - a[0]);
  for (let i = 0; i < treads; i++) {
    const from = deep * i / treads, half = (deep - from) / 2, m = from + half;
    post(i % 2 ? 'pale' : 'floor', (a[0] + b[0]) / 2 + up[0] * m, (a[1] + b[1]) / 2 + up[1] * m, turn, long, half * 2, TERRACE.top * i / treads, TERRACE.top * (i + 1) / treads);
  }
}
