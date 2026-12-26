// The buses on the streets: the shared North American buses where the traffic has them, with the poles of the trolleybuses on their wires.
import { Matrix4, Vector3 } from 'three';
import { COACH } from '../../../../shared/vehicles/sizes.js';
import type { BodyId } from '../../../../shared/vehicles/sizes.js';
import { hangSway, makeSway, stepSway } from '../../../../shared/vehicles/springs.js';
import type { Sway } from '../../../../shared/vehicles/springs.js';
import type { Bus, Vehicle } from '../traffic.ts';
import { LINES, reach } from '../wires.ts';
import type { Spot } from '../wires.ts';
import { road, stand } from './cars.ts';
import { V } from './light.ts';

const { first, solo, bendy, pole, track } = COACH, m = new Matrix4(), tilt = new Matrix4();
/** One body: its middle behind the front bumper, half its axle distance, and the foot of the poles behind the bumper, where it has them. */
interface Kind { bus: Bus; body: BodyId; mid: number; axle: number; poles?: number }
const front = { mid: (first + bendy.second) / 2, axle: (bendy.second - first) / 2 }, rear = { mid: (bendy.joint + bendy.last) / 2, axle: (bendy.last - bendy.joint) / 2 };
const KINDS: Kind[] = [
  { bus: 'trolley', body: 'coach', mid: (first + solo.second) / 2, axle: (solo.second - first) / 2, poles: solo.pole },
  { bus: 'trolleyBendy', body: 'coachFront', ...front }, { bus: 'trolleyBendy', body: 'coachRear', ...rear, poles: bendy.pole },
  { bus: 'rapid', body: 'rapidFront', ...front }, { bus: 'rapid', body: 'rapidRear', ...rear },
];
interface Part { of: Vehicle; sway: Sway; lean: Sway; lead?: Part }
const parts: Part[] = [], BODIES = KINDS.map(k => {
  const of = road.all.filter(a => a.kind === k.bus), trailer = k.body.endsWith('Rear');
  const own = of.map((a): Part => { const lead = trailer ? parts.find(p => p.of === a) : undefined, sway = makeSway(); return { of: a, sway, lean: lead ? makeSway() : sway, lead }; });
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
/** Puts each bus where the traffic has it, dt seconds on. */
export function placeBuses(dt = 0) {
  for (const { body, own, mid, axle, poles } of BODIES) {
    for (const { of, sway, lean, lead } of own) {
      if (of.out) continue;
      const bend = stand(m, of, mid, axle);
      if (dt > 0) stepSway(sway, { wb: 2 * axle, track }, dt, of.a, 0, of.v * of.v * bend, null, V.busSprings);
      if (lead) hangSway(lean, sway, axle, lead.sway, front.mid - bendy.joint);
      body.set(m, { near: of.door, sway: lean });
      if (poles) lift(of, m, mid - poles, poles);
    }
    body.done();
  }
  POLES.done();
}
