// The lifts: a platform on four guide rails, its ropes, and a counterweight behind it.
import { type BufferGeometry, Color, CylinderGeometry, Group } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { bare, box, coat, dress, painted, steel, weld } from '../scene/steel.ts';
import { scene } from '../scene/world.ts';
import { DEEP, MID } from './dims.ts';

const RAIL = 2.9, HEAD = 2.68, BACK = -3.95, SHEAVE = -0.45;
const yellow = dress(new MeshStandardNodeMaterial({ color: new Color(0x8f6c1e) }), coat);
const rope = dress(new MeshStandardNodeMaterial({ color: new Color(0x4b4d4f), metalness: 0.5 }), steel);

const rails: BufferGeometry[] = [];
for (const m of MID) {
  for (const x of [-1.24, 1.24]) for (const z of [-RAIL, RAIL]) box(rails, 0.05, HEAD - DEEP, 0.05, m + x, (HEAD + DEEP) / 2, z);
  for (const x of [-0.95, 0.95]) box(rails, 0.05, SHEAVE - DEEP, 0.05, m + x, (SHEAVE + DEEP) / 2, BACK);
}
weld(rails, bare);

const line = (x: number, z: number) => new CylinderGeometry(0.018, 0.018, 1, 6, 1, true).translate(x, 0.5, z);
const lifts = MID.map(m => {
  const deck = new Group(), weight = new Group();
  deck.position.x = weight.position.x = m;
  scene.add(deck, weight);
  // The platform: two long beams, cross beams, and a yellow edge at each end.
  const frame: BufferGeometry[] = [], ends: BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    box(frame, 0.12, 0.2, 5.6, s * 1.05, -0.12, 0);
    box(ends, 2.42, 0.24, 0.1, 0, -0.12, s * 2.78);
    for (const x of [-1.24, 1.24]) box(ends, 0.12, 0.36, 0.1, x, -0.04, s * 2.84);
  }
  for (let i = -2; i <= 2; i++) box(frame, 2.0, 0.12, 0.12, 0, -0.1, i * 1.1);
  weld(frame, painted, deck);
  weld(ends, yellow, deck);
  const ropes = weld([line(-1.1, -2.8), line(1.1, -2.8), line(-1.1, 2.8), line(1.1, 2.8)], rope, deck);
  // The counterweight: a frame with iron blocks.
  const iron: BufferGeometry[] = [], cage: BufferGeometry[] = [];
  for (let i = 0; i < 7; i++) box(iron, 1.5, 0.26, 0.3, 0, -1 + i * 0.29, BACK);
  for (const s of [-1, 1]) box(cage, 0.1, 2.5, 0.36, s * 0.82, 0, BACK);
  box(cage, 1.74, 0.12, 0.36, 0, 1.25, BACK);
  weld(iron, rope, weight);
  weld(cage, yellow, weight);
  const back = weld([line(-0.2, BACK), line(0.2, BACK)], rope, weight);
  back.position.y = 1.3;
  return { deck, ropes, weight, back };
});

/** Puts the lift of shaft s at height y. Its counterweight goes the other way. */
export function setLift(s: number, y: number) {
  const { deck, ropes, weight, back } = lifts[s];
  deck.position.y = y;
  ropes.scale.y = HEAD - y;
  weight.position.y = DEEP + 1.5 - y * 0.9;
  back.scale.y = Math.max(0.01, SHEAVE - weight.position.y - 1.3);
}
