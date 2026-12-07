// The painted pencil: it turns, sinks as it sharpens, and a fresh one follows.
import { BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, TorusGeometry } from 'three';
import { AXIS_Y, rig } from './world.ts';

// The three pencils in the tray.
export const PENCILS = [
  { value: 'yellow', label: 'Yellow', hex: 0xe8ac14 },
  { value: 'red', label: 'Red', hex: 0xb4261c },
  { value: 'green', label: 'Green', hex: 0x2c7a48 },
];
const R = 0.4;
const CONE = 1.4;
const LEN = 15;
// Where the flat end sits when blunt, and how far it sinks.
const IN = 0.9;
const SINK = 0.8;

// Lacquer: a clear coat over the paint.
export const lacquer = new MeshPhysicalMaterial({ color: PENCILS[0].hex, roughness: 0.42, clearcoat: 0.8, clearcoatRoughness: 0.18, flatShading: true });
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
part(lay, R, R, CONE, LEN, lacquer);
part(lay, R * 1.04, R * 1.04, LEN, LEN + 1, gold, 20);
part(lay, R, R, LEN + 1, LEN + 1.9, rubber, 20);
for (const y of [LEN + 0.12, LEN + 0.28, LEN + 0.72, LEN + 0.88]) {
  const band = new Mesh(new TorusGeometry(R * 1.05, 0.025, 8, 28), gold);
  band.position.y = y;
  band.rotation.x = Math.PI / 2;
  lay.add(band);
}
// Dark print on two faces shows the turn; no name on it.
const ink = new MeshStandardMaterial({ color: 0x24301f, roughness: 0.3, metalness: 0.3 });
const FACE = R * Math.cos(Math.PI / 6);
for (const side of [0, 3]) {
  const a = Math.PI / 6 + side * Math.PI / 3;
  for (const [y, h] of [[2.3, 0.9], [3.5, 0.18], [3.9, 0.18]]) {
    const mark = new Mesh(new BoxGeometry(0.13, h, 0.012), ink);
    mark.position.set(Math.sin(a) * FACE, y, Math.cos(a) * FACE);
    mark.rotation.y = a;
    lay.add(mark);
  }
}
// A fresh pencil ends flat.
const blunt = new Group();
part(blunt, R, R, 0, CONE, lacquer);
part(blunt, R * 0.82, R * 0.82, -0.004, 0, wood, 20);
part(blunt, R * 0.22, R * 0.22, -0.008, -0.004, lead, 20);
// A sharpened one ends in a point.
// The cone meets the flat faces, so the paint ends in six scallops.
const point = new Group();
const AROUND = 96;
const TIP = 0.42;
// The distance from the axis to the painted face at angle a.
const flat = (a: number) => FACE / Math.cos((a % (Math.PI / 3)) - Math.PI / 6);
function shell(rows: (a: number) => [number, number][], tint?: (a: number, row: number) => Color) {
  const pos: number[] = [], col: number[] = [], index: number[] = [];
  const n = rows(0).length;
  for (let i = 0; i <= AROUND; i++) {
    const a = 2 * Math.PI * i / AROUND;
    rows(a).forEach(([y, r], j) => {
      pos.push(Math.sin(a) * r, y, Math.cos(a) * r);
      if (tint) { const c = tint(a, j); col.push(c.r, c.g, c.b); }
    });
  }
  for (let i = 0; i < AROUND; i++) {
    for (let j = 0; j < n - 1; j++) {
      const k = i * n + j;
      index.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  if (tint) geo.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}
const edge = (a: number) => CONE * flat(a) / R;
const cedar = new Color(0xd69a68), pale = new Color(0xe6bc8a);
const carved = new Mesh(
  shell(a => [TIP, TIP + (edge(a) - TIP) / 2, edge(a)].map(y => [y, R * y / CONE] as [number, number]),
    a => (Math.sin(a * 17) + Math.sin(a * 41) > 0 ? cedar : pale)),
  new MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: DoubleSide }),
);
const skirt = new Mesh(shell(a => [[edge(a), flat(a)], [CONE, flat(a)]]), lacquer);
carved.castShadow = skirt.castShadow = true;
point.add(carved, skirt);
part(point, 0, R * TIP / CONE, 0, TIP, lead, 24);
point.visible = false;
lay.add(blunt, point);

export function setPaint(id: string) {
  lacquer.color.setHex((PENCILS.find(p => p.value === id) ?? PENCILS[0]).hex);
}
// A snapped curl knocks the pencil back; 1 at the knock.
let jolt = 0;
export function knock() { jolt = 1; }
export const jolting = () => jolt > 0;

// The swap clock in seconds; -1 while no swap runs.
let t = -1;
let rest = IN;
export const swapping = () => t >= 0;
export function startSwap() { if (t < 0) t = 0; }
export function freshPencil() {
  t = -1;
  jolt = 0;
  rest = IN;
  blunt.visible = true;
  point.visible = false;
  body.position.x = IN;
}
const ease = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

// angle: the turn in radians; sharp: 0 blunt to 1 pointed.
export function stepPencil(dt: number, angle: number, sharp: number) {
  body.rotation.x = -angle;
  jolt *= Math.exp(-dt * 11);
  if (jolt < 0.01) jolt = 0;
  if (t < 0) {
    rest = IN - SINK * sharp;
    body.position.x = rest + 0.28 * jolt * Math.cos(jolt * 14);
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
