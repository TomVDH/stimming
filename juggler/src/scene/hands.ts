// Two wooden mannequin hands, palms up, with their forearms.
import { CapsuleGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { sim } from '../state.ts';
import { handPos, side } from '../pattern.ts';
import type { Hand } from '../pattern.ts';
import { scene } from './world.ts';

const wood = new MeshStandardMaterial({ color: 0xc08a52, roughness: 0.5 });
const joint = new MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.45 });

function part(g: Group, mesh: Mesh, x: number, y: number, z: number) {
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}

// The group's origin is the seat of the ball, on top of the palm.
function makeHand(s: number) {
  const g = new Group();
  part(g, new Mesh(new RoundedBoxGeometry(0.13, 0.04, 0.12, 3, 0.018), wood), 0, -0.022, 0);
  const knuckle = new SphereGeometry(0.017, 16, 12);
  const bone = new CapsuleGeometry(0.0135, 0.036, 4, 12);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.033;
    const reach = i === 1 || i === 2 ? 0.004 : -0.004;
    part(g, new Mesh(knuckle, joint), x, -0.02, 0.064);
    part(g, new Mesh(bone, wood), x, -0.012, 0.094 + reach).rotation.x = Math.PI / 2 - 0.3;
    part(g, new Mesh(knuckle, joint), x, -0.002, 0.123 + reach).scale.setScalar(0.85);
    part(g, new Mesh(bone, wood), x, 0.017, 0.14 + reach).rotation.x = Math.PI / 2 - 0.95;
  }
  // The thumb sits on the outer side.
  part(g, new Mesh(knuckle, joint), s * 0.068, -0.018, -0.01).scale.setScalar(1.2);
  const low = part(g, new Mesh(bone, wood), s * 0.087, -0.004, 0.018);
  low.rotation.set(Math.PI / 2 - 0.45, 0, -s * 0.5, 'ZXY');
  const tip = part(g, new Mesh(bone, wood), s * 0.096, 0.024, 0.052);
  tip.rotation.x = Math.PI / 2 - 0.95;
  tip.scale.setScalar(0.85);
  part(g, new Mesh(new SphereGeometry(0.034, 20, 14), joint), 0, -0.025, -0.082);
  // Fingers point forward and in; the palm tips to the viewer.
  g.rotation.set(0.22, -s * 0.95, 0, 'XYZ');
  scene.add(g);
  return g;
}

const ELBOW_AT = 0.64;
const up = new Vector3(0, 1, 0), wrist = new Vector3(), arm = new Vector3();
const hands = ([0, 1] as Hand[]).map(id => {
  const s = side(id);
  const elbow = new Vector3(s * ELBOW_AT, 0.76, -0.3);
  const ball = new Mesh(new SphereGeometry(0.052, 20, 14), joint);
  ball.position.copy(elbow);
  ball.castShadow = true;
  const forearm = new Mesh(new CylinderGeometry(0.03, 0.05, 1, 20), wood);
  forearm.castShadow = forearm.receiveShadow = true;
  scene.add(ball, forearm);
  return { id, group: makeHand(s), elbow, forearm };
});

export function syncHands() {
  for (const h of hands) {
    const p = handPos(sim, h.id);
    h.group.position.set(p.x, p.y, p.z);
    wrist.set(0, -0.025, -0.085).applyQuaternion(h.group.quaternion).add(h.group.position);
    arm.subVectors(wrist, h.elbow);
    const len = arm.length();
    h.forearm.position.copy(h.elbow).addScaledVector(arm, 0.5);
    h.forearm.quaternion.setFromUnitVectors(up, arm.divideScalar(len));
    h.forearm.scale.y = len;
  }
}
