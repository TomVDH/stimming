// The trains on their tracks: the shared SkyTrain, commuter train and freight cars, where trains.ts has them.
import { Color, Matrix4 } from 'three';
import { BOX, TRAINS as SIZES } from '../../../../shared/vehicles/sizes.js';
import type { BodyId, Unit } from '../../../../shared/vehicles/sizes.js';
import { path } from '../../lines.ts';
import { rideTrain, seatsIn } from '../../scene/riders.ts';
import type { Ride } from '../../scene/riders.ts';
import type { Point } from '../../lines.ts';
import { BLOCK, RAIL, toTrack } from '../dims.ts';
import { TRACKS } from '../map.ts';
import { COMMUTER, CUTS, HALT, MAINS, makeCommuter, makeShunt, METROS, metroAt, OPENS, placeOn, seen, SKY, SPOT, wagon, YARD_WAY } from '../trains.ts';
import type { Place } from '../trains.ts';
import { blocksIn, PARTS } from './grey.ts';
import { V } from './light.ts';

const m = new Matrix4(), up = new Matrix4();
/** The matrix of a car. One that faces the rear turns round. */
const at = ({ x, y, z, dx, dz }: Place, back = false) => { const d = back ? -1 : 1; return m.set(d * dx, 0, -d * dz, x, 0, 1, 0, y, d * dz, 0, d * dx, z, 0, 0, 0, 1); };
const count = (cars: readonly Unit[], body: BodyId) => cars.filter(c => c.body === body).length;
const kinds = (cars: readonly Unit[]) => [...new Set(cars.map(c => c.body))];
/** Makes as many copies of each body as the rows can show at once. */
const models = (cars: readonly Unit[], times: number) => new Map(kinds(cars).map(b => [b, V.body(b, count(cars, b) * times)]));

const PAINTS: Partial<Record<BodyId, Color[]>> = Object.fromEntries(Object.entries({
  wellCar: [0x6d2f22, 0x8f7124, 0x4d565e], hopper: [0xb9b6ab, 0xb9b6ab, 0x8c4430, 0x9b9a94], tankCar: [0x202224, 0x202224, 0xbfbdb5],
  container: [0x7d2c20, 0x27547c, 0x2b5f4e, 0xa9a69c, 0x545d68, 0x9a5423, 0x223f63, 0xc7c4ba, 0x6b2a2a],
}).map(([k, list]) => [k, list.map(c => new Color(c))]));
const paint = (body: BodyId, u: number) => { const list = PAINTS[body]; return list && list[Math.floor(u * list.length)]; };
const chance = (i: number, k: number) => { const s = Math.sin(i * 12.99 + k * 78.23) * 43758.5; return s - Math.floor(s); };
/** The height of a container over the rails: the lower one, then the one on it. */
const stack = (k: number) => BOX.floor + 0.02 + k * (BOX.high + 0.02);

const sky = models(SKY.row.cars, METROS), commuter = models(COMMUTER.row.cars, MAINS.length);
const yard = new Map([...new Set(CUTS.flatMap(c => kinds(c.cars)))].map(b => [b, V.body(b, Math.max(...CUTS.map(c => count(c.cars, b))))])), load = V.body('container', 6);
/** The commuter trains. The hour goes to TRAINS.set(). */
export const TRAINS = makeCommuter();
const shunt = makeShunt();
let time = OPENS;
/** Puts each car where the timetable has it. */
export function placeTrains() {
  for (let k = 0; k < METROS; k++) {
    const { way, s, door } = metroAt(time, k);
    SKY.row.cars.forEach(({ body, long, back }, i) => {
      const p = placeOn(way, SKY.y, s, SKY.row.mids[i], long);
      if (seen(p, long)) sky.get(body)!.set(at(p, back), { near: back ? door : 0, far: back ? 0 : door, leads: !back });
    });
  }
  TRAINS.all.forEach((a, k) => {
    if (a.state === 'away') return;
    const { way, right } = MAINS[k];
    COMMUTER.row.cars.forEach(({ body, long, back }, i) => {
      const p = placeOn(way, COMMUTER.y, HALT[k] - a.off, COMMUTER.row.mids[i], long);
      // Going out, the locomotive leads, and its front faces the rear of the row.
      if (seen(p, long)) commuter.get(body)!.set(at(p, back), { near: right ? a.door : 0, far: right ? 0 : a.door, leads: !!back === (a.state === 'out') });
    });
  });
  const { a } = shunt, cut = CUTS[a.cut];
  if (a.state !== 'away') cut.cars.forEach(({ body, long, back }, i) => {
    const p = placeOn(YARD_WAY, RAIL.yard, SPOT - a.off, cut.mids[i], long);
    if (!seen(p, long)) return;
    yard.get(body)!.set(at(p, back), { leads: true, paint: paint(body, chance(a.cut, i)) });
    if (body === 'wellCar') for (const j of [0, 1]) load.set(up.makeTranslation(0, stack(j), 0).premultiply(m), { paint: paint('container', chance(a.cut + 3, 2 * i + j)) });
  });
  for (const b of [...sky.values(), ...commuter.values(), ...yard.values(), load]) b.done();
}
/** The seconds on the SkyTrain's clock. */
export const metroTime = () => time;
// Where people stand in a coach: on its lower floor by the doors, along it.
const COACH = [-9.6, -7.9, -6.9, -0.6, 0.8, 6.6, 7.7, 9.8], EMPTY = 0.4, metroSeats = seatsIn('metro', SKY.row.cars), perTrain = 1 + COMMUTER.row.cars.length * COACH.length;
/** How many people ride in the trains at most. */
export const TRAIN_SEATS = METROS * metroSeats + MAINS.length * perTrain;
/** Calls put for all who ride. Nobody rides past the last platform of the SkyTrain, or in a commuter train that stands at noon. */
export function trainRiders(put: Ride) {
  for (let k = 0; k < METROS; k++) {
    const { way, s, leg } = metroAt(time, k);
    if (leg > 1 && leg < 5) continue;
    rideTrain('metro', SKY.row.cars, k * metroSeats, i => { const p = placeOn(way, SKY.y, s, SKY.row.mids[i], SKY.row.cars[i].long); return seen(p, SKY.row.cars[i].long) ? p : null; }, put);
  }
  TRAINS.all.forEach((a, k) => {
    // The morning's people get off, and the afternoon's get on.
    const full = TRAINS.service === 'arrive' ? a.state === 'in' : TRAINS.service === 'leave' && a.state === 'out', first = METROS * metroSeats + k * perTrain;
    if (a.state === 'away' || !full) return;
    COMMUTER.row.cars.forEach(({ body, long }, i) => {
      const p = placeOn(MAINS[k].way, COMMUTER.y, HALT[k] - a.off, COMMUTER.row.mids[i], long);
      if (body !== 'commuterLoco' && seen(p, long)) COACH.forEach((u, n) => { const id = first + 1 + i * COACH.length + n, w = n % 2 ? 0.5 : -0.4; if (id * 0.618 % 1 > EMPTY) put(id, p.x + p.dx * u - p.dz * w, p.y + SIZES.commuter.floor, p.z + p.dz * u + p.dx * w, p.dx, p.dz, false); });
    });
  });
}
/** Moves the trains on by dt seconds. */
export function runTrains(dt: number) { time += dt; TRAINS.step(dt); shunt.step(dt); placeTrains(); }

/** Fills the yard with standing wagons, where two tracks leave room for them. They cast their shadow as boxes of the distance field. */
export function wagons() {
  const list: { p: Place; body: BodyId; u: number; loads: number[] }[] = [], ride = Array.from({ length: 60 }, (_, i) => YARD_WAY.at(YARD_WAY.long * i / 59));
  const clear = ([x, z]: Point, line: readonly Point[]) => toTrack([x, z], line) > 3.1 && Math.abs(x) < BLOCK.x1 - 0.5;
  // The yard's locomotive needs its track free.
  const free = (p: Point) => ride.every((a, i) => { const b = ride[i + 1]; if (!b) return true; const u = b.x - a.x, v = b.z - a.z, t = Math.min(1, Math.max(0, ((p[0] - a.x) * u + (p[1] - a.z) * v) / (u * u + v * v))); return Math.hypot(a.x + u * t - p[0], a.z + v * t - p[1]) > 3; });
  for (const [i, { kind, line }] of TRACKS.entries()) {
    const way = path(line);
    if (kind !== 'yard' || way.long < 60 || line.some(p => p[1] > 0)) continue;
    // Wagons of one kind stand together.
    let s = way.long - 8 - 12 * chance(i, 1), left = 0, body: BodyId = 'wellCar';
    for (let n = 0; s > 12; n++) {
      if (left-- <= 0) { const r = chance(i, 20 + n); body = r < 0.5 ? 'wellCar' : r < 0.8 ? 'hopper' : 'tankCar'; left = 1 + Math.floor(chance(i, 40 + n) * 4); }
      const { long } = wagon(body), p = placeOn(way, RAIL.yard, s, long / 2, long), half: Point = [p.dx * long / 2, p.dz * long / 2];
      s -= long + 0.5;
      if (s < 0) break;
      const spots: Point[] = [[p.x, p.z], [p.x + half[0], p.z + half[1]], [p.x - half[0], p.z - half[1]]];
      if (!spots.every(q => clear(q, line) && free(q)) || chance(i, 60 + n) < 0.16) continue;
      const r = chance(i, 80 + n);
      list.push({ p, body, u: chance(i, 100 + n), loads: body === 'wellCar' ? Array.from({ length: r < 0.7 ? 2 : r < 0.92 ? 1 : 0 }, (_, j) => chance(i + j, 120 + n)) : [] });
      const side: Point = [-p.dz * 1.4, p.dx * 1.4], high = body === 'wellCar' ? 0.4 + 2.75 * list[list.length - 1].loads.length + 0.4 : 4.4;
      PARTS.known('steel', null, blocksIn([[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]): Point => [p.x + half[0] * a * 0.94 + side[0] * b, p.z + half[1] * a * 0.94 + side[1] * b]), RAIL.yard + 0.5, RAIL.yard + high));
    }
  }
  const parked = new Map((['wellCar', 'hopper', 'tankCar'] as const).map(b => [b as BodyId, V.body(b, Math.max(1, list.filter(w => w.body === b).length), { parked: true })]));
  const boxes = V.body('container', Math.max(1, list.reduce((sum, w) => sum + w.loads.length, 0)), { parked: true });
  for (const { p, body, u, loads } of list) {
    parked.get(body)!.set(at(p), { paint: paint(body, u) });
    loads.forEach((v, j) => boxes.set(up.makeTranslation(0, stack(j), 0).premultiply(m), { paint: paint('container', v) }));
  }
  for (const b of [...parked.values(), boxes]) b.done();
}
