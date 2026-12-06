// The machine lamp: clamped to the headstock, its arm reaches over the work.
// One warm spot from the shade lights the cut and throws the shadows.
import {
  BackSide, CylinderGeometry, DoubleSide, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, Object3D,
  SphereGeometry, SpotLight, Vector2, Vector3,
} from 'three';
import { room } from '../env.ts';
import { scene } from './world.ts';

// The lamp light: warm, about 2700 K.
export const LAMP = { power: 18, angle: 0.78, soft: 0.75, color: 0xffc489 };
export type LampKey = 'power' | 'angle' | 'soft';

const oxide = new MeshPhysicalMaterial({ color: 0x2a2b2d, metalness: 0.85, roughness: 0.42, envMap: room, envMapIntensity: 0.8 });
const enamel = new MeshPhysicalMaterial({ color: 0x3b4741, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.3, envMap: room, envMapIntensity: 0.6, side: DoubleSide });
// The inside of the shade and the bulb glow with the lamp, not with the room.
const inner = new MeshBasicMaterial({ color: 0xffe2b8 });
const bulb = new MeshBasicMaterial({ color: 0xfff4e0 });

export const lamp = new Group();
scene.add(lamp);
// No part of the lamp blocks its own light.
const noShadow = (o: Object3D) => { o.userData.noShadow = true; return o; };

// A rod from a to b.
const UP = new Vector3(0, 1, 0);
function rod(a: Vector3, b: Vector3, r: number) {
  const d = b.clone().sub(a);
  const m = new Mesh(new CylinderGeometry(r, r, d.length(), 16), oxide);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  lamp.add(noShadow(m));
  return m;
}
function joint(p: Vector3, r: number) {
  const m = new Mesh(new SphereGeometry(r, 16, 12), oxide);
  m.position.copy(p);
  lamp.add(noShadow(m));
}

// Clamp on the headstock, two arm links, then the shade over the work.
const base = new Vector3(-2.25, 0.6, -0.38);
const elbow = new Vector3(-2.05, 1.38, -0.3);
const wrist = new Vector3(-0.7, 1.3, 0.12);
const aimAt = new Vector3(0.05, 0, 0.25);
const clamp = new Mesh(new CylinderGeometry(0.09, 0.11, 0.12, 24), oxide);
clamp.position.copy(base);
lamp.add(noShadow(clamp));
rod(base, elbow, 0.022);
joint(elbow, 0.04);
rod(elbow, wrist, 0.02);
joint(wrist, 0.035);

// The shade: an enamel cone, opening toward the work.
const shade = new Group();
shade.position.copy(wrist);
shade.lookAt(aimAt);
lamp.add(shade);
const profile = [[0.03, 0], [0.05, 0.02], [0.11, 0.1], [0.2, 0.22], [0.21, 0.23]].map(([r, y]) => new Vector2(r, y));
// The cone opens along +z, toward the lookAt target.
const cone = new Mesh(new LatheGeometry(profile, 40).rotateX(Math.PI / 2), enamel);
const lining = new Mesh(new LatheGeometry(profile.map(v => new Vector2(v.x * 0.96, v.y + 0.004)), 40).rotateX(Math.PI / 2), inner);
lining.material.side = BackSide;
const globe = new Mesh(new SphereGeometry(0.055, 20, 14), bulb);
globe.position.z = 0.1;
shade.add(noShadow(cone), noShadow(lining), noShadow(globe));

export const spot = new SpotLight(LAMP.color, LAMP.power, 0, LAMP.angle, LAMP.soft, 2);
spot.position.copy(wrist).addScaledVector(aimAt.clone().sub(wrist).normalize(), 0.12);
spot.target.position.copy(aimAt);
spot.castShadow = true;
spot.shadow.mapSize.set(2048, 2048);
spot.shadow.camera.near = 0.2;
spot.shadow.camera.far = 6;
spot.shadow.bias = -0.0004;
spot.shadow.normalBias = 0.015;
// A soft edge, as from a frosted bulb.
spot.shadow.radius = 4;
scene.add(spot, spot.target);

export function setLamp(k: LampKey, v: number) {
  LAMP[k] = v;
  spot.intensity = LAMP.power;
  spot.angle = LAMP.angle;
  spot.penumbra = LAMP.soft;
}
