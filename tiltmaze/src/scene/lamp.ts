// The desk lamp at the far left of the table.
// Its parts cast no shadow, so they never block their own light.
import {
  BackSide, CylinderGeometry, DoubleSide, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  SphereGeometry, Vector2, Vector3,
} from 'three';
import { room } from '../env.ts';
import { brass } from './parts.ts';
import { scene, TABLE_Y } from './world.ts';

const enamel = new MeshPhysicalMaterial({ color: 0x1f3a30, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.25, envMap: room, side: DoubleSide });
const inner = new MeshBasicMaterial({ color: 0xffd9a4, side: BackSide });
const bulb = new MeshBasicMaterial({ color: 0xfff3dc });

export const deskLamp = new Group();
scene.add(deskLamp);
const UP = new Vector3(0, 1, 0);
function rod(a: Vector3, b: Vector3, r: number) {
  const d = b.clone().sub(a);
  const m = new Mesh(new CylinderGeometry(r, r, d.length(), 16), brass);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  deskLamp.add(m);
}
function joint(p: Vector3) {
  const m = new Mesh(new SphereGeometry(0.055, 20, 14), brass);
  m.position.copy(p);
  deskLamp.add(m);
}

const foot = new Vector3(-2.65, TABLE_Y, -0.95);
const elbow = new Vector3(-2.7, 0.55, -1.15);
const wrist = new Vector3(-2.2, 0.98, -0.98);
const base = new Mesh(new CylinderGeometry(0.27, 0.3, 0.08, 40), enamel);
base.position.copy(foot).y += 0.04;
base.castShadow = base.receiveShadow = true;
deskLamp.add(base);
rod(foot, elbow, 0.028);
joint(elbow);
rod(elbow, wrist, 0.025);
joint(wrist);

// The shade opens along +z, toward the board.
const shade = new Group();
shade.position.copy(wrist);
shade.lookAt(-0.6, -0.4, -0.2);
deskLamp.add(shade);
const shape = [[0.05, 0], [0.09, 0.03], [0.17, 0.13], [0.28, 0.3], [0.3, 0.32]].map(([r, y]) => new Vector2(r, y));
shade.add(new Mesh(new LatheGeometry(shape, 48).rotateX(Math.PI / 2), enamel));
shade.add(new Mesh(new LatheGeometry(shape.map(v => new Vector2(v.x * 0.96, v.y + 0.004)), 48).rotateX(Math.PI / 2), inner));
const globe = new Mesh(new SphereGeometry(0.075, 20, 14), bulb);
globe.position.z = 0.15;
shade.add(globe);
