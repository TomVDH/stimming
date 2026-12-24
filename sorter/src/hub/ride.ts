// Ride a parcel: the camera goes with one box from its trailer to its van.
// trip.ts has the way and the camera's places; this file moves the camera and marks the box.
import { GreaterDepth, Group, Mesh, MeshBasicMaterial, Vector3, type PerspectiveCamera, type Scene } from 'three';
import { BOX } from '../hall/parts.ts';
import { followShadow } from './day.ts';
import { life, place, spot, type Parcel } from './flow.ts';
import { KINDS } from './goods.ts';
import { house } from './house.ts';
import { sneeze } from './sneeze.ts';
import { PARCELS, RIG, boxAt, calmAt, goodTrip, shownOf, tripEye, tripOf, type Trip } from './trip.ts';
import { walk } from './walk.ts';

// Pixels a tap may miss a box by, and the metres it reaches.
const REACH = 34, FAR = 60;
// Seconds of the glide to a tapped box, and the metres past which it is a cut.
const GLIDE = 1.8, NEAR = 24;

export const ride = { on: false, trip: null as Trip | null, scene: 0, t: 0, age: 0, cut: false, loop: -1 };

// A white frame marks the box; a faint one shows it through a boom or a cage.
const mark = new Group(), bars: { mesh: Mesh, axis: number, a: number, b: number }[] = [];
const white = new MeshBasicMaterial({ color: 0xffffff, fog: false });
const faint = new MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true, opacity: 0.3, depthFunc: GreaterDepth, depthWrite: false });
for (const mat of [white, faint]) for (let axis = 0; axis < 3; axis++) for (const a of [-1, 1]) for (const b of [-1, 1]) {
  const mesh = new Mesh(BOX, mat);
  bars.push({ mesh, axis, a, b });
  mark.add(mesh);
}
mark.visible = false;
const THICK = 0.014, GAP = 0.025;
// Fits the frame to the size of the box.
function fitMark(kind: number) {
  const { w, h, d } = KINDS[kind], half = [w / 2 + GAP, h / 2 + GAP, d / 2 + GAP];
  for (const { mesh, axis, a, b } of bars) {
    const at = [a * half[0], a * half[1], b * half[2]], size = [THICK, THICK, THICK];
    if (axis === 2) at[1] = b * half[1];
    at[axis] = 0; size[axis] = 2 * half[axis] + THICK;
    mesh.position.fromArray(at); mesh.scale.fromArray(size);
  }
}
export function buildRide(scene: Scene) { scene.add(mark); }

const here = spot(), point = new Vector3();
type V = [number, number, number];
const eye: V = [0, 0, 0], look: V = [0, 0, 0], from: V = [0, 0, 0], to: V = [0, 0, 0];

// An event has this box, or takes it soon.
const taken = (p: Parcel) => [walk.phase !== 'idle' ? walk.rider?.p : null, sneeze.phase !== 'idle' ? sneeze.box?.p : null]
  .some(q => !!q && q.l === p.l && q.c === p.c && q.turn === p.turn);
/** The box on a belt under a tap; null for none. */
export function boxUnder(x: number, y: number, w: number, h: number, camera: PerspectiveCamera, run: number): Parcel | null {
  let best: Parcel | null = null, least = Infinity;
  for (const p of PARCELS) {
    if (!place(p, run, here).shown) continue;
    point.set(here.x, here.y + 0.15, here.z);
    const away = point.distanceTo(camera.position);
    if (away > FAR) continue;
    point.project(camera);
    if (Math.abs(point.z) > 1) continue;
    const off = Math.hypot((point.x + 1) / 2 * w - x, (1 - point.y) / 2 * h - y);
    // Of two boxes, the near one counts more.
    if (off < REACH && off + away * 0.4 < least && !taken(p)) { least = off + away * 0.4; best = p; }
  }
  return best;
}

let shadow = { x: Infinity, z: Infinity };
/** Starts a ride, and gives the run at which it starts. clear() ends the events that a cut hides. */
export function startRide(camera: PerspectiveCamera, run: number, clear: () => void, p?: Parcel): number {
  const trip = p ? tripOf(p, run) : goodTrip(run, ride.loop, Math.random);
  const t = p ? life(p, run) : trip.scenes[0].from;
  Object.assign(ride, { on: true, trip, scene: 0, t, age: 0, loop: trip.p.l });
  boxAt(trip, t, here);
  // A stopped belt cannot start a ride, so the house-size box goes too.
  ride.cut = !p || house.phase === 'on' || camera.position.distanceTo(point.set(here.x, here.y, here.z)) > NEAR;
  if (ride.cut) { ride.age = GLIDE; clear(); }
  camera.position.toArray(from);
  camera.getWorldDirection(point).multiplyScalar(6).add(camera.position).toArray(to);
  fitMark(trip.kind);
  shadow = { x: Infinity, z: Infinity };
  return trip.zero + t;
}
export function endRide() {
  if (!ride.on) return;
  ride.on = false; ride.trip = null;
  mark.visible = false;
  followShadow(null);
}
/** Goes on to the next scene in time. The belts skip a long wait, and a cut hides the skip.
 * It gives the new run, or null when the trip is over. */
export function rideOn(run: number, clear: () => void): number | null {
  const trip = ride.trip!;
  ride.t = run - trip.zero;
  if (ride.t < trip.scenes[ride.scene].to) return run;
  const next = trip.scenes[++ride.scene];
  if (!next) return null;
  ride.cut = true; ride.age = GLIDE;
  if (next.from > ride.t + 0.5) { clear(); ride.t = next.from; }
  return trip.zero + ride.t;
}
/** Goes to one share of the trip's scenes, from 0 to 1. The Dev sheet uses it. */
export function seekRide(share: number): number {
  const trip = ride.trip!;
  let left = share * shownOf(trip), i = 0;
  while (i < trip.scenes.length - 1 && left > trip.scenes[i].to - trip.scenes[i].from) { left -= trip.scenes[i].to - trip.scenes[i].from; i++; }
  Object.assign(ride, { scene: i, t: Math.min(trip.scenes[i].to - 0.01, trip.scenes[i].from + left), age: GLIDE, cut: true });
  return trip.zero + ride.t;
}
const smooth = (k: number) => k * k * (3 - 2 * k);
let stood = 0;
/** Sets the camera on the ride. It gives true on a cut. */
export function rideEye(camera: PerspectiveCamera, dt: number, calm: boolean): boolean {
  const trip = ride.trip!, scene = trip.scenes[ride.scene];
  ride.age += dt;
  if (calm) {
    const [stand, aim] = calmAt(scene, ride.t);
    tripEye(trip, scene.id, aim, eye, look);
    const [x, y, z] = look;
    tripEye(trip, scene.id, stand, eye, look);
    look[0] = x; look[1] = y; look[2] = z;
    if (stand !== stood) ride.cut = true;
    stood = stand;
  } else {
    tripEye(trip, scene.id, ride.t, eye, look);
    if (ride.age < GLIDE) {
      const k = smooth(ride.age / GLIDE);
      for (let i = 0; i < 3; i++) { eye[i] = from[i] + (eye[i] - from[i]) * k; look[i] = to[i] + (look[i] - to[i]) * k; }
    }
  }
  camera.position.fromArray(eye);
  camera.lookAt(look[0], look[1], look[2]);
  // A narrow stage takes a wider lens.
  const lens = camera.aspect < 0.8 ? Math.min(72, RIG.lens + 11) : RIG.lens;
  if (camera.near !== 0.3 || camera.fov !== lens) { camera.near = 0.3; camera.fov = lens; camera.updateProjectionMatrix(); }
  boxAt(trip, ride.t, here);
  mark.visible = here.shown;
  mark.position.set(here.x, here.y, here.z);
  mark.rotation.y = here.yaw;
  // The still shadows draw again after some metres, with the box in their middle.
  if (Math.hypot(look[0] - shadow.x, look[2] - shadow.z) > 10) { shadow = { x: look[0], z: look[2] }; followShadow(shadow); }
  const cut = ride.cut;
  ride.cut = false;
  return cut;
}
