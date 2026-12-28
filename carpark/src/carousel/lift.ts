// The lift: a round disc on a ram. The disc turns, so its rails meet the rails of any ring.
import { BoxGeometry, type BufferGeometry, Color, CylinderGeometry, Group, Mesh, MeshBasicMaterial } from 'three';
import { bare, box, painted, weld } from '../scene/steel.ts';
import { scene } from '../scene/world.ts';
import { DISC, PIT } from './dims.ts';
import { HEAD, lift } from './lampmap.ts';
import { hoop, plate, yellow } from './shapes.ts';

const deck = new Group();
scene.add(deck);
// The rails lie along z, the way out.
const paint: BufferGeometry[] = [], rails: BufferGeometry[] = [], edge = hoop(DISC - 0.1, DISC, -0.3, -0.02);
for (const s of [-1, 1]) {
  box(rails, 0.12, 0.03, 5.4, s * 1.13, -0.015, 0);
  box(paint, 0.16, 0.3, 5.3, s * 1.13, -0.24, 0);
  // A hoop over the car holds the lamp.
  box(paint, 0.12, HEAD.high + 0.2, 0.16, s * 1.7, (HEAD.high + 0.14) / 2, 0);
}
for (const z of [-1.7, 0, 1.7]) box(paint, 4.6, 0.24, 0.16, 0, -0.26, z);
box(paint, 3.52, 0.12, 0.16, 0, HEAD.high + 0.18, 0);
box(paint, 0.12, 0.08, 2 * HEAD.half + 0.1, 0, HEAD.high + 0.08, 0);
weld(paint, painted, deck);
weld(rails, bare, deck);
weld(edge, yellow, deck);
weld([new CylinderGeometry(DISC - 0.1, DISC - 0.1, 0.04, 72).translate(0, -0.06, 0)], plate, deck);
// The bearing that turns the disc.
weld([new CylinderGeometry(0.95, 0.95, 0.2, 48).translate(0, -0.48, 0)], yellow, deck);
const hot = new MeshBasicMaterial();
deck.add(new Mesh(new BoxGeometry(0.07, 0.04, 2 * HEAD.half).translate(0, HEAD.high + 0.02, 0), hot));
/** Sets the colour of the lift's tube. */
export const glowHead = (c: Color) => { hot.color.copy(c); };

// The ram: three tubes, one in the other. The rest of each tube is in a bore under the floor.
const LONG = 3.6, LAP = 0.4, COLLAR = PIT + 0.3;
const tubes = [0.34, 0.43, 0.52].map(r => weld([new CylinderGeometry(r, r, LONG, 40).translate(0, -LONG / 2, 0)], bare));
weld([new CylinderGeometry(0.75, 0.85, 0.3, 48).translate(0, PIT + 0.15, 0)], yellow);

/** Puts the disc at height y, turned to angle a. */
export function setLift(y: number, a: number) {
  deck.position.y = y;
  deck.rotation.y = a;
  const top = y - 0.56;
  for (const [i, o] of tubes.entries()) o.position.y = i ? Math.max(COLLAR + 0.02 * (3 - i), top - i * (LONG - LAP)) : top;
  lift.x.value = Math.sin(a);
  lift.z.value = Math.cos(a);
  lift.y.value = y;
}
