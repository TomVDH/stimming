// The grey road vehicles at true size.
import { InstancedMesh, Matrix4 } from 'three';
import { LONG, makeTraffic, pose } from '../traffic.ts';
import { box, fleet } from './grey.ts';
import type { Tone } from './grey.ts';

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
// A bendy bus has two bodies with a bellows between them.
const FRONT = 10, REAR = 7.1;

export const road = makeTraffic();
/** One moving body: its mesh and index, its vehicle, its middle behind the front bumper, half its axle distance. */
interface Part { mesh: InstancedMesh; i: number; of: typeof road.all[number]; mid: number; axle: number }
const moving: Part[] = [], meshes: InstancedMesh[] = [];
function enlist(cars: typeof road.all, build: () => void, mid: number, axle: number) {
  if (!cars.length) return;
  const mesh = fleet(cars.length, build);
  meshes.push(mesh);
  cars.forEach((of, i) => moving.push({ mesh, i, of, mid, axle }));
}
PAINT.forEach((tone, n) => {
  const own = (k: string) => road.all.filter(a => a.kind === k && a.paint === n);
  enlist(own('car'), () => car(tone), LONG.car / 2, 1.35);
  enlist(own('van'), () => long(tone, LONG.van / 2, 2.4, 2), LONG.van / 2, 1.6);
});
enlist(road.all.filter(a => a.kind === 'bus'), () => long('bus', LONG.bus / 2, 3, 2.55), LONG.bus / 2, 2.95);
const bendy = road.all.filter(a => a.kind === 'bendy');
enlist(bendy, () => long('bus', FRONT / 2, 3, 2.55), FRONT / 2, 2.9);
enlist(bendy, () => { long('bus', REAR / 2, 3, 2.55); box('glass', REAR / 2, REAR / 2 + 0.9, 0.5, 2.85, -1.15, 1.15); }, LONG.bendy - REAR / 2, 2.4);

const m = new Matrix4(), fore = pose('eastMid', 0), aft = pose('eastMid', 0);
/** Puts each road vehicle where the traffic has it. Each axle follows the path. */
export function placeRoad() {
  for (const { mesh, i, of, mid, axle } of moving) {
    pose(of.path, of.s - mid + axle, fore);
    pose(of.path, of.s - mid - axle, aft);
    const dx = fore.x - aft.x, dz = fore.z - aft.z, d = Math.hypot(dx, dz), c = dx / d, s = dz / d;
    m.set(c, 0, -s, (fore.x + aft.x) / 2, 0, 1, 0, 0, s, 0, c, (fore.z + aft.z) / 2, 0, 0, 0, 1);
    mesh.setMatrixAt(i, m);
  }
  for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
}
placeRoad();
