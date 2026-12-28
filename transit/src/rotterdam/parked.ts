// What stands still: the bicycles in the racks, and the cars beside the bus station. Pure: no three.js here.
// Which places are taken is a guess.
import { modelOf } from './traffic.ts';
import type { CarModel } from './traffic.ts';
import { along, groundY, PLACE, RACKS } from './streets.ts';

const part = (i: number, k: number) => { const s = Math.sin(i * 12.99 + k * 78.23) * 43758.5; return s - Math.floor(s); };
/** This share of the places is taken. */
const FULL = 0.78;
/** A bicycle in a rack: its place, which way it looks, how far it leans, and its paint, 0 to 1. */
export interface ParkedBike { x: number; y: number; z: number; turn: number; lean: number; tone: number }
/** The bicycles, rack by rack. */
export const RACKED: ParkedBike[][] = RACKS.map((line, r) => along(line, PLACE).flatMap(({ x, z, turn }, i): ParkedBike[] => {
  const n = r * 211 + i;
  if (part(n, 1) > FULL) return [];
  // Each one stands beside its hoop, square to the rack, with its front wheel in it.
  const back = part(n, 2) < 0.5, a = turn + (back ? -1 : 1) * Math.PI / 2, px = x + 0.16 * Math.cos(turn) - 0.25 * Math.cos(a), pz = z + 0.16 * Math.sin(turn) - 0.25 * Math.sin(a);
  return [{ x: px, y: groundY([px, pz]) + 0.02, z: pz, turn: a, lean: (part(n, 3) - 0.3) * 0.12, tone: part(n, 4) }];
}));
/** A car in a place beside the bus station. Its nose points to the right. */
export interface ParkedCar { model: CarModel; tone: number; x: number; z: number }
export const PARKED: ParkedCar[] = [-6.8, -1.1, 4.7, 10.3, 40.8, 46.4, 52, 57.4].flatMap((x, i): ParkedCar[] => part(i, 7) < 0.8 ? [{ model: modelOf(Math.floor(part(i, 8) * 100)), tone: part(i, 9), x: x + (part(i, 10) - 0.5) * 0.4, z: 57 }] : []);
