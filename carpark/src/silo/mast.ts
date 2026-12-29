// The lift: a mast that turns, a platform that hangs on it, and a counterweight behind.
import { BoxGeometry, type BufferGeometry, Color, CylinderGeometry, Group, Mesh, MeshBasicMaterial } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { bare, box, coat, dress, painted, steel, weld } from '../scene/steel.ts';
import { scene } from '../scene/world.ts';
import { ARM, PIT, STEP, TOP } from './dims.ts';
import { HEAD, lift } from './lampmap.ts';

const yellow = dress(new MeshStandardNodeMaterial({ color: new Color(0x8f6c1e) }), coat);
const rope = dress(new MeshStandardNodeMaterial({ color: new Color(0x4b4d4f), metalness: 0.5 }), steel);
const mast = new Group(), deck = new Group(), weight = new Group();
mast.add(deck, weight);
scene.add(mast);

// The mast: two box columns, braced like a ladder. The platform hangs on the +z side.
const FOOT = PIT + 0.35, TALL = TOP - 0.2 - FOOT, MID = FOOT + TALL / 2, HALF = 0.62;
const paint: BufferGeometry[] = [], rails: BufferGeometry[] = [];
for (const s of [-1, 1]) {
  box(paint, 0.2, TALL, 0.3, s * HALF, MID, 0);
  box(rails, 0.06, TALL, 0.07, s * HALF, MID, 0.185);
  box(rails, 0.05, TALL, 0.06, s * HALF, MID, -0.18);
}
const RUNG = 1.6, BARS = Math.floor(TALL / RUNG), lean = Math.atan2(RUNG, 2 * HALF - 0.2);
for (let i = 0; i <= BARS; i++) {
  box(paint, 2 * HALF - 0.2, 0.09, 0.09, 0, FOOT + i * RUNG, 0);
  // The braces change side at each rung.
  if (i < BARS) { box(paint, Math.hypot(RUNG, 2 * HALF - 0.2) - 0.1, 0.06, 0.06, 0, 0, 0, (i % 2 ? 1 : -1) * lean); paint[paint.length - 1].translate(0, FOOT + (i + 0.5) * RUNG, 0); }
}
weld(paint, painted, mast);
weld(rails, bare, mast);
// It stands on a turning ring, and turns in a bearing under the roof.
weld([new CylinderGeometry(1.5, 1.5, 0.16, 48).translate(0, FOOT - 0.08, 0), new CylinderGeometry(1.0, 1.0, 0.14, 48).translate(0, TOP - 0.2, 0)], yellow, mast);
weld([new CylinderGeometry(1.7, 1.8, 0.2, 48).translate(0, PIT + 0.1, 0), new CylinderGeometry(1.15, 1.15, 0.14, 48).translate(0, TOP - 0.07, 0)], rope);

// The platform: two long beams, cross beams, and a yellow edge at each end.
const IN = ARM - 2.72, OUT = ARM + 2.7, SPAN = OUT - IN, frame: BufferGeometry[] = [], ends: BufferGeometry[] = [];
for (const s of [-1, 1]) {
  box(frame, 0.12, 0.22, SPAN - 0.2, s * 1.02, -0.13, ARM);
  // The carriage climbs the mast, and a brace takes the platform's weight.
  box(frame, 0.16, 3.2, 0.14, s * HALF, 1.05, 0.3);
  box(frame, 0.09, 0.09, Math.hypot(4.2, 0.95), 0, 0, 0);
  frame[frame.length - 1].rotateX(Math.atan2(0.95, 4.2) * -1).translate(s * 0.8, -0.72, 0.35 + 2.1);
}
for (let i = 0; i < 5; i++) box(frame, 2.0, 0.13, 0.12, 0, -0.12, IN + 0.5 + i * (SPAN - 1) / 4);
for (const y of [-0.4, 0.2, 2.55]) box(frame, 2 * HALF + 0.16, 0.16, 0.12, 0, y, 0.32);
for (const z of [IN + 0.05, OUT - 0.05]) box(ends, 2.3, 0.24, 0.1, 0, -0.13, z);
// One arm over the platform holds its lamp.
box(frame, 0.12, 0.12, HEAD.to + 0.1 - 0.3, 0, HEAD.high + 0.11, (HEAD.to + 0.4) / 2);
weld(frame, painted, deck);
weld(ends, yellow, deck);
const hot = new MeshBasicMaterial();
deck.add(new Mesh(new BoxGeometry(0.07, 0.04, HEAD.to - HEAD.from).translate(0, HEAD.high + 0.03, ARM), hot));
/** Sets the colour of the lift's tube. */
export const glowHead = (c: Color) => { hot.color.copy(c); };

const line = (x: number, z: number) => new CylinderGeometry(0.018, 0.018, 1, 6, 1, true).translate(x, 0.5, z);
const ropes = weld([-0.3, -0.1, 0.1, 0.3].map(x => line(x, 0.32)), rope, deck);
ropes.position.y = 2.6;
// The counterweight: a frame with iron blocks.
const iron: BufferGeometry[] = [], cage: BufferGeometry[] = [], BACK = -0.45;
for (let i = 0; i < 9; i++) box(iron, 1.05, 0.26, 0.36, 0, -1.2 + i * 0.29, BACK);
for (const s of [-1, 1]) box(cage, 0.1, 3, 0.42, s * 0.6, 0, BACK);
for (const y of [-1.45, 1.5]) box(cage, 1.3, 0.12, 0.42, 0, y, BACK);
weld(iron, rope, weight);
weld(cage, yellow, weight);
const back = weld([-0.3, -0.1, 0.1, 0.3].map(x => line(x, BACK)), rope, weight);
back.position.y = 1.55;

/** Puts the platform at height y, turned to bay k. The counterweight goes the other way. */
export function setLift(y: number, k: number) {
  const a = k * STEP, head = TOP - 0.3;
  mast.rotation.y = a;
  deck.position.y = y;
  ropes.scale.y = head - y - 2.6;
  weight.position.y = head - 2.2 - y * 0.93;
  back.scale.y = Math.max(0.01, head - weight.position.y - 1.55);
  lift.x.value = Math.sin(a);
  lift.z.value = Math.cos(a);
  lift.y.value = y;
}
