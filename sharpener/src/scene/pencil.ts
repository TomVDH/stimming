// The painted pencil: it turns, sinks as it sharpens, and a fresh one follows.
import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import { AXIS_Y, rig } from './world.ts';

export const PAINT = 0xe8ac14;
const R = 0.4;
const CONE = 1.4;
const LEN = 15;
// Where the flat end sits when blunt, and how far it sinks.
const IN = 0.9;
const SINK = 0.8;

const paint = new MeshStandardMaterial({ color: PAINT, roughness: 0.35, flatShading: true });
const wood = new MeshStandardMaterial({ color: 0xd9a873, roughness: 0.8 });
const lead = new MeshStandardMaterial({ color: 0x2e2c2b, roughness: 0.35, metalness: 0.5 });
const gold = new MeshStandardMaterial({ color: 0xd9bd72, roughness: 0.3, metalness: 1 });
const rubber = new MeshStandardMaterial({ color: 0xc9706a, roughness: 0.9 });

// The parts lie along y; `lay` turns them along the rig's x.
const body = new Group();
const lay = new Group();
lay.rotation.z = -Math.PI / 2;
body.add(lay);
rig.add(body);
body.position.set(IN, AXIS_Y, 0);

function part(into: Group, r0: number, r1: number, from: number, to: number, m: MeshStandardMaterial, sides = 6) {
  const mesh = new Mesh(new CylinderGeometry(r1, r0, to - from, sides), m);
  mesh.position.y = (from + to) / 2;
  mesh.castShadow = true;
  into.add(mesh);
}
part(lay, R, R, CONE, LEN, paint);
part(lay, R * 1.04, R * 1.04, LEN, LEN + 1, gold, 20);
part(lay, R, R, LEN + 1, LEN + 1.9, rubber, 20);
// Gold print on two faces shows the turn; no name on it.
const FACE = R * Math.cos(Math.PI / 6);
for (const side of [0, 3]) {
  const a = Math.PI / 6 + side * Math.PI / 3;
  for (const [y, h] of [[2.3, 0.9], [3.5, 0.18], [3.9, 0.18]]) {
    const mark = new Mesh(new BoxGeometry(0.12, h, 0.012), gold);
    mark.position.set(Math.sin(a) * FACE, y, Math.cos(a) * FACE);
    mark.rotation.y = a;
    lay.add(mark);
  }
}
// A fresh pencil ends flat.
const blunt = new Group();
part(blunt, R, R, 0, CONE, paint);
part(blunt, R * 0.82, R * 0.82, -0.004, 0, wood, 20);
part(blunt, R * 0.22, R * 0.22, -0.008, -0.004, lead, 20);
// A sharpened one ends in a point.
const point = new Group();
part(point, R * 0.3, R, 0.42, CONE, wood, 20);
part(point, 0, R * 0.3, 0, 0.42, lead, 20);
point.visible = false;
lay.add(blunt, point);

// The swap clock in seconds; -1 while no swap runs.
let t = -1;
let rest = IN;
export const swapping = () => t >= 0;
export function startSwap() { if (t < 0) t = 0; }
export function freshPencil() {
  t = -1;
  rest = IN;
  blunt.visible = true;
  point.visible = false;
  body.position.x = IN;
}
const ease = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

// angle: the turn in radians; sharp: 0 blunt to 1 pointed.
export function stepPencil(dt: number, angle: number, sharp: number) {
  body.rotation.x = -angle;
  if (t < 0) {
    rest = IN - SINK * sharp;
    body.position.x = rest;
    return;
  }
  t += dt;
  // Out to show the point, hold, away; then a fresh one comes in.
  if (t >= 2.6) { freshPencil(); return; }
  const fresh = t >= 1.85;
  blunt.visible = fresh;
  point.visible = !fresh;
  body.position.x = fresh
    ? IN + 20 * (1 - ease(1.85, 2.6, t))
    : rest + 3.4 * ease(0, 0.45, t) + 20 * ease(1.35, 1.85, t);
}
