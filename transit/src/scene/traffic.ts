// The road vehicles at true size: grey cars and vans, and the real buses.
import { Euler, InstancedMesh, Matrix4 } from 'three';
import { pose } from '../lanes.ts';
import { BUS, LONG, makeTraffic } from '../traffic.ts';
import { bendyFront, bendyRear, cityBus } from './bus.ts';
import { box, fleet } from './grey.ts';
import type { Tone } from './grey.ts';
import { model } from './kit.ts';

/** One body along x, middle at x 0: the lower part, a dark window band and the roof. */
export function body(tone: Tone, half: number, y0: number, y1: number, w: number, o = 0) {
  const h = y1 - y0, a = y0 + h * 0.42, b = y0 + h * 0.78, r = w / 2;
  box(tone, -half, half, y0, a, o - r, o + r);
  box('glass', 0.05 - half, half - 0.05, a, b, o - r + 0.05, o + r - 0.05);
  box(tone, -half, half, b, y1, o - r, o + r);
}
// The road vehicles face +x, with their middle at x 0.
function car(tone: Tone) {
  box(tone, -2.2, 2.2, 0.25, 0.85, -0.9, 0.9);
  // The cabin sits a little behind the middle.
  box('glass', -1.55, 0.95, 0.85, 1.38, -0.78, 0.78);
  box(tone, -1.3, 0.7, 1.38, 1.45, -0.72, 0.72);
}
const long = (tone: Tone, half: number, high: number, w: number) => body(tone, half, 0.3, high, w);
const PAINT: Tone[] = ['car1', 'car2', 'car3', 'car4'];

export const road = makeTraffic();
/** One moving body: how to put it, its vehicle, its middle behind the front bumper, half its axle distance, and how soft its springs are. */
interface Part { put: (m: Matrix4) => void; of: typeof road.all[number]; mid: number; axle: number; soft: number }
const m = new Matrix4(), tilt = new Matrix4(), turn = new Euler(), fore = pose('eastMid', 0), aft = pose('eastMid', 0);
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
const moving: Part[] = [], meshes: InstancedMesh[] = [];
function enlist(cars: typeof road.all, build: () => void, mid: number, axle: number) {
  if (!cars.length) return;
  const mesh = fleet(cars.length, build);
  meshes.push(mesh);
  cars.forEach((of, i) => moving.push({ put: m => mesh.setMatrixAt(i, m), of, mid, axle, soft: 1 }));
}
PAINT.forEach((tone, n) => {
  const own = (k: string) => road.all.filter(a => a.kind === k && a.paint === n);
  enlist(own('car'), () => car(tone), LONG.car / 2, 1.35);
  enlist(own('van'), () => long(tone, LONG.van / 2, 2.4, 2), LONG.van / 2, 1.6);
});

// The bodies of the buses, and where people stand in them: along the body, then across it.
const own = (k: string) => road.all.filter(a => a.kind === k), DRIVER = [BUS.front - 1.4, -0.7] as const;
const AISLE: [number, number][] = [[2.1, 0.1], [0.9, 0.5], [0.3, -0.2], [-0.8, 0.3], [-2.1, 0], [-3.4, -0.1]];
const BODIES = [
  { of: own('bus'), build: cityBus, mid: BUS.front, axle: BUS.axle, drives: true, stand: [...AISLE, [-4.6, 0.2]] },
  { of: own('bendy'), build: bendyFront, mid: BUS.front, axle: BUS.axle, drives: true, stand: AISLE },
  { of: own('bendy'), build: bendyRear, mid: (BUS.joint + BUS.last) / 2, axle: (BUS.last - BUS.joint) / 2, drives: false, stand: [[1, 0.2], [0.2, -0.3], [-1.6, 0.1], [-3.2, 0.4]] },
].map(b => {
  const { set, done } = model(b.of.length, b.build);
  b.of.forEach(of => moving.push({ put: m => { if (!of.out) set(m, of.door, 0, true); }, of, mid: b.mid, axle: b.axle, soft: 0.3 }));
  return { ...b, model: { done } };
});
const EMPTY = 0.35, FLOOR = 0.33, CAB = 0.05;
/** How many people ride in the buses at most, drivers included. */
export const BUS_SEATS = BODIES.reduce((sum, b) => sum + b.of.length * (b.stand.length + 1), 0);
/** Calls put for each person in a bus, with a number that stays the same. */
export function busRiders(put: (k: number, x: number, y: number, z: number, dx: number, dz: number, drives: boolean) => void) {
  let k = 0;
  for (const b of BODIES) for (const of of b.of) {
    const first = k;
    k += b.stand.length + 1;
    if (of.out) continue;
    axis(of, b.mid, b.axle);
    const at = (i: number, x: number, z: number, y: number, d: number, drives: boolean) => put(i, line.x + x * line.c - z * line.s, y, line.z + x * line.s + z * line.c, d * line.c, d * line.s, drives);
    // The driver sits, so the floor hides the legs.
    if (b.drives) at(first, DRIVER[0], DRIVER[1], CAB, 1, true);
    b.stand.forEach(([x, z], n) => { if ((first + n) * 0.618 % 1 > EMPTY) at(first + n + 1, x, z, FLOOR, n % 2 ? -1 : 1, false); });
  }
}

// How far a car leans for each m/s2: the nose along the way, the side in a bend.
const DIVE = 0.011, ROLL = 0.013;
/** Puts each road vehicle where the traffic has it. The brakes push its nose down, and a bend leans it out. */
export function placeRoad() {
  for (const { put, of, mid, axle, soft } of moving) {
    axis(of, mid, axle);
    m.set(line.c, 0, -line.s, line.x, 0, 1, 0, 0, line.s, 0, line.c, line.z, 0, 0, 0, 1);
    put(m.multiply(tilt.makeRotationFromEuler(turn.set(-ROLL * soft * of.v * of.v * line.bend, 0, DIVE * soft * of.a))));
  }
  for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
  for (const b of BODIES) b.model.done();
}
placeRoad();
