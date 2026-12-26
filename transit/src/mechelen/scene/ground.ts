// The ground: the soil with every room cut out of it, the streets, the city square, the bus station and the houses.
import { CylinderGeometry, IcosahedronGeometry } from 'three';
import { fine } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { BASE, BLOCK, BOXES, BUSES, from, LOW, PARK, PILLAR, ROAD, ROOMS, SLANT, SLANT_WIDE, SQUARE, stops, STREET, WELL } from '../dims.ts';
import { HOUSES, ROADS as STREETS } from '../map.ts';
import { band, body, cars, column, PARTS, post } from './grey.ts';

const { x0, x1, back, front } = BLOCK, { bikes, stop, tunnel, park, trench } = ROOMS, high = STREET.road;
/** Builds the soil in layers, from the square down. */
export function soil() {
  const under = LOW.floor - LOW.slab, deep = PARK.floors[2] - PARK.slab;
  PARTS.slab('slab', x0, x1, STREET.slab, 0, back, front, [WELL, trench]);
  PARTS.slab('soil', x0, x1, LOW.floor, STREET.slab, back, front, [bikes, stop, park, trench]);
  PARTS.slab('soil', x0, x1, under, LOW.floor, back, front, [bikes, stop, park, trench]);
  PARTS.slab('soil', x0, x1, ROAD.floor, under, back, front, [tunnel, park]);
  PARTS.slab('soil', x0, x1, deep, ROAD.floor, back, front, [park]);
  PARTS.box('soil', x0, x1, BASE, deep, back, front);
}
const rect = (a: number, b: number, c: number, d: number): Point[] => [[a, c], [b, c], [b, d], [a, d]];
/** Builds the streets that stay for cars, the slanted road, and the lanes of the bus station. */
export function streets() {
  // The short street into the old bus station goes: the square takes its place.
  for (const line of STREETS.filter(l => !l.some(p => p[0] > -20 && p[1] > -76)).map(from).filter(l => l.length > 1)) {
    band('road', line, -3.4, 3.4, -0.3, high, false);
    // A round piece closes the gap where two streets meet.
    for (const [x, z] of [line[0], line[line.length - 1]]) if (x > x0 + 4 && x < x1 - 4 && z > back + 4) PARTS.add(new CylinderGeometry(3.4, 3.4, 0.3, 24).translate(x, high - 0.152, z), 'road');
  }
  band('road', fine(SLANT, 6), -SLANT_WIDE / 2 + 2.2, SLANT_WIDE / 2 - 2.2, -0.3, high + 0.01, false);
  // A path for bicycles lies on the left side of the slanted road, and a pavement on the right.
  band('steel', fine(SLANT.slice(0, -1), 6), -SLANT_WIDE / 2, -SLANT_WIDE / 2 + 2, -0.3, high, false);
  band('floor', fine(SLANT.slice(0, -1), 6), SLANT_WIDE / 2 - 2.2, SLANT_WIDE / 2, -0.3, STREET.walk, false);
  const [a, b] = BUSES.lane;
  body('road', rect(x0 + 3, x1 - 28, a, b), -0.3, high);
  // The bus road leaves to the right, along the edge of the block.
  band('road', [[x1 - 30, (a + b) / 2], [x1 + 44, (a + b) / 2 + 2]], -4, 4, -0.3, high, false);
  for (const [x, z] of stops()) { const u = Math.cos(BUSES.turn), v = Math.sin(BUSES.turn); body('pale', [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]): Point => [x + i * BUSES.long / 2 * u - j * BUSES.wide / 2 * v, z + i * BUSES.long / 2 * v + j * BUSES.wide / 2 * u]), -0.1, STREET.walk); }
}
/** Builds the city square, the green place, the office, the pillar and the planting by the bus station. */
export function squares() {
  const [a, b, c, d] = SQUARE.paved, [e, f, g, h] = SQUARE.water, [i, j, k, l] = SQUARE.green, [m, n, o, p] = SQUARE.office;
  body('floor', rect(a, b, c, d), -0.1, STREET.walk - 0.05);
  body('steel', rect(e, f, g, h), -0.1, STREET.walk);
  body('grass', rect(i, j, k, l), -0.1, 0.3);
  PARTS.into('back', () => body('pale', rect(m, n, o, p), -0.05, SQUARE.office_high));
  column('steel', ...PILLAR, 1.1, 0, 13);
  for (const u of [-4.2, 4.2]) for (const v of [-4.2, 0, 4.2]) post('wall', PILLAR[0] + u, PILLAR[1] + v, 0, 1.2, 1.2, 0, 6);
  // The planted strip along the front of the bus station.
  body('grass', rect(x0 + 1, 92, 97.5, 104), -0.1, 0.35);
}
/** A plain tree: a trunk and a round crown. */
function tree(x: number, z: number, tall: number) {
  PARTS.add(new CylinderGeometry(0.12, 0.17, tall * 0.5, 6).translate(x, tall * 0.25, z), 'bark');
  PARTS.add(new IcosahedronGeometry(tall * 0.27, 2).scale(1, 1.25, 1).translate(x, tall * 0.66, z), 'leaf');
}
export function trees() {
  for (let x = x0 + 7; x < 92; x += 12) tree(x, 100.6, 6.5 + x * 7 % 2);
  for (let x = 16; x < 84; x += 11) { tree(x, -72, 9 + x * 5 % 2); if (x < 80) tree(x + 5, -81, 8 + x * 3 % 2); }
  for (let x = -46; x < 0; x += 11) tree(x, -62, 8);
}
/** Builds the houses behind the square. They sink when they are in the way, so they stay out of the distance field. */
export function houses() { for (const { high: tall, line } of HOUSES) PARTS.into('back', () => body('pale', line, -0.05, tall)); }

/** Builds the car park: its floors, columns and back wall, and cars as plain boxes. */
export function parking() {
  const p3 = PARK.floors[2];
  for (const y of PARK.floors) PARTS.box('floor', x0, PARK.x1, y - PARK.slab, y, PARK.z0, front - 0.02);
  PARTS.box('wall', x0, PARK.x1, p3, STREET.slab, PARK.z0, PARK.z0 + 0.4);
  for (let x = x0 + 8; x < PARK.x1; x += 16) for (const z of [74.5, 85, 95.5, 105]) PARTS.box('pale', x - 0.3, x + 0.3, p3, STREET.slab, z - 0.3, z + 0.3);
  const { long, wide, high: tall } = BOXES.car;
  for (const [f, y] of PARK.floors.entries()) for (let i = 0; i < 68; i++) for (const [r, z] of [71.6, 82, 88, 98.6, 104.6].entries()) {
    const seed = Math.sin(i * 12.9 + r * 78.2 + f * 37.7) * 43758.5, x = x0 + 3 + i * 2.75;
    if (seed - Math.floor(seed) > 0.62 || Math.abs((x - x0 - 8) % 16) < 1.4 || Math.abs((x - x0 - 8) % 16) > 14.6) continue;
    post(['blue', 'white', 'steel', 'zinc', 'red'][Math.floor((seed - Math.floor(seed)) * 8)] as 'blue', x, z, Math.PI / 2, long, wide, y + 0.25, y + tall);
  }
}
/** Puts buses in the stops and on the slanted road. */
export function buses() {
  const { bus } = BOXES, u = Math.cos(BUSES.turn), v = Math.sin(BUSES.turn), side = BUSES.wide / 2 + bus.wide / 2 + 0.15;
  for (const [i, [x, z]] of stops().entries()) if (![2, 5, 9, 12, 16].includes(i)) post('ochre', x + side * v, z - side * u, BUSES.turn, bus.long, bus.wide, 0.35, bus.high);
  const way = fine(SLANT, 3);
  cars('ochre', way, 34, 1, bus, high);
  cars('ochre', way, 100, 1, bus, high);
}
