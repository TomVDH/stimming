// The ground: the soil with every room cut out of it, the streets, the city square, and the bus station.
import { Color, CylinderGeometry, IcosahedronGeometry } from 'three';
import { fine, nearest, within } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { BASE, BLOCK, BUSES, from, LOW, PARK, PILLAR, ROAD, ROOMS, SLANT, SLANT_WIDE, SQUARE, stops, STREET, WELL } from '../dims.ts';
import { PLAZAS, ROADS as STREETS } from '../map.ts';
import type { Tone } from '../../../../shared/diorama/parts.js';
import { PATHS } from '../paths.ts';
import { AISLES } from '../streets.ts';
import { band, body, column, PARTS, post } from './grey.ts';

const { x0, x1, back, front } = BLOCK, { bikes, stop, tunnel, park, trench } = ROOMS, high = STREET.road;
/** The line between the station's own stone and the pavements of the town. It runs along the middle of the streets. */
const LINE: Point[] = [[x0, -74.6], [-137.4, -75], [-120.8, -78.2], [-109.8, -80.6], [-101.5, -85.6], [-85.7, -82.4], [-70.2, -82], [-62.1, -80.3], [-54.2, -81.5], [-46.7, -88], [-11.6, -88.6], [2.5, -92.1], [45.1, -92.5], [x1, -93]], CRUST = 0.06;
const TOWN = new Color(0.8, 0.74, 0.7);
/** Builds the soil in layers, from the square down. */
export function soil() {
  const under = LOW.floor - LOW.slab, deep = PARK.floors[2] - PARK.slab;
  PARTS.slab('slab', x0, x1, STREET.slab, -CRUST, back, front, [WELL, trench]);
  // The paving lies on the slab: pale stone round the station, and darker slabs in the town.
  const { a, b, c, d } = WELL;
  PARTS.into('big', () => {
    body('floor', [...LINE, [x1, trench.c], [trench.a, trench.c], [trench.a, trench.d], [x1, trench.d], [x1, front], [x0, front]], -CRUST, 0, [], [[[a, c], [b, c], [b, d], [a, d]]]);
    body('floor', [[x0, back], [x1, back], ...[...LINE].reverse()], -CRUST, 0, [], [], TOWN);
  });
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
  // The crossroads, and the corner where cars turn off the station street.
  body('road', [[-114, -77], [-97, -78.4], [-86, -78.8], [-88, -90], [-97, -92], [-114, -89.5]], -0.3, high);
  body('road', [[-10.4, -103], [-10.4, -90], [3.5, -93]], -0.3, high);
  band('road', fine(SLANT, 6), -SLANT_WIDE / 2 + 2.2, SLANT_WIDE / 2 - 2.2, -0.3, high + 0.01, false);
  // A pavement lies on the side of the hall. It ends where the buses turn. The cycle path lies on the other side.
  const path = [...SLANT.slice(0, -2), [1.5, 52.2] as Point];
  band('floor', fine(path, 6), -SLANT_WIDE / 2, -SLANT_WIDE / 2 + 2, -0.3, STREET.walk, false);
  for (const { line, half, y } of Object.values(PATHS)) band('cycle', fine(from([...line]), 6), -half, half, -0.3, y, false);
  const [a, b] = BUSES.lane;
  body('road', rect(-114.5, BUSES.right, a, b), -0.3, high);
  // The corner where a bus turns in from the slanted road.
  body('road', [[-6, a + 0.1], [2.2, 53.4], [9, 61.5], [27, a + 0.1]], -0.3, high);
  // Two roads go on to the right: the way in beside the trench, and the way out by the front.
  const { back: into, out } = BUSES.lanes;
  body('road', rect(BUSES.right - 0.1, x1 + 44, a, into + 2.2), -0.3, high);
  body('road', rect(68, x1 + 44, out - 2.2, out + 2.2), -0.3, high + 0.004);
  for (const [x, z] of stops()) { const u = Math.cos(BUSES.turn), v = Math.sin(BUSES.turn); body('floor', [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]): Point => [x + i * BUSES.long / 2 * u - j * BUSES.wide / 2 * v, z + i * BUSES.long / 2 * v + j * BUSES.wide / 2 * u]), -0.1, STREET.walk); }
}
/** Builds the city square, the green place, the office, the pillar and the planting by the bus station. */
export function squares() {
  const [a, b, c, d] = SQUARE.paved, [e, f, g, h] = SQUARE.water, [i, j, k, l] = SQUARE.green, [m, n, o, p] = SQUARE.office;
  body('floor', rect(a, b, c, d), -0.1, STREET.walk - 0.05);
  for (const line of PLAZAS) body('floor', line, -0.1, STREET.walk - 0.05, [], [], TOWN);
  // The water lies still, a little under its edge.
  body('curb', rect(e, f, g, h), -0.1, STREET.walk, [], [rect(e + 0.4, f - 0.4, g + 0.4, h - 0.4)]);
  body('glass', rect(e + 0.4, f - 0.4, g + 0.4, h - 0.4), -0.1, STREET.walk - 0.03, [], [], new Color(0.3, 0.42, 0.45));
  for (const [u, v] of SQUARE.beds) body('grass', rect(u, v, -64, -59.5), -0.1, 0.45);
  body('grass', rect(i, j, k, l), -0.1, 0.3);
  // The office: timber walls with rows of windows, and grass on its roof.
  PARTS.into('back', () => {
    body('wood', rect(m, n, o, p), -0.05, SQUARE.office_high);
    body('grass', rect(m + 0.5, n - 0.5, o + 0.5, p - 0.5), SQUARE.office_high, SQUARE.office_high + 0.12);
    for (const y of [0.9, 4.2, 7.3]) body('glass', rect(m - 0.05, n + 0.05, o - 0.05, p + 0.05), y, y + 1.7, [], [], new Color(0.2, 0.24, 0.27));
  });
  column('slab', ...PILLAR, 1.1, 0, 13);
  for (const u of [-4.2, 4.2]) for (const v of [-4.2, 0, 4.2]) post('brick', PILLAR[0] + u, PILLAR[1] + v, 0, 1.2, 1.2, 0, 6);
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
  for (const [u, v] of SQUARE.beds) for (let x = u + 3; x < v; x += 8) tree(x, -61.8, 8 + x * 3 % 1.5);
  // Two rows on the far side of the square.
  for (const line of PLAZAS) {
    const xs = line.map(p => p[0]), zs = line.map(p => p[1]), [l, r, t, u] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    for (let x = l + 4; x < r; x += 10) for (let z = t + 4; z < u; z += 11) if (within([x, z], line) && STREETS.every(s => nearest(s, [x, z]).d > 5.5)) tree(x, z, 8.5 + (x * 7 + z) % 1.5);
  }
}

// A plain car from the side: the body and its windows, from the tail to the nose.
const BODY: [number, number][] = [[-2.05, 0.32], [2.05, 0.32], [2.08, 0.72], [1.95, 0.88], [1.15, 1], [0.45, 1.44], [-1.1, 1.47], [-1.85, 1.08], [-2.08, 0.95]], PANES: [number, number][] = [[-1.72, 0.98], [1.02, 0.98], [0.4, 1.36], [-1.06, 1.39]];
/** A plain car that stands across the aisle, for the rows that nobody sees from near. d is where its nose points. */
function plainCar(tone: Tone, x: number, y: number, z: number, d: 1 | -1) {
  const at = (l: [number, number][]) => { const out = l.map(([u, h]): [number, number] => [z + d * u, y + h]); return d > 0 ? out : out.reverse(); };
  PARTS.prism(tone, at(BODY), 'x', x - 0.87, x + 0.87);
  PARTS.prism('black', at(PANES), 'x', x - 0.875, x + 0.875);
  for (const u of [-1.28, 1.28]) PARTS.add(new CylinderGeometry(0.31, 0.31, 1.78, 10).rotateZ(Math.PI / 2).translate(x, y + 0.31, z + u), 'black');
}
/** Builds the car park: its floors, columns and back wall, and cars as plain boxes. */
export function parking() {
  const p3 = PARK.floors[2];
  for (const y of PARK.floors) PARTS.box('floor', x0, PARK.x1, y - PARK.slab, y, PARK.z0, front - 0.02);
  PARTS.box('wall', x0, PARK.x1, p3, STREET.slab, PARK.z0, PARK.z0 + 0.4);
  for (let x = x0 + 8; x < PARK.x1; x += 16) for (const z of [74.5, 85, 95.5, 105]) PARTS.box('pale', x - 0.3, x + 0.3, p3, STREET.slab, z - 0.3, z + 0.3);
  // The shared cars stand in the front row (cars.ts).
  for (const [f, y] of PARK.floors.entries()) for (let i = 0; i < 77; i++) for (const [r, z] of [71.6, 82, 88, 98.6].entries()) {
    const seed = Math.sin(i * 12.9 + r * 78.2 + f * 37.7) * 43758.5, u = seed - Math.floor(seed), x = x0 + 3 + i * 2.75, off = (x - x0 - 8) % 16;
    if (u > 0.62 || Math.abs(off) < 1.4 || Math.abs(off) > 14.6 || x > PARK.x1 - 2) continue;
    // The cars that drive round turn here.
    if ((r === 1 || r === 2) && (x < AISLES.x0 + 4.5 || x > AISLES.x1 - 4.5)) continue;
    plainCar((['blue', 'white', 'steel', 'zinc', 'red'] as const)[Math.floor(u * 8)], x, y, z, r % 2 ? 1 : -1);
  }
}
