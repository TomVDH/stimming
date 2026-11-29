// Load order: play/fry runs first.
import '../play/fry.ts';
import { CapsuleGeometry, ConeGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry } from 'three';
import { onLeave, scene } from '../setup.ts';

// A black bear drawn from simple solids: about 1.5 m long, 0.9 m at the shoulder.
// Local axes: +x is forward, y up, z to its left.
const fur = new MeshStandardMaterial({ color: 0x14100d, roughness: 0.95, metalness: 0 });
const muzzle = new MeshStandardMaterial({ color: 0x5a4330, roughness: 0.9, metalness: 0 });
const salmon = new MeshStandardMaterial({ color: 0x6a2a22, roughness: 0.5, metalness: 0 });
const geos = [
  new SphereGeometry(1, 18, 12), new CapsuleGeometry(1, 1, 6, 10), new ConeGeometry(1, 1, 12),
];
const [ball, capsule, cone] = geos;

function part(g: typeof ball, m: MeshStandardMaterial, sx: number, sy: number, sz: number, x = 0, y = 0, z = 0): Mesh {
  const p = new Mesh(g, m);
  p.scale.set(sx, sy, sz);
  p.position.set(x, y, z);
  return p;
}

export interface Leg { hip: Group; knee: Group; front: boolean; left: boolean }
export interface Rig { root: Group; body: Group; head: Group; legs: Leg[]; prey: Mesh }

function leg(front: boolean, left: boolean): Leg {
  const hip = new Group();
  hip.position.set(front ? 0.45 : -0.45, 0.62, left ? 0.2 : -0.2);
  // The upper leg hangs from the hip; its knee sits 0.3 m below.
  hip.add(part(capsule, fur, 0.1, 0.17, 0.1, 0, -0.16, 0));
  const knee = new Group();
  knee.position.set(0, -0.32, 0);
  knee.add(part(capsule, fur, 0.08, 0.15, 0.08, 0, -0.14, 0));
  // The paw.
  knee.add(part(ball, fur, 0.1, 0.05, 0.08, 0.03, -0.3, 0));
  hip.add(knee);
  return { hip, knee, front, left };
}

export function buildBear(): Rig {
  const root = new Group();
  const body = new Group();
  // The barrel, the shoulder hump and the rump.
  body.add(part(ball, fur, 0.62, 0.34, 0.3, 0, 0.66, 0));
  body.add(part(ball, fur, 0.3, 0.3, 0.27, 0.35, 0.78, 0));
  body.add(part(ball, fur, 0.3, 0.3, 0.28, -0.4, 0.68, 0));
  const head = new Group();
  head.position.set(0.72, 0.78, 0);
  head.add(part(ball, fur, 0.2, 0.17, 0.17));
  // The tan muzzle, the nose and two round ears.
  const snout = part(cone, muzzle, 0.09, 0.2, 0.09, 0.2, -0.04, 0);
  snout.rotation.z = -Math.PI / 2;
  head.add(snout);
  head.add(part(ball, fur, 0.035, 0.03, 0.035, 0.3, -0.04, 0));
  head.add(part(ball, fur, 0.06, 0.06, 0.03, -0.02, 0.15, 0.1));
  head.add(part(ball, fur, 0.06, 0.06, 0.03, -0.02, 0.15, -0.1));
  // A salmon in the jaws, shown while carried.
  const prey = part(ball, salmon, 0.3, 0.06, 0.05, 0.25, -0.12, 0);
  prey.rotation.y = Math.PI / 2;
  prey.visible = false;
  head.add(prey);
  body.add(head);
  root.add(body);
  const legs = [leg(true, true), leg(true, false), leg(false, true), leg(false, false)];
  for (const l of legs) root.add(l.hip);
  root.visible = false;
  scene.add(root);
  return { root, body, head, legs, prey };
}

// A walk: each leg swings a quarter cycle after the last, as a bear walks.
// phase: radians of the stride; amp: 0 standing, 1 a full stride.
const OFFSET: Record<string, number> = { 'true,true': 0, 'false,false': 0.25, 'true,false': 0.5, 'false,true': 0.75 };
export function pose(r: Rig, phase: number, amp: number, headDown: number): void {
  for (const l of r.legs) {
    const p = phase + OFFSET[`${l.front},${l.left}`] * Math.PI * 2;
    l.hip.rotation.z = 0.42 * amp * Math.sin(p);
    // The knee folds while the paw swings forward.
    l.knee.rotation.z = (l.front ? 1 : -1) * 0.7 * amp * Math.max(0, Math.cos(p));
  }
  r.body.position.y = 0.025 * amp * Math.sin(phase * 2);
  r.body.rotation.x = 0.03 * amp * Math.sin(phase);
  r.head.rotation.z = -0.15 * Math.sin(phase * 2) * amp - headDown * 0.7;
}

onLeave(() => { for (const g of geos) g.dispose(); fur.dispose(); muzzle.dispose(); salmon.dispose(); });
