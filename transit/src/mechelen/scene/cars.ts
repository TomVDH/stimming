// The cars: the shared cars where the traffic has them, those that stand in the front row of the car park, and the traffic lights on the square.
import { Color, InstancedMesh, Matrix4, MeshBasicMaterial, SphereGeometry } from 'three';
import type { Pose } from '../../../../shared/trafficsim.js';
import { carsOf } from '../../scene/cars.ts';
import { poseAt } from '../../ways.ts';
import { KINDS, makeCars } from '../cars.ts';
import type { Car } from '../cars.ts';
import { BLOCK, PARK } from '../dims.ts';
import { LIGHTS } from '../streets.ts';
import { walks } from './crossings.ts';
import { column, post } from './grey.ts';
import { V } from './light.ts';
import { scene } from './world.ts';

export const cars = makeCars(undefined, walks);
const DRIVEN = KINDS.map(kind => { const of = cars.all.filter(a => a.kind === kind); return { of, ...carsOf(V, kind, of) }; }).filter(c => c.of.length);
const m = new Matrix4(), fore: Pose = { x: 0, z: 0, dx: 1, dz: 0 }, aft: Pose = { ...fore };
/** Puts a car on its axles, and returns how much its way bends to the right. The tunnel climbs. */
function stand({ route, s }: Car, mid: number, axle: number): number {
  poseAt(route, s - mid + axle, fore);
  poseAt(route, s - mid - axle, aft);
  const dx = fore.x - aft.x, dz = fore.z - aft.z, rise = route.y(fore.x) - route.y(aft.x), d = Math.hypot(dx, dz), h = Math.hypot(d, rise), c = dx / d, n = dz / d, u = d / h, v = rise / h;
  m.set(c * u, -c * v, -n, (fore.x + aft.x) / 2, v, u, 0, (route.y(fore.x) + route.y(aft.x)) / 2, n * u, -n * v, c, (fore.z + aft.z) / 2, 0, 0, 0, 1);
  return (fore.dz * aft.dx - fore.dx * aft.dz) / (2 * axle);
}

// The front row of the car park, at the open side. The cars behind it are plain shapes (ground.ts).
const PAINT = [0xcfcdc6, 0x9da1a3, 0x5a5f64, 0x24272b, 0x2b4562, 0x53708a, 0x7c2a26, 0x3d5446].map(c => new Color(c)), REST = { y: 0, pitch: 0, roll: 0 };
const part = (i: number, k: number) => { const s = Math.sin(i * 12.99 + k * 78.23) * 43758.5; return s - Math.floor(s); };
const spots = PARK.floors.flatMap((y, f) => Array.from({ length: 76 }, (_, i) => ({ i: f * 100 + i, x: BLOCK.x0 + 3 + i * 2.75, y })).filter(({ i, x }) => x < PARK.x1 - 2 && Math.abs((x - BLOCK.x0 - 8) % 16) > 1.4 && Math.abs((x - BLOCK.x0 - 8) % 16) < 14.6 && part(i, 1) < 0.58));
const PARKED = (['hatch', 'estate', 'small'] as const).map((kind, k) => ({ own: spots.filter(p => p.i % 3 === k), kind }));
/** The parked cars never move, so they are put once. */
export function parkCars() {
  for (const { own, kind } of PARKED) {
    const { set, done } = V.cars(kind, own.length);
    for (const { i, x, y } of own) { const d = part(i, 2) < 0.7 ? 1 : -1; m.set(0, 0, -d, x, 0, 1, 0, y + 0.01, d, 0, 0, 104.9, 0, 0, 0, 1); set(m, { way: 0, sway: REST, brake: false, paint: PAINT[Math.floor(part(i, 3) * PAINT.length)] }); }
    done();
  }
}

// Each post has three lamps, one over the other: red, yellow and green.
const HIGH = [3.25, 2.95, 2.65], ON = [0xff3a22, 0xffb020, 0x35e070].map(c => new Color(c)), OFF = new Color(0x1a1c1e), STATES = ['red', 'yellow', 'green'];
const face = new MeshBasicMaterial(), lamps = new InstancedMesh(new SphereGeometry(0.115, 10, 8), face, LIGHTS.length * 3);
/** Dims the traffic lights for a long exposure at night. */
export const dimSignals = (k: number) => { face.color.setScalar(k); };
/** Builds the posts of the traffic lights. */
export function signals() {
  LIGHTS.forEach(({ at: [x, z], turn }, i) => {
    column('yellow', x, z, 0.09, 0, 1.2);
    column('black', x, z, 0.07, 1.2, 2.5);
    post('black', x, z, turn, 0.22, 0.34, 2.45, 3.45);
    HIGH.forEach((y, k) => lamps.setMatrixAt(3 * i + k, m.makeTranslation(x + 0.12 * Math.cos(turn), y, z + 0.12 * Math.sin(turn))));
  });
  scene.add(lamps);
}
/** Puts each car where the traffic has it, dt seconds on, and lights the lamps. */
export function placeCars(dt = 0) {
  for (const { of, mid, axle, set, done } of DRIVEN) {
    for (const a of of) {
      if (a.out) continue;
      const bend = stand(a, mid, axle);
      // A car that is all past the left face would throw its shadow on that face.
      if (Math.max(fore.x, aft.x) > BLOCK.x0 - 1.2) set(a, m, bend, dt);
    }
    done();
  }
  LIGHTS.forEach(({ group }, i) => { const now = cars.lamp(group); STATES.forEach((s, k) => lamps.setColorAt(3 * i + k, s === now ? ON[k] : OFF)); });
  lamps.instanceColor!.needsUpdate = true;
}
/** Moves the cars on by dt seconds. */
export function runCars(dt: number) { cars.step(dt); placeCars(dt); }
