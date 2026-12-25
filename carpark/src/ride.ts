// The camera that goes with a car: beside it, or from its driver's seat.
// Slow TV starts a ride now and then. Settings and the V key start one with each car.
import { Matrix4, Mesh, Vector3 } from 'three';
import { reduced } from '../../shared/stim.js';
import { G } from './gpu.ts';
import { carOn } from './lot.ts';
import { cabinOf, moverOf, poseOf, stillFor, swayOf } from './scene/cars.ts';
import { swayMatrix } from './scene/carkit.js';
import { shines } from './scene/env.ts';
import { camera, scene } from './scene/world.ts';
import { chosen } from './street.ts';
import { aim } from './view.ts';

/** The views: the whole garage, beside a car, or in the driver's seat. */
export const VIEWS = [{ value: 'garage', label: 'Garage' }, { value: 'side', label: 'Beside the car' }, { value: 'seat', label: "Driver's seat" }];
type View = 'garage' | 'side' | 'seat';

/** The numbers of the rides; the Dev sheet (?dev) edits them. gap: the seconds in Slow TV from one ride to the next. seats: the share of rides in the driver's seat. */
export const RIDE = { gap: 60, seats: 0.35, away: 17, high: 3, lens: 26, wide: 72, down: 5 };
// The first ride of a Slow TV comes sooner, in seconds.
const FIRST = 12;
// A car that stands this long, in seconds, ends its ride. So does the longest ride.
const STANDS = 7, LONGEST = 100;
// The camera beside the car closes the gap at this rate a second.
const EASE = 3;
const NEAR = camera.near;

let wish: View = 'garage', now: View = 'garage', car = -1, age = 0, wait = FIRST, cut = false, byHand = false;
const side = new Vector3(), at = new Vector3(), eye = new Vector3(), ahead = new Vector3(), pose = new Matrix4(), lean = new Matrix4();
// One cabin for the car that the camera sits in.
const inside = new Mesh(undefined, new G.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.85 }));
inside.visible = false;
inside.matrixAutoUpdate = false;
inside.frustumCulled = false;
shines(inside.material, 0.15);
scene.add(inside);

/** True while the camera goes with a car. */
export const riding = () => now !== 'garage';
/** True once after the camera jumps. */
export function jumped() { const was = cut; cut = false; return was; }
/** Ends a ride: the camera goes back to the whole garage. rest: the least seconds to the next one. */
export function getOff(rest = 1.5) {
  if (now === 'garage') return;
  now = 'garage';
  car = -1;
  cut = true;
  wait = wish === 'garage' ? RIDE.gap * (0.7 + 0.6 * Math.random()) : rest;
  inside.visible = false;
  camera.near = NEAR;
  aim();
}
function getIn(view: View, c: number, hand: boolean) {
  now = view;
  car = c;
  age = 0;
  cut = true;
  byHand = hand;
  // The camera stands on the side that the garage view looks from, so the open face is free.
  aim();
  side.copy(camera.position).sub(at.copy(poseOf(c).at)).setY(0).normalize();
  if (view === 'seat') inside.geometry = cabinOf(c).geometry;
}
/** Picks the view that goes with each car from now on. */
export function setView(view: string) { wish = view as View; getOff(); wait = 0; }
export const viewNow = () => wish;

// The next car: one that a door asks for, else one that a machine carries.
const next = () => { const p = chosen().find(q => carOn[q] >= 0); return p === undefined ? moverOf() : carOn[p]; };
/** Moves the rides on. calm: Slow TV runs. Call it after the cars have their places. Returns true while one runs. */
export function stepRide(dt: number, calm: boolean): boolean {
  if (now === 'garage') {
    if (reduced() || wish === 'garage' && !calm) { wait = Math.min(wait, FIRST); return false; }
    if ((wait -= dt) > 0) return false;
    const c = next();
    if (c < 0) return false;
    getIn(wish !== 'garage' ? wish : Math.random() < RIDE.seats ? 'seat' : 'side', c, wish !== 'garage');
  }
  age += dt;
  const { shows, at: p, h } = poseOf(car);
  if (!shows || age > LONGEST || stillFor(car) > STANDS || !byHand && !calm) { getOff(); return true; }
  pose.makeRotationY(h).setPosition(p).multiply(swayMatrix(lean, swayOf(car)));
  if (now === 'seat') {
    camera.near = 0.12;
    camera.fov = RIDE.wide;
    camera.position.copy(cabinOf(car).eye).applyMatrix4(pose);
    camera.up.set(0, 1, 0).transformDirection(pose);
    camera.lookAt(ahead.set(10, -10 * Math.tan(RIDE.down * Math.PI / 180), 0).add(cabinOf(car).eye).applyMatrix4(pose));
    camera.up.set(0, 1, 0);
    inside.matrix.copy(pose);
    inside.visible = true;
  } else {
    camera.near = NEAR;
    camera.fov = RIDE.lens;
    at.copy(p).addScaledVector(side, RIDE.away);
    at.y += RIDE.high;
    if (cut) eye.copy(at); else eye.lerp(at, 1 - Math.exp(-EASE * dt));
    camera.position.copy(eye);
    camera.lookAt(ahead.copy(p).setY(p.y + 0.75));
  }
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  return true;
}
