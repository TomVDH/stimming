// The station hall: its brick outside with the car park on top, and its long room with high windows, slanted fins, and stairs to the platforms.
import { flight } from '../../../../shared/diorama/flights.js';
import type { Point } from '../../lines.ts';
import { faces } from '../../shapes.ts';
import { FRONTS, HALL, NAVE, PLATFORM, RAIL, ROOFS, ROOM, WELLS } from '../dims.ts';
import { HOUSES } from '../map.ts';
import { windows } from './fronts.ts';
import { band, body, PARTS, shut } from './grey.ts';

const { floor, roof } = HALL, { x0, x1, z0, z1, sill, top, fin } = NAVE, MID = (x0 + x1) / 2;
/** Builds the stairs in the floor: a pair of escalators each, with a dark rail round the opening. */
export function stairs() {
  const { x0: a, x1: b, half, z: all } = WELLS, low = RAIL + PLATFORM;
  for (const z of all) {
    PARTS.escalator(flight(a + 0.6, floor, low, 1, z, half * 2 - 0.5));
    for (const s of [-1, 1]) PARTS.box('steel', a, b, ROOM.ceiling, floor + 1.05, z + s * half - 0.14, z + s * half + 0.14);
    PARTS.box('steel', b - 0.14, b + 0.14, ROOM.ceiling, floor + 1.05, z - half, z + half);
    PARTS.box('steel', a - 0.14, a + 0.14, ROOM.ceiling, floor, z - half, z + half);
  }
}
/** Builds one long wall of the room: shops with dark openings, then a row of window grids between slanted fins. way is 1 where the room lies to the right. */
function long(x: number, way: 1 | -1) {
  const n = Math.round((z1 - z0) / fin), step = (z1 - z0) / n, face = x + way * 0.31;
  PARTS.box('pale', x - 0.3, x + 0.3, floor, top, z0, z1);
  for (let i = 0; i < n; i++) {
    const a = z0 + i * step, b = a + step;
    PARTS.box('black', face, face + way * 0.05, floor + 0.1, sill - 1.2, a + 0.9, b - 0.9);
    PARTS.box('zinc', face, face + way * 0.06, sill, top - 0.7, a + 1.1, b - 1.1);
    // Four panes by four in each window.
    for (let k = 1; k < 4; k++) {
      const z = a + 1.1 + (step - 2.2) * k / 4, y = sill + (top - 0.7 - sill) * k / 4;
      PARTS.box('steel', face, face + way * 0.12, sill, top - 0.7, z - 0.06, z + 0.06);
      PARTS.box('steel', face, face + way * 0.12, y - 0.06, y + 0.06, a + 1.1, b - 1.1);
    }
  }
  // A fin leans into the room, wide at its top.
  for (let i = 0; i <= n; i++) {
    const z = Math.min(z1 - 0.35, Math.max(z0 + 0.35, z0 + i * step)), at = (y: number, d: number, s: number) => [face + way * d, y, z + s * 0.35], q: number[][][] = [];
    for (const s of [-1, 1]) { const f = [at(sill - 1, 0, s), at(sill - 1, 0.35, s), at(top, 1.7, s), at(top, 0, s)]; q.push(s * way > 0 ? f : f.reverse()); }
    const f = [at(sill - 1, 0.35, -1), at(top, 1.7, -1), at(top, 1.7, 1), at(sill - 1, 0.35, 1)];
    q.push(way > 0 ? f : f.reverse());
    PARTS.add(faces(q), 'white');
  }
}
/** Builds one end wall: a wide window grid, and a stepped relief on each side of it. way is 1 where the room lies to the front. */
function end(z: number, way: 1 | -1) {
  const face = z + way * 0.31, flat = (tone: 'white' | 'zinc' | 'steel' | 'black', a: number, b: number, low: number, high: number, d: number) => PARTS.box(tone, a, b, low, high, face, face + way * d);
  PARTS.box('pale', x0, x1, floor, top, z - 0.3, z + 0.3);
  flat('black', x0 + 1.5, x1 - 1.5, floor + 0.1, sill - 1.4, 0.05);
  flat('zinc', MID - 7, MID + 7, sill, top - 0.6, 0.06);
  for (let i = 0; i <= 10; i++) flat('steel', MID - 7 + i * 1.4 - 0.06, MID - 7 + i * 1.4 + 0.06, sill, top - 0.6, 0.12);
  for (let i = 0; i <= 4; i++) flat('steel', MID - 7, MID + 7, sill + (top - 0.6 - sill) * i / 4 - 0.06, sill + (top - 0.6 - sill) * i / 4 + 0.06, 0.12);
  flat('white', x0 + 0.4, x1 - 0.4, sill - 1.3, sill, 0.2);
  for (const s of [-1, 1]) for (const [a, b, high] of [[7.4, 10, 2.4], [10, 12.6, 4.2], [12.6, 14.6, 3.2]]) flat('white', Math.min(MID + s * a, MID + s * b), Math.max(MID + s * a, MID + s * b), sill, sill + high, 0.24);
}
/** Builds the hall. The floor stays. The brick outside, the car park and the ceiling open to the front, and each wall of the room opens when it faces the camera. */
export function hall() {
  const line = HOUSES.hall, tall: Point[] = [[-9, -28.2], [63.8, -28.2], [63.8, 2.5], [-9, 2.5]];
  PARTS.into('front', () => {
    band('wall', shut(line), -0.3, 0.3, floor - 1.8, roof + 1);
    windows(line, FRONTS.brick);
    windows(line, FRONTS.doors, 'black');
    body('slab', line, top + 0.6, top + 1.4);
    body('zinc', line, roof - 0.8, roof);
    // The room's ceiling bows a little: its middle lies higher.
    for (const [a, b, y] of [[x0, x0 + 5, top], [x0 + 5, x1 - 5, top + 0.3], [x1 - 5, x1, top]]) PARTS.box('white', a, b, y, y + 0.3, z0, z1);
    body('wall', tall, roof, ROOFS.hallTop);
    windows(tall, { ...FRONTS.brick, from: 33, to: 35.5, high: 1.6 });
    for (const [a, b, c, d] of [[48, 56, 53, 62], [19, 41, 33, 41], [24, 31, 78, 85]] as const) PARTS.box('zinc', a, b, roof, roof + 3.2, c, d);
  });
  PARTS.into('left', () => long(x0, 1));
  PARTS.into('right', () => long(x1, -1));
  PARTS.into('back', () => end(z0, 1));
  PARTS.into('front', () => end(z1, -1));
}
