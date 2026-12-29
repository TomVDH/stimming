// The two cranes: each is a frame on four posts that runs along the aisle, with a platform that climbs it.
import { type BufferGeometry, Color, CylinderGeometry, Group } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { bare, box, coat, dress, painted, steel, weld } from '../scene/steel.ts';
import { FLOOR, HALF, ROOF } from './dims.ts';
import { hull } from './hull.ts';

const yellow = dress(new MeshStandardNodeMaterial({ color: new Color(0x8f6c1e) }), coat);
const rope = dress(new MeshStandardNodeMaterial({ color: new Color(0x4b4d4f), metalness: 0.5 }), steel);
// The posts stand past the ends of a pallet, and beside the way of a car.
const POST = { x: 2.735, z: 1.36, w: 0.1, d: 0.15 }, FOOT = FLOOR + 0.12, HEAD = ROOF - 0.32;

const track: BufferGeometry[] = [];
for (const s of [-1, 1]) for (const y of [FLOOR + 0.04, ROOF - 0.05]) box(track, 2 * HALF - 1, 0.08, 0.08, 0, y, s * POST.z);
weld(track, bare, hull);

const cranes = [0, 1].map(() => {
  const frame = new Group(), deck = new Group();
  hull.add(frame);
  frame.add(deck);
  const posts: BufferGeometry[] = [], wheels: BufferGeometry[] = [], motors: BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    for (const e of [-1, 1]) box(posts, POST.w, HEAD - FOOT, POST.d, s * POST.x, (HEAD + FOOT) / 2, e * POST.z);
    box(posts, 2 * POST.x, 0.22, 0.13, 0, FOOT + 0.16, s * POST.z);
    box(posts, 2 * POST.x, 0.2, 0.13, 0, HEAD, s * POST.z);
    box(posts, 0.09, 0.2, 2 * POST.z, s * POST.x, HEAD, 0);
    box(posts, 0.09, 0.2, 2 * POST.z, s * POST.x, FOOT + 0.16, 0);
    for (const e of [-1, 1]) {
      wheels.push(new CylinderGeometry(0.14, 0.14, 0.1, 20).rotateX(Math.PI / 2).translate(s * 2.2, FLOOR + 0.22, e * POST.z));
      wheels.push(new CylinderGeometry(0.16, 0.16, 0.07, 24).rotateX(Math.PI / 2).translate(s * (POST.x - 0.16), HEAD - 0.02, e * (POST.z - 0.13)));
    }
  }
  box(motors, 0.75, 0.3, 0.34, 0.5, FOOT + 0.32, -POST.z + 0.25);
  box(motors, 0.45, 0.42, 0.3, -0.4, FOOT + 0.35, -POST.z + 0.25);
  weld(posts, yellow, frame);
  weld(wheels, bare, frame);
  weld(motors, painted, frame);
  // The platform: two beams, cross beams, rails for the pallet, and a shoe on each post.
  const beams: BufferGeometry[] = [], rails: BufferGeometry[] = [], shoes: BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    box(beams, 2 * POST.x - 0.12, 0.2, 0.1, 0, -0.17, s * 1.2);
    box(beams, 0.1, 0.17, 2.4, s * 2.52, -0.115, 0);
    box(rails, 0.12, 0.03, 2.7, s * 2.4, -0.015, 0);
    for (const e of [-1, 1]) box(shoes, 0.2, 0.42, 0.24, s * (POST.x - 0.02), -0.2, e * POST.z);
  }
  for (const x of [-0.9, 0.9]) box(beams, 0.1, 0.14, 2.4, x, -0.15, 0);
  weld(beams, painted, deck);
  weld(rails, bare, deck);
  weld(shoes, painted, deck);
  const lines = weld([-1, 1].flatMap(s => [-1, 1].map(e => new CylinderGeometry(0.015, 0.015, 1, 6, 1, true).translate(s * (POST.x - 0.16), 0.5, e * (POST.z - 0.02)))), rope, deck);
  return { frame, deck, lines };
});
/** Puts crane i at x, with its platform at height y. */
export function setCrane(i: number, x: number, y: number) {
  const { frame, deck, lines } = cranes[i];
  frame.position.x = x;
  deck.position.y = y;
  lines.scale.y = Math.max(0.01, HEAD - y);
}
