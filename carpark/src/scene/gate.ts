// The barriers: a striped arm across the in lane of one door, or of two doors.
import { type BufferGeometry, Color, Group } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { DOORS, GATE, HALF, IN, lane } from '../lane.ts';
import { site } from '../site.ts';
import { STREET } from './dims.ts';
import { box, coat, dress, enamel, skin, weld } from './steel.ts';
import { roads } from './world.ts';

const yellow = dress(new MeshStandardNodeMaterial({ color: new Color(0x8f6c1e) }), coat);
const band = (hex: number) => skin(new MeshStandardNodeMaterial({ color: hex }), enamel(0.25));
const pale = band(0xcfcbbf), dark = band(0x8c1d16);
// The pivot's height, and the arm's highest angle.
const PIVOT = 0.95, UP = 80 * Math.PI / 180, EDGE = -HALF - 0.45;
// On a narrow island between two straight lanes, the arm is short and has no rest.
const ISLE = 1.45, SHORT = 2.4;
const arms = [...new Set(site.gate.filter(g => g >= 0))].map(g => {
  const own = site.gate.flatMap((o, d) => (o === g ? [d] : []));
  // The post stands on one island. The arm reaches over each in lane to a rest on the next island.
  const slim = !!DOORS[own[0]].through;
  const ends = slim ? [lane(own[0], IN, GATE, -ISLE), lane(own[0], IN, GATE, SHORT - ISLE)] : own.length > 1 ? own.map(d => lane(d, IN, GATE, EDGE)) : [lane(own[0], IN, GATE, EDGE), lane(own[0], IN, GATE, -EDGE)];
  const [foot, end] = ends.sort((a, b) => a.z - b.z), LONG = end.z - foot.z, all = new Group(), arm = new Group();
  all.position.set((foot.x + end.x) / 2, STREET, foot.z);
  all.rotation.y = -Math.PI / 2;
  arm.position.y = PIVOT;
  all.add(arm);
  const post: BufferGeometry[] = [], white: BufferGeometry[] = [], red: BufferGeometry[] = [];
  box(post, slim ? 0.26 : 0.38, 1.1, 0.32, 0, 0.67, 0);
  if (!slim) box(post, 0.48, 0.05, 0.42, 0, 0.155, 0);
  // The hub holds the arm on the side of the post.
  box(post, 0.08, 0.2, 0.06, 0, PIVOT, 0.185);
  // The rest: a thin post with a fork.
  if (!slim) {
    box(post, 0.1, 0.72, 0.1, LONG - 0.12, 0.49, 0.24);
    for (const s of [-1, 1]) box(post, 0.1, 0.2, 0.03, LONG - 0.12, 0.93, 0.24 + s * 0.065);
  }
  // The arm is thick at the hub and thin at the end; a weight behind the hub balances it.
  const BANDS = 2 * Math.round(LONG), W = LONG / BANDS, thick: BufferGeometry[] = [];
  for (let i = 0; i < BANDS; i++) box(i % 2 ? red : white, W, 0.16 - 0.08 * i / BANDS, 0.05, (i + 0.5) * W, 0, 0.24);
  box(thick, slim ? 0.24 : 0.55, 0.26, 0.12, slim ? -0.24 : -0.42, 0, 0.24);
  weld(post, yellow, all);
  weld(white, pale, arm);
  weld(red, dark, arm);
  weld(thick, yellow, arm);
  roads[own[0]].add(all);
  return arm;
});

/** Sets how far barrier g is up, 0 to 1. */
export function setGate(g: number, u: number) { arms[g].rotation.z = UP * u; }
