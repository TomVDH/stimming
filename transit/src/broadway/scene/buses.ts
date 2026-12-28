// The buses on the streets: the shared North American buses where the traffic has them, with the poles of the trolleybuses on their wires.
import { Matrix4, Vector3 } from 'three';
import { COACH } from '../../../../shared/vehicles/sizes.js';
import type { BodyId } from '../../../../shared/vehicles/sizes.js';
import { hangSway, makeSway, stepSway } from '../../../../shared/vehicles/springs.js';
import type { Sway } from '../../../../shared/vehicles/springs.js';
import { street, trench } from '../dims.ts';
import { START } from '../north.ts';
import type { Bus, Vehicle } from '../traffic.ts';
import { LINES, reach } from '../wires.ts';
import type { Spot } from '../wires.ts';
import { road, stand } from './cars.ts';
import { sunkTo } from './grey.ts';
import { V } from './light.ts';

const { first, solo, bendy, pole, track, floor } = COACH, tilt = new Matrix4();
/** One body: its middle behind the front bumper, half its axle distance, the foot of the poles behind the bumper, where it has them,
 * and where people stand in it: along it, then across it. */
interface Kind { bus: Bus; body: BodyId; mid: number; axle: number; poles?: number; stand: [number, number][] }
const front = { mid: (first + bendy.second) / 2, axle: (bendy.second - first) / 2 }, rear = { mid: (bendy.joint + bendy.last) / 2, axle: (bendy.last - bendy.joint) / 2 };
const AISLE: [number, number][] = [[2.2, 0.1], [1.2, -0.2], [0.2, 0.2], [-0.9, -0.1], [-2, 0.2]], REAR: [number, number][] = [[1.2, 0.1], [0.2, -0.2], [-1, 0.2], [-2, -0.1], [-3.4, 0.1]];
const KINDS: Kind[] = [
  { bus: 'trolley', body: 'coach', mid: (first + solo.second) / 2, axle: (solo.second - first) / 2, poles: solo.pole, stand: [...AISLE, [-3.1, 0.1], [-4.4, -0.1]] },
  { bus: 'trolleyBendy', body: 'coachFront', ...front, stand: AISLE }, { bus: 'trolleyBendy', body: 'coachRear', ...rear, poles: bendy.pole, stand: REAR },
  { bus: 'rapid', body: 'rapidFront', ...front, stand: [...AISLE, [1.7, 0.2], [-0.4, 0.1]] }, { bus: 'rapid', body: 'rapidRear', ...rear, stand: [...REAR, [0.7, 0.1], [-1.5, -0.2]] },
];
interface Part { at: Matrix4; of: Vehicle; sway: Sway; lean: Sway; lead?: Part; hid: boolean }
const parts: Part[] = [], BODIES = KINDS.map(k => {
  const of = road.all.filter(a => a.kind === k.bus), trailer = k.body.endsWith('Rear');
  const own = of.map((a): Part => { const lead = trailer ? parts.find(p => p.of === a) : undefined, sway = makeSway(); return { at: new Matrix4(), of: a, sway, lean: lead ? makeSway() : sway, lead, hid: false }; });
  parts.push(...own);
  return { ...k, own, body: V.body(k.body, of.length) };
});
const POLES = V.body('trolleyPoles', road.all.filter(a => a.kind === 'trolley' || a.kind === 'trolleyBendy').length);

// The poles as they are built: they lean back by this much, from a foot over their x 0.
const REST = Math.asin((pole.wire - pole.pivot) / pole.long);
const foot = new Vector3(), way = new Vector3(), side = new Vector3(), up = new Vector3(0, 1, 0), fore = new Vector3(), tip: Spot = [0, 0, 0];
/** Turns the poles round their foot, from the roof to the wires. place is the body's own, and x the foot's place on it. */
function lift(a: Vehicle, place: Matrix4, x: number, behind: number) {
  foot.set(x, pole.pivot, 0).applyMatrix4(place);
  reach(LINES[a.path]!, a.s - behind, [foot.x, foot.y, foot.z], tip);
  way.set(tip[0], tip[1], tip[2]).sub(foot).normalize();
  // The heading of the poles, level, and square to it the way across.
  fore.set(-way.x, 0, -way.z).normalize();
  side.crossVectors(fore, up);
  const turn = Math.asin(way.y) - REST, c = Math.cos(turn), s = Math.sin(turn);
  tilt.set(fore.x * c, fore.x * s, side.x, 0, -s, c, 0, 0, fore.z * c, fore.z * s, side.z, 0, 0, 0, 0, 1);
  // The poles are built over the road, so their foot goes to the middle first.
  const e = tilt.elements;
  tilt.setPosition(foot.x - e[4] * pole.pivot, foot.y - e[5] * pole.pivot, foot.z - e[6] * pole.pivot);
  POLES.set(tilt);
}
/** True for a bus on the strip behind the trench while the strip is cut under its middle. It goes in one step. */
const gone = ({ of, at: { elements: e } }: Part) => of.path === 'layover' && e[12] > START && e[14] < trench(e[12]).north && sunkTo() < street(e[12], e[14]) + 1.7;
/** Shows or hides the buses on the strip as it sinks. True where one changed. */
export function sinkBuses(): boolean {
  if (!parts.some(p => !p.of.out && p.hid !== gone(p))) return false;
  placeBuses();
  return true;
}
/** Puts each bus where the traffic has it, dt seconds on. */
export function placeBuses(dt = 0) {
  for (const { body, own, mid, axle, poles } of BODIES) {
    for (const part of own) {
      const { at: m, of, sway, lean, lead } = part;
      if (of.out) continue;
      const bend = stand(m, of, mid, axle);
      if (dt > 0) stepSway(sway, { wb: 2 * axle, track }, dt, of.a, 0, of.v * of.v * bend, null, V.busSprings);
      if (lead) hangSway(lean, sway, axle, lead.sway, front.mid - bendy.joint);
      part.hid = gone(part);
      if (part.hid) continue;
      body.set(m, { near: of.door, sway: lean });
      if (poles) lift(of, m, mid - poles, poles);
    }
    body.done();
  }
  POLES.done();
}

// The driver sits, so the floor hides the legs. x is counted from the bumper.
const DRIVER = { behind: 1.5, across: -0.67, y: 0.12 }, EMPTY = 0.25, spot = new Vector3();
/** How many people ride in the buses at most, drivers included. */
export const BUS_SEATS = BODIES.reduce((sum, b) => sum + b.own.length * (b.stand.length + 1), 0);
/** Calls put for each person in a bus, with a number that stays the same. */
export function busRiders(put: (k: number, x: number, y: number, z: number, dx: number, dz: number, drives: boolean) => void) {
  let k = 0;
  for (const { own, stand: places, mid } of BODIES) for (const { at, of, lead, hid } of own) {
    const from = k, [dx, , dz] = at.elements;
    k += places.length + 1;
    if (of.out || hid) continue;
    const seat = (i: number, x: number, z: number, y: number, d: number, drives: boolean) => { spot.set(x, y, z).applyMatrix4(at); put(i, spot.x, spot.y, spot.z, d * dx, d * dz, drives); };
    if (!lead) seat(from, mid - DRIVER.behind, DRIVER.across, DRIVER.y, 1, true);
    // The fast bus starts empty, and fills at its stop.
    if (of.route === 'waits' || of.route === 'starts' && !of.served) continue;
    if (of.route === 'ends' && of.served) continue;
    places.forEach(([x, z], n) => { if ((from + n) * 0.618 % 1 > EMPTY) seat(from + n + 1, x, z, floor, n % 2 ? -1 : 1, false); });
  }
}
