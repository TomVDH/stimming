// The barrier: one long striped arm across both in lanes.
import { type BufferGeometry, Color, Group } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { GATE, HALF, IN, lane } from '../lane.ts';
import { STREET } from './dims.ts';
import { box, coat, dress, enamel, skin, weld } from './steel.ts';
import { scene } from './world.ts';

const yellow = dress(new MeshStandardNodeMaterial({ color: new Color(0x8f6c1e) }), coat);
const band = (hex: number) => skin(new MeshStandardNodeMaterial({ color: hex }), enamel(0.25));
// The post stands on one door's island; the arm reaches over both in lanes to a rest on the other island.
const foot = lane(1, IN, GATE, -HALF - 0.45), end = lane(0, IN, GATE, -HALF - 0.45), all = new Group(), arm = new Group();
// The pivot's height, the arm's length and the arm's highest angle.
const PIVOT = 0.95, LONG = end.z - foot.z, UP = 80 * Math.PI / 180;
all.position.set(foot.x, STREET, foot.z);
all.rotation.y = -Math.PI / 2;
arm.position.y = PIVOT;
all.add(arm);

const post: BufferGeometry[] = [], white: BufferGeometry[] = [], red: BufferGeometry[] = [];
box(post, 0.38, 1.1, 0.32, 0, 0.67, 0);
box(post, 0.48, 0.05, 0.42, 0, 0.155, 0);
// The hub holds the arm on the side of the post.
box(post, 0.08, 0.2, 0.06, 0, PIVOT, 0.185);
// The rest: a thin post with a fork.
box(post, 0.1, 0.72, 0.1, LONG - 0.12, 0.49, 0.24);
for (const s of [-1, 1]) box(post, 0.1, 0.2, 0.03, LONG - 0.12, 0.93, 0.24 + s * 0.065);
// The arm is thick at the hub and thin at the end; a weight behind the hub balances it.
const BANDS = 14, W = LONG / BANDS, thick: BufferGeometry[] = [];
for (let i = 0; i < BANDS; i++) box(i % 2 ? red : white, W, 0.16 - 0.08 * i / BANDS, 0.05, (i + 0.5) * W, 0, 0.24);
box(thick, 0.55, 0.26, 0.12, -0.42, 0, 0.24);
all.add(weld(post, yellow));
arm.add(weld(white, band(0xcfcbbf)), weld(red, band(0x8c1d16)), weld(thick, yellow));
scene.add(all);

/** Sets how far the barrier is up, 0 to 1. */
export function setGate(u: number) { arm.rotation.z = UP * u; }
