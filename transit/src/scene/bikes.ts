// The bicycles in the bike park. They never move. From afar a simple model takes their place.
import { Color, Matrix4, Vector3 } from 'three';
import type { BodyId } from '../../../shared/vehicles/sizes.js';
import { BLOCK, FLOOR, PARKED, PARKING } from '../dims.ts';
import { V } from './vehicles.ts';
import { DEEP, scene } from './world.ts';

/** The bicycles' paints. */
export const BIKE_PAINTS = [0x16181a, 0x1b2430, 0x5a1a18, 0x2e4a3a, 0x6f7376, 0x8a8f92, 0x274a63, 0x3a2c22, 0xa58a4a, 0x7c3b2a], tint = BIKE_PAINTS.map(c => new Color(c));
const m = new Matrix4();
/** All of the parked bicycles in one model. Returns its mesh. */
function parked(id: BodyId) {
  const { set, done } = V.body(id, PARKED.length, { parked: true }), mesh = scene.children[scene.children.length - 1];
  for (const { x, y, z, back, lean, tone } of PARKED) set(m.makeRotationY((back ? -1 : 1) * Math.PI / 2).multiply(new Matrix4().makeRotationX(lean)).setPosition(x, FLOOR.concourse + y, z), { paint: tint[tone % tint.length], leads: false });
  done();
  mesh.layers.set(DEEP);
  return mesh;
}
const near = parked('cityBike'), far = parked('farBike');
// The middle of the park, and the distance from which the simple model shows.
const MID = new Vector3((PARKING.x0 + PARKING.x1) / 2, FLOOR.concourse, BLOCK.front - 9), AFAR = 80;
/** Shows the model that suits an eye at this place. */
export function showBikes(eye: Vector3) {
  near.visible = eye.distanceTo(MID) < AFAR;
  far.visible = !near.visible;
}
