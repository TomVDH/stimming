// Trains, wagons, buses and cars as plain boxes, to show their size. Nothing moves yet.
import { beside, fine, path, within } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { BLOCK, BOXES, RAIL, ROAD, street, through, toTrack, YARD } from '../dims.ts';
import { LOTS, ROADS, TRACKS } from '../map.ts';
import { cars, post } from './grey.ts';
import type { Tone } from './grey.ts';

const chance = (i: number, k: number) => { const s = Math.sin(i * 12.99 + k * 78.23) * 43758.5; return s - Math.floor(s); };
const PAINT: Tone[] = ['blue', 'white', 'steel', 'zinc', 'red'];
/** The middle of Cordova Street over the block, from the west. */
const CORDOVA: Point[] = [[-74.1, 69.7], [-62.9, 72.8], [20.5, 97.2], [39, 102.6], [74.5, 114.6]];
/** Builds the trains: a metro at its platform, one that turns behind the station, and a commuter train with its locomotive. */
export function trains() {
  const { metro, coach, loco } = BOXES, first = (z: number) => TRACKS.flatMap(t => t.line).find(p => p[0] === BLOCK.x0 && Math.abs(p[1] - z) < 0.3)!;
  const south = fine(through(first(31.16), 'metro'), 3), north = fine(through(first(21.06), 'metro'), 3);
  cars('blue', south, 90, 4, metro, RAIL.metro);
  cars('blue', north, 2, 2, metro, RAIL.metro);
  const line = fine(through(first(6.48), 'main'), 3);
  cars('white', line, 3, 5, coach, RAIL.yard);
  cars('blue', line, 3 + 5 * (coach.long + coach.gap), 1, loco, RAIL.yard);
}
/** Fills the yard with standing wagons, where two tracks leave room for them. */
export function wagons() {
  const { long, wide, high, gap } = BOXES.wagon;
  for (const [i, { kind, line }] of TRACKS.entries()) {
    const way = path(line);
    if (kind !== 'yard' || way.long < 60 || line.some(p => p[1] > 0)) continue;
    for (let s = way.long - long * (0.6 + chance(i, 1)); s > long / 2; s -= long + gap) {
      const a = way.at(s - long / 2), b = way.at(s + long / 2), m: Point = [(a.x + b.x) / 2, (a.z + b.z) / 2];
      if ([m, [a.x, a.z] as Point, [b.x, b.z] as Point].some(p => toTrack(p, line) < 3.1 || Math.abs(p[0]) > BLOCK.x1 - 0.5) || chance(i, Math.round(s)) < 0.22) continue;
      const turn = Math.atan2(b.z - a.z, b.x - a.x), tone = PAINT[Math.floor(chance(i + 7, Math.round(s)) * 5)];
      post('steel', ...m, turn, long, wide, RAIL.yard + 0.4, RAIL.yard + 1.1);
      post(tone, ...m, turn, long - 4, wide - 0.1, RAIL.yard + 1.1, RAIL.yard + (chance(i, 3 + Math.round(s)) < 0.5 ? 3.7 : high + 1.6));
    }
  }
}
/** Puts buses and cars in the streets, and parked cars beside the pier and on the shelf. */
export function traffic() {
  const { bus, car } = BOXES;
  const drive = (tone: Tone, line: Point[], s: number, size: { long: number; wide: number; high: number }) => {
    const { x, z, turn } = path(line).at(s), y = street(x, z) + ROAD;
    if (Math.abs(x - 40) < 100 && z < BLOCK.front - 8) post(tone, x, z, turn, size.long, size.wide, y + 0.3, y + size.high);
  };
  const lane = (off: number) => fine(beside(CORDOVA, off), 4);
  for (const s of [40, 54]) drive('ochre', lane(-5.6), s, bus);
  drive('ochre', lane(5.6), 78, bus);
  for (const [i, s] of [22, 47, 70, 96, 118].entries()) drive(PAINT[i], lane(i % 2 ? 2 : -2), s, car);
  const road = fine(ROADS.filter(r => r.name === 'West Waterfront Road').flatMap(r => r.line).sort((a, b) => a[0] - b[0]), 4);
  for (const [i, s] of [30, 74, 131, 170].entries()) { const { x, z, turn } = path(beside(road, i % 2 ? 2 : -2)).at(s); post(PAINT[4 - i], x, z, turn, car.long, car.wide, YARD + 0.35, YARD + car.high); }
  for (const [k, lot] of LOTS.entries()) {
    // Rows of bays along the car park's longest side, with a way between each two.
    const [a, b] = lot.map((p, i) => [p, lot[(i + 1) % lot.length]] as const).sort((p, q) => Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) - Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]))[0];
    const turn = Math.atan2(b[1] - a[1], b[0] - a[0]), u = [Math.cos(turn), Math.sin(turn)];
    for (let r = -12; r < 12; r++) for (let c = -30; c < 30; c++) {
      const across = r * 8.3 + (((r % 2) + 2) % 2 ? -1.5 : 1.5), x = a[0] + u[0] * c * 2.75 - u[1] * across, z = a[1] + u[1] * c * 2.75 + u[0] * across;
      const corners = [[-2.6, -1.3], [2.6, -1.3], [2.6, 1.3], [-2.6, 1.3]].map(([p, q]): Point => [x - u[1] * p + u[0] * q, z + u[0] * p + u[1] * q]);
      if (chance(r + 40 * k, c) > 0.72 || !corners.every(p => within(p, lot))) continue;
      const y = (k ? YARD : street(x, z)) + ROAD;
      post(PAINT[Math.floor(chance(r, c + 50) * 5)], x, z, turn + Math.PI / 2, car.long, car.wide, y + 0.25, y + car.high);
    }
  }
}
