// The grey vehicles at true size. The road traffic drives; the trams and trains stand still.
import { InstancedMesh, Matrix4 } from 'three';
import { BEAM, FLOOR, LINE, SIDE, STATION, SUB } from '../dims.ts';
import { LONG, makeTraffic, pose } from '../traffic.ts';
import { box, fleet } from './grey.ts';
import type { Tone } from './grey.ts';

/** Puts a box in a line's own frame: along it, up, and across it. */
type Put = (tone: Tone, s0: number, s1: number, y0: number, y1: number, o0: number, o1: number) => void;

// One body: the lower part, a dark window band and the roof.
function body(put: Put, tone: Tone, s0: number, s1: number, y0: number, y1: number, o: number, w: number) {
  const h = y1 - y0, a = y0 + h * 0.42, b = y0 + h * 0.78, r = w / 2;
  put(tone, s0, s1, y0, a, o - r, o + r);
  put('glass', s0 + 0.05, s1 - 0.05, a, b, o - r + 0.05, o + r - 0.05);
  put(tone, s0, s1, b, y1, o - r, o + r);
}
// A row of equal bodies, coupled, with its middle at mid.
function set(put: Put, tone: Tone, mid: number, count: number, long: number, y0: number, y1: number, o: number, w: number) {
  const step = long + 0.5, from = mid - (count * step - 0.5) / 2;
  for (let i = 0; i < count; i++) body(put, tone, from + i * step, from + i * step + long, y0, y1, o, w);
}
// The road vehicles face +x, with their middle at x 0.
const x: Put = box;
function car(tone: Tone) {
  box(tone, -2.2, 2.2, 0.25, 0.85, -0.9, 0.9);
  // The cabin sits a little behind the middle.
  box('glass', -1.55, 0.95, 0.85, 1.38, -0.78, 0.78);
  box(tone, -1.3, 0.7, 1.38, 1.45, -0.72, 0.72);
}
const long = (tone: Tone, half: number, high: number, w: number) => body(x, tone, -half, half, 0.3, high, 0, w);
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

/** Places the trams and trains. along puts a box on a subway line. */
export function trains(along: (side: number, ...a: Parameters<Put>) => void) {
  // Trams have five parts.
  set(x, 'tram', 6, 5, 6, 0.25, 3.6, LINE.tram2, 2.65);
  set(x, 'tram', 58, 5, 6, 0.25, 3.6, LINE.tram1, 2.65);
  // Trains stand behind their platforms, so that the platforms show.
  const rail = FLOOR.station - STATION.rise;
  set(x, 'train', 0, 3, 25, rail + 0.3, rail + 4.25, STATION.tracks[1], 2.82);
  set(x, 'train', 14, 4, 25, rail + 0.3, rail + 4.25, STATION.tracks[3], 2.82);
  set(x, 'mono', -46, 3, 14.2, BEAM.top + 0.1, BEAM.top + 3.7, LINE.monorail, 2.95);
  // The skirts reach down past the beam top.
  for (const o of [-1, 1]) set(x, 'mono', -46, 3, 14.2, BEAM.top - 1.4, BEAM.top + 0.1, LINE.monorail + o, 0.8);
  for (const [side, floor] of [[SIDE.A, FLOOR.subA], [SIDE.B, FLOOR.subB]]) {
    const y = floor - SUB.rise;
    set((...a) => along(side, ...a), 'sub', 0, 3, 17.2, y + 0.25, y + 3.6, -SUB.track, 2.7);
  }
}
