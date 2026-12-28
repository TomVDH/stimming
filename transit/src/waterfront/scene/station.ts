// The old station with its columns, the plaza and the hall over the tracks, the two platforms, the rails, and the walkway to the ferry.
import { beside, fine, path, within } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { faces, strips } from '../../shapes.ts';
import type { Hole } from '../../../../shared/diorama/flights.js';
import { feet, PIER, PLATFORM, PLAZA, RAIL, STAIRS, STATION, street, toTrack, WALK, WELL, YARD } from '../dims.ts';
import { COLUMNS, DOORS, DOWN } from '../floors.ts';
import { COACH, HALL, METRO, PLAZA as DECK, STATION as LINE, TRACKS } from '../map.ts';
import { band, bar, blocksIn, body, column, PARTS, post } from './grey.ts';

const loop = ({ a, b, c, d }: Hole): Point[] => [[a, c], [b, c], [b, d], [a, d]], shut = (l: readonly Point[]): Point[] => [...l, l[0]];
/** Lays two rails on each track. The metro runs on a low bed of its own. */
export function tracks() {
  for (const { kind, line } of TRACKS) {
    const y = kind === 'metro' ? RAIL.metro : RAIL.yard;
    if (kind === 'metro') band('slab', fine(line, 12), -1.55, 1.55, YARD - 0.1, y - 0.18, false);
    for (const s of [-1, 1]) band('rail', line, s * 0.75 - 0.05, s * 0.75 + 0.05, y - 0.2, y, false);
  }
}
/** Builds the two island platforms, the canopy of the commuter train, and the stairs to the hall. */
export function platforms() {
  body('floor', METRO, YARD, PLATFORM.metro, strips(METRO, YARD, PLATFORM.metro, 6));
  body('floor', COACH, YARD, PLATFORM.coach, strips(COACH, YARD, PLATFORM.coach, 6));
  for (const [line, y] of [[METRO, PLATFORM.metro], [COACH, PLATFORM.coach]] as const) for (const [a, b, s] of [[line[0], line[1], 1], [line[3], line[2], -1]] as const) band('yellow', [a, b], s > 0 ? 0.1 : -0.6, s > 0 ? 0.6 : -0.1, y - 0.02, y + 0.012, false);
  // The canopy runs from the hall to the platform's far end.
  const mid = (x: number): Point => { const t = (x + 65) / 174.9; return [x, 11.8 + t * 10.2]; }, roof = PLATFORM.coach + 4;
  band('zinc', [mid(20), mid(106)], -3.1, 3.1, roof, roof + 0.3);
  for (let x = 24; x < 105; x += 9) { const [u, v] = mid(x); post('red', u, v, 0.06, 0.3, 0.3, PLATFORM.coach, roof); }
  for (const { a, b, low, high, wide } of STAIRS) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Point = [-(b[1] - a[1]) / long * wide / 2, (b[0] - a[0]) / long * wide / 2];
    bar('steel', a, b, low, high, wide, 0.5);
    for (const k of [-1, 1]) bar('pale', [a[0] + n[0] * k, a[1] + n[1] * k], [b[0] + n[0] * k, b[1] + n[1] * k], low + 0.95, high + 0.95, 0.1, 0.95);
  }
}
/** The places for columns under a deck: rows across the tracks, each column clear of every train. */
function rows(xs: readonly number[], line: readonly Point[], from: number, to: number, gap: number): Point[] {
  return xs.flatMap(x => {
    const out: Point[] = [];
    for (let z = from; z > to; z -= 0.25) if (within([x, z], line) && toTrack([x, z]) > 2.25 && (!out.length || out[out.length - 1][1] - z > gap)) out.push([x, z]);
    return out;
  });
}
/** Builds the plaza over the tracks, on columns. The block's left side cuts through it. */
export function plaza() {
  const { top, thick } = PLAZA, low = top - thick;
  body('floor', DECK, low, top, strips(DECK, low, top, 4));
  // A low wall runs along the side to the yard and the harbour.
  band('pale', fine(DECK.slice(2), 8), -0.35, -0.05, top - 0.4, top + 1.05, false);
  for (const [x, z] of rows([-60, -50, -40], DECK, 32.5, -48, 6)) if (!within([x, z], METRO) && !within([x, z], COACH) || x < -40) column('pale', x, z, 0.4, YARD, low);
}
/** Builds the hall over the tracks: its floor, its roof, its glass and its columns. */
export function hall() {
  const { floor, roof } = WALK;
  body('floor', HALL, floor - 0.5, floor, [], [loop(WELL)]);
  body('zinc', HALL, roof, roof + 0.4, strips(HALL, roof, roof + 0.4, 3));
  // Its long side leans on the old station and has no glass.
  PARTS.into('pane', () => band('glass', HALL.slice(0, -1), -0.05, 0.05, floor, roof, false));
  for (const [x, z] of HALL) post('pale', x, z, 0, 0.35, 0.35, floor, roof);
  for (const [x, z] of rows([-17, -6, 4, 14], HALL, 34, 8, 5)) column('pale', x, z, 0.4, YARD, floor - 0.5);
}

/** The old station's front between its two end blocks, and the same line further in, behind the columns. */
const A = LINE.findIndex(p => p[0] === -18.7), FACE: [Point, Point] = [LINE[A], LINE[A + 1]], INNER = beside(FACE, -STATION.deep) as [Point, Point];
/** Builds the old station: brick to the cornice, an open row of columns to the street, and a pitched roof. */
export function station() {
  const { cornice, top, column: tall, wide } = STATION, lower: Point[] = [...LINE.slice(0, A + 1), ...INNER, ...LINE.slice(A + 1)];
  body('wall', lower, YARD, tall, strips(lower, YARD, tall, 1));
  body('wall', LINE, tall, cornice, strips(LINE, tall, cornice, 1));
  // Two pale bands go round the house.
  for (const [y, h, out] of [[tall, 0.9, 0.3], [cornice - 0.5, 0.8, 0.55]]) band('pale', shut(LINE), -out, out, y, y + h, false);
  const front = path(beside(FACE, -wide)), n = COLUMNS.count;
  for (let i = 0; i < n; i++) {
    const { x, z, turn } = front.at(COLUMNS.end + (front.long - 2 * COLUMNS.end) * i / (n - 1)), y = street(x, z);
    column('white', x, z, wide / 2, y + 0.4, tall - 0.4);
    for (const [a, b] of [[y, y + 0.4], [tall - 0.4, tall]]) post('white', x, z, turn, wide + 0.4, wide + 0.4, a, b);
  }
  // The three doors in the wall behind the columns. Their glass comes later.
  for (const { wall: [x, z], turn } of DOORS) { const y = street(x, z); post('black', x, z, turn, 2.3, 0.16, y, y + 3); post('white', x, z, turn, 2.8, 0.1, y, y + 3.3); }
  // The two end blocks rise over the cornice.
  for (const [a, b] of [[LINE[A - 2], LINE[A - 1]], [LINE[A + 2], LINE[A + 3]]]) { const [d, c] = beside([a, b], -13), q: Point[] = [a, b, c, d]; body('wall', q, cornice, 20, blocksIn(q, cornice, 20)); band('pale', shut(q), -0.4, 0.4, 19.6, 20.2, false); }
  const [p, q, r, s, u, v]: number[][] = [[-50, cornice, 54], [54, cornice, 83], [50, cornice, 48], [-46, cornice, 38], [38, top, 62], [-36, top, 47]];
  PARTS.add(faces([[p, q, u, v], [r, s, v, u], [q, r, u], [s, p, v]]), 'zinc');
}

/** Builds the walkway to the ferry: a floor and a roof between two steel trusses, on pairs of columns. */
export function walkway() {
  const { floor, roof, wide } = WALK, line = fine(WALK.line, 5), half = wide / 2;
  band('floor', line, -half, half, floor - 0.35, floor);
  band('zinc', line, -half - 0.25, half + 0.25, roof, roof + 0.3);
  for (const s of [-half, half]) {
    const side = beside(line, s);
    PARTS.into('pane', () => band('glass', side, -0.03, 0.03, floor, roof, false));
    for (const y of [floor - 0.5, roof - 0.3]) band('red', side, -0.16, 0.16, y, y + 0.4, false);
    side.slice(1).forEach((b, i) => {
      const a = side[i], rise = i % 2 ? [floor, roof] : [roof, floor];
      bar('red', a, b, rise[0], rise[1], 0.18, 0.24);
      post('red', b[0], b[1], 0, 0.2, 0.2, floor, roof);
    });
  }
  // Escalators go down before its end, in a closed house over the shed. Two rails show where.
  const { top: a, foot: b } = DOWN, far = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Point = [(b[0] - a[0]) / far, (b[1] - a[1]) / far], at = (s: number, o: number): Point => [a[0] + u[0] * s - u[1] * o, a[1] + u[1] * s + u[0] * o];
  bar('black', at(0.4, 0), at(3.4, 0), floor + 0.015, floor + 0.015, 2.6, 0.05);
  for (const o of [-1.35, 1.35]) bar('steel', at(0.2, o), at(3.4, o), floor + 1, floor + 1, 0.1, 1);
  bar('steel', at(3.45, -1.4), at(3.45, 1.4), floor + 1, floor + 1, 0.1, 1);
  band('wall', WALK.line.slice(-2), -half, half, PIER.shed - 0.1, floor - 0.35);
  for (const { x, z, turn } of feet()) for (const s of [-2, 2]) column('pale', x - Math.sin(turn) * s, z + Math.cos(turn) * s, 0.45, YARD, floor - 0.35);
}
