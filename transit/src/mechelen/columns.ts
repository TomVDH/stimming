// The round columns in the hall and on the level of the bicycles. Pure: no three.js here.
import type { Point } from '../lines.ts';
import { BLOCK, edges, flights, HALL, LOW, offSlant, ROOMS, WELL } from './dims.ts';
import { offBuses } from './lanes.ts';
import { PLATFORMS } from './map.ts';
import { offPaths } from './paths.ts';

const FLIGHTS = flights(), { x0 } = BLOCK;
const near = ([x, z]: Point, by: number) => x > WELL.a - by && x < WELL.b + by && z > WELL.c - by && z < WELL.d + by;
/** They stand clear of the slanted road, the paths, the buses, the stairs and the well. */
const clear = (p: Point) => offSlant(p) && offPaths(p) > 2.2 && offBuses(p) > 2.6 && !near(p, 1.5) && FLIGHTS.every(f => Math.abs(p[1] - f.z) > 2.2 || p[0] < Math.min(f.x1, f.x2) - 2 || p[0] > Math.max(f.x1, f.x2) + 2);
const row = (from: number, upTo: number) => Array.from({ length: Math.ceil((upTo - from) / 10) }, (_, i) => from + 10 * i);
/** Each column: its middle, its radius and the height of its foot. */
export const COLUMNS = [
  ...row(x0 + 5, HALL.x1 - 2).flatMap(x => [-41, -26, -11.5, 2, 15.5, 30, 43, 55.5].filter(z => clear([x, z]) && z < edges(PLATFORMS[7], x).front).map(z => ({ x, z, r: 0.5, y: 0 }))),
  ...row(x0 + 5, ROOMS.bikes.b).flatMap(x => [-41, -26, -11.5, 2, 15.5, 30, 51].filter(z => x < WELL.a - 1 || x > WELL.b + 1 || z < WELL.c || z > WELL.d).map(z => ({ x, z, r: 0.4, y: LOW.floor }))),
];
