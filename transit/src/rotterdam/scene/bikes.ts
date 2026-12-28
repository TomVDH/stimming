// The bicycles in the racks, on the shared models. They never move.
import { Matrix4 } from 'three';
import type { Vector3 } from 'three';
import { RACKED } from '../parked.ts';
import type { ParkedBike } from '../parked.ts';
import { V } from './light.ts';
import { PAINT } from './traffic.ts';
import { scene } from './world.ts';

const m = new Matrix4(), lean = new Matrix4();
/** Puts the bicycles of a rack in one model. Returns its mesh. */
function fill(id: 'cityBike' | 'farBike', bikes: readonly ParkedBike[]) {
  const { set, done } = V.body(id, bikes.length, { parked: true }), mesh = scene.children[scene.children.length - 1];
  for (const b of bikes) set(m.makeRotationY(-b.turn).multiply(lean.makeRotationX(b.lean)).setPosition(b.x, b.y, b.z), { paint: PAINT[Math.floor(b.tone * PAINT.length)], leads: false });
  done();
  mesh.visible = false;
  return mesh;
}
const ROWS: { mid: [number, number]; half: number; near: ReturnType<typeof fill>; far: ReturnType<typeof fill> }[] = [];
/** Fills the racks, once. */
export function fillRacks() {
  for (const l of RACKED) { const a = l[0], b = l[l.length - 1]; ROWS.push({ mid: [(a.x + b.x) / 2, (a.z + b.z) / 2], half: Math.abs(b.x - a.x) / 2, near: fill('cityBike', l), far: fill('farBike', l) }); }
}
/** The full model shows up to this many metres from the eye. */
const NEAR = 26;
/** Shows the model of each rack that suits an eye at this place. */
export function showBikes(eye: Vector3) {
  for (const { mid: [x, z], half, near, far } of ROWS) { near.visible = Math.hypot(Math.max(0, Math.abs(eye.x - x) - half), eye.y, eye.z - z) < NEAR; far.visible = !near.visible; }
}
