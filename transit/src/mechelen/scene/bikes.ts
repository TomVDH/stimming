// The parked bicycles in the racks under the hall, on the shared models. They never move.
import { Color, Matrix4 } from 'three';
import type { Vector3 } from 'three';
import type { Body } from '../../../../shared/vehicles/index.js';
import { faces } from '../../shapes.ts';
import { LIFT, modelFor, PITCH, ROWS } from '../bikes.ts';
import { LOW, RACKS } from '../dims.ts';
import { PAINT } from './cyclists.ts';
import { PARTS } from './grey.ts';
import { V } from './light.ts';
import { scene } from './world.ts';

const m = new Matrix4(), lean = new Matrix4();
/** Puts the bicycles of a row in one model. Returns its mesh. */
function fill(body: Body, { bikes }: typeof ROWS[number]) {
  const mesh = scene.children[scene.children.length - 1];
  for (const b of bikes) body.set(m.makeRotationY(b.back ? Math.PI : 0).multiply(lean.makeRotationX(b.lean)).setPosition(b.x, b.y, b.z), { paint: PAINT[b.tone % PAINT.length], leads: false });
  body.done();
  mesh.visible = false;
  return mesh;
}
const MESHES = ROWS.map(row => ({ row, near: fill(V.body('cityBike', row.bikes.length, { parked: true }), row), far: fill(V.body('farBike', row.bikes.length, { parked: true }), row) }));
/** Shows the model of each row that suits an eye at this place. */
export function showBikes(eye: Vector3) {
  for (const { row, near, far } of MESHES) { const kind = modelFor(row, eye); near.visible = kind === 'near'; far.visible = kind === 'far'; }
}
/** Builds the racks: rails on the floor, a bar along the middle, and a high channel for every other bicycle. */
export function racks() {
  const y = LOW.floor, high = y + LIFT + 0.05, channels: number[][][] = [];
  PARTS.into('wire', () => {
    for (const [a, b, c, d] of RACKS) {
      const mid = (a + b) / 2;
      for (const x of [a + 0.3, a + 1.4, b - 1.4, b - 0.3]) PARTS.box('zinc', x - 0.03, x + 0.03, y, y + 0.05, c, d);
      PARTS.box('zinc', mid - 0.03, mid + 0.03, y + 0.72, y + 0.78, c, d);
      for (let k = 0; k <= 4; k++) { const z = c + (d - c) * k / 4; PARTS.box('zinc', mid - 0.03, mid + 0.03, y, y + 0.78, z - 0.03, z + 0.03); }
      for (let i = 1; c + 0.25 + i * PITCH < d - 0.2; i += 2) {
        // The top, and the two long sides down to the floor.
        const z = c + 0.25 + i * PITCH, [p, q, l, r] = [a + 0.08, b - 0.08, z - 0.045, z + 0.045];
        channels.push([[p, high, l], [p, high, r], [q, high, r], [q, high, l]], [[p, y, l], [p, high, l], [q, high, l], [q, y, l]], [[p, y, r], [q, y, r], [q, high, r], [p, high, r]]);
      }
    }
    PARTS.add(faces(channels), 'zinc');
  });
}
