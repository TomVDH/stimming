// Ride a parcel: the camera follows one box down the bus into its pit.
import { Group, Mesh, MeshBasicMaterial, Vector3, type PerspectiveCamera, type Scene } from 'three';
import { BOX } from './parts.ts';
import { followShadow } from './daylight.ts';
import { BUS, SLOTS, Z0, busPlace, busTarget, distance, rideAhead, stationZ, type Spot } from './flow.ts';

const H = 0.36;
// Pixels a tap may miss a box by.
const REACH = 34;
// Seconds the camera stays over the pit after the box has gone.
const LINGER = 1.6;

export const ride = { on: false, j: 0, slot: 0, station: 0, gone: 0, age: 0, last: 0 };

// A white frame marks the box being ridden.
const mark = new Group();
const white = new MeshBasicMaterial({ color: 0xffffff, fog: false });
const W = 0.36, T = 0.022, HIGH = H / 2 + 0.04;
for (const a of [-1, 1]) for (const b of [-1, 1]) {
  const bar = (sx: number, sy: number, sz: number, x: number, y: number, z: number) => {
    const m = new Mesh(BOX, white);
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    mark.add(m);
  };
  bar(W * 2, T, T, 0, a * HIGH, b * W);
  bar(T, T, W * 2, b * W, a * HIGH, 0);
  bar(T, HIGH * 2, T, a * W, 0, b * W);
}
mark.visible = false;
export function buildRide(scene: Scene) { scene.add(mark); }

const spot: Spot & { x: number } = { x: 0, dx: 0, dy: 0, z: 0, shown: true };
const at = new Vector3(), eye = new Vector3(), look = new Vector3(), goal = new Vector3(), aim = new Vector3();
const where = (run: number, j: number, slot: number, station: number) => {
  busPlace(distance(run, slot), station, j, spot);
  return at.set(spot.x, BUS.y + H / 2 + spot.dy, spot.z);
};

// The box under a tap that still has its station ahead; null for none.
export function boxAt(x: number, y: number, w: number, h: number, camera: PerspectiveCamera, run: number) {
  let best: { j: number, slot: number } | null = null, nearest = Infinity;
  for (let j = 0; j < BUS.lanes; j++) for (let slot = 0; slot < SLOTS; slot++) {
    const t = busTarget(j, slot);
    if (t < 0 || Z0 + distance(run, slot) > stationZ(t) - 1) continue;
    where(run, j, slot, t).project(camera);
    if (at.z > 1 || at.z < -1) continue;
    const off = Math.hypot((at.x + 1) / 2 * w - x, (1 - at.y) / 2 * h - y);
    if (off < REACH && off < nearest) { nearest = off; best = { j, slot }; }
  }
  return best;
}

let shadowZ = 0;
export function startRide(camera: PerspectiveCamera, run: number, box = rideAhead(run, Math.random)) {
  Object.assign(ride, { on: true, j: box.j, slot: box.slot, station: busTarget(box.j, box.slot), gone: 0, age: 0, last: distance(run, box.slot) });
  // The camera sets off from where it is now.
  eye.copy(camera.position);
  camera.getWorldDirection(look).multiplyScalar(20).add(eye);
  mark.visible = true;
  shadowZ = Infinity;
}
export function endRide() {
  if (!ride.on) return;
  ride.on = false;
  mark.visible = false;
  followShadow(null);
}

// Moves the camera with the box; false once the ride is over.
export function stepRide(camera: PerspectiveCamera, run: number, dt: number, calm: boolean): boolean {
  ride.age += dt;
  const p = where(run, ride.j, ride.slot, ride.station);
  const out = stationZ(ride.station) + BUS.diag;
  const side = Math.sign(p.x) || 1;
  // A shorter distance means the box started a new lap.
  const d = distance(run, ride.slot);
  const lost = ride.gone > 0 || !spot.shown || d < ride.last;
  ride.last = d;
  if (lost) ride.gone += dt;
  mark.visible = !lost;
  mark.position.copy(p);
  const branch = Math.abs(p.x) > BUS.edge + 0.05;
  if (lost || (branch && p.y < 0.7)) {
    // Over the pit, looking down as the box sinks.
    const px = side * (BUS.edge + BUS.branch + 0.62);
    goal.set(px - side * 1.1, 3.3, out - 2.1);
    aim.set(px, -0.8, out);
  } else if (branch) {
    goal.set(p.x - side * 1.7, p.y + 1.7, p.z - 2.1);
    aim.copy(p);
  } else {
    goal.set(p.x, p.y + 1.95, p.z - 2.5);
    aim.set(p.x, p.y - 0.1, p.z + 1.9);
  }
  // The first moments glide in; then the camera keeps close.
  const k = 1 - Math.exp(-dt * (calm ? 12 : ride.age < 1.2 ? 2.6 : 5.5));
  eye.lerp(goal, k);
  look.lerp(aim, k);
  camera.position.copy(eye);
  camera.lookAt(look);
  if (camera.near !== 0.3 || camera.fov !== 55) { camera.near = 0.3; camera.fov = 55; camera.updateProjectionMatrix(); }
  if (Math.abs(p.z - shadowZ) > 10) { shadowZ = p.z; followShadow({ x: p.x, z: p.z }); }
  return ride.gone < LINGER;
}
