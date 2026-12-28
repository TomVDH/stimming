// The trams and the bicycles: the shared vehicles where the traffic has them, with all who ride in the streets.
import { Color, Matrix4 } from 'three';
import { reduced } from '../../../../shared/stim.js';
import type { Figure } from '../../../../shared/diorama/people.js';
import type { Body } from '../../../../shared/vehicles/index.js';
import type { BodyId } from '../../../../shared/vehicles/sizes.js';
import { TRAINS } from '../../../../shared/vehicles/sizes.js';
import { rideTrain, seatsIn } from '../../scene/riders.ts';
import type { Ride } from '../../scene/riders.ts';
import { COUNT, tramJoint, tramPart, tramShown } from '../traffic.ts';
import type { Mover } from '../traffic.ts';
import { buses } from './buses.ts';
import { body, placeCars, stand, traffic } from './cars.ts';
import { V } from './light.ts';

const m = new Matrix4();
const { cars: PARTS } = TRAINS.tram;
const TRAM = { livery: 'flemish' as const }, TRAMS = new Map<BodyId, Body>(), count = (id: BodyId) => PARTS.filter(c => c.body === id).length;
for (const { body: id } of PARTS) if (!TRAMS.has(id)) TRAMS.set(id, V.body(id, COUNT.tram * count(id), TRAM));
const folds = V.body('tramFold', COUNT.tram * (PARTS.length - 1), TRAM);
/** Part i of a tram, or null while it is not yet on its way. */
const partOf = (a: Mover, i: number) => tramShown(a, i) ? tramPart(a.route, a.s, i) : null;
type Spot = NonNullable<ReturnType<typeof partOf>>;
const seat = ({ x, y, z, dx, dz }: Spot, back = false) => { const c = back ? -dx : dx, n = back ? -dz : dz; return m.set(c, 0, -n, x, 0, 1, 0, y, n, 0, c, z, 0, 0, 0, 1); };
/** Puts the trams. Their platforms lie on the right. */
function placeTrams() {
  for (const a of traffic.trams) PARTS.forEach(({ body: id, back }, i) => {
    const p = partOf(a, i);
    if (!p) return;
    TRAMS.get(id)!.set(seat(p, back), { near: back ? 0 : a.door, far: back ? a.door : 0, leads: !back });
    if (i + 1 < PARTS.length && tramShown(a, i + 1)) folds.set(seat(tramJoint(a, i)));
  });
  for (const b of TRAMS.values()) b.done();
  folds.done();
}

const { set: setBike, done: bikesDone } = V.body('cityBike', COUNT.bike), riders: Figure[] = [];
/** The bicycles' paints. */
export const PAINT = [0x16181a, 0x1b2430, 0x5a1a18, 0x2e4a3a, 0x6f7376, 0x8a8f92, 0x274a63, 0x3a2c22, 0xa58a4a, 0x7c3b2a].map(c => new Color(c));
/** Half a bicycle, and how far each wheel stands from its middle. */
const HALF = 0.9, WHEEL = 0.55;
/** Puts each bicycle where its rider has it. One who walks goes on the left of the bicycle. */
function placeBikes() {
  riders.length = 0;
  for (const c of traffic.bikes) {
    if (c.out || c.seen < 0.05) continue;
    stand(m, c, HALF, WHEEL);
    const n = Math.floor(c.tone * 100), side = c.walks ? 0.12 : 0, back = c.walks ? 0.35 : 0.15, { x: px, z: pz, dx, dz } = body, py = m.elements[13], rides = !c.walks && c.v > 0.15;
    setBike(m.setPosition(px - dz * side, py, pz + dx * side), { paint: PAINT[n % PAINT.length] });
    riders.push({ x: px + 2 * dz * side - dx * back, y: py, z: pz - 2 * dx * side - dz * back, dx, dz, pose: rides ? 0 : 15, build: [0, 0, 1, 6, 7, 8][n % 6], seed: n * 0.31, ph: c.ph, gait: c.walks ? reduced() ? 0 : Math.min(1, c.v) : rides ? -1 : 0, seen: c.seen });
  }
  bikesDone();
}
/** Calls put for each cyclist. */
export function cyclists(put: (f: Figure) => void) { riders.forEach(put); }

/** Puts all where the traffic has them, dt seconds on. */
export function placeTraffic(dt = 0) {
  placeCars(dt);
  buses.place(dt);
  placeTrams();
  placeBikes();
}
const SEATS = seatsIn('tram', PARTS);
/** How many people ride in the buses and the trams at most, the drivers included. */
export const TRAFFIC_SEATS = buses.seats + COUNT.tram * SEATS;
/** Calls put for each person in a bus or a tram, with a number that stays the same. */
export function trafficRiders(put: Ride) {
  buses.riders(put);
  traffic.trams.forEach((a, t) => rideTrain('tram', PARTS, buses.seats + t * SEATS, i => partOf(a, i), put));
}
/** Moves all in the streets on by dt seconds. Cyclists brake for the people. */
export function runTraffic(dt: number, people: Parameters<typeof traffic.step>[1] = []) { traffic.step(dt, people); placeTraffic(dt); }
