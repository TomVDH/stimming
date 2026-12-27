// Who stands in the place, to show its size. No three.js here.
import type { Person } from '../../../shared/diorama/crowd.js';
import type { Point } from '../lines.ts';
import { BLOCK, BUSES, DECK, edges, flights, HALL, LOW, offSlant, SQUARE, stops, STREET, WELL } from './dims.ts';
import { offBuses } from './lanes.ts';
import { offPaths } from './paths.ts';
import { within } from '../lines.ts';
import { PLATFORMS, PLAZAS } from './map.ts';

const part = (i: number, k: number) => { const s = Math.sin(i * 12.99 + k * 78.23) * 43758.5; return s - Math.floor(s); };
const FLIGHTS = flights();
/** True where nothing stands in the hall, and no bus or bicycle comes. */
export const free = ([x, z]: Point) => offSlant([x, z], 0.5) && offPaths([x, z]) > 2 && offBuses([x, z]) > 2.4 && !(x > WELL.a - 0.6 && x < WELL.b + 0.6 && z > WELL.c - 0.6 && z < WELL.d + 0.6)
  && FLIGHTS.every(f => Math.abs(z - f.z) > f.w / 2 + 0.5 || x < Math.min(f.x1, f.x2) - 1 || x > Math.max(f.x1, f.x2) + 1);
/** Puts count people on the platforms, in the hall, on the square, at the buses and by the bicycles. */
export function standers(count: number): Person[] {
  return Array.from({ length: count }, (_, i) => {
    const way = part(i, 3) * Math.PI * 2, where = i % 8;
    let at: Point = [0, 0], y: number = DECK.platform;
    for (let t = 0; t < 40; t++) {
      const u = part(i, 11 + t), v = part(i, 61 + t);
      if (where < 3) { const row = PLATFORMS[Math.floor(part(i, 1) * 8)], x0 = Math.max(BLOCK.x0, row.rows[0][0]) + 2, x = x0 + (BLOCK.x1 - 2 - x0) * u, { back, front } = edges(row, x); at = [x, back + 0.8 + (front - back - 1.6) * v]; y = DECK.platform; }
      else if (where < 5) { at = [-90 + (HALL.x1 + 88) * u, -42 + 100 * v]; y = 0; }
      else if (where === 5 && i % 16 === 5) {
        // The far side of the square.
        const line = PLAZAS[i % 32 < 16 ? 0 : 1], xs = line.map(p => p[0]), zs = line.map(p => p[1]), a = Math.min(...xs), c = Math.min(...zs);
        at = [a + (Math.max(...xs) - a) * u, c + (Math.max(...zs) - c) * v];
        y = STREET.walk - 0.05;
        if (!within(at, line)) continue;
        break;
      } else if (where === 5) { const [a, b, c, d] = SQUARE.paved; at = [a + 1 + (b - a - 2) * u, c + 1 + (d - c - 2) * v]; y = STREET.walk - 0.05; const [e, f, g, h] = SQUARE.water; if (at[0] > e - 0.5 && at[0] < f + 0.5 && at[1] > g - 0.5 && at[1] < h + 0.5) continue; }
      else if (where === 6) { const [x, z] = stops()[Math.floor(part(i, 1) * BUSES.count)], s = (u - 0.5) * (BUSES.long - 2); at = [x + s * Math.cos(BUSES.turn), z + s * Math.sin(BUSES.turn)]; y = STREET.walk; break; }
      else { at = [BLOCK.x0 + 3 + 7 * Math.floor(u * 20), -40 + 70 * v]; y = LOW.floor; if (at[0] < WELL.a - 1 || at[0] > WELL.b + 1) break; }
      if (where < 3 ? free(at) || Math.abs(at[0] - 40) > 30 : free(at)) break;
    }
    return { x: at[0], y, z: at[1], dx: Math.cos(way), dz: Math.sin(way), size: 0.92 + 0.12 * part(i, 4), build: i % 3, pose: [0, 0, 1, 2, 0][Math.floor(part(i, 5) * 5)], seed: part(i, 6), ph: 0, gait: 0, state: 'wait', seen: 1 } as unknown as Person;
  });
}
