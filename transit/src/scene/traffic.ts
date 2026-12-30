// The road vehicles at true size: the cars and vans, and the buses.
import { Matrix4 } from 'three';
import { breath, each } from '../../../shared/breath.js';
import { hangSway, makeSway, stepSway } from '../../../shared/vehicles/springs.js';
import type { Sway } from '../../../shared/vehicles/springs.js';
import { pose } from '../lanes.ts';
import { carsAt } from '../busy.ts';
import { OPENS } from '../hour.ts';
import { BRUSSELS, BUS, makeTraffic, SMALL } from '../traffic.ts';
import { carsOf } from './cars.ts';
import { uniforms } from './lit.ts';
import type { Rare, Small } from '../traffic.ts';
import { V } from './vehicles.ts';

export const road = makeTraffic(7, carsAt(OPENS), V.rare as Rare | null);
/** One body of a bus: how to put it, its vehicle, its middle behind the front bumper, and half its axle distance.
 * sway is the body on its own springs, lean is what it draws, and lead is the body that a trailer hangs on. */
interface Part { put: (m: Matrix4) => void; of: typeof road.all[number]; mid: number; axle: number; size: { wb: number; track: number }; sway: Sway; lean: Sway; lead?: Part }
const m = new Matrix4(), fore = pose('eastMid', 0), aft = pose('eastMid', 0);
// The middle and the heading of the body that axis() read last.
const line = { x: 0, z: 0, c: 1, s: 0, bend: 0 };
// Each axle follows the path. mid is the body's middle behind the front bumper.
function axis(of: Part['of'], mid: number, axle: number) {
  pose(of.path, of.s - mid + axle, fore);
  pose(of.path, of.s - mid - axle, aft);
  const dx = fore.x - aft.x, dz = fore.z - aft.z, d = Math.hypot(dx, dz);
  line.x = (fore.x + aft.x) / 2;
  line.z = (fore.z + aft.z) / 2;
  line.c = dx / d;
  line.s = dz / d;
  line.bend = (fore.dz * aft.dx - fore.dx * aft.dz) / (2 * axle);
}
const own = (k: string) => road.all.filter(a => a.kind === k);
await breath();
const CARS = await each([...SMALL, ...(V.rare ? [V.rare] : [])] as Small[], kind => ({ of: own(kind), ...carsOf(V, kind, own(kind)) }));

// The bodies of the buses, and where people stand in them: along the body, then across it.
const moving: Part[] = [], DRIVER = [BUS.front - 1.4, -0.7] as const;
const AISLE: [number, number][] = [[2.1, 0.1], [0.9, 0.5], [0.3, -0.2], [-0.8, 0.3], [-2.1, 0], [-3.4, -0.1]];
const BODIES = await each([
  { of: own('bus'), body: 'cityBus' as const, mid: BUS.front, axle: BUS.axle, drives: true, stand: [...AISLE, [-4.6, 0.2]] },
  { of: own('bendy'), body: 'bendyFront' as const, mid: BUS.front, axle: BUS.axle, drives: true, stand: AISLE },
  { of: own('bendy'), body: 'bendyRear' as const, mid: (BUS.joint + BUS.last) / 2, axle: (BUS.last - BUS.joint) / 2, drives: false, stand: [[1, 0.2], [0.2, -0.3], [-1.6, 0.1], [-3.2, 0.4]] },
], b => {
  // Each body stands ready in both liveries, since a bus changes its colours in the dark.
  const flemish = V.body(b.body, b.of.length, { livery: 'flemish' }), brussels = V.body(b.body, b.of.length, { livery: 'brussels' });
  const parts = b.of.map(of => {
    const lead = b.drives ? undefined : moving.find(p => p.of === of), sway = makeSway(), lean = lead ? makeSway() : sway;
    return { put: (m: Matrix4) => (of.paint < BRUSSELS ? brussels : flemish).set(m, { near: of.door, sway: lean }), of, mid: b.mid, axle: b.axle, size: { wb: 2 * b.axle, track: BUS.track }, sway, lean, lead };
  });
  moving.push(...parts);
  return { ...b, parts, done() { flemish.done(); brussels.done(); } };
});
const EMPTY = 0.35, FLOOR = BUS.floor, CAB = 0.05, JOINT = BUS.front - BUS.joint;
/** How many people ride in the buses at most, drivers included. */
export const BUS_SEATS = BODIES.reduce((sum, b) => sum + b.of.length * (b.stand.length + 1), 0);
/** Calls put for each person in a bus, with a number that stays the same. */
export function busRiders(put: (k: number, x: number, y: number, z: number, dx: number, dz: number, drives: boolean) => void) {
  let k = 0;
  for (const b of BODIES) for (const { of, lean } of b.parts) {
    const first = k;
    k += b.stand.length + 1;
    if (of.out) continue;
    axis(of, b.mid, b.axle);
    const at = (i: number, x: number, z: number, y: number, d: number, drives: boolean) => put(i, line.x + x * line.c - z * line.s, y + lean.y + x * lean.pitch + z * lean.roll, line.z + x * line.s + z * line.c, d * line.c, d * line.s, drives);
    // The driver sits, so the floor hides the legs.
    if (b.drives) at(first, DRIVER[0], DRIVER[1], CAB, 1, true);
    b.stand.forEach(([x, z], n) => { if ((first + n) * 0.618 % 1 > EMPTY) at(first + n + 1, x, z, FLOOR, n % 2 ? -1 : 1, false); });
  }
}

// The road under the headlamps, at night.
const beams = V.beams(road.all.length);
const stand = () => m.set(line.c, 0, -line.s, line.x, 0, 1, 0, 0, line.s, 0, line.c, line.z, 0, 0, 0, 1);
/** Puts each road vehicle where the traffic has it, dt seconds on. The brakes push a nose down on its springs, and a bend leans the body out. */
export function placeRoad(dt = 0) {
  for (const { of, mid, axle, set, done } of CARS) {
    for (const a of of) if (!a.out) { axis(a, mid, axle); set(a, stand(), line.bend, dt); beams.set(m, mid); }
    done();
  }
  for (const { put, of, mid, axle, size, sway, lean, lead } of moving) {
    if (of.out) continue;
    axis(of, mid, axle);
    if (dt > 0) stepSway(sway, size, dt, of.a, 0, of.v * of.v * line.bend, null, V.busSprings);
    if (lead) hangSway(lean, sway, axle, lead.sway, JOINT);
    put(stand());
    if (!lead) beams.set(m, mid);
  }
  for (const b of BODIES) b.done();
  beams.done(uniforms.uLampK.value);
}
placeRoad();
