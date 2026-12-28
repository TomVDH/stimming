// Who rides in the trains, the trams and the buses of any place: where people stand in each car, and which places are taken. No three.js here.
import { BUS, TRAINS } from '../../../shared/vehicles/sizes.js';
import type { TrainKind, Unit } from '../../../shared/vehicles/sizes.js';

/** Calls for one person: a number that stays the same, the place, the heading, and true for the driver. */
export type Ride = (k: number, x: number, y: number, z: number, dx: number, dz: number, drives: boolean) => void;
/** Where a car stands: its middle, the height of its rails or road, and the unit vector of its way. */
export interface Stands { x: number; y: number; z: number; dx: number; dz: number }
/** A place in a car: along it from its middle, across it, and over the floor by the doors. */
type Seat = readonly [x: number, z: number, up?: number];
const AISLE: Seat[] = [[-7.2, 0.3], [-6.6, -0.4], [-4.8, 0.05], [-2.6, -0.1], [0.3, 0.1], [2.9, -0.1], [5, 0.05], [6.7, 0.45], [7.3, -0.25]], COACH: Seat[] = [[-11.9, 0.3], [-7.1, 0.05], [-3.6, -0.05], [0.4, 0.05], [4.2, 0], [8.3, -0.05], [11.7, 0.4]];
const METRO: Seat[] = [[-6.2, 0.3], [-4.6, -0.3], [-2.4, 0.1], [-0.6, -0.3], [1.4, 0.3], [3.4, -0.1], [5.6, 0.2]], TRAM: Seat[] = [[-1.9, 0.1], [-0.4, -0.2], [1.1, 0.2], [2, -0.1]];
const SEATS: Partial<Record<TrainKind, Seat[]>> = { train: AISLE, ic: COACH, hst: [[-7.4, 0.05], [-1.2, -0.05], [4.6, 0]], hstRed: [[-5.2, 0.05], [0.6, -0.05], [5.4, 0]], hstBlue: [[-6.8, 0.05], [-0.8, -0.05], [3, 0]], double: [[-7.2, 0.3], [6.8, 0.35], [-3.5, 0.05, -0.36], [1.8, 0, -0.36], [-5.3, 0.05, 1.72], [-0.1, 0, 1.72], [3.6, -0.05, 1.72]], subway: METRO, metro: METRO, lightTrain: METRO, corridor: COACH, tram: TRAM };
/** This share of the places is empty. */
const EMPTY = 0.35, FULL = new Set(['icLoco', 'redPower', 'corridorLoco']);
/** The places in a train of these cars, with the driver's. */
export const seatsIn = (kind: TrainKind, cars: readonly Unit[]) => 1 + cars.length * (SEATS[kind]?.length ?? 0);
/** Calls put for all who ride in one train or tram. first is its first number, and at gives where car i stands, or null where it is not there. */
export function rideTrain(kind: TrainKind, cars: readonly Unit[], first: number, at: (i: number) => Stands | null, put: Ride) {
  const { floor, driver } = TRAINS[kind], seats = SEATS[kind] ?? [];
  cars.forEach((car, i) => {
    const p = at(i);
    if (!p) return;
    const stand = (k: number, u: number, v: number, y: number, d: number, drives: boolean) => put(k, p.x + u * p.dx - v * p.dz, p.y + y, p.z + u * p.dz + v * p.dx, d * p.dx, d * p.dz, drives);
    if (!i && driver) stand(first, driver[0], 0, driver[1], 1, true);
    // No passenger rides in an engine, or where the car is too short.
    if (!FULL.has(car.body)) seats.forEach(([u, v, up = 0], n) => {
      const k = first + 1 + i * seats.length + n;
      if (Math.abs(u) < car.long / 2 - 0.9 && k * 0.618 % 1 > EMPTY) stand(k, (car.back ? -u : u) + (k * 0.367 % 1 - 0.5) * 0.4, v, floor + up, n % 2 ? 1 : -1, false);
    });
  });
}
const BUS_AISLE: Seat[] = [[2.1, 0.1], [0.9, 0.5], [0.3, -0.2], [-0.8, 0.3], [-2.1, 0], [-3.4, -0.1]], BUS_REAR: Seat[] = [[1, 0.2], [0.2, -0.3], [-1.6, 0.1], [-3.2, 0.4]];
/** The places in one bus, with the driver's. */
export const BUS_SEATS = 1 + BUS_AISLE.length + BUS_REAR.length;
/** Calls put for all who ride in one bus. front is its first body, and rear the second one of a bendy bus. */
export function rideBus(first: number, front: Stands, rear: Stands | null, put: Ride) {
  const stand = (p: Stands, k: number, u: number, v: number, y: number, d: number, drives: boolean) => put(k, p.x + u * p.dx - v * p.dz, p.y + y, p.z + u * p.dz + v * p.dx, d * p.dx, d * p.dz, drives);
  // The driver sits, so the floor hides the legs.
  stand(front, first, BUS.front - 1.4, -0.7, 0.05, 1, true);
  [front, rear].forEach((p, b) => { if (p) (b ? BUS_REAR : BUS_AISLE).forEach(([u, v], n) => { const k = first + 1 + b * BUS_AISLE.length + n; if (k * 0.618 % 1 > EMPTY) stand(p, k, u, v, BUS.floor, n % 2 ? -1 : 1, false); }); });
}
