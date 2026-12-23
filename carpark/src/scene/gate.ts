// The barrier across the in lane: a post on the island and a striped arm.
import { type BufferGeometry, Color, Group, MeshStandardMaterial } from 'three';
import { GATE, HALF, IN, lane } from '../lane.ts';
import { STREET } from './dims.ts';
import { box, dress, skin, weld } from './steel.ts';
import { scene } from './world.ts';

const yellow = dress(new MeshStandardMaterial({ color: new Color(0x8f6c1e) }), 'sfMetal(vT, normalize(vN), diffuse, uChips)', true);
const enamel = (hex: number) => skin(new MeshStandardMaterial({ color: hex }), 'sfMetal(vT, normalize(vN), diffuse, 0.25)', true, {});
// The pivot's height, the arm's length and the arm's highest angle.
const PIVOT = 0.92, LONG = 2 * HALF + 0.35, UP = 82 * Math.PI / 180;

// The post stands on the island; the arm reaches over the lane to the outer kerb.
const foot = lane(IN, GATE, -HALF - 0.4), all = new Group(), arm = new Group();
all.position.set(foot.x, STREET, foot.z);
all.rotation.y = foot.h - Math.PI / 2;
arm.position.y = PIVOT;
all.add(arm);

const post: BufferGeometry[] = [], white: BufferGeometry[] = [], red: BufferGeometry[] = [];
box(post, 0.3, 1.05, 0.26, 0, 0.65, 0);
box(post, 0.38, 0.05, 0.34, 0, 0.155, 0);
// The hub holds the arm on the side of the post.
box(post, 0.06, 0.16, 0.05, 0, PIVOT, 0.155);
const BANDS = 8, W = LONG / BANDS;
for (let i = 0; i < BANDS; i++) box(i % 2 ? red : white, W, 0.1, 0.045, 0.1 + (i + 0.5) * W, 0, 0.2);
all.add(weld(post, yellow));
arm.add(weld(white, enamel(0xcfcbbf)), weld(red, enamel(0x8c1d16)));
scene.add(all);

/** Sets how far the barrier is up, 0 to 1. */
export function setGate(u: number) { arm.rotation.z = UP * u; }
